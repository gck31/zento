# Validation Packet: `zento-premium-ux-dual-widgets-and-composer`

## 1. What Changed

### Dual Jetpack Glance Widgets & Tap-Bug Fix (`apps/web/android/app/src/main/`)
- **Click-Conflict Fix & Upgraded Task Board (`kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`):**
  - Removed `.clickable(actionStartActivity<MainActivity>())` from the root `Column` so child `ActionCallback` buttons (`ToggleProfileAction`, `CompleteTaskAction`, `SnoozeTaskAction`) are never intercepted by the launcher. Attached `actionStartActivity<MainActivity>()` only to the left header region, task title columns, footer stats, and centered empty state.
  - Upgraded UI to frosted profile cards (`bg_board_personal.xml`, `bg_board_work.xml`) with crisp frosted inner task rows (`bg_board_row.xml`), working `44.dp` **Switch Work / Personal** pill, `40.dp` `✓` / `+1d` buttons, and a centered `72.dp` Panda empty state so tall widget resizes never show a blank void.
- **New Streak Companion Widget (`ZentoStreakWidget.kt`, `ZentoStreakWidgetReceiver.kt`, `res/xml/zento_streak_widget_info.xml`):**
  - Added compact `2x2` / `4x2` resizable Duolingo-style widget (`Zento · Streak Panda`) with full-bleed mood gradient backgrounds (`bg_widget_mood_celebratory.xml`, `bg_widget_mood_happy.xml`, `bg_widget_mood_idle.xml`, `bg_widget_mood_sad.xml`, `bg_widget_mood_scolding.xml`, `bg_widget_mood_angry.xml`), `ic_streak_flame.xml`, giant `32.sp` streak count, punchy 1-line mood message, and a `92.dp` Panda peeking from the bottom edge.
- **Unified Dual-Widget Refresh (`WidgetUpdater.kt`, `ToggleProfileAction.kt`, `CompleteTaskAction.kt`, `SnoozeTaskAction.kt`, `ZentoWidgetRefreshWorker.kt`, `WidgetBridgePlugin.kt`):**
  - Added `WidgetUpdater.updateAllWidgets(context)` calling `updateAll` on both `ZentoGlanceWidget` and `ZentoStreakWidget` across all widget actions, background worker refreshes, and Capacitor bridge pushes.

### Dynamic Mood App Icons (`AndroidManifest.xml`, `WidgetBridgePlugin.kt`, `SyncPanel.tsx`, `widgetBridge.ts`, `useWidgetSync.ts`)
- **`AndroidManifest.xml` & Adaptive Mood Drawables:**
  - Moved `MAIN` / `LAUNCHER` intent-filter into 4 `activity-alias` entries targeting `.MainActivity`: `.MainActivityDefault` (`enabled="true"`), `.MainActivityCelebratory`, `.MainActivitySad`, and `.MainActivityAngry` (`enabled="false"`).
  - Created 4 adaptive icons (`res/drawable-v26/ic_launcher_mood_*.xml`) with API 24–25 `<layer-list>` fallbacks (`res/drawable/ic_launcher_mood_*.xml`) and full-bleed mood background shapes (`res/drawable/bg_icon_mood_*.xml`).
- **Opt-In Bridge & Toggle:**
  - Exposed `@PluginMethod fun setAppIconMood(call: PluginCall)` on `WidgetBridgePlugin.kt` using `PackageManager.setComponentEnabledSetting(..., DONT_KILL_APP)` with state-diffing so redundant calls are no-ops.
  - Added `setAppIconMood()` + `zento_dynamic_app_icon` persistence in `apps/web/src/native/widgetBridge.ts` and `useWidgetSync.ts`, gated behind the opt-in **Dynamic Mood App Icon** switch (`default: false`) in `apps/web/src/components/SyncPanel.tsx`.

