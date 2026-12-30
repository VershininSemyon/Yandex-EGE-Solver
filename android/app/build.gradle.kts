import java.util.Properties
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
val releaseInfo = Properties().apply { rootProject.file("version.properties").inputStream().use { load(it) } }
val signingFile = rootProject.file(".signing/release.properties")
val signing = Properties().apply { if (signingFile.exists()) signingFile.inputStream().use { load(it) } }
android {
    namespace = "ru.ege.solver"
    compileSdk = 34
    defaultConfig {
        applicationId = "ru.ege.solver"
        testInstrumentationRunner = "ru.ege.solver.SmokeInstrumentation"
        minSdk = 26
        targetSdk = 34
        versionCode = releaseInfo.getProperty("code").toInt()
        versionName = releaseInfo.getProperty("name")
    }
    if (signingFile.exists()) signingConfigs.create("release") {
        storeFile = rootProject.file(".signing/release.jks")
        storePassword = signing.getProperty("storePassword")
        keyAlias = "ege-solver"
        keyPassword = signing.getProperty("storePassword")
    }
    buildTypes { getByName("release") {
        if (signingFile.exists()) signingConfig = signingConfigs.getByName("release")
        isMinifyEnabled = false
    } }
    buildFeatures { compose = true; buildConfig = true }
    composeOptions { kotlinCompilerExtensionVersion = "1.5.14" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
}
dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.06.00"))
    implementation("androidx.activity:activity-compose:1.9.0")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.2")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.2")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    debugImplementation("androidx.compose.ui:ui-tooling")
    testImplementation("junit:junit:4.13.2")
}

// A direct Android Studio build must not silently ship without the local reader.
tasks.named("preBuild") {
    doFirst {
        check(file("src/main/assets/reader/index.html").exists()) {
            "Reader assets are missing. Run android/scripts/build-release.sh or follow android/README.md."
        }
    }
}
