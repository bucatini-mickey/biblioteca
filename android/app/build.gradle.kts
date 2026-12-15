plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// the Library itself: the same files GitHub Pages serves (npm run build makes dist/app), packed into the app
val web = layout.buildDirectory.dir("web")
val packWeb by tasks.registering(Sync::class) {
    from(rootProject.file("../dist/app"))
    into(web.map { it.dir("www") })
    doFirst { check(rootProject.file("../dist/app/index.html").exists()) { "Run npm run build first: dist/app is missing" } }
}

android {
    namespace = "io.github.bucatinimickey.biblioteca"
    compileSdk = 35
    defaultConfig {
        applicationId = "io.github.bucatinimickey.biblioteca"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }
    // one fixed debug key, so each new build installs over the last (a key Android Studio would make anyway;
    // it signs nothing else)
    signingConfigs {
        getByName("debug") {
            storeFile = rootProject.file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }
    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("debug") }
    }
    sourceSets { getByName("main") { assets.srcDir(web) } }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

tasks.named("preBuild") { dependsOn(packWeb) }

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
}
