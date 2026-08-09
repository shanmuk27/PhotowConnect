import java.util.Properties

val localProperties = Properties().apply {
    val localFile = rootProject.file("local.properties")
    if (localFile.exists()) {
        localFile.inputStream().use(::load)
    }
}

fun configuredValue(key: String, fallback: String): String {
    return localProperties.getProperty(key)
        ?: providers.environmentVariable(key).orNull
        ?: fallback
}

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.kapt)
    alias(libs.plugins.hilt.android)
    alias(libs.plugins.navigation.safeargs)
    alias(libs.plugins.google.services)
}

android {
    namespace   = "com.photoconnect"
    compileSdk  = 34

    signingConfigs {
        val debugKeystore = rootProject.file("../signing/takerconnect-debug.keystore")
        
        // DETECTION: Check if the file is a Git LFS pointer (starts with 'v' or 'L')
        // Tag 76 error means the first character is 'L'
        val isValidKeystore = if (debugKeystore.exists() && debugKeystore.length() > 0) {
            val firstByte = debugKeystore.inputStream().use { it.read() }
            // 'L' is 76, 'v' is 118. Real keystores (JKS/PKCS12) don't start with these.
            firstByte != 76 && firstByte != 118
        } else {
            false
        }

        if (isValidKeystore) {
            getByName("debug") {
                storeFile = debugKeystore
                storePassword = "android"
                keyAlias = "TakerConnectDebugKey"
                keyPassword = "android"
            }
        } else if (debugKeystore.exists()) {
            println("WARNING: ../signing/takerconnect-debug.keystore appears to be a text/LFS pointer. Skipping to avoid 'tag type 76' error.")
        }
        
        // Release signing config from keystore properties
        val releaseKeystore = rootProject.file("../signing/takerconnect-release.keystore")
        if (releaseKeystore.exists()) {
            create("release") {
                storeFile = releaseKeystore
                storePassword = configuredValue("KEYSTORE_PASSWORD", "")
                keyAlias = configuredValue("KEY_ALIAS", "")
                keyPassword = configuredValue("KEY_PASSWORD", "")
            }
        }
    }

    flavorDimensions += "environment"
    productFlavors {
        create("dev") {
            dimension = "environment"
            versionNameSuffix = "-dev"
            buildConfigField("String", "BASE_URL", "\"https://dev.takerconnect.dpdns.org/phpapp/\"")
            buildConfigField("String", "CERT_PINS", "\"\"")
        }
        create("staging") {
            dimension = "environment"
            versionNameSuffix = "-staging"
            buildConfigField("String", "BASE_URL", "\"https://staging.takerconnect.dpdns.org/phpapp/\"")
            buildConfigField("String", "CERT_PINS", configuredValue("CERT_PINS_STAGING", "\"\""))
        }
        create("prod") {
            dimension = "environment"
            buildConfigField("String", "BASE_URL", "\"https://takerconnect.dpdns.org/phpapp/\"")
            buildConfigField("String", "CERT_PINS", configuredValue("CERT_PINS_PROD", "\"\""))
        }
    }

    defaultConfig {
        applicationId   = "com.takerconnect"
        minSdk          = 24
        targetSdk       = 34
        versionCode     = 2
        versionName     = "1.0"

        buildConfigField("String", "BASE_URL", "\"https://takerconnect.dpdns.org/phpapp/\"")
        buildConfigField("String", "CERT_PINS", "\"\"")
        resValue("string", "google_server_client_id", configuredValue("GOOGLE_SERVER_CLIENT_ID", "YOUR_SERVER_CLIENT_ID"))

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        javaCompileOptions {
            annotationProcessorOptions {
                arguments += mapOf(
                    "room.schemaLocation" to "$projectDir/schemas",
                    "room.incremental" to "true",
                )
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            isDebuggable = true
            matchingFallbacks += "dev"
        }
        release {
            isMinifyEnabled   = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            matchingFallbacks += "prod"
        }
    }

    buildFeatures {
        viewBinding = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    kapt { correctErrorTypes = true }
    lint {
        disable += "MissingTranslation"
    }

    sourceSets {
        getByName("androidTest") {
            assets.srcDirs(files("$projectDir/schemas"))
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.constraintlayout)
    implementation(libs.swiperefresh)
    implementation(libs.viewpager2)
    implementation(libs.splashscreen)
    implementation(libs.lifecycle.viewmodel.ktx)
    implementation(libs.lifecycle.livedata.ktx)
    implementation(libs.lifecycle.runtime.ktx)
    implementation(libs.navigation.fragment.ktx)
    implementation(libs.navigation.ui.ktx)
    implementation(libs.retrofit.core)
    implementation(libs.retrofit.moshi)
    implementation(libs.okhttp.logging)
    implementation(libs.moshi.kotlin)
    implementation(libs.security.crypto)
    implementation(libs.room.runtime)
    implementation(libs.room.ktx)
    kapt(libs.room.compiler)
    implementation(libs.hilt.android)
    kapt(libs.hilt.compiler)
    implementation(libs.glide.core)
    kapt(libs.glide.compiler)
    implementation(libs.coroutines.android)
    implementation(libs.lottie)
    implementation(libs.shimmer)
    implementation(libs.circleImageView)
    implementation(libs.image.cropper)
    implementation(libs.work.runtime.ktx)
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.test.ext)
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.rules)
    androidTestImplementation(libs.androidx.test.core.ktx)
    androidTestImplementation(libs.room.testing)
    implementation(libs.play.services.auth)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.messaging)
    implementation(libs.mlkit.translate)
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.8.1")
}
