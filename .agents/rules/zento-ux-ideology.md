---
trigger: always_on
alwaysApply: true
description: Permanent Zento UI/UX, Android craft, accessibility, performance, and code hygiene guardrails
---

# Zento UI/UX & Android Craft Ideology

Apply these rules exclusively to the `zento` workspace on every feature, fix, and audit loop:

- **Core Hop Budget (`<= 3` Hops):** Every core flow (capture, complete/undo, snooze, profile switch, vault promote, LAN sync) completes in `<= 3` taps from `home`. Keep destructive actions reversible (`UndoToast` or 2-tap confirm for goals / clearing sync server).
- **Priority LIFO Back-Stack (`backStack.ts`):** Route Android hardware Back and `Escape` solely through `apps/web/src/hooks/backStack.ts` using explicit priorities (`TAB_UNWIND < INLINE_SUBMODE < TOAST < SHEET`). Never register ad-hoc `zento:android-back` listeners or duplicate sheet `Escape` handlers. Keep `onBack` fresh via ref and include sub-stage IDs so re-arming stays deterministic.
- **Shared Modal & Gesture Primitives:**
  - All modal sheets must reuse `<BottomSheet>` (portal to `document.body`, inner `role="dialog" aria-modal="true"`, `useDragControls` on grab header only, `overflow-y-auto overscroll-contain` body, sticky footer, body scroll lock, focus return).
  - All swipeable task rows must reuse `<SwipeTaskRow>` (`24px` left/right Android edge-back exclusion via `isEdgeBackStart`, `touch-pan-y`, `dragDirectionLock`, and `onPointerCancel` reset that never commits state or haptics).
  - Keep bottom-row snooze-reveal haptics subtle (`6ms`), action commits crisp (`10ms`), and never emit dead attributes like `data-no-tab-swipe`.
- **Touch Targets & Soft Keyboard:** Enforce `>= 40px` minimum hit targets (`>= 44px` for primary CTAs, close buttons, and Glance header pills). Keep `android:windowSoftInputMode="adjustResize"` and hide `TabBar` while the soft keyboard is open (`visualViewport`).
- **WCAG 2.2 AA Contrast (Web Light/Dark + Glance):**
  - Maintain `>= 4.5:1` text contrast in both Light and Dark modes. Use `text-amber-700`, `text-emerald-700`, `text-rose-600` (with brighter `dark:` pairs) — never `text-amber-600`, `text-emerald-600`, or `text-rose-500` on light surfaces.
  - Keep readable text/icons at `opacity-65+` or `var(--text-muted)` (never `opacity-45/50/55` on readable text).
  - Separate filled button `accent` from dark-surface `accentText` (`WORK_BOARD.accentText = #A78BFA`, `PERSONAL_BOARD.accentText = #34D399`) and keep opaque Glance mood gradients dark enough for `>= 4.5:1` white text.
- **360px Zero-Overflow & Widget Min-Resize:** Design every header, tab bar, segmented control, and 4-col grid to fit cleanly at `360px` width and `fontScale > 1.0` without wrapping/clipping (e.g., hide non-essential `dirtyCount` below `380px`, short labels `"Device"`, `"Ideas"`, `"Midday"`, and right-edge scroll fade hints on horizontal tab strips). Keep Task Board `minResizeWidth >= 220dp` and `ZentoStreakWidget` as a non-overlapping vertical `Column` (`defaultWeight()` on the panda `Image`, `maxLines = 2` on mood copy).
- **Safe Areas, Theme Pre-Paint & Stacking:** Keep `viewport-fit=cover`, synchronous pre-paint dark/profile bootstrap + dynamic `theme-color` in `index.html`, `values-night/styles.xml`, `isolate` on the root shell paired with `-z-10` fixed backdrop, and `env(safe-area-inset-*)` on headers, bottom padding, `UndoToast`, and sheet footers.
- **Typography, Clocks & Reduced Motion:**
  - Apply `tabular-nums` on every count, streak, rank, `%`, badge, date, and timer readout.
  - Share one `30_000ms` `nowMs` clock from `App.tsx` instead of spawning duplicate intervals.
  - Wrap root in `<MotionConfig reducedMotion="user">` plus a global CSS reduced-motion catch-all; normalize `PandaMascot`'s `displaySlug` before deriving `imgSrc`, `aria-label`, `alt`, and `key`; keep `GlassShatterOverlay` capped at `<= 6` shards and skip when `navigator.deviceMemory <= 4`.
- **Code Hygiene & UTF-8 Integrity:** Keep every file in `apps/web/src/` at `<= 350` lines with hooks/helpers separated cleanly, delete unused template assets immediately, and verify `0` UTF-8 mojibake hits across source files.
- **Glance, Bridge & R8 Fault Isolation:** Use `PreferencesGlanceStateDefinition` with `RENDER_TICK` / `ACTIVE_PROFILE` read inside `provideContent`; isolate `WidgetBridgePlugin` with `SupervisorJob() + Dispatchers.IO + CoroutineExceptionHandler` and `@PluginMethod` `try/catch`; serialize `WidgetUpdater` with `Mutex` and per-widget `try/catch`; retain `androidx.glance.**`, `androidx.datastore.**`, `GlanceAppWidget`, `GlanceAppWidgetReceiver`, and `ActionCallback` in `proguard-rules.pro`; defer launcher icon switches until `visibilityState === 'hidden'`; and export backups on Android WebView via `FileProvider` (never bare `blob:` `<a download>`).
