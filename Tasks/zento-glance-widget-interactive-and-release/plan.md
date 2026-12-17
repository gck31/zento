# Plan: `zento-glance-widget-interactive-and-release`

## Scope & Files

### 1. Android Panda Mood Vector Drawables (`apps/web/android/app/src/main/res/drawable/`)
- Create 6 crisp, lightweight vector drawables matching `PandaMascot.tsx` (120x120 viewport, zero red accents):
  - `ic_panda_celebratory.xml` (`^ ^` curved happy eyes, wide smile, sky/emerald sparkles)
  - `ic_panda_happy.xml` (bright pupils, cheerful smile, sky sparkle)
  - `ic_panda_idle.xml` (calm pupils, steady smile)
  - `ic_panda_sad.xml` (downturned mouth, sky-blue teardrop)
  - `ic_panda_scolding.xml` (shifted side-eye pupils, flat skeptical mouth, amber accent)
  - `ic_panda_angry.xml` (furrowed amber/purple brows—no red accents—and scowl mouth)

### 2. Widget Snapshot, Action Queue, & Bridge (`apps/web/android/app/src/main/kotlin/com/zento/app/widget/`, `apps/web/src/native/`)
- **Modify `WidgetStore.kt`:**
  - Parse structured tasks (`{ id, title, dueAt, snoozeCount }`) with backward-compatible fallback for legacy string arrays, plus `streak` and `lastInteractionAt`.
  - Add thread-safe `@Synchronized` offline `pending_actions_json` queue (`complete` / `snooze` with `taskId`, `timestamp`, `nextDueAt`), `enqueueAndApplyAction()` for optimistic local snapshot updates, `drainPendingActions()`, and `recalculateTimeMoods()` for background mood updates (`angry` when overdue, `sad` when idle >= 6h with open tasks).
- **Modify `WidgetBridgePlugin.kt`:**
  - Expose `@PluginMethod fun drainPendingActions(call: PluginCall)` returning queued actions and clearing the queue atomically.
- **Create `CompleteTaskAction.kt` & `SnoozeTaskAction.kt`:**
  - Glance `ActionCallback` handlers using `ActionParameters.Key<String>("task_id")` that enqueue & optimistically update `WidgetStore` and refresh all widgets via `ZentoGlanceWidget().updateAll(context)`.
- **Modify `ZentoGlanceWidget.kt`:**
  - Render mood-matched Panda `Image(ImageProvider(drawableRes))`, `Zento · Personal/Work`, `streak` badge, `>= 44.dp` **Switch to Work / Personal** tap pill (`ToggleProfileAction`, zero horizontal swipe), mood summary, and top 3 tasks with `>= 40.dp` **Complete** (`✓`) and **Snooze** (`+1d`) buttons.
- **Modify `apps/web/android/app/build.gradle` & create `ZentoWidgetRefreshWorker.kt`:**
  - Add `androidx.work:work-runtime-ktx:2.10.0` dependency.
  - Implement `ZentoWidgetRefreshWorker` (`CoroutineWorker`) scheduled every 30 minutes via `WorkManager.enqueueUniquePeriodicWork(..., ExistingPeriodicWorkPolicy.KEEP)` from `MainActivity.kt` and `ZentoGlanceWidgetReceiver.kt`.

### 3. Web Bridge & Dexie Replay (`apps/web/src/native/`, `apps/web/src/App.tsx`)
- **Modify `apps/web/src/native/widgetBridge.ts`:**
  - Add `WidgetTaskItem`, `PendingWidgetAction`, `streak`, `lastInteractionAt`, and `drainPendingWidgetActions()`.
- **Modify `apps/web/src/native/useWidgetSync.ts` & `apps/web/src/App.tsx`:**
  - Drain queued widget actions on mount and `visibilitychange` (`visible`) BEFORE pushing a refreshed snapshot, applying `complete` (guarded against double-toggling already completed items) and `snooze` into Dexie (`updated_at`, `_dirty = 1`).
  - Include `streakCount` and `lastInteractionAt` in pushed snapshots.

### 4. Verification & Release Readiness
- Run `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npx cap sync android`, and `.\gradlew.bat assembleDebug` (using discovered JDK 21 at `C:\Users\gck31\.jdks\jbr-21.0.11`) to produce and verify `app-debug.apk`.
- Output `Tasks/zento-glance-widget-interactive-and-release/validation-packet.md`.
