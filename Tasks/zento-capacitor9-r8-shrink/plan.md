# Plan: `zento-capacitor9-r8-shrink`

## 1. Goal & Scope
Upgrade Zento's Android/Capacitor stack to **Capacitor 9.2.0**, **AGP 9.4.1**, **Gradle 9.8.2**, **Kotlin/Compose 2.5.0**, **Glance 1.2.0**, and **WorkManager 2.12.0**; eliminate all `flatDir` Gradle warnings; lock JDK 21; enable **R8 minification + resource shrinking** for release builds with explicit keep rules; preserve all Android 17 LAN sync guardrails (`targetSdkVersion = 36`, `CapacitorHttp`, cleartext LAN config); and align version `0.3.0` (`versionCode 3`, `versionName "0.3.0"`).

## 2. Files to Create / Modify
- `VERSION` — Bump `0.1.0` -> `0.3.0`.
- `apps/web/package.json` — Bump version `0.0.0` -> `0.3.0`; Capacitor packages upgraded to `9.2.0` (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`).
- `sync-server/app/main.py` — Bump FastAPI app `version="0.3.0"`.
- `apps/web/android/gradle/wrapper/gradle-wrapper.properties` — Upgrade distributionUrl to `gradle-9.8.2-all.zip`.
- `apps/web/android/gradle/gradle-daemon-jvm.properties` — Lock `toolchainVersion=21`.
- `apps/web/android/build.gradle` — Upgrade AGP to `9.4.1`, `google-services` to `4.5.0`, Kotlin/Compose compiler plugin to `2.5.0`.
- `apps/web/android/variables.gradle` — Update AndroidX/Cordova versions to Capacitor 9 defaults (`minSdkVersion = 26`, `compileSdkVersion = 37`) while keeping `targetSdkVersion = 36`.
- `apps/web/android/settings.gradle` — Remove legacy `:capacitor-cordova-android-plugins` project include.
- `apps/web/android/app/build.gradle` — Remove `flatDir` repository and `:capacitor-cordova-android-plugins` dependency, bump `versionCode 3` / `versionName "0.3.0"`, set `targetSdkVersion rootProject.ext.targetSdkVersion` (`36`), upgrade Glance to `1.2.0` & WorkManager to `2.12.0`, and enable `minifyEnabled true` + `shrinkResources true` with `proguard-android-optimize.txt`.
- `apps/web/android/app/proguard-rules.pro` — Add keep rules for `com.zento.app.widget.**`, `com.zento.app.MainActivity`, and `*Annotation*`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt` — Enable `enableEdgeToEdge()` for Capacitor 9 compatibility.

## 3. Guardrails & Edge Cases
- Preserve `targetSdkVersion = 36` in `variables.gradle` and `app/build.gradle` so Android 17 Local Network Access does not block cleartext LAN sync (`http://192.168.x.x:8765`).
- Preserve `plugins.CapacitorHttp.enabled = true`, `server.androidScheme: 'http'`, `server.cleartext: true`, `server.allowNavigation`, `ACCESS_WIFI_STATE`, and `network_security_config.xml`.
- Keep all R8 keep rules explicit so `WidgetBridgePlugin` `@PluginMethod` reflection, Glance widgets/actions, and `WorkManager` workers are preserved in release builds.
