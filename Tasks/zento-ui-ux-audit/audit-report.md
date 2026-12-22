# Zento UI/UX & Android Craft Audit Report

> **Mode:** Read-only audit — **zero source files modified**.  
> **Scope:** `apps/web/src/`, `apps/web/index.html`, `apps/web/capacitor.config.ts`, `apps/web/package.json`, `apps/web/android/app/src/main/AndroidManifest.xml`, `apps/web/android/app/src/main/res/values/styles.xml`, `apps/web/android/app/src/main/res/xml/zento*_widget_info.xml`, `apps/web/android/app/src/main/res/drawable/bg_*.xml`, and `apps/web/android/app/src/main/kotlin/com/zento/app/`.  
> **Date:** 2026-12-23

---

## Executive Summary

| Severity | Batch A (Shell/IME/Back) | Batch B (Sheets/Targets/Gestures) | Batch C (Theme/360px/Perf/Cleanup) | Total |
| :--- | :---: | :---: | :---: | :---: |
| **P0** (Broken core flow) | 1 | 0 | 0 | **1** |
| **P1** (High UX / Android / WCAG defect) | 4 | 3 | 2 | **9** |
| **P2** (Moderate friction / polish / perf) | 2 | 3 | 2 | **7** |
| **P3** (Cleanup / minor consistency) | 1 | 0 | 2 | **3** |
| **Total** | **8** | **6** | **6** | **20** |

### Master Finding Index

| ID | Sev | Pass / Area | Title | Primary `file:line` |
| :--- | :---: | :--- | :--- | :--- |
| A1 | P0 | Pass 1 · #3 Back-Stack | FIFO `zento:android-back` race strands sheets open & navigates background tab to `home` | `apps/web/src/App.tsx:82-90`, `apps/web/src/hooks/useBackUnwind.ts:3-27` |
| A2 | P1 | Pass 1 · #2 IME | Missing `adjustResize` + zero `visualViewport` hiding for `TabBar` under soft keyboard | `apps/web/android/app/src/main/AndroidManifest.xml:15-21`, `apps/web/src/components/TabBar.tsx:39-41` |
| A3 | P1 | Pass 1 · #5 FOUC/Viewport | Dark-mode pre-paint FOUC, missing `<meta name="theme-color">`, missing `viewport-fit=cover` & `values-night/styles.xml` | `apps/web/index.html:1-13`, `apps/web/android/app/src/main/res/values/styles.xml:5-21` |
| A4 | P1 | Pass 1 · #1 Stacking/Insets | Safe-area clipping (`AppHeader`, `pb-28`, `UndoToast`, sheets) & folder-tab `z-20` tie with sticky header | `apps/web/src/App.tsx:197`, `apps/web/src/components/UndoToast.tsx:14`, `apps/web/src/components/TodayFolderView.tsx:232` |
| A5 | P1 | Pass 1 · Android Offline | Backup export uses `<a download>` + `blob:` URL (fails on Android WebView) | `apps/web/src/sync/backup.ts:12-22` |
| A6 | P2 | Pass 1 · #4 Reduced Motion | Missing `<MotionConfig reducedMotion="user">` and global CSS reduced-motion catch-all | `apps/web/src/main.tsx:6-10`, `apps/web/src/index.css:123-128` |
| A7 | P2 | Pass 1 · #3 Lifecycle | Un-guarded async `evaluateJavascript` callback & `TaskComposerSheet` double-close on `Escape` | `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt:20-38`, `apps/web/src/components/TaskComposerSheet.tsx:81-83` |
| A8 | P3 | Pass 1 · #1/#3 Shell | Root shell lacks `isolate`; transient `EnvelopeSealOverlay` swallows Back press | `apps/web/src/App.tsx:84,197`, `apps/web/src/components/EnvelopeSealOverlay.tsx:27` |
| B1 | P1 | Pass 2 · #6 Sheets | Duplicated sheet boilerplate, `drag="y"` fights body scroll, unpinned CTAs, missing focus trap/scroll lock | `apps/web/src/components/TaskComposerSheet.tsx:147-158,358`, `TaskEditSheet.tsx:131-142,329`, `EveningWrapUpSheet.tsx:71-82,169` |
| B2 | P1 | Pass 2 · #7 Touch Targets | Sub-40px web inputs/slider (`38px`, `24px`), `40px` primary CTA, and `~34dp` Glance `✓` button | `TaskComposerSheet.tsx:188`, `TaskEditSheet.tsx:241`, `QuickCaptureBar.tsx:56`, `ZentoGlanceWidget.kt:150-161,238-277` |
| B3 | P1 | Pass 2 · #8 Gestures | Swipe rows miss `24px` Android edge-back exclusion, `touch-pan-y`, `dragDirectionLock`, `onPointerCancel` | `apps/web/src/components/TodayFolderView.tsx:82-92,117-127`, `apps/web/src/components/TaskList.tsx:73-83,111-117` |
| B4 | P2 | Pass 2 · #9 Hop Budget | "Add task with due window" takes 4 taps; unchecking a just-completed task requires expanding collapsed drawer | `HomeSummary.tsx:94`, `TaskComposerSheet.tsx:194-292,358`, `TodayFolderView.tsx:56` |
| B5 | P2 | Pass 3 · #12 Safety | 1-tap Goal delete, single-slot 5s `UndoToast`, no import preview, unconfirmed server clear | `TaskEditSheet.tsx:327-335`, `App.tsx:57,79`, `BackupsView.tsx:105-126`, `SyncPanel.tsx:105-112` |
| B6 | P2 | Pass 3 · #12 Persistence | Active tab, folder filter, `completedOpen`, schedule filter & Sync sub-mode reset on unmount/reload | `App.tsx:45-46`, `TodayFolderView.tsx:55-56`, `ScheduleView.tsx:63`, `SyncPanel.tsx:38` |
| C1 | P1 | Pass 3 · #10 Contrast | Light-mode WCAG AA failures (`2.95:1–4.00:1`) & Glance Work/Streak widget contrast (`2.59:1–4.10:1`) | `AppHeader.tsx:35`, `TaskList.tsx:100-205`, `TodayFolderView.tsx:107-328`, `ZentoGlanceWidget.kt:142,190`, `bg_widget_mood_happy.xml:4-7` |
| C2 | P1 | Pass 3 · #11 360px/Widget | `360px` overflow/truncation in `AppHeader`, `SyncPanel`, `VaultView`, Time-of-Day grid, & min-resized widgets | `AppHeader.tsx:29-78`, `SyncPanel.tsx:181-208`, `VaultView.tsx:38-60`, `zento_widget_info.xml:7-8`, `ZentoStreakWidget.kt:113-130` |
| C3 | P2 | Pass 1/3 · #4/#10/#11 | Duplicate 30s intervals, 8x fullscreen shatter layers, `accent-current` slider, faint toggle track, missing scroll hint | `App.tsx:64-67`, `HomeSummary.tsx:72-75`, `ScheduleView.tsx:64-67`, `GlassShatterOverlay.tsx:81-94`, `TaskEditSheet.tsx:241` |
| C4 | P2 | Pass 1 · #4 Mascot Perf | Mid-session reduced-motion mismatch on `resolvedAsset.slug` / `aria-label` + 1.28MB anim WebP payload note | `apps/web/src/components/PandaMascot.tsx:82-84,110-120`, `apps/web/public/mascot/*-anim.webp` |
| C5 | P3 | Pass 3 · #13 Dead Assets | Unused template assets (`hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`), dead `data-no-tab-swipe`, duplicated row code | `apps/web/src/assets/*`, `apps/web/public/icons.svg`, `TodayFolderView.tsx:102,229`, `TaskList.tsx:95` |
| C6 | P3 | Pass 2/3 · #7/#11/#13 | Close `X` size mismatch (`h-10` vs `h-11`), duplicate snooze vibrate, Glance `tnum` platform limit | `TaskComposerSheet.tsx:175`, `TodayFolderView.tsx:90`, `App.tsx:184`, `ZentoGlanceWidget.kt`, `ZentoStreakWidget.kt` |

