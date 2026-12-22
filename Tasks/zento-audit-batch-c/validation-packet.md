# Validation Packet — `zento-audit-batch-c`

## What Changed (`C1`–`C6` + Permanent UX Ideology Rules)

### C1 — WCAG 2.2 AA Contrast (Web Light Mode & Android Glance)
- `apps/web/src/components/AppHeader.tsx:35` — `text-amber-600` -> `text-amber-700` on streak badge.
- `apps/web/src/components/EveningWrapUpSheet.tsx:82,106,113` — `text-amber-600` -> `text-amber-700`, `text-emerald-600` -> `text-emerald-700`.
- `apps/web/src/components/HomeSummary.tsx:127` — `text-emerald-600` -> `text-emerald-700` on `"Wrapped for today ✓"` pill.
- `apps/web/src/components/ScheduleView.tsx:131` — `text-rose-500` -> `text-rose-600` on Overdue group heading.
- `apps/web/src/components/TaskComposerSheet.tsx:170,179` — `placeholder:opacity-55` -> `placeholder:opacity-65`.
- `apps/web/src/components/SwipeTaskRow.tsx:125,152` — `Circle` and completed title upgraded from `opacity-55`/`opacity-60` -> `opacity-65`.
- `apps/web/src/components/TodayFolderView.tsx:171,174,195,200` — upgraded `opacity-45`/`opacity-50`/`opacity-55` on queue label, count, dot, and latest-completed preview -> `opacity-65`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt:49,57,64,110,202` — added `accentText` to `BoardPalette` (`PERSONAL_BOARD.accentText = Color(0xFF34D399)`, `WORK_BOARD.accentText = Color(0xFFA78BFA)` while keeping `WORK_BOARD.accent = Color(0xFF7C3AED)` for filled button); switched subtitle and empty CTA text to `p.accentText`.
- `apps/web/android/app/src/main/res/drawable/bg_widget_mood_happy.xml:5-7` — deepened stops to `#14532D` -> `#0F766E` -> `#0369A1`.
- `apps/web/android/app/src/main/res/drawable/bg_widget_mood_celebratory.xml:5-7` — deepened stops to `#047857` -> `#0F766E` -> `#0369A1`.

