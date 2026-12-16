# Validation Packet: `zento-audit-and-core-fixes`

## 1. Audit Findings Fixed (`file:line`)

### Offline-First Sync & 1-Tap LAN Discovery
- **`apps/web/src/sync/syncService.ts:34,79`**: Replaced stale macOS-only error strings (`'Set the Mac server URL first.'` -> `'Set the host server URL first.'`; `'Timed out. Is the Mac server running on the same Wi-Fi?'` -> `'Timed out. Is the host server running on the same Wi-Fi?'`).
- **`apps/web/src/sync/lanDiscovery.ts:4-127`**: Added `discoverLanServerUrl()` probing `/api/health` with a `1200ms` per-request timeout in order: saved URL first, then `.100`–`.120`, then remaining `.2`–`.254` on `192.168.1.x` and `192.168.0.x` in batches of `30` (supporting custom ports from the saved URL or `port` option, `AbortSignal`, and immediate batch cancellation on first hit).
- **`apps/web/src/components/SyncPanel.tsx:48-60,88-112,193-207`**: Added 1-tap **Scan Wi-Fi Server** (`min-h-[44px]`), `tabular-nums` live scan progress (`checked/total`), automatic URL persistence via `saveServerUrl`, and `zento:android-back` abort handling while scanning.
- **`apps/web/src/components/AndroidNotesCard.tsx:5-12,27`**: Updated setup/firewall notes for Windows (`scripts/start-sync-server.ps1`) + Mac (`scripts/start-sync-server.sh`) and added `motion-reduce:transition-none`.

### 5-Tab Navigation, Android Back Unwinding, & <= 3 Hops
- **`apps/web/src/components/TabBar.tsx:11-57`**: Verified 5-tab bar (`Today`, `Inbox`, raised center `Home` at `h-14 w-14` / `56px`, `Horizons`, `Sync`), added `env(safe-area-inset-bottom)` clearance, `--profile-accent-text` active styling, and `motion-reduce:transition-none`.
- **`apps/web/src/App.tsx:79-112`**: Added cancelable `zento:android-back` `CustomEvent` + `Escape` key listener unwinding `envelopePayload` -> `composerOpen` (Home) -> non-home `activeTab` -> `'home'` before allowing exit.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt:14-35`**: Registered `OnBackPressedCallback` forwarding hardware back to `window.dispatchEvent(new CustomEvent('zento:android-back', { cancelable: true }))` and delegating to system back when not canceled.
- **`apps/web/src/App.tsx:25-39,159-174`**: Persisted `profile` (`localStorage` + Dexie `db.meta` `active_profile`) and `darkMode` (`localStorage` + `db.meta` `theme_mode`) offline.

### Dual-Profile Theme, Light/Dark Parity, & Tactile Hygiene
- **`apps/web/src/index.css:15-56`**: Added `--profile-accent-text` for Light (`#2D6A4F` / `#7C3AED`) and Dark (`#34D399` / `#A78BFA`) contrast parity, plus `html.dark[data-profile="work"]` Cold Majestic Black (`#090B10`) surface tokens.
- **`apps/web/src/components/AtmosphericBackdrop.tsx:29-68`**: Added `DARK_WORK` gradient (`#090B10` + `#7C3AED`), Light/Dark glow parity, and `motion-reduce:transition-none`.
- **`apps/web/src/components/AppHeader.tsx:20-55`**: Prevented `360px` mobile horizontal overflow (`hidden sm:inline` on `unsynced`), kept `min-h-[40px] min-w-[44px]` profile pills and `h-11 w-11` (`44px`) theme toggle, and added `motion-reduce:transition-none`.
- **`apps/web/src/components/EnvelopeSealOverlay.tsx:19-48`**: Fixed `prefersReduced` transition (`{ duration: 0.12 }` instead of 4-keyframe `times` array) and converted the dismissible overlay card into an accessible `<button>` (`min-h-[44px]`).
- **`apps/web/src/components/QuickAddForm.tsx:49`**: Added `min-w-[44px]` and `motion-reduce:transition-none` on bucket pills.
- **`apps/web/src/components/TaskList.tsx:13-90`**: Added `tabular-nums` due/overdue status formatting (`formatDueLabel`), `--profile-accent-text` check icon, and `min-h-[44px]` tap targets on toggle and `+1d` snooze buttons.
- **`apps/web/src/App.tsx:162,201,207,245-246`**: Added `navigator.vibrate?.(10)` haptics on profile switch, complete, and snooze, plus `tabular-nums` on mascot headline/subline.
- **`apps/web/index.html:7`**: Updated document title from `web` to `Zento`.
- **UTF-8 Mojibake Check**: Confirmed `.agents/rules/zento-workspace.md:15` already stores valid UTF-8 `300–350` (`0xE2 0x80 0x93`; Windows PowerShell CP437 display was the source of `300ΓÇô350`) and verified `0` mojibake hits across `.agents/rules/`, `.cursor/rules/`, and `apps/web/src/`.

