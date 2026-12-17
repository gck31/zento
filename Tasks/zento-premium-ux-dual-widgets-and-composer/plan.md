# Plan: `zento-premium-ux-dual-widgets-and-composer`

## 1. Goal & Scope
Elevate Zento to a Duolingo/CRED-grade native Android & PWA experience across four tracks:
1. **Dual Jetpack Glance Widgets & Tap Bug Fix:** Split the home-screen widget into `ZentoStreakWidget` (Duolingo-style `2x2`/`4x2` Streak Companion) and `ZentoGlanceWidget` (`Zento · Task Board`), fixing the root `.clickable` interception bug so `Switch Work / Personal`, `✓`, and `+1d` work in-place.
2. **Dynamic Mood App Icons:** Add 4 launcher `activity-alias` entries (`default`, `celebratory`, `sad`, `angry`) in `AndroidManifest.xml`, expose `setAppIconMood(mood)` on `WidgetBridgePlugin.kt`, and gate it behind an opt-in **Dynamic Mood App Icon** toggle in `SyncPanel.tsx` (default `false`).
3. **Calm 1-Hop Bottom Composer Sheet:** Replace the expanded inline `QuickAddForm` on `Home`, `Today`, and `Vault` with a sleek single-row `QuickCaptureBar.tsx` + portaled `TaskComposerSheet.tsx` (`document.body`, `z-50`, drag-to-dismiss, `Escape`, `zento:android-back`, and 1-at-a-time icon-pill pickers for `Due`, `Repeat`, `Bucket`, `Tag`).
4. **Sensory & Surface Polish:** Balanced 4-column `HomeSummary.tsx` dock with `PondRipple`, GPU-only `GlassShatterOverlay.tsx` on theme toggle in `AppHeader.tsx`, true folding `EnvelopeSealOverlay.tsx` animation, and 1px specular top highlights in `index.css`.

## 2. Files to Create / Modify

### Android Native (`apps/web/android/app/src/main/`)
- `AndroidManifest.xml` — Register `ZentoStreakWidgetReceiver` (`Zento · Streak Panda`), update `ZentoGlanceWidgetReceiver` label (`Zento · Task Board`), move `MAIN`/`LAUNCHER` intent-filter to 4 `activity-alias` entries (`.MainActivityDefault` enabled initially; `.MainActivityCelebratory`, `.MainActivitySad`, `.MainActivityAngry` disabled).
- `res/values/strings.xml` — Add widget labels and descriptions.
- `res/xml/zento_streak_widget_info.xml` — New `2x2` resizable Glance provider metadata.
- `res/drawable/bg_widget_mood_*.xml` (6 drawables) + `res/drawable/bg_board_personal.xml`, `bg_board_work.xml`, `ic_streak_flame.xml` — Full-bleed mood gradients and board surfaces.
- `res/drawable/ic_launcher_mood_*.xml` + `res/drawable-v26/ic_launcher_mood_*.xml` — 4 adaptive Panda launcher icons with API 24–25 `<layer-list>` fallbacks.
- `kotlin/com/zento/app/widget/ZentoStreakWidget.kt` & `ZentoStreakWidgetReceiver.kt` — Compact Duolingo-style streak + peeking Panda (`88.dp`+) widget.
- `kotlin/com/zento/app/widget/ZentoGlanceWidget.kt` — Remove root `.clickable(actionStartActivity<MainActivity>())`, upgrade frosted dark board layout, crisp inner rows, working `Switch Work / Personal` (`44.dp`), and rich centered empty state.
- `kotlin/com/zento/app/widget/WidgetUpdater.kt` — Shared helper calling `updateAll` on both `ZentoGlanceWidget` and `ZentoStreakWidget`.
- `kotlin/com/zento/app/widget/ToggleProfileAction.kt`, `CompleteTaskAction.kt`, `SnoozeTaskAction.kt`, `ZentoWidgetRefreshWorker.kt`, `WidgetBridgePlugin.kt` — Update both widgets via `WidgetUpdater` and add `setAppIconMood(mood)` on `WidgetBridgePlugin.kt`.

### Frontend (`apps/web/src/`)
- `index.css` — Specular 1px top highlight (`inset 0 1px 0 rgba(255,255,255,0.14)` in dark mode) on `.zento-glass` and `.zento-card`, plus PondRipple keyframe if needed.
- `components/PondRipple.tsx` — Lightweight GPU tap-wave hook/overlay (`prefers-reduced-motion` guarded).
- `components/GlassShatterOverlay.tsx` — GPU-only polygonal shard fracture (`~750ms`, `prefers-reduced-motion` guarded) triggered from the theme toggle coordinates.
- `components/EnvelopeSealOverlay.tsx` — Centered/floating ~750ms interruptible folding-envelope animation with profile tint & category stamp.
- `components/QuickCaptureBar.tsx` — Single-row `min-h-[48px]` liquid-glass quick-capture pill (`Seal` in 1 tap or tap bar / `+` to expand `TaskComposerSheet`).
- `components/TaskComposerSheet.tsx` — Portaled bottom composer sheet (`document.body`, `z-50`, drag-to-dismiss at top, `Escape`, `zento:android-back`) with borderless title, 1-line notes, and single-open icon-pill pickers (`Due`, `Repeat`, `Bucket`, `Tag`).
- `components/HomeSummary.tsx` — Balanced 4-column icon-first dock (`+ New`, `Today`, `Vault`, `Schedule`) with `PondRipple`.
- `components/AppHeader.tsx` — Pass theme button click coordinates to `GlassShatterOverlay` trigger.
- `components/SyncPanel.tsx` — Add opt-in **Dynamic Mood App Icon** toggle (default `false`).
- `native/widgetBridge.ts` & `native/useWidgetSync.ts` — Expose `setAppIconMood(mood)` and sync launcher icon only when opt-in toggle is enabled.
- `App.tsx` — Wire `QuickCaptureBar`, `TaskComposerSheet`, `GlassShatterOverlay`, `dynamicAppIcon` state, and updated `EnvelopeSealOverlay`. Remove unused `QuickAddForm.tsx` or delete it if unused.

## 3. Offline-First, Edge Cases & Constraints
- All Dexie mutations (`createTodoItem`, `toggleTodoCompleted`, `snoozeTodoItem`, `setMeta`) remain local-first with `id`, `updated_at`, `is_deleted`, `_dirty = 1`.
- `setAppIconMood` checks current `PackageManager.getComponentEnabledSetting` before mutating to avoid unnecessary OriginOS launcher reloads; always enables target alias before disabling others.
- Every file in `apps/web/src/` kept `<= 350` lines, `0` UTF-8 mojibake, `>= 40px` tap targets, `tabular-nums` on numbers, Light + Dark parity, and `prefers-reduced-motion` guarded.
