# Validation Packet: `zento-windows-foundation`

## 1. Capacitor Version & Android Audit
- **Capacitor Version:** **Capacitor v8** (`@capacitor/core@8.7.1`, `@capacitor/cli@8.7.1`, `@capacitor/android@8.7.1` verified in `apps/web/package.json` and `apps/web/package-lock.json`). Not v9.
- **Android SDK & Cleartext Config:**
  - `apps/web/android/variables.gradle`: `minSdkVersion = 24`, `compileSdkVersion = 36`, `targetSdkVersion = 36`.
  - `apps/web/android/app/src/main/res/xml/network_security_config.xml`: `<base-config cleartextTrafficPermitted="true">` with system trust anchors.
  - `apps/web/android/app/src/main/AndroidManifest.xml`: `android:usesCleartextTraffic="true"`, `android:networkSecurityConfig="@xml/network_security_config"`, permissions `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`.
  - `apps/web/capacitor.config.ts`: Updated to enable `plugins.CapacitorHttp.enabled = true` and `server.allowNavigation` for `['192.168.*', '10.*', '172.16.*', '100.*', 'localhost']` alongside existing `androidScheme: 'http'` and `cleartext: true`.
  - **Android 17 (API 37) Readiness:** Since `targetSdkVersion` is currently `36`, `ACCESS_LOCAL_NETWORK` is not enforced at runtime yet. Upgrading `targetSdkVersion` to `37` in the future will require declaring `android.permission.ACCESS_LOCAL_NETWORK` and requesting it at runtime before LAN sync.

---

## 2. Exact Repo Inventory (Mac Session Baseline via `git ls-files`)
Every file carried over from the macOS session (`70fd48b feat: apk foundation`):

### Root, Rules & Scripts
- `.cursor/rules/zento-workspace.mdc`
- `.gitignore`
- `VERSION` (`0.1.0`)
- `scripts/android-env.sh`
- `scripts/start-sync-server.sh`

### Backend (`sync-server/`)
- `sync-server/.gitignore`
- `sync-server/requirements.txt` (`fastapi>=0.110`, `uvicorn[standard]>=0.29`)
- `sync-server/app/__init__.py`
- `sync-server/app/db.py` (SQLite WAL connection & `todos` schema)
- `sync-server/app/main.py` (FastAPI app, `GET /api/health`, `POST /api/sync`)
- `sync-server/app/sync.py` (LWW merge by `updated_at`, `fetch_since`)

### Frontend (`apps/web/`)
- `apps/web/.gitignore`, `apps/web/.oxlintrc.json`, `apps/web/README.md`
- `apps/web/capacitor.config.ts`, `apps/web/index.html`, `apps/web/vite.config.ts`
- `apps/web/package.json`, `apps/web/package-lock.json`
- `apps/web/tsconfig.json`, `apps/web/tsconfig.app.json`, `apps/web/tsconfig.node.json`
- `apps/web/public/favicon.svg`, `apps/web/public/icons.svg`
- `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, `apps/web/src/index.css`
- `apps/web/src/assets/hero.png`, `apps/web/src/assets/react.svg`, `apps/web/src/assets/vite.svg`
- `apps/web/src/types/todo.ts`
- `apps/web/src/db/zentoDb.ts` (Dexie `zento_offline_db`: `todos`, `meta`)
- `apps/web/src/mascot/mascotEngine.ts`
- `apps/web/src/native/useWidgetSync.ts`, `apps/web/src/native/widgetBridge.ts`
- `apps/web/src/sync/backup.ts`, `apps/web/src/sync/syncConfig.ts`, `apps/web/src/sync/syncMapper.ts`, `apps/web/src/sync/syncService.ts`
- `apps/web/src/components/AndroidNotesCard.tsx`, `AppHeader.tsx`, `AtmosphericBackdrop.tsx`, `EnvelopeSealOverlay.tsx`, `HomeSummary.tsx`, `PandaMascot.tsx`, `QuickAddForm.tsx`, `SyncPanel.tsx`, `TabBar.tsx`, `TaskList.tsx`

### Android Native (`apps/web/android/`)
- `apps/web/android/.gitignore`, `build.gradle`, `capacitor.settings.gradle`, `gradle.properties`, `gradlew`, `gradlew.bat`, `settings.gradle`, `variables.gradle`
- `apps/web/android/gradle/wrapper/gradle-wrapper.jar`, `gradle-wrapper.properties`
- `apps/web/android/app/.gitignore`, `build.gradle`, `capacitor.build.gradle`, `proguard-rules.pro`
- `apps/web/android/app/src/main/AndroidManifest.xml`
- `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt`
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ToggleProfileAction.kt`, `WidgetBridgePlugin.kt`, `WidgetStore.kt`, `ZentoGlanceWidget.kt`, `ZentoGlanceWidgetReceiver.kt`
- `apps/web/android/app/src/main/res/layout/activity_main.xml`
- `apps/web/android/app/src/main/res/values/ic_launcher_background.xml`, `strings.xml`, `styles.xml`
- `apps/web/android/app/src/main/res/xml/file_paths.xml`, `network_security_config.xml`, `zento_widget_info.xml`
- `apps/web/android/app/src/main/res/drawable*` & `mipmap*` icons/splashes
- `apps/web/android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java`
- `apps/web/android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java`