### C2 — `360px` Layout Compaction & Min-Resized Widgets
- `apps/web/src/components/AppHeader.tsx:29-30,40` — tightened mobile gap (`gap-1 sm:gap-2`) and hid `dirtyCount` pill below `380px` (`hidden ... min-[380px]:inline-flex`) so header content stays comfortably inside `320px` at `360px`.
- `apps/web/src/components/SyncPanel.tsx:36` — shortened `"Device & Widgets"` -> `"Device"`.
- `apps/web/src/components/VaultView.tsx:47` — shortened `"Ideas / Scratchpad"` -> `"Ideas"`.
- `apps/web/src/components/TaskEditSheet.tsx:26-32,293` — added `WINDOW_CHIP_LABEL` (`Morning` / `Midday` / `Evening` / `Night`) so `"Afternoon"` never clips in the 4-col grid at `360px` or `fontScale > 1.0`.
- `apps/web/android/app/src/main/res/xml/zento_widget_info.xml:7` — raised `android:minResizeWidth` from `180dp` to `220dp`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoStreakWidget.kt:22,81-121` — removed unused `Box` import; replaced overlapping `Box` + fixed `108.dp` panda with vertical `Column` (`Image` using `GlanceModifier.fillMaxWidth().defaultWeight()`) and set `maxLines = 2` on `compactMoodLine`.

### C3 & C4 — Shared `nowMs`, Shatter Overdraw, Toggle Track, Scroll Hint & Mascot Slug Sync
- `apps/web/src/App.tsx:241,305` — passed shared `nowMs` clock down to `HomeSummary` and `ScheduleView`.
- `apps/web/src/components/HomeSummary.tsx:2,20,69,73,77` — removed duplicate `30_000ms` `setInterval`; accepts `nowMs` prop.
- `apps/web/src/components/ScheduleView.tsx:2,16,65,74` — removed duplicate `30_000ms` `setInterval`; accepts `nowMs` prop.
- `apps/web/src/components/TaskList.tsx:2,13,29-32,47` — removed duplicate `30_000ms` fallback `setInterval`; requires `nowMs: number`.
- `apps/web/src/components/GlassShatterOverlay.tsx:24-37,46-58` — reduced full-viewport shards from 8 to 6 and skips shatter when `navigator.deviceMemory <= 4`.
- `apps/web/src/components/sync/DeviceWidgetsView.tsx:86-88` — added `bg-current/15` on unchecked `dynamicAppIcon` toggle track.
- `apps/web/src/components/TodayFolderView.tsx:95-138` — wrapped `overflow-x-auto` folder tablist with `pointer-events-none` right-edge fade hint (`bg-gradient-to-l from-[var(--surface-bg)] to-transparent`) and `pr-8`.
- `apps/web/src/components/PandaMascot.tsx:111-118,123,167,169` — normalized `displaySlug = prefersReduced ? resolvedAsset.slug.replace(/-anim$/, '') : resolvedAsset.slug` once for `imgSrc`, `aria-label`, `key`, and `alt`.

### C5 & C6 — Dead Assets, Dead Attributes & Haptic Polish
- Deleted unused Vite template files: `apps/web/src/assets/hero.png`, `apps/web/src/assets/react.svg`, `apps/web/src/assets/vite.svg`, `apps/web/public/icons.svg` (and removed empty `apps/web/src/assets/`).
- Removed all `data-no-tab-swipe="true"` attributes from: `SwipeTaskRow.tsx:83`, `SyncPanel.tsx:224`, `TodayFolderView.tsx:96`, `sync/BackupsView.tsx:83`, `sync/DeviceWidgetsView.tsx:62`, `sync/SyncModeView.tsx:70`, `sync/VisualStepsDrawer.tsx:25`.
- `apps/web/src/components/SwipeTaskRow.tsx:71` — softened snooze-reveal swipe haptic from `10ms` -> `6ms` (kept `10ms` commit haptic on preset tap in `App.tsx`).

### Permanent Rules & Tests
- Created byte-identical `.agents/rules/zento-ux-ideology.md` and `.cursor/rules/zento-ux-ideology.mdc` (`SHA-256: 3C709AD48B2DDDCC001F9C6141E33843D17EBB0981D7E66BDE804D44F5D41595`).
- Added regression suite `apps/web/tests/batch-c.test.ts` (5 new tests covering `C1`–`C6`, `<= 350` lines/file, and rule byte-identity).

## Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| Unit & regression tests | `npm test` | **PASS** (`29/29`, `0` fail, `453ms`) |
| Lint | `npm run lint` (`oxlint`) | **PASS** (`0` warnings, `0` errors on `59` files) |
| Type-check | `npx tsc --noEmit` | **PASS** (`0` errors) |
| Production web build | `npm run build` | **PASS** (`2.87s`, largest chunk `index-Cy8NaHDO.js` `331.67 kB` `< 500 kB`) |
| Capacitor sync | `npx cap sync android` | **PASS** (`0.254s`) |
| Android build | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** (`BUILD SUCCESSFUL in 1m 34s`, `0` errors, `0` `flatDir` warnings) |
| UTF-8 mojibake scan | Python UTF-8 scan across web `src`, `kotlin`, `res/drawable`, `res/xml` | **PASS** (`0` hits) |
| File length ceiling | Max lines in `apps/web/src/` | **PASS** (`348` lines max — `apps/web/src/App.tsx`) |
| Rule byte-identity | `Get-FileHash -Algorithm SHA256` | **PASS** (`3C709AD48B2DDDCC001F9C6141E33843D17EBB0981D7E66BDE804D44F5D41595`) |

### Built APK Outputs
- Debug: `apps/web/android/app/build/outputs/apk/debug/app-debug.apk` — `11,510,119` bytes (`10.98 MB`)
- Release (unsigned, R8 minified & shrunk): `apps/web/android/app/build/outputs/apk/release/app-release-unsigned.apk` — `5,361,385` bytes (`5.11 MB`)

## Manual Test Checklist
1. **360px Light & Dark Parity:** At `360px` width in Light mode, verify `AppHeader` shows no crowding (unsynced pill hidden below `380px`), `SyncPanel` shows `"Device"`, `VaultView` shows `"Ideas"`, `TaskEditSheet` shows `"Midday"` without clipping, and `TodayFolderView` displays a subtle right-edge fade hint when multiple categories overflow.
2. **Contrast & Affordances:** Check streak badge (`AppHeader`, `EveningWrapUpSheet`), `"Wrapped for today ✓"` (`HomeSummary`), `Overdue` heading (`ScheduleView`), unchecked `Dynamic Mood App Icon` toggle track (`Device`), and subtle `6ms` haptic when swiping left to reveal snooze presets.
3. **Reduced Motion Mid-Session:** Flip OS reduced motion on while `PandaMascot` shows an animated pose and verify both the rendered `<img>` and its `aria-label`/`alt` drop `-anim` together.
4. **Low-Memory / Theme Shatter:** Toggle Light/Dark theme and verify the 6-shard glass shatter animates smoothly (and skips cleanly if `prefers-reduced-motion` is enabled or `deviceMemory <= 4`).
5. **Android Widgets:** Resize Task Board widget to minimum width (`220dp`) and verify Work Board purple subtitle/empty CTA text (`#A78BFA`) reads sharply. Resize Streak Panda widget to minimum height (`110dp`) and verify zero overlap between streak/mood text (up to 2 lines) and the Panda below, with readable white text on `happy` and `celebratory` gradients.
6. **Offline Smoke:** Toggle Airplane Mode and confirm create, complete/undo, snooze, and profile switch remain instant.

## Trade-offs / Open Questions
- `apps/web/android/app/src/main/res/xml/zento_widget_info.xml` still uses CRLF locally (git emits a benign CRLF→LF notice on diff). Kept untouched outside the `minResizeWidth` line to keep the diff minimal.
- Release APK is unsigned (`app-release-unsigned.apk`) because signing credentials are not stored in the workspace.
- Glance `TextStyle` 1.2.0 still omits `fontFeatureSettings = "tnum"` (platform limitation noted in `audit-report.md` C6).