---

## Verified Passing Checks (Evidence Baseline)

- **No per-shard `backdrop-blur` in `GlassShatterOverlay`:** Uses `linear-gradient` + `clipPath` + `transform`/`opacity` (`GlassShatterOverlay.tsx:58-60,81-94`).
- **Zero scroll listeners / re-renders in `AtmosphericBackdrop`:** Pure CSS `fixed inset-0 -z-10` radial gradient (`AtmosphericBackdrop.tsx:19-28`).
- **No pinch-zoom lock in viewport:** `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` omits `maximum-scale=1` and `user-scalable=no` (`index.html:6`).
- **Animated WebPs downgrade under reduced motion:** Both `mascotPools.ts:154-156,209-211` and `PandaMascot.tsx:110-113` substitute static WebPs (`~17–19 KB` vs `~290–346 KB`).
- **Zero UTF-8 mojibake hits:** Python UTF-8 scan across all `.ts`, `.tsx`, `.css`, `.html`, `.kt`, `.xml` in `apps/web/src/` and `kotlin/com/zento/app/` returned `NONE`.
- **Web `tabular-nums` coverage:** Applied across counts, streaks, ranks (`01`–`03`), progress `%`, badges, and dates (`AppHeader`, `HomeSummary`, `MascotHero`, `TodayFolderView`, `TaskList`, `ScheduleView`, `VaultView`, `EveningWrapUpSheet`, `TaskEditSheet`, `TaskComposerSheet`, `SyncModeView`, `BackupsView`, `DeviceWidgetsView`, `VisualStepsDrawer`).
- **No unoverridden dark surfaces in web Light mode:** Surface tokens switch cleanly via `:root` / `html.dark` (`index.css:5-68`), and `<input type="date">` applies `[color-scheme:light] dark:[color-scheme:dark]` (`TaskComposerSheet.tsx:271`, `TaskEditSheet.tsx:284`).
- **Widget wallpaper independence:** `bg_board_personal.xml`, `bg_board_work.xml`, and `bg_widget_mood_*.xml` are opaque rounded gradients, preventing washout on light home wallpapers.
- **No `@capacitor/app` duplicate listener leak:** `@capacitor/app` is not installed (`package.json:11-20`); hardware back is routed through a single native `OnBackPressedCallback` in `MainActivity.kt:18-40`.
- **`VisualStepsDrawer` is correctly inline:** It is a collapsible card accordion (`sync/VisualStepsDrawer.tsx:25-70`), not a modal sheet, so omitting portal/backdrop/`role="dialog"` is intentional.

---

## Batch A — P0/P1 Shell, Stacking, Keyboard & Lifecycle