---

## 3. What Changed
- **Workspace Rules & Memory:**
  - Created `.agents/rules/zento-workspace.md` (mirrored from `.cursor/rules/zento-workspace.mdc`).
  - Created `.agents/rules/learned-mistakes.md` (seeded with Android 17 LAN sync, `CapacitorHttp`, `allowNavigation`, `ACCESS_LOCAL_NETWORK`, and LF line-ending guardrails).
- **Git & Docker Ignore / Line Endings:**
  - Updated `.gitignore` to ignore `android/app/build/`, `android/app/release/`, `apps/web/android/app/build/`, `apps/web/android/app/release/`, `.env`, `.env.*` (except `.env.example`), `data/*.db`, `*.db*`, `*.jks`, `*.keystore`, `.venv/`, `__pycache__/`, `*.pyc`.
  - Created `.gitattributes` enforcing `eol=lf` for text files and marking binary assets (`*.png`, `*.jar`, `*.jks`, `*.keystore`, `*.db*`, etc.) as `binary`.
  - Added `apps/web/.dockerignore` and `sync-server/.dockerignore`.
- **Android / Capacitor Config:**
  - Updated `apps/web/capacitor.config.ts`: added `plugins.CapacitorHttp.enabled = true` and `server.allowNavigation: ['192.168.*', '10.*', '172.16.*', '100.*', 'localhost']`.
- **Backend (`sync-server/`) & Cross-OS Launch:**
  - Updated `sync-server/app/main.py`: added optional `ZENTO_SYNC_TOKEN` guard (`X-Zento-Sync-Key` header checked via `hmac.compare_digest` on `POST /api/sync`), replaced `@app.on_event("startup")` with `lifespan`, added `auth_required` to `GET /api/health`, and restricted CORS to local LAN/localhost/`.local`/`capacitor://localhost` origins via `LAN_ORIGIN_REGEX` (plus optional `ZENTO_CORS_ORIGINS`).
  - Created `sync-server/Dockerfile`, `apps/web/Dockerfile`, `docker-compose.yml`, and `.env.example` (customizable `FRONTEND_PORT=5173`, `BACKEND_PORT=8765`, `ZENTO_SYNC_TOKEN`).
  - Created `scripts/start-sync-server.ps1` (Windows native `uvicorn` launcher reading `.env`/`BACKEND_PORT`) and updated `scripts/start-sync-server.sh` to honor `BACKEND_PORT`.
  - Created root `README.md`.
