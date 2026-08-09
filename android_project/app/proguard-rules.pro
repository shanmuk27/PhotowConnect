# ProGuard/R8 Rules for PhotoConnect
# Build: ./gradlew assembleProdRelease

# -----------------------------------------------------------------------------
# Keep Application Class
# -----------------------------------------------------------------------------
-keep class com.photoconnect.PhotoConnectApp { *; }

# -----------------------------------------------------------------------------
# Hilt / Dagger
# -----------------------------------------------------------------------------
-keep class dagger.hilt.** { *; }
-keep class com.photoconnect.**Hilt_* { *; }
-keep class * extends dagger.hilt.android.HiltAndroidApp { *; }
-keep class * extends dagger.hilt.android.HiltViewModel { *; }
-dontwarn dagger.hilt.**
-dontwarn dagger.internal.codegen.**
-keep class * extends dagger.android.AndroidInjector { *; }

# -----------------------------------------------------------------------------
# Moshi / JSON Serialization
# -----------------------------------------------------------------------------
-keep class com.squareup.moshi.** { *; }
-keep class com.photoconnect.model.** { *; }
-keepclassmembers class com.photoconnect.model.** {
    <fields>;
    <methods>;
}
-keep @com.squareup.moshi.JsonClass class * { *; }
-dontwarn com.squareup.moshi.**

# -----------------------------------------------------------------------------
# Retrofit / OkHttp / Okio
# -----------------------------------------------------------------------------
-keep class retrofit2.** { *; }
-keep class okhttp3.** { *; }
-keep class okio.** { *; }
-dontwarn retrofit2.**
-dontwarn okhttp3.**
-dontwarn okio.**

# -----------------------------------------------------------------------------
# Room Database
# -----------------------------------------------------------------------------
-keep class androidx.room.** { *; }
-keep class com.photoconnect.db.** { *; }
-keep class * extends androidx.room.RoomDatabase { *; }
-keep @androidx.room.Entity class *
-keep @androidx.room.Dao class *
-keep @androidx.room.Database class *
-dontwarn androidx.room.**

# -----------------------------------------------------------------------------
# ViewModel / Lifecycle / LiveData
# -----------------------------------------------------------------------------
-keep class androidx.lifecycle.** { *; }
-keep class com.photoconnect.viewmodel.** { *; }

# -----------------------------------------------------------------------------
# Navigation
# -----------------------------------------------------------------------------
-keep class androidx.navigation.** { *; }
-keepnames class * implements androidx.navigation.NavDirections
-keepnames class * implements androidx.navigation.NavArgs
-dontwarn androidx.navigation.**

# -----------------------------------------------------------------------------
# Glide
# -----------------------------------------------------------------------------
-keep class com.bumptech.glide.** { *; }
-keep class * extends com.bumptech.glide.module.AppGlideModule { *; }
-keep class * extends com.bumptech.glide.module.LibraryGlideModule { *; }
-keep class * implements com.bumptech.glide.request.target.Target { *; }
-dontwarn com.bumptech.glide.**

# -----------------------------------------------------------------------------
# Coroutines
# -----------------------------------------------------------------------------
-keep class kotlinx.coroutines.** { *; }
-dontwarn kotlinx.coroutines.**

# -----------------------------------------------------------------------------
# Firebase
# -----------------------------------------------------------------------------
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

# -----------------------------------------------------------------------------
# Google Play Services / Auth
# -----------------------------------------------------------------------------
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# -----------------------------------------------------------------------------
# ML Kit Translation
# -----------------------------------------------------------------------------
-keep class com.google.mlkit.** { *; }
-dontwarn com.google.mlkit.**

# -----------------------------------------------------------------------------
# Material Components
# -----------------------------------------------------------------------------
-keep class com.google.android.material.** { *; }
-dontwarn com.google.android.material.**

# -----------------------------------------------------------------------------
# WorkManager
# -----------------------------------------------------------------------------
-keep class androidx.work.** { *; }
-keep class com.photoconnect.workers.** { *; }
-dontwarn androidx.work.**

# -----------------------------------------------------------------------------
# Security / Crypto
# -----------------------------------------------------------------------------
-keep class androidx.security.crypto.** { *; }
-dontwarn androidx.security.crypto.**

# -----------------------------------------------------------------------------
# Kotlin Standard Library
# -----------------------------------------------------------------------------
-keep class kotlin.** { *; }
-dontwarn kotlin.**

# -----------------------------------------------------------------------------
# Keep Parcelable / Serializable implementations
# -----------------------------------------------------------------------------
-keep class * implements android.os.Parcelable { *; }
-keep class * implements java.io.Serializable { *; }

# -----------------------------------------------------------------------------
# Keep Enum Values
# -----------------------------------------------------------------------------
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# -----------------------------------------------------------------------------
# Keep Annotations
# -----------------------------------------------------------------------------
-keepattributes *Annotation*
-keepattributes InnerClasses,EnclosingMethod
-keepattributes Signature

# -----------------------------------------------------------------------------
# Remove Logging in Release Builds
# -----------------------------------------------------------------------------
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
    public static int w(...);
}
-assumenosideeffects class com.photoconnect.debug.DebugAgentLog {
    public static *;
}
-assumenosideeffects class com.photoconnect.debug.ErrorConsoleRecorder {
    public static *;
}

# -----------------------------------------------------------------------------
# Keep Data Binding Generated Classes
# -----------------------------------------------------------------------------
-keep class com.photoconnect.databinding.** { *; }

# -----------------------------------------------------------------------------
# Keep Generated Hilt Components
# -----------------------------------------------------------------------------
-keep class dagger.hilt.internal.** { *; }

# -----------------------------------------------------------------------------
# Network Security Config (Certificate Pinning)
# -----------------------------------------------------------------------------
-keep class okhttp3.CertificatePinner { *; }

# -----------------------------------------------------------------------------
# Keep Public API for Reflection
# -----------------------------------------------------------------------------
-keepclassmembers class * {
    @androidx.annotation.Keep *;
    @com.google.common.base.Optional *;
}

# -----------------------------------------------------------------------------
# Optimization
# -----------------------------------------------------------------------------
-optimizations !code/simplification/arithmetic,!field/*,!class/merging/*
-allowaccessmodification

# -----------------------------------------------------------------------------
# Warn about unused rules
# -----------------------------------------------------------------------------
-printconfiguration proguard-config.txt
-printseeds seeds.txt
-printusage unused.txt
-printmapping mapping.txt