### A1 `[P0]` FIFO `zento:android-back` race strands sheets open & navigates background tab to `home`
- **Where:** `apps/web/src/App.tsx:82-90`, `apps/web/src/hooks/useBackUnwind.ts:3-27`, `apps/web/src/components/TaskComposerSheet.tsx:80-94`, `apps/web/src/components/TaskEditSheet.tsx:66-74`, `apps/web/src/components/EveningWrapUpSheet.tsx:42-50`, `apps/web/src/components/SyncPanel.tsx:69-90`
- **Root Cause:** `window.dispatchEvent(new CustomEvent('zento:android-back', { cancelable: true }))` invokes listeners strictly in **FIFO registration order**. `App` mounts first and registers `useBackUnwind` with `() => (activeTab !== 'home' ? (setActiveTab('home'), true) : false)`. When the user opens `TaskComposerSheet`, `TaskEditSheet`, `EveningWrapUpSheet`, or expands `Server & Auth` / starts a Wi-Fi scan on `SyncPanel`, those listeners register **after** `App`'s listener. Pressing Android Back (or `Escape`) triggers `App`'s handler first, calls `e.preventDefault()`, and switches the app to `home` **behind the still-open modal**. Worse, `backHandlers` is recreated whenever `envelopePayload`, `undoItem`, or `activeTab` changes (`App.tsx:82-90`), causing `useBackUnwind` to unregister/re-register and scramble listener order unpredictably while overlays are open. On `Sync`, pressing Back during a LAN scan or open drawer unmounts `SyncPanel` and kicks the user to `home` (aborting the scan only as an unmount side effect).
- **Fix:** Replace ad-hoc `window.addEventListener('zento:android-back', ...)` calls with a single centralized **priority-aware LIFO back-stack** module (e.g., `hooks/backStack.ts`):
  - Priorities: `10` tab unwind (`activeTab !== 'home'`), `15` inline sub-mode/drawer (`SyncPanel` scan cancel → `serverOpen` → `stepsOpen` → `mode !== 'sync'`), `20` toast (`undoItem`), `30` bottom sheets (`TaskComposerSheet`, `TaskEditSheet`, `EveningWrapUpSheet`).
  - Keep each handler's `onClose` fresh via ref inside `useEffect` (so re-renders never jump stack order), include sub-stage IDs (e.g. `sync:${serverOpen}`), and pop the entry **before** invoking `onClose`.

### A2 `[P1]` Missing `adjustResize` + `TabBar` never hides when soft keyboard opens
- **Where:** `apps/web/android/app/src/main/AndroidManifest.xml:15-21`, `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt:15`, `apps/web/src/components/TabBar.tsx:39-41`, `apps/web/src/components/QuickCaptureBar.tsx:34-64`
- **Root Cause:** `.MainActivity` does not declare `android:windowSoftInputMode="adjustResize"`, while `MainActivity.kt:15` enables `enableEdgeToEdge()`. In `TabBar.tsx`, the floating `fixed z-30` nav bar has zero `visualViewport` keyboard detection. When a user focuses `QuickCaptureBar` or any form input inside a sheet, `TabBar` stays visible and either floats atop the IME or collides with the focused input, wasting `~60–84px` of vertical space.
- **Fix:**
  1. Add `android:windowSoftInputMode="adjustResize"` on `.MainActivity` in `AndroidManifest.xml:14-20`.
  2. Add a small rotation-safe `useKeyboardOpen()` hook using `window.visualViewport` that tracks baseline dimensions by orientation bucket (`baseW` / `baseH` updated on orientation/width change) and returns `true` when `height < baseH - 120` (plus `focusin` fallback check for `INPUT`/`TEXTAREA`).
  3. Return `null` (or slide/hide with `pointer-events-none opacity-0`) in `TabBar.tsx` while `keyboardOpen` is true.

### A3 `[P1]` Dark-mode pre-paint FOUC, missing `theme-color`, missing `viewport-fit=cover`, and light-only native theme
- **Where:** `apps/web/index.html:1-13`, `apps/web/src/App.tsx:47-49,69-76`, `apps/web/android/app/src/main/res/values/styles.xml:5-21`, `apps/web/capacitor.config.ts:1-23`
- **Root Cause:**
  - `App.tsx:48` defaults users to **dark mode**, yet `index.html:2` renders `<html>` with no `.dark` class or inline script. React only adds `.dark` and `data-profile` inside `useEffect` (`App.tsx:69-76`), guaranteeing an alabaster `#F6F7F9` flash on every dark-mode launch.
  - No `<meta name="theme-color">` exists in `index.html`, and `App.tsx` never updates it when toggling theme/profile.
  - `index.html:6` omits `viewport-fit=cover`, which prevents `env(safe-area-inset-*)` from returning accurate cutout/nav insets in edge-to-edge WebViews.
  - `styles.xml:5` inherits `Theme.AppCompat.Light.DarkActionBar` with **no `res/values-night/styles.xml`**, and `capacitor.config.ts` sets no `backgroundColor`, so the native launch window flashes white in dark mode.
- **Fix:**
  1. Update `index.html:6` to `content="width=device-width, initial-scale=1.0, viewport-fit=cover"`.
  2. Add `<meta name="theme-color" content="#090B10" />` and an inline synchronous `<script>` in `<head>` reading `localStorage.getItem('zento_theme')` (default `'dark'`) and `localStorage.getItem('zento_profile')` (default `'personal'`) to apply `html.dark` and `data-profile` before first paint.
  3. In `App.tsx:69-76`, update `meta[name="theme-color"]` dynamically (`#090B10` dark / `#F6F7F9` light).
  4. Add `apps/web/android/app/src/main/res/values-night/styles.xml` mirroring `AppTheme` with `Theme.AppCompat.DayNight.NoActionBar` and dark window background `#090B10`.

### A4 `[P1]` Safe-area inset clipping (`AppHeader`, `pb-28`, `UndoToast`, sheets) & folder-tab `z-20` collision
- **Where:** `apps/web/src/components/AppHeader.tsx:29`, `apps/web/src/App.tsx:197`, `apps/web/src/components/UndoToast.tsx:14`, `apps/web/src/components/TabBar.tsx:41,49`, `apps/web/src/components/TodayFolderView.tsx:232`, `TaskComposerSheet.tsx:157`, `TaskEditSheet.tsx:141`, `EveningWrapUpSheet.tsx:81`
- **Root Cause:**
  - `AppHeader.tsx:29` has no `env(safe-area-inset-top)` padding despite `MainActivity.kt:15` calling `enableEdgeToEdge()`.
  - `App.tsx:197` uses static `pb-28` (`112px`). With 3-button Android nav (`48–56px` inset), `TabBar`'s bottom offset + height + raised `-mt-6` Home circle reaches `~132–140px` from the viewport bottom, overlapping the last list row.
  - `UndoToast.tsx:14` uses static `bottom-24` (`96px`), placing the toast **directly on top of `TabBar` and the raised Home button** when 3-button nav insets are present.
  - All 3 bottom sheets use static `pb-6` instead of `pb-[max(1.5rem,env(safe-area-inset-bottom))]`, clipping bottom CTAs behind the Android navigation bar.
  - `TodayFolderView.tsx:232` sets `z-20` on the folder `<div role="tablist">` inside a `<section className="relative">` with no stacking isolation. Because `<main>` comes after `<header>` (`AppHeader.tsx:29`, also `z-20`) in DOM order, **folder tabs paint over the sticky `AppHeader` while scrolling**.
