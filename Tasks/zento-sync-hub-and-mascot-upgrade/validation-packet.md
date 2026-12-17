# Validation Packet: `zento-sync-hub-and-mascot-upgrade`

## 1. What Changed

### 3-Mode Sync Hub (`apps/web/src/`)
- **`apps/web/src/components/SyncPanel.tsx`**:
  - Replaced the single stacked form with a 3-mode segmented switcher (`Sync` | `Device & Widgets` | `Backups`) using `min-h-[44px]` tabs, `role="tablist"` / `role="tab"`, and `data-no-tab-swipe="true"`.
  - Wired `zento:android-back` via a single mount-time listener backed by effect-synced refs (`serverOpenRef`, `stepsOpenRef`, `scanCtrlRef`) so an active LAN scan aborts first, then any open `Server & Auth` or `Visual Steps` drawer closes before `App.tsx`'s `useBackUnwind` navigates back to `Home`.
- **`apps/web/src/components/sync/SyncModeView.tsx`** *(new)*:
  - Top status card with live **Pending Changes** (`tabular-nums`), **Last Synced**, connection status dot, and configured host/token badge.
  - Upfront full-width **Sync Now** (`min-h-[48px]`, `PondRippleOverlay` + haptic) and **Scan Wi-Fi Server** (`min-h-[44px]`).
  - Collapsible **Server & Auth** drawer (host server address, optional `ZENTO_SYNC_TOKEN` with show/hide toggle, **Save**, **Test Connection**), tucked closed by default when configured and auto-expanded if **Sync Now** is tapped with no server configured.
  - Compact **Visual Steps** drawer (`1. Run host script or Docker -> 2. Tap Scan Wi-Fi Server -> 3. Tap Sync Now`).
- **`apps/web/src/components/sync/DeviceWidgetsView.tsx`** *(new)*:
  - Hosts the opt-in **Dynamic Mood App Icon** switch (`role="switch"`, `min-h-[44px]`).
  - Replaces `AndroidNotesCard` with the **Widget & OriginOS 7 Setup** card (`v0.3.0` badge + numbered step badges for Streak Panda + Task Board widgets, *Allow high background activity* & *Auto-start*, and locking Zento in Recents) plus per-mode **Visual Steps**.
- **`apps/web/src/components/sync/BackupsView.tsx`** *(new)*:
  - Displays local item count telemetry (**Active Items**, **Snapshot Rows**, **Pending Sync**, all `tabular-nums`), **Export JSON Snapshot** & **Import JSON Backup** cards, a plain-English offline safety note (`updated_at` merge semantics), and per-mode **Visual Steps**.
- **`apps/web/src/components/sync/VisualStepsDrawer.tsx`** *(new)*:
  - Shared collapsible 3-step connected card guide reused across all three Sync Hub modes.
- **`apps/web/src/App.tsx`** & **`apps/web/src/components/AndroidNotesCard.tsx`** *(deleted)*:
  - Removed `<AndroidNotesCard />` from the `sync` tab in `App.tsx` and deleted the obsolete `AndroidNotesCard.tsx`.

### Duolingo-Inspired Expressive Panda Rig
- **`apps/web/src/components/PandaMascot.tsx`** (`320` lines):
  - Added unique-ID SVG `<radialGradient>` shading for the head, ears, and mood aura (`useId()`), rosy cheek blush ovals, glossy nose highlight, and dual-catchlight eyes.
  - Added periodic `scaleY` eye-blinking keyframes, ear wiggle on hover and tap/poke, spring squish-and-bounce on tap (`whileTap` + haptic), and mood-specific animated props (floating sparkles for `celebratory`/`happy`, animated teardrop for `sad`, tilted glasses + raised amber brow for `scolding`, pulsing amber aura for `angry`), all guarded by `useReducedMotion()`.
