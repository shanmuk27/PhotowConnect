package com.photoconnect.network

import android.util.Log
import com.photoconnect.BuildConfig
import okhttp3.CertificatePinner
import java.security.MessageDigest
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate

object CertificatePinnerProvider {

    private const val TAG = "CertPinning"

    @JvmStatic
    fun get(host: String): CertificatePinner {
        val pins = if (BuildConfig.DEBUG) {
            emptyList<String>()
        } else {
            getPinsForHost(host)
        }

        val builder = CertificatePinner.Builder()
        pins.forEach { pin ->
            builder.add(host, pin)
        }
        return builder.build()
    }

    private fun getPinsForHost(host: String): List<String> {
        val configuredPins = BuildConfig.CERT_PINS?.split(";")?.filter { it.isNotBlank() } ?: emptyList()
        
        if (configuredPins.isNotEmpty()) {
            Log.i(TAG, "Using configured certificate pins for $host: ${configuredPins.size} pin(s)")
            return configuredPins
        }

        Log.w(TAG, "No certificate pins configured for $host - pinning disabled")
        return emptyList()
    }

    fun getPinFromCertificate(certPath: String): String? {
        return try {
            val cf = CertificateFactory.getInstance("X.509")
            val inputStream = java.io.FileInputStream(certPath)
            val cert = cf.generateCertificate(inputStream) as X509Certificate
            inputStream.close()
            
            val digest = MessageDigest.getInstance("SHA-256")
            val hash = digest.digest(cert.encoded)
            val base64 = android.util.Base64.encodeToString(hash, android.util.Base64.NO_WRAP)
            "sha256/$base64"
        } catch (e: Exception) {
            Log.e(TAG, "Failed to generate pin from certificate", e)
            null
        }
    }
}