### Bundle Splitting & Modularity
- **`apps/web/vite.config.ts:9-23`**: Added function-form `build.rollupOptions.output.manualChunks` (required by Vite 8 / Rolldown) splitting `framer-motion`, `dexie`, and `lucide-react` into separate chunks, eliminating the `> 500 kB` chunk warning.
- **Line Counts**: Every file in `apps/web/src/` remains `<= 302` lines (`App.tsx`: 302, `SyncPanel.tsx`: 252, `PandaMascot.tsx`: 166, `lanDiscovery.ts`: 127).

### Mascot & Android Glance Widget Contract
- **`apps/web/src/types/todo.ts:5-11` & `apps/web/src/mascot/mascotEngine.ts:45-120`**: Aligned `MascotMood` to canonical states: `celebratory`, `happy`, `idle`, `sad`, `scolding` (`snoozeCount >= 3`), and `angry` (missed deadline). Fixed `sad` mood Work `accentHex` contrast leak (`#090B10` -> `#6366F1` aura).
- **`apps/web/src/components/PandaMascot.tsx:16-148`**: Locked Personal outfit (`#2D6A4F` scarf + `#38BDF8` sky visor) and Work outfit (`#090B10` blazer + `#7C3AED`/`var(--panda-work-rim)` lapel & glasses) to profile palette across Light/Dark themes, added sad teardrop & `duration: 0` transition under `prefersReduced`.
- **`apps/web/src/native/useWidgetSync.ts:29-70` & `apps/web/src/App.tsx:120,134-139`**: Guarded `pushWidgetSnapshot` behind `loaded && widgetAdopted` so initial empty Dexie state or default `'personal'` never clobbers a widget-toggled profile in `SharedPreferences`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt:49,60,70-78`**: Normalized mood strings (`celebratory`, `happy`, `idle`, `sad`, `scolding`, `angry`, mapping any legacy aliases) with `"idle"` default.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ToggleProfileAction.kt:13`**: Updated to `ZentoGlanceWidget().updateAll(context)` on button tap (no horizontal swipe).
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt:51-96`**: Increased pill button height to `44.dp` (`>= 44dp` tap target) and added mood-aware highlight color (`#FB7185` for `angry`, `#FBBF24` for `scolding`).

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 24 files, 19ms) |
| TypeScript | `cd apps/web && npx tsc --noEmit` | Passed (exit `0`) |
| Production Build | `cd apps/web && npm run build` | Passed (`index.js 254.36 kB`, `framer-motion 149.78 kB`, `dexie 106.51 kB`, `lucide-react 8.37 kB`, `index.css 24.71 kB`; **0 `> 500 kB` warnings**) |
| Mojibake Scan | Python UTF-8 scan over `.agents/rules`, `.cursor/rules`, `apps/web/src` | Passed (`MOJIBAKE_HITS=0`) |
| Sync Server Syntax | `sync-server\.venv\Scripts\python.exe -m py_compile sync-server\app\*.py` | Passed (exit `0`) |
| Sync Server Smoke | Live `uvicorn` (`ZENTO_SYNC_TOKEN=smoke-secret`, temp SQLite DB): `GET /api/health` + unauth/auth `POST /api/sync` | Passed (`200 OK`, `journal_mode: wal`, `401` without key, `200` with key `applied: 1, total: 1`) |