- **`apps/web/android/app/src/main/res/drawable/ic_panda_*.xml`** (`idle`, `happy`, `celebratory`, `sad`, `scolding`, `angry`):
  - Enriched all 6 widget drawables with lower-head shading, soft cheek blush ovals, dark pupils with dual white catchlights, glossy nose highlights, and mood-matched scarf/collar hints—with `0` red accents.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Source Line Caps & Mojibake | PowerShell line-count & UTF-8 mojibake scan across `apps/web/src/` + `ic_panda_*.xml` | Passed (every file in `apps/web/src/` `<= 320` lines; `0` mojibake matches; `0` red hex matches in `ic_panda_*.xml`) |
| Oxlint | `cd apps/web && npm run lint` | Passed (`Found 0 warnings and 0 errors`, 42 files, 116 rules) |
| TypeScript & Vite Build | `cd apps/web && npx tsc --noEmit && npm run build` | Passed (`index` `314.49 kB`, `framer-motion` `149.78 kB`, `dexie` `106.51 kB`, `lucide-react` `14.16 kB`, CSS `36.54 kB`; `0` `> 500 kB` warnings) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.075s`, Capacitor `9.2.0`) |
| Gradle Debug + R8 Release | `JAVA_HOME=C:\Users\gck31\.jdks\jbr-21.0.11` + `.\gradlew.bat assembleDebug assembleRelease --no-daemon --warning-mode all` | Passed (`BUILD SUCCESSFUL in 1m 8s`, 147 tasks, `flatDir` matches: `0`) |

### Built APK Sizes
- **`apps/web/android/app/build/outputs/apk/debug/app-debug.apk`**: `8,569,420` bytes (`8.17 MiB` / `8.57 MB`)
- **`apps/web/android/app/build/outputs/apk/release/app-release-unsigned.apk`**: `2,139,248` bytes (`2.04 MiB` / `2.14 MB`) — remains `~2 MB` (`+6,848` bytes vs previous `2,132,400` bytes).

---

## 3. Manual Test Checklist (Desktop & Android)
1. **3-Mode Sync Hub Navigation & Back Unwind:** Open the **Sync** tab on desktop/Android, switch across `Sync` | `Device & Widgets` | `Backups`, expand **Server & Auth** and **Visual Steps**, and press `Esc` (desktop) or Android Back (`<`) to confirm each open drawer closes before returning to **Home**.
2. **Sync Now & Wi-Fi Scan:** Tap **Sync Now** (verify `PondRipple` + haptic feedback) and **Scan Wi-Fi Server** against `scripts/start-sync-server.ps1` (or Docker Compose); verify **Pending Changes** resets to `0` and **Last Synced** updates.
3. **Backups Telemetry & Merge:** Open **Backups**, check **Active Items** / **Snapshot Rows** / **Pending Sync**, export a JSON snapshot, and verify the exported file count matches **Snapshot Rows**.
4. **In-App Expressive Panda:** On **Home**, poke and hover the Panda across moods (`happy`, `celebratory`, `sad`, `scolding`, `angry`, `idle`), verify blinking, ear wiggle, tap squish, and verify animations stop cleanly when OS/browser *Reduce Motion* is enabled.
5. **Android Streak Panda Widget:** Install `app-debug.apk` (`adb install -r apps/web/android/app/build/outputs/apk/debug/app-debug.apk`) and inspect the **Zento · Streak Panda** (`2x2`) widget across moods to verify cheek blush, eye catchlights, and scarf collar rendering.

---

## 4. Trade-offs / Open Questions
- **Single-layer `zento:android-back` vs `useBackUnwind` ordering:** `SyncPanel` registers its `zento:android-back` listener once on mount (`[]` deps) using effect-synced refs so toggling drawers never re-orders listeners behind `App.tsx`'s `useBackUnwind`. (Note: if `App.tsx` ever triggers a `useBackUnwind` re-registration while the user stays on the `Sync` tab—e.g. an auto-clearing undo toast—`SyncPanel`'s listener would still precede `useBackUnwind` only until the next `useBackUnwind` re-run; centralizing drawer unwind into `useBackUnwind` can be considered later if needed.)
- **Dynamic Version String:** `APP_VERSION = '0.3.0'` in `SyncPanel.tsx` matches `VERSION` and `apps/web/package.json` (`0.3.0`) directly without modifying `vite.config.ts` or `tsconfig.app.json`.