### 1-Hop Bottom Composer Sheet & Sensory Polish (`apps/web/src/`)
- **QuickCaptureBar + Portaled Composer (`QuickCaptureBar.tsx`, `TaskComposerSheet.tsx`, `App.tsx`, `AppOverlays.tsx`):**
  - Replaced the expanded inline `QuickAddForm.tsx` (deleted) with a single-row `min-h-[48px]` liquid-glass `QuickCaptureBar` on `Today` and `Vault`, plus a portaled `TaskComposerSheet` (`document.body`, `z-50`, drag-to-dismiss, `Escape`, `zento:android-back`) featuring borderless title, 1-line notes, and single-open icon-pill pickers (`Due`, `Repeat`, `Bucket`, `Tag`).
- **Sensory Polish (`HomeSummary.tsx`, `GlassShatterOverlay.tsx`, `AppHeader.tsx`, `PondRipple.tsx`, `usePondRipple.ts`, `EnvelopeSealOverlay.tsx`, `index.css`):**
  - Replaced wrapping dock pills in `HomeSummary.tsx` with a balanced **4-column icon-first dock** (`+ New`, `Today`, `Vault`, `Schedule`) with `PondRippleOverlay` tap waves (`usePondRipple.ts`).
  - Added GPU-only polygonal `GlassShatterOverlay.tsx` (`~720ms`, `prefers-reduced-motion` guarded) triggered from theme button coordinates in `AppHeader.tsx`.
  - Upgraded `EnvelopeSealOverlay.tsx` to a centered `~750ms` folding-flap + wax-stamp seal animation (interruptible, `prefers-reduced-motion` guarded).
  - Added 1px specular top highlights (`--specular-top`) to `.zento-card` and `.zento-glass` in `apps/web/src/index.css`.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 39 files, 49ms) |
| TypeScript | `cd apps/web && npx tsc --noEmit` | Passed (exit `0`) |
| Production Build | `cd apps/web && npm run build` | Passed (`index 299.43 kB`, `framer-motion 149.78 kB`, `dexie 106.51 kB`, `lucide-react 12.08 kB`, CSS `34.38 kB`; **0 `> 500 kB` warnings**) |
| Mojibake & Size Scan | Python UTF-8 + line-count scan over `apps/web/src` | Passed (`OVER_350=[]`, `MOJIBAKE_HITS=[]`) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.304s`) |
| Android Debug APK | `JAVA_HOME=C:\Users\gck31\.jdks\jbr-21.0.11` + `.\gradlew.bat assembleDebug --no-daemon` | Passed (`BUILD SUCCESSFUL in 1m 19s`, 95 actionable tasks) |

---

## 3. Manual Test Checklist (Android / Desktop)
1. **Install Debug APK:**
   ```powershell
   adb install -r d:\Projects\zento\apps\web\android\app\build\outputs\apk\debug\app-debug.apk
   ```
2. **Test Dual Home-Screen Widgets:** Long-press launcher -> Widgets -> Zento, and place both **Zento · Streak Panda** (`2x2`) and **Zento · Task Board** (`4x2`). Tap **Switch Work / Personal** on the Task Board widget and verify it toggles in-place without opening the app and updates the Streak Panda widget simultaneously.
3. **Test Tall Widget Empty State & Inline Actions:** Clear tasks to inspect the centered Panda empty state (confirm no blank void when resized tall), then add tasks and verify `✓` and `+1d` buttons update both widgets optimistically and replay into Dexie on reopen.
4. **Test Opt-In Dynamic Mood App Icon:** Open **Sync** tab -> toggle **Dynamic Mood App Icon** ON -> verify the launcher icon switches to match Panda's current mood (`default`, `celebratory`, `sad`, or `angry`), then toggle OFF to restore the default icon.
5. **Test 1-Hop Composer & Sensory Polish:** On `Home`, verify the 4-column dock (`+ New`, `Today`, `Vault`, `Schedule`) with pond ripples; tap `+ New` to open the bottom composer sheet, test single-open icon pills (`Due`, `Repeat`, `Bucket`, `Tag`), seal a task to trigger the folding envelope animation, and toggle Light/Dark mode in the header to verify the glass-shatter radial transition.
