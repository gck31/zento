# Validation Packet: `zento-audit-batch-a`

Resolves all 8 Batch A defects (`A1`–`A8`) from `Tasks/zento-ui-ux-audit/audit-report.md` without altering existing `<= 3`-hop workflows, Dexie/SQLite LAN sync, or Glance widget behavior.

## What Changed (`A1`–`A8` with exact `file:line` references)

### A1 `[P0]` — Priority-Aware LIFO Back-Stack
- **`apps/web/src/hooks/backStack.ts:1-103` (new):** Implements `createBackStack()`, `BACK_PRIORITY` (`TAB_UNWIND: 10`, `INLINE_SUBMODE: 15`, `TOAST: 20`, `SHEET: 30`), `registerBackHandler()`, and single module-level `zento:android-back` + `keydown` (`Escape`) listeners. Entries are sorted by `priority DESC, seq DESC`, popped before invoking `onBack()` (re-inserted if returning `false`), and `event.preventDefault()` is called only when handled.
- **`apps/web/src/hooks/useBackUnwind.ts:1-31`:** Replaced ad-hoc FIFO listener hook with `useBackHandler({ id, priority, active, onBack })`, keeping `onBack` fresh via ref inside `useEffect` so re-renders never reorder the stack.
- **`apps/web/src/App.tsx:87-104`:** Registered `undo-toast` (`priority: 20`) and `tab:${activeTab}` (`priority: 10`).
- **`apps/web/src/components/TaskComposerSheet.tsx:78-84`:** Registered `sheet:composer` (`priority: 30`); removed raw `Escape` & `zento:android-back` listeners.
- **`apps/web/src/components/TaskEditSheet.tsx:64-70`:** Registered `sheet:edit:${task.id}` (`priority: 30`); removed raw `zento:android-back` listener.
- **`apps/web/src/components/EveningWrapUpSheet.tsx:44-50`:** Registered `sheet:wrapup` (`priority: 30`); removed raw `zento:android-back` listener.
- **`apps/web/src/components/SyncPanel.tsx:76-112`:** Registered `sync:${syncBackStage}` (`priority: 15`, sub-stage `id` re-arming cleanly) unwinding `scan` → `serverOpen` → `stepsOpen` → `mode !== 'sync'`.

### A2 `[P1]` — Android IME `adjustResize` & Rotation-Safe `TabBar` Hiding
- **`apps/web/android/app/src/main/AndroidManifest.xml:19`:** Added `android:windowSoftInputMode="adjustResize"` on `.MainActivity`.
- **`apps/web/src/hooks/useKeyboardOpen.ts:1-54` (new):** Tracks `window.visualViewport` with `baseWRef`/`baseHRef`; resets baseline whenever `Math.abs(window.innerWidth - baseW) > 50` (rotation-safe) and returns `true` when `vv.height < baseH - 120`, with debounced `focusin`/`focusout` re-evaluation.
- **`apps/web/src/components/TabBar.tsx:20-21`:** Returns `null` when `keyboardOpen` is `true` so the floating bar never covers focused inputs or captures tab focus.

### A3 `[P1]` — Zero Dark-Mode FOUC, `theme-color`, `viewport-fit=cover` & `values-night`
- **`apps/web/index.html:6-20`:** Set `viewport-fit=cover`, added `<meta name="theme-color" content="#090B10" />`, and added synchronous pre-paint `<script>` applying `html.dark`, `meta[name="theme-color"]`, and `data-profile` from `localStorage` (`zento_theme` default `'dark'`, `zento_profile` default `'personal'`).
- **`apps/web/src/App.tsx:71-72`:** Dynamically updates `meta[name="theme-color"]` (`#090B10` dark / `#F6F7F9` light) on theme toggle.
- **`apps/web/android/app/src/main/res/values-night/styles.xml:1-29` (new):** Defines dark window/status/nav backgrounds (`#090B10`) while preserving `AppTheme.NoActionBarLaunch` (`Theme.SplashScreen`).

### A4 `[P1]` — Safe-Area Insets & Sticky Header Stacking Isolation
- **`apps/web/src/components/AppHeader.tsx:29`:** Added `pt-[max(0.625rem,env(safe-area-inset-top))]` and raised `z-20` → `z-30`.
- **`apps/web/src/App.tsx:200`:** Changed root shell padding to `pb-[calc(7.5rem+env(safe-area-inset-bottom))]`.
- **`apps/web/src/components/UndoToast.tsx:14`:** Changed `bottom-24` → `bottom-[calc(6.5rem+env(safe-area-inset-bottom))]`.
- **`apps/web/src/components/TodayFolderView.tsx:216`:** Added `isolate` on `<section>` so folder tabs never paint over sticky `AppHeader`.
- **`apps/web/src/components/TaskComposerSheet.tsx:147`, `TaskEditSheet.tsx:138`, `EveningWrapUpSheet.tsx:82`:** Changed `pb-6` → `pb-[max(1.5rem,env(safe-area-inset-bottom))]`.