- **Fix:**
  - `AppHeader.tsx:29`: add `pt-[max(0.625rem,env(safe-area-inset-top))]` and raise header to `z-30` (or add `isolate` on `TodayFolderView`'s `<section>`).
  - `App.tsx:197`: change `pb-28` to `pb-[calc(7.5rem+env(safe-area-inset-bottom))]`.
  - `UndoToast.tsx:14`: change `bottom-24` to `bottom-[calc(6.5rem+env(safe-area-inset-bottom))]` (above the raised Home button).
  - Shared `<BottomSheet>` (see B1): apply `pb-[max(1.5rem,env(safe-area-inset-bottom))]` and `max-h-[calc(88dvh-env(safe-area-inset-top))]`.

### A5 `[P1]` Backup export uses `<a download>` + `blob:` URL (fails on Android WebView)
- **Where:** `apps/web/src/sync/backup.ts:12-22`
- **Root Cause:** `exportBackup()` constructs an object URL and clicks a synthetic `<a download>` link, immediately revoking the URL. On Capacitor Android WebView, `DownloadManager` rejects `blob:` URLs, so tapping **Export JSON** reports `"Exported N items"` while silently producing no saved file (and even on browsers, immediate `URL.revokeObjectURL` can race the download start).
- **Fix:** Keep the `<a download>` path for web (defer `revokeObjectURL` by `setTimeout(..., 1000)`), and on native Android (`isNativeAndroid()`), route export through a `FileProvider` share bridge (extending `WidgetBridgePlugin` or using Capacitor Filesystem/Share) writing the JSON to `cacheDir` and launching an `ACTION_SEND` / save chooser.

### A6 `[P2]` Missing `<MotionConfig reducedMotion="user">` and global reduced-motion CSS catch-all
- **Where:** `apps/web/src/main.tsx:6-10`, `apps/web/src/App.tsx:196-349`, `apps/web/src/index.css:123-128`
- **Root Cause:** The app never wraps `<App />` in Framer Motion's `<MotionConfig reducedMotion="user">`, relying on per-component `useReducedMotion()` calls. Meanwhile `index.css:123-128` only suppresses `.pond-ripple-wave` inside `@media (prefers-reduced-motion: reduce)`, leaving CSS transitions/animations (e.g., `animate-spin`, `animate-pulse`, utility `transition`) to rely on per-element `motion-reduce:` classes.
- **Fix:** Wrap `<App />` in `<MotionConfig reducedMotion="user">` in `main.tsx` (or `App.tsx`) and add a global CSS reduced-motion rule in `index.css`:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
    .pond-ripple-wave { animation: none; display: none; }
  }
  ```

### A7 `[P2]` Un-guarded async `evaluateJavascript` callback & `TaskComposerSheet` double-close on `Escape`
- **Where:** `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt:20-38`, `apps/web/src/components/TaskComposerSheet.tsx:81-83`, `apps/web/src/hooks/useBackUnwind.ts:16-19`
- **Root Cause:**
  - In `MainActivity.kt:29-36`, the async `evaluateJavascript` callback invokes `onBackPressedDispatcher.onBackPressed()` without checking `isFinishing || isDestroyed`, risking `IllegalStateException` if the activity tears down during dispatch.
  - In `TaskComposerSheet.tsx:81-83`, pressing `Escape` calls `onClose()` without `e.preventDefault()`, so `useBackUnwind.ts:16-19` immediately fires `zento:android-back` during the same key event and calls `onClose()` a second time. Meanwhile `TaskEditSheet` and `EveningWrapUpSheet` omit `Escape` listeners completely.
- **Fix:** Guard `MainActivity.kt` callback with `if (isFinishing || isDestroyed) return@evaluateJavascript`; once A1's centralized LIFO back-stack is in place, let only the single `keydown` `Escape` bridge trigger the stack (and remove duplicate sheet-level `keydown` listeners).

### A8 `[P3]` Root shell lacks `isolate`; `EnvelopeSealOverlay` swallows Back press
- **Where:** `apps/web/src/App.tsx:84,197`, `apps/web/src/components/AtmosphericBackdrop.tsx:21`, `apps/web/src/components/EnvelopeSealOverlay.tsx:27`
- **Root Cause:** `App.tsx:197` renders `<div className="min-h-screen pb-28">` without `isolate` (fragile pairing with `AtmosphericBackdrop`'s `-z-10`). `App.tsx:84` treats `envelopePayload` (a 500–780ms non-blocking celebratory toast) as a back-consuming layer.
- **Fix:** Add `relative isolate` on `App.tsx:197`, and remove `envelopePayload` from the back-stack (keep tap-to-dismiss only).

---

## Batch B — Shared BottomSheet, Touch Targets & Gestures

### B1 `[P1]` Duplicated sheet boilerplate, `drag="y"` fighting body scroll, unpinned CTAs & missing focus trap
- **Where:** `apps/web/src/components/TaskComposerSheet.tsx:65-160,358`, `apps/web/src/components/TaskEditSheet.tsx:52-144,329`, `apps/web/src/components/EveningWrapUpSheet.tsx:38-84,169`
- **Root Cause:**
  1. All 3 modal sheets duplicate ~40 lines each of `createPortal(..., document.body)`, backdrop, `max-h-[88dvh]`, drag handle, `drag="y"` / `onDragEnd`, and `zento:android-back` registration.
  2. Attaching `drag="y"` directly to the `overflow-y-auto` panel lets downward drags inside scrolled content tug/bounce the entire sheet instead of scrolling cleanly back up.
  3. Primary CTAs (`Seal Task`, `Save Changes`, `Finish Wrap-Up`) sit inside the scrollable `<form>` / body rather than a sticky footer, so expanding pickers or opening the IME pushes CTAs off-screen.
  4. `role="dialog" aria-modal="true"` sits on the full-screen backdrop div rather than the dialog container, body scroll is not locked while open, and there is no keyboard focus trap or return-focus restoration.
- **Fix:** Extract a shared `apps/web/src/components/BottomSheet.tsx` primitive:
  - Props: `open`, `onClose`, `ariaLabel`, `header?`, `footer?`, `children`, `backId`.
  - Portal to `document.body` at `z-50`, `role="dialog" aria-modal="true"` on the **inner sheet container**, backdrop click closes, `overflow-hidden` body scroll lock while open, basic focus-first / restore-focus ref handling.
  - Flex column shell (`max-h-[calc(85dvh-env(safe-area-inset-top))] flex flex-col`): non-scrolling **grab handle header** owns `useDragControls()` pull-down-to-dismiss (so inner `overflow-y-auto` body scrolls freely with zero gesture fight), and **sticky footer** (`pb-[max(1rem,env(safe-area-inset-bottom))]`) pins primary CTAs above keyboard/nav bar.
  - Hooks directly into A1's priority-30 LIFO back-stack.

### B2 `[P1]` Sub-40px web controls, sub-44px primary CTA & sub-40dp Android Glance buttons
- **Where & Measurements:**
  - `apps/web/src/components/TaskComposerSheet.tsx:188`: Notes `<input>` uses `min-h-[38px]` (**2px under `40px` floor**).
  - `apps/web/src/components/TaskEditSheet.tsx:241`: Goal progress `<input type="range">` uses `h-6` (**`24px` tall — 16px under `40px` floor**).
  - `apps/web/src/components/QuickCaptureBar.tsx:56`: Primary submit CTA (`Seal` / `New`) uses `min-h-[40px]` (**4px under `44px` primary CTA target**).
  - `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt:238-257`: Checkmark `✓` button uses `height(40.dp)` + `padding(horizontal = 12.dp, vertical = 10.dp)` with **no minimum width** — `✓` glyph (`~10dp`) + `24dp` padding = **`~34dp` wide (`< 40dp`)**, and hardcoded `vertical = 10.dp` inside fixed `40.dp` clips at high Android `fontScale`.
  - `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt:259-277`: `+1d` button (`height(40.dp)`, `vertical = 11.dp`) is borderline `~40dp` wide and clips vertically at large `fontScale`.
  - `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt:150-161`: `Switch $other` pill fixes `height(44.dp)` + `vertical = 13.dp`, leaving only `18dp` for `11.sp` text (**clips at `fontScale >= 1.3`**).
- **Fix:**
  - `TaskComposerSheet.tsx:188`: bump to `min-h-[44px]` (or `min-h-[40px]`).
  - `TaskEditSheet.tsx:241`: bump range track hit area to `min-h-[44px] py-2` (or wrap with `44px` tap container) and apply `style={{ accentColor: accent }}` (also fixes C3).
  - `QuickCaptureBar.tsx:56`: bump submit CTA to `min-h-[44px]` (and container form to `min-h-[52px]` for balanced vertical centering).
  - `ZentoGlanceWidget.kt`: wrap `✓` and `+1d` in `Box(modifier = GlanceModifier.size(40.dp), contentAlignment = Alignment.Center)` and wrap `Switch $other` in `Box(modifier = GlanceModifier.defaultMinHeight/height(44.dp).padding(horizontal = 12.dp), contentAlignment = Alignment.Center)` without hardcoded vertical padding.

### B3 `[P1]` Swipe rows lack `24px` Android edge-back exclusion, `touch-pan-y`, `dragDirectionLock` & `onPointerCancel`
- **Where:** `apps/web/src/components/TodayFolderView.tsx:82-92,117-127`, `apps/web/src/components/TaskList.tsx:73-83,111-117`
- **Root Cause:** Draggable task rows use Framer Motion `drag="x"` with no `onPointerDown` guard ignoring touches within `24px` of the left/right viewport edge (Android system edge-back gesture zone), no `touch-pan-y` CSS class, no `dragDirectionLock`, and no `onPointerCancel` reset handler. Starting a vertical scroll with a slight horizontal slant can trigger a row drag, and starting a horizontal swipe near either screen edge collides with system Back.
- **Fix:** Extract a shared `SwipeTaskRow` (also eliminating duplication in C5) that:
  - Adds `touch-pan-y` on the draggable element and `dragDirectionLock` on `<motion.div drag={...}>`.
  - Records `edgeBlockedRef` on `onPointerDown` when `e.clientX < 24 || e.clientX > window.innerWidth - 24` and skips committing complete/snooze in `onDragEnd`.
  - Adds `onPointerCancel` resetting transient drag state without firing `onToggle`, `onSnooze`, or haptics.

### B4 `[P2]` 4-hop "add task with due window" flow & hidden undo for just-completed tasks
- **Where:** `apps/web/src/components/HomeSummary.tsx:94`, `apps/web/src/components/QuickCaptureBar.tsx:39`, `apps/web/src/components/TaskComposerSheet.tsx:194-292,358`, `apps/web/src/components/TodayFolderView.tsx:56`
- **Hop-Budget Trace (from `home`):**
  - **(a) Add task with due window:** `1` `+ New` → `2` type title + tap `Due` pill → `3` pick `Morning`/`Afternoon`/`Evening`/`Night` → `4` `Seal Task` (**4 taps — exceeds 3-hop budget**; also requires scrolling on short viewports with IME open). *(Without due window via Quick Capture = 2 hops ✅.)*
  - **(b) Complete / undo task:** Complete from Today = **1 hop** (from Home = **2 hops** ✅). Undo delete = **1 hop** via `UndoToast` ✅. **Friction gap:** completing a task shows no undo toast; because `TodayFolderView` defaults `completedOpen = false` (`TodayFolderView.tsx:56`), unchecking a mistaken completion requires expanding `Completed · N` then tapping the row (**2 extra taps**).
  - **(c) Snooze / reschedule:** Preset from Today = **2 hops** (from Home = **3 hops** ✅). Custom date = **3 hops + scroll**.
  - **(d) Switch Personal / Work:** Sticky header pill = **1 hop** ✅.
  - **(e) Promote Vault idea to Today:** Home → Vault → `Promote` = **2 hops** (from Goals sub-tab = **3 hops** ✅).
  - **(f) Run Wi-Fi Sync:** Configured from Home = **2 hops**; unconfigured auto-scan = **3 hops** (manual IP = 4 hops, acceptable for one-time setup) ✅.
- **Fix:**
  - Expose compact due-window chips (`AM` / `PM` / `Eve` / `Night`) directly inside `TaskComposerSheet` without requiring opening the `Due` accordion, OR auto-focus/default window picker inline when `bucket === 'today'` → brings flow (a) to **3 hops**.
  - Consider auto-triggering `syncNow()` automatically after `discoverLanServerUrl` succeeds (saves 1 hop on first-time Wi-Fi setup).
  - Optionally show a brief `"Completed — Undo"` toast on completion (same `UndoToast` slot) so accidental swipes revert in 1 hop.

### B5 `[P2]` Destructive action safety gaps
- **Where:** `apps/web/src/components/TaskEditSheet.tsx:327-335`, `apps/web/src/App.tsx:57,79`, `apps/web/src/components/AppOverlays.tsx:101-105`, `apps/web/src/components/sync/BackupsView.tsx:105-126`, `apps/web/src/components/SyncPanel.tsx:105-112`
- **Root Cause:**
  - Deleting a task or **long-term Goal (with progress `%`)** commits on a single tap with no confirmation; `UndoToast` only holds **one** `TodoItem` for **5 seconds**, so deleting two tasks rapidly silently drops undo for the first.
  - Importing a JSON backup writes directly to IndexedDB with no filename/row-count preview step (merge is non-destructive by `updated_at`, which mitigates risk).
  - Saving a blank Server URL clears the configured host immediately with no confirmation.
- **Fix:**
  - Add a 2-tap inline confirm (`Delete` → `Tap again to delete`) for `bucket === 'goal'` (or bump `UndoToast` to 7s with a small stack/queue of deleted IDs).
  - Before `importBackup(file)`, parse and display a compact confirmation banner showing filename + valid item count (`Import N items? Cancel / Confirm`).

### B6 `[P2]` Active folder, filter, tab & sub-mode state resets abruptly
- **Where:** `apps/web/src/App.tsx:45-46`, `apps/web/src/components/TodayFolderView.tsx:55-56`, `apps/web/src/components/ScheduleView.tsx:63`, `apps/web/src/components/SyncPanel.tsx:38`
- **Root Cause:** Only `profile`, `theme_mode`, and `dynamicAppIcon` persist. Switching from `Today` → `Sync` → `Today` unmounts `TodayFolderView` and resets `selectedTab` back to `All Active` and collapses `Completed`. Similarly `ScheduleView` resets `filter` to `timeline`, `SyncPanel` resets `mode` to `sync`, and full reloads drop `activeTab` / `vaultSubTab`.
- **Fix:** Lift `todayFolderTab`, `scheduleFilter`, and `syncMode` into `App` state (or persist them in `sessionStorage` / `localStorage` keyed by profile) so switching tabs preserves context without losing the user's spot.

---

## Batch C — Light/Dark Parity, 360px Polish, Perf & Cleanup

### C1 `[P1]` WCAG 2.2 AA contrast failures (`< 4.5:1`) in Light mode & Android Glance widgets
- **Measured Contrast Evidence (calculated via WCAG 2.1 relative luminance):**

| Context | Foreground / Background | Ratio | Status | Citations |
| :--- | :--- | :---: | :---: | :--- |
| Light badge / text | `amber-600` (`#D97706`) on `amber-500/10` (`#FEF5E7`) | **2.95:1** | FAIL | `AppHeader.tsx:35`, `EveningWrapUpSheet.tsx:122,153`, `TaskList.tsx:205` |
| Light inline text | `amber-600` (`#D97706`) on `#FFFFFF` | **3.19:1** | FAIL | `TaskList.tsx:165`, `TodayFolderView.tsx:111,175` |
| Light badge / button | `emerald-600` (`#059669`) on `emerald-500/15` (`#DBF4EC`) | **3.26:1** | FAIL | `HomeSummary.tsx:132` |
| Light button | `emerald-600` (`#059669`) on `emerald-500/10` (`#E7F8F2`) | **3.43:1** | FAIL | `EveningWrapUpSheet.tsx:146`, `TodayFolderView.tsx:107` |
| Light overdue / delete | `rose-500` (`#F43F5E`) on `#FFFFFF` | **3.67:1** | FAIL | `ScheduleView.tsx:127`, `TaskList.tsx:173`, `TaskEditSheet.tsx:331` |
| Light swipe reveal | `emerald-500` / `amber-500` (no `dark:` pair) | **< 3.0:1** | FAIL | `TaskList.tsx:100,104` |
| Light muted text | `#0F172A` @ `opacity-50` on `#FFFFFF` (`#878B94`) | **3.41:1** | FAIL | `TaskComposerSheet.tsx:170`, `TodayFolderView.tsx:328` *(completed row `TaskList.tsx:150`, `TodayFolderView.tsx:162`)* |
| Light muted text | `#0F172A` @ `opacity-55` on `#FFFFFF` (`#7B7F8A`) | **4.00:1** | FAIL | `TaskComposerSheet.tsx:188`, `TodayFolderView.tsx:299,302` |
| Light icon (non-text) | `Circle` @ `opacity-45` on `#FFFFFF` | **< 3.0:1** | FAIL | `TodayFolderView.tsx:140` |
| Widget Work subtitle | `#7C3AED` on `#1A1236` / `#090B10` | **3.11–3.45:1** | FAIL | `ZentoGlanceWidget.kt:142` |
| Widget Work empty CTA | `#7C3AED` on `#111024` | **3.28:1** | FAIL | `ZentoGlanceWidget.kt:190` |
| Streak widget `happy` | `#FFFFFF` / `#EEFFFFFF` on `#0EA5E9` | **2.59–2.77:1** | FAIL | `bg_widget_mood_happy.xml:4-7`, `ZentoStreakWidget.kt:107,117` |
| Streak widget `celebratory` | `#FFFFFF` on `#059669` → `#0D9488` → `#0284C7` | **3.74–4.10:1** | FAIL | `bg_widget_mood_celebratory.xml:4-7`, `ZentoStreakWidget.kt:107,117` |

