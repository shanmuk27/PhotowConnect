package com.photoconnect.workers

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.ExifInterface
import android.net.Uri
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.Data
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.photoconnect.BuildConfig
import com.photoconnect.model.ApiResponse
import com.photoconnect.model.TakerPostData
import com.photoconnect.network.PhotoConnectApiService
import com.photoconnect.utils.ExifUtils
import com.photoconnect.utils.PendingPostStore
import com.photoconnect.utils.PhotoAttestation
import com.photoconnect.utils.SessionManager
import androidx.work.WorkInfo
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import androidx.work.await
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import android.os.Handler
import android.os.Looper
import android.widget.Toast
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.MediaType
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okio.BufferedSink
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import java.util.concurrent.TimeUnit
import org.json.JSONObject

class PostUploadWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val takerId = inputData.getInt(KEY_TAKER_ID, 0)
        val caption = inputData.getString(KEY_CAPTION).orEmpty()
        val files = inputData.getStringArray(KEY_IMAGE_PATHS)
            ?.map(::File)
            ?.filter { it.exists() && it.length() > 0L }
            .orEmpty()
        val jobDir = inputData.getString(KEY_JOB_DIR)?.let(::File)
        val jobId = inputData.getString(KEY_JOB_ID).orEmpty()

        if (takerId <= 0 || files.isEmpty()) {
            jobDir?.deleteRecursively()
            return@withContext Result.failure()
        }

        try {
            if (jobId.isNotBlank()) PendingPostStore.updateProgress(applicationContext, jobId, 12)
            val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
            val uploadSession = SessionManager(applicationContext)
            val api = buildApi(uploadSession, moshi)
            val textPlain = "text/plain".toMediaTypeOrNull()
            val takerIdBody = takerId.toString().toRequestBody(textPlain)
            val captionBody = caption.trim().toRequestBody(textPlain)
            val clientUploadIdBody = jobId.takeIf { it.isNotBlank() }?.toRequestBody(textPlain)
            val totalUploadBytes = files.sumOf { it.length().coerceAtLeast(1L) }
            var baseBytes = 0L
            val imageParts = files.mapIndexed { index, file ->
                val mediaType = when (file.extension.lowercase()) {
                    "png" -> "image/png"
                    "webp" -> "image/webp"
                    "heic", "heif" -> "image/heic"
                    else -> "image/jpeg"
                }.toMediaTypeOrNull()
                val body = ProgressFileRequestBody(
                    file = file,
                    mediaType = mediaType,
                    baseBytes = baseBytes,
                    totalBytes = totalUploadBytes,
                    context = applicationContext,
                    jobId = jobId,
                )
                baseBytes += file.length().coerceAtLeast(1L)
                MultipartBody.Part.createFormData(
                    "images[]",
                    "post_${index + 1}.${file.extension.ifBlank { "jpg" }}",
                    body,
                )
            }

            val attestation = PhotoAttestation.buildForFiles(
                applicationContext,
                uploadSession.getAccessToken(),
                takerId,
                files,
            )
            if (attestation == null) {
                val message = "Sync failed: Could not verify photo authenticity. Try an original camera photo from your device."
                if (jobId.isNotBlank()) PendingPostStore.markFailed(applicationContext, jobId, message)
                showFailureNotification(message)
                return@withContext Result.failure()
            }
            val attestationBody = attestation.payloadJson.toRequestBody(textPlain)
            val attestationSigBody = attestation.signatureHex.toRequestBody(textPlain)
            val response = api.uploadTakerPost(
                takerIdBody,
                captionBody,
                clientUploadIdBody,
                attestationBody,
                attestationSigBody,
                imageParts,
            )
            val serverPostId = response.body()?.data?.post?.id ?: 0
            if (response.isSuccessful && response.body()?.success == true) {
                if (jobId.isNotBlank()) PendingPostStore.markUploaded(applicationContext, jobId, serverPostId)
                Result.success()
            } else if (response.code() in 400..499) {
                val message = uploadErrorMessage(
                    code = response.code(),
                    errorBody = response.errorBody()?.string(),
                    bodyMessage = response.body()?.message,
                    preparedBytes = totalUploadBytes,
                    requiredBytes = POST_TOTAL_SAFE_UPLOAD_BYTES,
                )
                if (jobId.isNotBlank()) PendingPostStore.markFailed(applicationContext, jobId, message)
                showFailureNotification(message)
                Result.failure()
            } else {
                val message = "Sync failed: Server error while uploading ${formatUploadBytes(totalUploadBytes)}. Required under ${formatUploadBytes(POST_TOTAL_SAFE_UPLOAD_BYTES)}."
                if (jobId.isNotBlank()) PendingPostStore.markFailed(applicationContext, jobId, message)
                showFailureNotification(message)
                Result.retry()
            }
        } catch (e: Exception) {
            val message = e.message?.takeIf { it.isNotBlank() }?.let { "Sync failed: $it" }
                ?: "Sync failed: Network error occurred"
            if (jobId.isNotBlank()) PendingPostStore.markFailed(applicationContext, jobId, message)
            showFailureNotification(message)
            Result.retry()
        }
    }

    private fun showFailureNotification(message: String) {
        val nm = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel("sync_errors", "Sync Errors", NotificationManager.IMPORTANCE_HIGH)
            nm.createNotificationChannel(channel)
        }
        val canPostNotification = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(
                applicationContext,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
        val notification = NotificationCompat.Builder(applicationContext, "sync_errors")
            .setSmallIcon(android.R.drawable.stat_notify_error)
            .setContentTitle("Sync Error")
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        if (canPostNotification) {
            nm.notify(System.currentTimeMillis().toInt(), notification)
        }
        
        Handler(Looper.getMainLooper()).post {
            Toast.makeText(applicationContext, message, Toast.LENGTH_LONG).show()
        }
    }

    private fun uploadErrorMessage(
        code: Int,
        errorBody: String?,
        bodyMessage: String?,
        preparedBytes: Long,
        requiredBytes: Long,
    ): String {
        val parsed = errorBody?.let { raw -> runCatching { JSONObject(raw) }.getOrNull() }
        val data = parsed?.optJSONObject("data")
        val serverCurrent = data?.optString("current_label").orEmpty().takeIf { it.isNotBlank() }
        val serverRequired = data?.optString("required_max_label").orEmpty().takeIf { it.isNotBlank() }
        val serverMessage = bodyMessage
            ?: parsed?.optString("message")?.takeIf { it.isNotBlank() }
        val localSize = formatUploadBytes(preparedBytes)
        val localRequired = formatUploadBytes(requiredBytes)
        return when {
            serverCurrent != null && serverRequired != null ->
                "Sync failed: Upload is $serverCurrent, required under $serverRequired. App prepared $localSize, target under $localRequired."
            serverMessage != null ->
                "Sync failed: $serverMessage App prepared $localSize, target under $localRequired."
            code == 413 ->
                "Sync failed: Upload is $localSize, required under $localRequired."
            else ->
                "Sync failed: The server rejected this post ($code). Upload is $localSize, required under $localRequired."
        }
    }

    private fun buildApi(session: SessionManager, moshi: Moshi): PhotoConnectApiService {
        val host = java.net.URL(BuildConfig.BASE_URL).host
        val client = OkHttpClient.Builder()
            .certificatePinner(com.photoconnect.network.CertificatePinnerProvider.get(host))
            .addInterceptor { chain ->
                val token = session.getAccessToken()
                val request = if (token.isBlank()) {
                    chain.request()
                } else {
                    chain.request().newBuilder()
                        .header("Authorization", "Bearer $token")
                        .build()
                }
                chain.proceed(request)
            }
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(60, TimeUnit.SECONDS)
            .writeTimeout(120, TimeUnit.SECONDS)
            .build()
        return Retrofit.Builder()
            .baseUrl(BuildConfig.BASE_URL)
            .client(client)
            .addConverterFactory(MoshiConverterFactory.create(moshi))
            .build()
            .create(PhotoConnectApiService::class.java)
    }

    companion object {
        private const val KEY_TAKER_ID = "taker_id"
        private const val KEY_CAPTION = "caption"
        private const val KEY_IMAGE_PATHS = "image_paths"
        private const val KEY_JOB_DIR = "job_dir"
        private const val KEY_JOB_ID = "job_id"

        suspend fun enqueue(
            context: Context,
            takerId: Int,
            caption: String?,
            imageUris: List<Uri>,
        ) = withContext(Dispatchers.IO) {
            if (imageUris.size > MAX_IMAGES) {
                error("Only $MAX_IMAGES images are allowed in one post")
            }
            val appContext = context.applicationContext
            val jobId = UUID.randomUUID().toString()
            val jobDir = File(appContext.cacheDir, "post_upload_queue/$jobId").apply { mkdirs() }
            val paths = imageUris.mapIndexedNotNull { index, uri ->
                runCatching {
                    prepareQueuedPostImageForUpload(
                        context = appContext,
                        sourceUri = uri,
                        target = File(jobDir, "image_${index + 1}.jpg"),
                        index = index,
                        imageCount = imageUris.size,
                    ).absolutePath
                }.getOrNull()
            }

            if (paths.isEmpty()) {
                jobDir.deleteRecursively()
                error("Could not prepare selected images")
            }
            PendingPostStore.add(appContext, jobId, takerId, caption, paths)
            PendingPostStore.updateProgress(appContext, jobId, 8)
            scheduleUploadWork(appContext, jobId, takerId, caption, paths, jobDir.absolutePath)
        }

        fun resumePendingUploads(appContext: Context) {
            uploadResumeScope.launch {
                resumePendingUploadsInternal(appContext.applicationContext)
            }
        }

        private suspend fun resumePendingUploadsInternal(appContext: Context) {
            val wm = WorkManager.getInstance(appContext)
            PendingPostStore.getIncompleteUploads(appContext).forEach { pending ->
                val files = pending.imagePaths.map(::File).filter { it.exists() && it.length() > 0L }
                if (files.isEmpty()) {
                    PendingPostStore.remove(appContext, pending.jobId)
                    return@forEach
                }
                val workInfos = wm.getWorkInfosByTag(pending.jobId).await()
                val active = workInfos.any { info ->
                    info.state == WorkInfo.State.ENQUEUED ||
                        info.state == WorkInfo.State.RUNNING ||
                        info.state == WorkInfo.State.BLOCKED
                }
                if (active) return@forEach

                val stalledProgress = pending.progress <= 12
                if (stalledProgress) {
                    PendingPostStore.updateProgress(appContext, pending.jobId, 8)
                }
                val jobDir = files.first().parentFile?.absolutePath.orEmpty()
                scheduleUploadWork(
                    appContext = appContext,
                    jobId = pending.jobId,
                    takerId = pending.takerId,
                    caption = pending.caption,
                    paths = files.map { it.absolutePath },
                    jobDirPath = jobDir,
                    policy = ExistingWorkPolicy.KEEP,
                )
            }
        }

        fun retryPendingUpload(appContext: Context, jobId: String) {
            uploadResumeScope.launch {
                val context = appContext.applicationContext
                val pending = PendingPostStore.getByJobId(context, jobId) ?: return@launch
                retryPendingUploadInternal(context, pending)
            }
        }

        private fun retryPendingUploadInternal(appContext: Context, pending: com.photoconnect.utils.PendingPostUpload) {
            val files = pending.imagePaths.map(::File).filter { it.exists() && it.length() > 0L }
            if (files.isEmpty()) {
                PendingPostStore.remove(appContext, pending.jobId)
                return
            }
            PendingPostStore.markRetrying(appContext, pending.jobId)
            WorkManager.getInstance(appContext).cancelAllWorkByTag(pending.jobId)
            scheduleUploadWork(
                appContext = appContext,
                jobId = pending.jobId,
                takerId = pending.takerId,
                caption = pending.caption,
                paths = files.map { it.absolutePath },
                jobDirPath = files.first().parentFile?.absolutePath.orEmpty(),
                policy = ExistingWorkPolicy.REPLACE,
            )
        }

        private fun scheduleUploadWork(
            appContext: Context,
            jobId: String,
            takerId: Int,
            caption: String?,
            paths: List<String>,
            jobDirPath: String,
            policy: ExistingWorkPolicy = ExistingWorkPolicy.KEEP,
        ) {
            val request = OneTimeWorkRequestBuilder<PostUploadWorker>()
                .setConstraints(
                    Constraints.Builder()
                        .setRequiredNetworkType(NetworkType.CONNECTED)
                        .build(),
                )
                .addTag(jobId)
                .addTag(UPLOAD_TAG)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
                .setInputData(
                    Data.Builder()
                        .putInt(KEY_TAKER_ID, takerId)
                        .putString(KEY_CAPTION, caption.orEmpty())
                        .putStringArray(KEY_IMAGE_PATHS, paths.toTypedArray())
                        .putString(KEY_JOB_DIR, jobDirPath)
                        .putString(KEY_JOB_ID, jobId)
                        .build(),
                )
                .build()
            WorkManager.getInstance(appContext).enqueueUniqueWork(
                uniqueWorkName(jobId),
                policy,
                request,
            )
        }

        const val MAX_IMAGES = 8
        const val UPLOAD_TAG = "post_upload"
        private val uploadResumeScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
        private fun uniqueWorkName(jobId: String): String = "$UPLOAD_TAG:$jobId"

        private fun prepareQueuedPostImageForUpload(
            context: Context,
            sourceUri: Uri,
            target: File,
            index: Int,
            imageCount: Int,
        ): File {
            val originalVerified = ExifUtils.isOriginalCameraPhoto(context, sourceUri)
            val bitmap = decodePostBitmap(context, sourceUri)
                ?: error("Could not prepare image ${index + 1}")
            try {
                val targetBytes = postImageTargetBytes(imageCount)
                var working = bitmap
                var maxSide = maxOf(working.width, working.height)
                var compressed = false

                while (maxSide >= 520 && !compressed) {
                    for (quality in listOf(86, 80, 74, 68, 62, 56, 50, 44, 38)) {
                        FileOutputStream(target).use { output ->
                            working.compress(Bitmap.CompressFormat.JPEG, quality, output)
                        }
                        if (target.length() in 1..targetBytes) {
                            compressed = true
                            break
                        }
                    }
                    if (compressed) break

                    val scale = 0.82f
                    val nextWidth = (working.width * scale).toInt().coerceAtLeast(480)
                    val nextHeight = (working.height * scale).toInt().coerceAtLeast(480)
                    if (nextWidth >= working.width || nextHeight >= working.height) break
                    val resized = Bitmap.createScaledBitmap(working, nextWidth, nextHeight, true)
                    if (working != bitmap) working.recycle()
                    working = resized
                    maxSide = maxOf(working.width, working.height)
                }

                if (working != bitmap) working.recycle()
                if (target.length() <= 0L) {
                    error("Could not prepare image ${index + 1}")
                }
                if (target.length() > targetBytes) {
                    error("Image ${index + 1} is ${formatUploadBytes(target.length())}; required under ${formatUploadBytes(targetBytes)} after compression.")
                }
                copyVerificationExif(context, sourceUri, target, originalVerified)
                return target
            } finally {
                bitmap.recycle()
            }
        }

        private fun decodePostBitmap(context: Context, uri: Uri): Bitmap? {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use { input ->
                BitmapFactory.decodeStream(input, null, bounds)
            }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

            var sampleSize = 1
            val maxDimension = 2400
            while ((bounds.outWidth / sampleSize) > maxDimension || (bounds.outHeight / sampleSize) > maxDimension) {
                sampleSize *= 2
            }

            val options = BitmapFactory.Options().apply {
                inSampleSize = sampleSize
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            return context.contentResolver.openInputStream(uri)?.use { input ->
                BitmapFactory.decodeStream(input, null, options)
            }
        }

        private fun copyVerificationExif(
            context: Context,
            sourceUri: Uri,
            target: File,
            originalVerified: Boolean,
        ) {
            if (!originalVerified) return
            runCatching {
                val targetExif = ExifInterface(target.absolutePath)
                var copiedAny = false
                context.contentResolver.openInputStream(sourceUri)?.use { input ->
                    val sourceExif = ExifInterface(input)
                    listOf(
                        ExifInterface.TAG_MAKE,
                        ExifInterface.TAG_MODEL,
                        ExifInterface.TAG_DATETIME_ORIGINAL,
                        ExifInterface.TAG_DATETIME_DIGITIZED,
                    ).forEach { tag ->
                        val value = sourceExif.getAttribute(tag)
                        if (!value.isNullOrBlank()) {
                            targetExif.setAttribute(tag, value)
                            copiedAny = true
                        }
                    }
                }
                if (!copiedAny) {
                    targetExif.setAttribute(ExifInterface.TAG_MAKE, "Client verified")
                    targetExif.setAttribute(ExifInterface.TAG_MODEL, "Original camera photo")
                }
                targetExif.setAttribute(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL.toString())
                targetExif.saveAttributes()
            }
        }

        private fun postImageTargetBytes(imageCount: Int): Long {
            val safeCount = imageCount.coerceAtLeast(1)
            return (POST_TOTAL_SAFE_UPLOAD_BYTES / safeCount)
                .coerceAtMost(POST_IMAGE_MAX_UPLOAD_BYTES)
                .coerceAtLeast(POST_IMAGE_MIN_UPLOAD_BYTES)
        }

        private fun formatUploadBytes(bytes: Long): String =
            if (bytes >= 1024L * 1024L) {
                val value = bytes.toDouble() / (1024.0 * 1024.0)
                String.format(java.util.Locale.US, "%.2f MB", value)
            } else {
                val value = bytes.toDouble() / 1024.0
                String.format(java.util.Locale.US, "%.0f KB", value)
            }

        private const val POST_TOTAL_SAFE_UPLOAD_BYTES = 1_600_000L
        private const val POST_IMAGE_MAX_UPLOAD_BYTES = 650_000L
        private const val POST_IMAGE_MIN_UPLOAD_BYTES = 95_000L
    }
}

private class ProgressFileRequestBody(
    private val file: File,
    private val mediaType: MediaType?,
    private val baseBytes: Long,
    private val totalBytes: Long,
    private val context: Context,
    private val jobId: String,
) : RequestBody() {
    override fun contentType(): MediaType? = mediaType
    override fun contentLength(): Long = file.length()

    override fun writeTo(sink: BufferedSink) {
        var sentForFile = 0L
        val buffer = ByteArray(DEFAULT_BUFFER_SIZE)
        file.inputStream().use { input ->
            while (true) {
                val read = input.read(buffer)
                if (read == -1) break
                sink.write(buffer, 0, read)
                sentForFile += read
                if (jobId.isNotBlank() && totalBytes > 0L) {
                    val uploadFraction = (baseBytes + sentForFile).toDouble() / totalBytes.toDouble()
                    val progress = 15 + (uploadFraction * 80).toInt()
                    PendingPostStore.updateProgress(context, jobId, progress)
                }
            }
        }
    }
}