- **Frontend Sync Key Support:**
  - Updated `apps/web/src/sync/syncConfig.ts`, `apps/web/src/sync/syncService.ts`, and `apps/web/src/components/SyncPanel.tsx` to store an optional `sync_server_token` in Dexie `db.meta` and send `X-Zento-Sync-Key` on `POST /api/sync` when set.

---

## 4. Verification Results
- **Frontend (`apps/web/`):**
  - `npm ci`: Passed (`added 140 packages`, `0 vulnerabilities`).
  - `npm run lint` (`oxlint`): Passed (`Found 0 warnings and 0 errors. Finished in 60ms on 23 files with 116 rules`).
  - `npx tsc --noEmit`: Passed (exit code `0`).
  - `npm run build` (`tsc -b && vite build`): Passed (`dist/assets/index-YduDOhfK.css 22.78 kB`, `dist/assets/index-CyGUGok2.js 513.31 kB`, built in `378ms`).
- **Backend (Native `uvicorn` on `0.0.0.0:8765`):**
  - `GET http://127.0.0.1:8765/api/health`: `200 OK` (`{"status":"ok","journal_mode":"wal","todos":0,"auth_required":true,...}`).
  - `OPTIONS http://127.0.0.1:8765/api/sync` (`Origin: http://192.168.1.50:5173`): `Access-Control-Allow-Origin: http://192.168.1.50:5173`.
  - `POST http://127.0.0.1:8765/api/sync` without `X-Zento-Sync-Key` (with `ZENTO_SYNC_TOKEN` set): `401`.
  - `POST http://127.0.0.1:8765/api/sync` with matching `X-Zento-Sync-Key`: `200 OK` (`applied: 1`, `total: 1`).
- **Docker Compose:**
  - `docker compose up -d --build`: Built `zento-sync-server` and `zento-web`, `zento-sync-server-1` reached `Healthy`, `GET http://127.0.0.1:8765/api/health` returned `200 OK` (`{"status":"ok","journal_mode":"wal","todos":0,"auth_required":false,...}`), `GET http://127.0.0.1:5173` returned `200 OK`.
  - `docker compose build` (post `.dockerignore` verification): Passed cleanly with `1.91kB` web context.

---

## 5. Manual Test Checklist
1. **Native Windows Backend:** Run `.\scripts\start-sync-server.ps1` and open `http://localhost:8765/api/health` in a browser; verify `200 OK` and `journal_mode: "wal"`.
2. **Docker Compose Custom Ports:** Copy `.env.example` to `.env`, set `FRONTEND_PORT=5174` and `BACKEND_PORT=8766`, run `docker compose up --build`, and verify both ports respond.
3. **Token Auth Round-Trip:** Set `ZENTO_SYNC_TOKEN=mysecret`, restart `sync-server`, open the Sync tab in the web app, test without the key (expect `401` on Sync Now), then enter `mysecret` in Sync key and verify `Sync Now` succeeds.
4. **Android Capacitor Sync:** Run `npx cap sync android` inside `apps/web/`, install on your Android device over the same Wi-Fi, enter your host LAN IP (`http://192.168.x.x:8765`), and confirm bidirectional sync without cleartext/CORS errors.

---

## 6. Trade-offs / Open Questions
- **Bundle chunk warning:** Vite reported `dist/assets/index-*.js` is `513.31 kB` (over Vite's default `500 kB` chunk warning threshold, mainly Framer Motion + Dexie + Lucide). Left unsplit to avoid touching app routing/chunking prematurely.
- **Line endings on existing Mac checkout:** Adding `.gitattributes` enforces LF on future checkouts/commits; if Windows Git previously checked out files with CRLF, run `git add --renormalize .` when committing if Git flags line-ending diffs.
- **Android Gradle build:** Not executed on this Windows run (JDK 21 / Android SDK toolchain verification on Windows was out of scope of the web/backend acceptance criteria and remains for Android Studio / `npx cap sync android`).