- **Fix:**
  - Web Light mode: upgrade `text-amber-600` → `text-amber-700` (**4.65:1** on `amber-500/10`), `text-emerald-600` → `text-emerald-700` (`>= 4.8:1`), `text-rose-500` → `text-rose-600` (**4.70:1**; matches `TodayFolderView.tsx:180`), and replace `opacity-45/50/55` on readable text/icons with `opacity-65` (**5.57:1**) or `var(--text-muted)` (`#475569`, **7.58:1**).
  - `ZentoGlanceWidget.kt`: separate `WORK_BOARD.accent` (button fill `#7C3AED`, **5.70:1** with white text) from `WORK_BOARD.accentText` (`#A78BFA`, matching `index.css:62`) for subtitle and empty CTA text.
  - `bg_widget_mood_happy.xml` & `bg_widget_mood_celebratory.xml`: deepen gradient stops (`#14532D → #0F766E → #0369A1` and `#047857 → #0F766E → #0369A1`) so white text hits `>= 4.5:1` across the entire card.

### C2 `[P1]` `360px` horizontal overflow / truncation & min-resized widget collisions
- **Where & Pixel Math:**
  - **`AppHeader.tsx:29-78`:** Usable width at `360px` (`px-3`) = `336px`. Left cluster (`dot` + `Zento` + streak pill + dirty count) = **`136–152px`**; right cluster (`Personal`/`Work` pill + theme button) = **`~197px`**. Total = **`339–355px` inside `336px`**, guaranteeing crowding/overflow at `360px` (worse with 2–3 digit streaks or `fontScale > 1.0`).
  - **`SyncPanel.tsx:181-208`:** 3 equal `flex-1` tabs inside `310px` (`~99px` each) — `"Device & Widgets"` truncates aggressively to `"Device ..."` at `360px`.
  - **`VaultView.tsx:38-60`:** 2 equal `flex-1` tabs inside `310px` (`155px` each) — `"Ideas / Scratchpad (12)"` requires `~175px`, wrapping to 2 lines and misaligning button height vs `Goals`.
  - **`TaskComposerSheet.tsx:276-291`:** 4-col Time-of-Day grid inside `~308px` (`~72.5px`/cell) — `"Afternoon"` (`~66–70px`) sits at the edge and overflows at `fontScale > 1.0`.
  - **`HomeSummary.tsx:93-98`:** 4-col dock (`~76px`/cell) — `"Schedule"` truncates around `fontScale >= 1.25`.
  - **`zento_widget_info.xml:7-8`:** `minResizeWidth="180dp"` leaves `< 10dp` for `"Zento · Personal"` once mascot (`44dp`), padding (`24dp`), gaps (`16dp`), and `"Switch Personal"` (`~100dp`) are subtracted.
  - **`ZentoStreakWidget.kt:113-130`:** `108.dp` panda image pinned `BottomCenter` inside `minHeight="110dp"` overlaps the top `~68dp` streak/mood text column, and `compactMoodLine` (`maxLines = 1`) clips at `110dp` width.