---

## 3. Remaining Gaps Deferred to Next Loop
- **Missing Tabs (`Vault` & `Schedule`)**: Current 5-tab bar maps to `Today`, `Inbox`, `Home`, `Horizons`, `Sync`. Dedicated `Vault` (notes/archived wins/backups) and `Schedule` (calendar/time-blocked recurring items) surfaces are deferred to the next feature loop.
- **Task Editing, Deletion UI, & Recurrence Engine**: `softDeleteTodoItem` and `recurrence` fields exist in Dexie (`zentoDb.ts`) and SQLite (`sync-server/app/db.py`), but edit/delete buttons and automatic recurrence rollover on completion are not yet exposed in `TaskList.tsx`.
- **Android Glance Widget Interactive Actions**: The widget currently supports **Open App** and **Tap Pill to Switch Personal <-> Work**. Direct on-widget task check-off / quick-add actions, an inline visual panda drawable/vector per mood, and Work vs Personal widget preview polish remain for the widget follow-up loop.
- **Android APK Compilation on This Host**: `ANDROID_HOME` (`C:\Users\gck31\AppData\Local\Android\Sdk`) is present, but JDK 21 (`java`) is not yet on `PATH` on this Windows host, so `gradlew assembleDebug` has not been executed here yet.

---

## 4. Exact Commands to Run & Build First Android Debug APK

### Run Backend + Frontend Locally (Windows PowerShell)
```powershell
# Terminal 1: Start FastAPI + SQLite WAL sync server
.\scripts\start-sync-server.ps1

# Terminal 2: Start Vite dev server
cd apps\web
npm run dev
```

### Run via Docker Compose
```powershell
Copy-Item .env.example .env
docker compose up --build
```

### Build First Android Debug APK (`apps/web/android/`)
Ensure **JDK 21** (e.g., Eclipse Temurin 21 or Android Studio JBR) is installed and on `JAVA_HOME` / `PATH`, and `ANDROID_HOME` points to `C:\Users\gck31\AppData\Local\Android\Sdk`:
```powershell
# 1. Build web bundle & sync assets/plugins into Android project
cd d:\Projects\zento\apps\web
npm run build
npx cap sync android

# 2. Build debug APK via Gradle wrapper
cd d:\Projects\zento\apps\web\android
.\gradlew.bat assembleDebug

# Output APK:
# d:\Projects\zento\apps\web\android\app\build\outputs\apk\debug\app-debug.apk
```
*(Optional install over USB/ADB: `adb install -r d:\Projects\zento\apps\web\android\app\build\outputs\apk\debug\app-debug.apk`)*

---

## 5. Manual Test Checklist (Windows + Android)
1. **LAN Discovery (`Sync` tab):** Start `.\scripts\start-sync-server.ps1`, open Zento on Windows or Android over the same Wi-Fi, tap **Scan Wi-Fi Server**, verify it discovers and saves `http://<host-ip>:8765`, then tap **Sync Now**.
2. **Offline-First & Back Unwinding:** Toggle Airplane Mode, open **New task** on Home, press `Escape` (or Android hardware Back) -> composer closes; navigate to `Today`, press Back -> returns to `Home`; press Back on `Home` -> exits cleanly.
3. **Dual-Profile & Light/Dark Parity:** Switch `Personal` <-> `Work` and toggle Light <-> Dark; verify Bamboo Scarf + Sky Visor (`Personal`) and Velvet Blazer + Glasses (`Work`), haptics on Android, and high-contrast labels.
4. **Moods & Glance Widget Sync:** Snooze an open task 3x (`scolding`) and set/keep an overdue task (`angry`), then inspect the Zento home-screen widget and tap **Switch to Work / Personal** to verify instant pill toggle and app adoption on resume.