### A5 `[P1]` — Native Android `FileProvider` Backup Export
- **`apps/web/android/app/src/main/res/xml/file_paths.xml:5`:** Added `<cache-path name="zento_backups" path="." />`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt:135-178`:** Added `@PluginMethod fun exportBackupJson(call: PluginCall)` wrapped in `try/catch (t: Throwable)`; sanitizes filename, writes UTF-8 JSON to `cacheDir`, gets a `FileProvider` URI, attaches `ClipData` + `FLAG_GRANT_READ_URI_PERMISSION`, and opens `Intent.createChooser(Intent(Intent.ACTION_SEND), "Export Zento Backup")`.
- **`apps/web/src/native/widgetBridge.ts:43,114-117`:** Added typed `exportBackupJson(filename, json)` bridge wrapper.
- **`apps/web/src/sync/backup.ts:3,13-30`:** Calls native `exportBackupJson` when `isNativeAndroid()` is `true`; keeps `<a download>` on web with `window.setTimeout(() => URL.revokeObjectURL(url), 1000)`.

### A6 `[P2]` — Global Reduced Motion
- **`apps/web/src/main.tsx:3,9-11`:** Wrapped `<App />` in `<MotionConfig reducedMotion="user">`.
- **`apps/web/src/index.css:125-134`:** Added global `@media (prefers-reduced-motion: reduce)` catch-all suppressing CSS animations, transitions, and smooth scrolling.

### A7 `[P2]` — `MainActivity.kt` Lifecycle Guard & Single `Escape` Dispatch
- **`apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt:31`:** Added `if (isFinishing || isDestroyed) return@evaluateJavascript` before invoking `onBackPressedDispatcher`.
- **`apps/web/src/components/TaskComposerSheet.tsx`:** Removed duplicate `window.addEventListener('keydown', ...)` so `Escape` fires once via `backStack.ts`.

### A8 `[P3]` — Shell Stacking Isolation & Transient Toast Back Handling
- **`apps/web/src/App.tsx:200`:** Added `relative isolate` to root shell wrapper paired with `AtmosphericBackdrop`'s `-z-10`.
- **`apps/web/src/App.tsx:87-104`:** Removed `envelopePayload` from the back-stack (tap-to-dismiss only).

### Tests Added
- **`apps/web/tests/back-stack.test.ts` (new):** Covers priority order (`sheet` → `toast` → `tab-unwind`), equal-priority LIFO + pop-before-invoke re-entrancy protection, fall-through on `false`, zero duplicate raw `zento:android-back` / `keydown` listeners, and static guards for `MainActivity.kt`, `AndroidManifest.xml`, `file_paths.xml`, and `WidgetBridgePlugin.kt`.

## Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| Unit tests | `npm test` | **PASS** — `19 / 19` passed (`1.06s`), including new `back-stack.test.ts` and existing `streak-and-widget.test.ts` |
| Lint | `npm run lint` (`oxlint`) | **PASS** — `0` warnings, `0` errors (`52` files, `116` rules) |
| Typecheck | `npx tsc --noEmit` | **PASS** — `0` errors |
| Production build | `npm run build` | **PASS** — `0` errors; largest chunk `index-45R-Xqm3.js` is `330.67 kB` (`< 500 kB`) |
| Capacitor sync | `npx cap sync android` | **PASS** — `0.177s` |
| Android build | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** — `BUILD SUCCESSFUL in 1m 45s` (`147` tasks, `0` errors, `0` `flatDir` warnings) |
| UTF-8 mojibake scan | Python UTF-8 scan across all 23 touched/new files | **PASS** — `MOJIBAKE_HITS=0` |
| Line-count ceiling | Max lines in `apps/web/src/` | **PASS** — all files `<= 350` (`TaskEditSheet.tsx` 346, `TodayFolderView.tsx` 344, `App.tsx` 340, `TaskComposerSheet.tsx` 329, `zentoDb.ts` 318) |

## Manual Test Checklist

1. **Back-Stack & `Escape` (Desktop + Android):** Go to `Today`, open **+ New** (`TaskComposerSheet`) or tap a task (`TaskEditSheet`), press Android Back or `Escape` once — confirm only the sheet closes and you remain on `Today`; press Back again to return to `Home`. Repeat on `Sync` → `Device` → open *How to use* drawer → Back closes drawer, Back returns to `Sync` mode, Back returns to `Home`.
2. **IME & Keyboard Clearance (Android):** Tap the Quick Capture input on `Today` — confirm `TabBar` hides cleanly while the soft keyboard is up, then reappears when dismissed. Rotate device to landscape and back to portrait with keyboard open/closed and verify `TabBar` does not stay stuck hidden.
3. **Cold Launch Theme & Safe Areas (Android):** Force-close and relaunch Zento in Dark mode (verify no white flash) and in Light mode (verify `#F6F7F9` status/theme color). With 3-button Android nav enabled, scroll `Today` to the bottom and trigger a task delete — confirm the last row, `UndoToast`, and sheet bottom CTAs clear the nav bar, and folder tabs slide *under* `AppHeader`.
4. **Native Backup Export (Android + Desktop):** On Android, open `Sync` → `Backups` → **Export JSON** — confirm the Android share/save sheet opens with `zento-backup-YYYY-MM-DD.json` containing valid UTF-8 JSON. On desktop, confirm the file downloads cleanly.
5. **Reduced Motion (Desktop/Android):** Enable OS *Reduce Motion*, reload Zento, switch tabs/theme, and open sheets — confirm animations snap instantaneously.

## Trade-offs / Open Questions
- **Batch A vs. Batch B scope:** Bottom sheet safe-area padding (`pb-[max(1.5rem,env(safe-area-inset-bottom))]`) and `useBackHandler` are applied directly to all 3 sheets here; Batch B (`B1`) will unify them into a shared `<BottomSheet>` primitive with `useDragControls`, sticky footer CTAs, and focus trapping.
- **`TabBar` hide mode:** Implemented as conditional `return null` when `keyboardOpen` is `true` so hidden nav buttons cannot trap keyboard focus or reserve touch area.
- **Line-count headroom:** `TaskEditSheet.tsx` (`346` lines) and `TodayFolderView.tsx` (`344` lines) are just under the `350`-line cap; Batch B extractions (`<BottomSheet>` and `<SwipeTaskRow>`) will reduce both significantly.
- **Gradle 10 deprecation note:** Standard Capacitor/AGP deprecation notice appeared in Gradle output, unrelated to Batch A (`0` `flatDir` warnings, `0` errors).