- **Fix:**
  - `AppHeader.tsx`: hide `"Zento"` text or abbreviate `Personal`/`Work` labels on `< 400px` (`max-[400px]:hidden` on text or compact `P`/`W` badge? Better: hide `dirtyCount` pill inside `AppHeader` at `< 380px` — it's already in `Sync` — or stack dot+brand icon cleanly / tighten `px-1.5` and use `gap-1` so total `<= 320px`).
  - `SyncPanel.tsx`: shorten `"Device & Widgets"` → `"Device"`.
  - `VaultView.tsx`: shorten `"Ideas / Scratchpad"` → `"Ideas"` (matches `TaskComposerSheet` and `TaskEditSheet`).
  - `TaskComposerSheet.tsx:276`: use `grid-cols-2 sm:grid-cols-4` or short labels (`Morning` / `Midday` / `Evening` / `Night`).
  - `zento_widget_info.xml`: raise `minResizeWidth` to `220dp` (or abbreviate switch pill to `"Work"` / `"Pers."` at narrow widths via Glance `SizeMode.Responsive`).
  - `ZentoStreakWidget.kt`: use a vertical `Column` layout (`weight(1f)` on Panda `Image` below the text header) instead of overlaying inside a `Box`, and allow `maxLines = 2` on `compactMoodLine`.

### C3 `[P2]` Duplicate 30s intervals, 8x fullscreen shatter layers, slider accent & subtle affordances
- **Where:**
  - **Duplicate timers:** `App.tsx:64-67`, `HomeSummary.tsx:72-75`, `ScheduleView.tsx:64-67`, `TaskList.tsx:62-66` each spawn independent `setInterval(..., 30_000)` timers (2–3 ticking concurrently on the same screen). **Fix:** pass `nowMs` down from `App`.
  - **Fullscreen shard overdraw:** `GlassShatterOverlay.tsx:81-94` mounts 8 full-viewport `absolute inset-0` layers with `clipPath` + `willChange: transform, opacity` (no blur, so already better than blur shards, but heavy GPU overdraw on budget Android devices). **Fix:** reduce to 4–6 shards or skip on low-memory devices (`navigator.deviceMemory <= 4`).
  - **Plain range slider color:** `TaskEditSheet.tsx:241` uses `accent-current` instead of profile `accent` color (`style={{ accentColor: accent }}`).
  - **Transparent unchecked toggle track:** `DeviceWidgetsView.tsx:86` has no subtle fill when `dynamicAppIcon` is `false`; add `bg-current/15` for clear Light-mode affordance.
  - **Missing folder scroll hint:** `TodayFolderView.tsx:232` uses `no-scrollbar overflow-x-auto` with no trailing gradient mask/fade to signal off-screen category tabs on `360px`.

### C4 `[P2]` `PandaMascot` mid-session reduced-motion `aria-label` mismatch & animated WebP budget
- **Where:** `apps/web/src/components/PandaMascot.tsx:82-84,110-120`, `apps/web/public/mascot/*-anim.webp`
- **Root Cause:** When `prefersReduced` flips `false` → `true` mid-session while `selection.slug` is `celebratory-anim` or `angry-anim`, `imgSrc` (`lines 110-113`) properly strips `-anim` to serve the static WebP, **but** `resolvedAsset.slug` (`line 83`) retains `-anim`, so `aria-label` (`line 119`) and `alt` (`line 162`) report the stale `-anim` pose. Separately, the 4 animated WebPs total `1.28 MB` (`290–346 KB` each vs `17–19 KB` static — 55% of the entire `2.32 MB` `public/mascot/` directory).
- **Fix:** Normalize `displaySlug` right before deriving both `imgSrc` and `aria-label`/`alt` (`prefersReduced ? slug.replace(/-anim$/, '') : slug`). Optionally re-encode the 4 `-anim.webp` files at lower resolution/FPS (e.g., `240px`, `12fps`) since they render at `120px` max.

### C5 `[P3]` Dead template assets, leftover `data-no-tab-swipe` attributes & duplicated swipe rows
- **Unused assets (verified zero references across `apps/web/`):**
  - `apps/web/src/assets/hero.png` (`13,057 B`)
  - `apps/web/src/assets/react.svg` (`4,126 B`)
  - `apps/web/src/assets/vite.svg` (`8,710 B`)
  - `apps/web/public/icons.svg` (`5,055 B`)
- **Leftover dead attributes (zero JS readers):** `data-no-tab-swipe="true"` appears in 8 places: `SyncPanel.tsx:184`, `TaskList.tsx:95`, `TodayFolderView.tsx:102,229`, `sync/BackupsView.tsx:52`, `sync/DeviceWidgetsView.tsx:62`, `sync/SyncModeView.tsx:69`, `sync/VisualStepsDrawer.tsx:25`.
- **Duplicated row renderer:** `TodayFolderView.tsx:94-221` and `TaskList.tsx:85-217` duplicate swipe-to-complete/snooze logic, due-date formatting, and snooze preset expansion.
- **Fix:** Delete the 4 unused template files, strip `data-no-tab-swipe`, and extract a shared `SwipeTaskRow` (paired with B3).

### C6 `[P3]` Minor polish: close `X` sizing, duplicate snooze haptic & Glance `tabular-nums`
- `TaskComposerSheet.tsx:175`: Close `X` button is `h-10 w-10`, whereas `TaskEditSheet.tsx:156` and `EveningWrapUpSheet.tsx:101` use `h-11 w-11` (unified automatically by `<BottomSheet>` in B1).
- `TodayFolderView.tsx:90` & `TaskList.tsx:80`: Snooze swipe triggers `vibrate(10)` when opening presets, and tapping a preset triggers `vibrate(10)` again in `App.tsx:184` (fine if intentional, otherwise lower reveal pulse to `6ms`).
- `ZentoGlanceWidget.kt` / `ZentoStreakWidget.kt`: Jetpack Glance 1.1.1's `TextStyle` does not expose `fontFeatureSettings = "tnum"` (platform limitation; no action required until Glance adds support).

---

## Recommended Fix Order

1. **Batch A (Stability & Android Core):** `A1` (LIFO back-stack) → `A2` (`adjustResize` + keyboard-aware `TabBar`) → `A3` (pre-paint theme + `theme-color` + `viewport-fit=cover` + `values-night`) → `A4` (safe areas + `z-index`) → `A5` (Android `FileProvider` backup export).
2. **Batch B (Shared Primitives & Mobile Feel):** `B1` (shared `<BottomSheet>` with `useDragControls` + sticky footer + focus trap) → `B2` (touch targets across web + Glance) → `B3` (shared `<SwipeTaskRow>` with `24px` edge-back guard + `touch-pan-y`) → `B4`/`B5`/`B6` (hop reduction, safety, sticky state).
3. **Batch C (Visual Craft & Cleanup):** `C1` (WCAG contrast tokens + Glance palettes) → `C2` (`360px` & widget min-resize fixes) → `C3`/`C4` (shared `nowMs`, polish, mascot slug fix) → `C5`/`C6` (dead asset & attribute cleanup).
