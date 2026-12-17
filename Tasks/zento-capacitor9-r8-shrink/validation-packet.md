# Validation Packet: `zento-capacitor9-r8-shrink`

## 1. What Changed

### Capacitor 9 & Android Toolchain Upgrade
- **`apps/web/package.json`**: Upgraded `@capacitor/core`, `@capacitor/android`, and `@capacitor/cli` from `8.7.1` to `9.2.0` (`npm audit --omit=dev` -> `0 vulnerabilities`).
- **`apps/web/android/gradle/wrapper/gradle-wrapper.properties`**: Upgraded Gradle wrapper from `8.14.3` to `9.8.2` (`gradle-9.8.2-all.zip`).
- **`apps/web/android/gradle/gradle-daemon-jvm.properties`**: Created with `toolchainVersion=21` to lock JDK 21 for Gradle builds.
- **`apps/web/android/build.gradle`**: Upgraded Android Gradle Plugin (AGP) to `9.4.1`, `google-services` to `4.5.0`, and Kotlin/Compose compiler plugins to `2.5.0`.
- **`apps/web/android/variables.gradle`**: Updated Capacitor 9 defaults (`minSdkVersion = 26`, `compileSdkVersion = 37`, AndroidX dependencies, `cordovaAndroidVersion = '15.1.0'`) while preserving `targetSdkVersion = 36` for Android 17 cleartext LAN sync compatibility.
- **`apps/web/android/settings.gradle`**: Removed legacy `:capacitor-cordova-android-plugins` include (Capacitor 9 omits Cordova subprojects automatically when no Cordova plugins exist).
- **`apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt`**: Added `enableEdgeToEdge()` (`androidx.activity.enableEdgeToEdge`) for Capacitor 9 edge-to-edge compliance.

### R8 Shrinking, `flatDir` Removal & Android 17 Guardrails
- **`apps/web/android/app/build.gradle`**:
  - Removed `org.jetbrains.kotlin.android` (using AGP 9 built-in Kotlin + `org.jetbrains.kotlin.plugin.compose`), removed `flatDir` repository block, and removed `implementation project(':capacitor-cordova-android-plugins')`.
  - Upgraded Jetpack Glance (`androidx.glance:glance-appwidget:1.2.0`) and WorkManager (`androidx.work:work-runtime-ktx:2.12.0`).
  - Enabled `minifyEnabled true` and `shrinkResources true` in `buildTypes.release` using `proguard-android-optimize.txt` + `proguard-rules.pro`.
- **`apps/web/android/app/proguard-rules.pro`**: Added keep rules for `-keepattributes *Annotation*`, `com.zento.app.MainActivity`, and `com.zento.app.widget.**` (preserving `WidgetBridgePlugin` `@PluginMethod`s, both Glance widgets, `ActionCallback`s, `ZentoWidgetRefreshWorker`, and `WidgetStore`).
- **Preserved LAN Sync Guardrails:** Kept `targetSdkVersion = 36` in `variables.gradle`, `CapacitorHttp.enabled = true`, `androidScheme: 'http'`, `cleartext: true`, `allowNavigation` in `capacitor.config.ts`, `ACCESS_WIFI_STATE` in `AndroidManifest.xml`, and `network_security_config.xml`.

### Version Alignment (`0.3.0`)
- Updated `VERSION` (`0.3.0`), `apps/web/package.json` (`"version": "0.3.0"`), `apps/web/android/app/build.gradle` (`versionCode 3`, `versionName "0.3.0"`), and `sync-server/app/main.py` (`version="0.3.0"`).

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| npm Audit (Prod) | `cd apps/web && npm audit --omit=dev` | Passed (`found 0 vulnerabilities`) |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 39 files) |
| TypeScript & Vite Build | `cd apps/web && npx tsc --noEmit && npm run build` | Passed (`index` 299.50 kB, `framer-motion` 149.78 kB, `dexie` 106.51 kB, `lucide-react` 12.08 kB, CSS 34.38 kB; **0 `> 500 kB` warnings**) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.5s`, Capacitor `9.2.0`) |
| Gradle Debug + R8 Release | `JAVA_HOME=C:\Users\gck31\.jdks\jbr-21.0.11` + `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | Passed (`BUILD SUCCESSFUL in 7m 29s`, 147 tasks, **`flatDir` warnings: 0**) |
| R8 Keep Verification | Inspected `apps/web/android/app/build/outputs/mapping/release/mapping.txt` & `configuration.txt` | Confirmed `MainActivity`, `WidgetBridgePlugin`, `ToggleProfileAction`, `CompleteTaskAction`, `SnoozeTaskAction`, and widget classes preserved un-obfuscated |
| Sync Server Syntax | `python -m py_compile sync-server/app/main.py` | Passed (exit `0`) |

### Built APK Sizes
- **`app-debug.apk`**: `8,559,611` bytes (`8,359.0 KiB` / `8.16 MiB` / `8.56 MB`)
- **`app-release-unsigned.apk`**: `2,132,400` bytes (`2,082.4 KiB` / `2.03 MiB` / `2.13 MB`) — **~75% reduction** via R8 code + resource shrinking

---

## 3. Manual Test Checklist (Android)
1. **Install Debug (or signed Release) APK:**
   ```powershell
   adb install -r d:\Projects\zento\apps\web\android\app\build\outputs\apk\debug\app-debug.apk
   ```
   *(To sign the R8 release APK for device install, configure `signingConfigs.release` or sign `app-release-unsigned.apk` with `apksigner` using a local keystore.)*
2. **Verify R8 Reflection Paths:** On a signed release build, confirm `Sync` tab -> **Dynamic Mood App Icon** and `WidgetBridge` snapshot syncing work without `ClassNotFoundException` or stripped `@PluginMethod`s.
3. **Verify Dual Glance Widgets & Actions:** Place **Zento · Streak Panda** (`2x2`) and **Zento · Task Board** (`4x2`) and confirm `Switch Work / Personal`, `✓`, and `+1d` update both widgets in-place and replay into Dexie on reopen.
4. **Verify LAN Sync (`targetSdk 36`):** Run `scripts/start-sync-server.ps1` and tap **Scan Wi-Fi Server** + **Sync Now** from the Android app to confirm cleartext `http://` LAN sync succeeds cleanly on Capacitor 9.
