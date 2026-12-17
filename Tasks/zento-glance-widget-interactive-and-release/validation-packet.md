# Validation Packet: `zento-glance-widget-interactive-and-release`

## 1. What Changed

### Panda Mood Vector Drawables (`apps/web/android/app/src/main/res/drawable/`)
- Added 6 Android Vector Drawables matching `PandaMascot.tsx` expressions with **zero red accents**:
  - `ic_panda_celebratory.xml` (happy `^ ^` curved eyes, wide smile, sky/emerald sparkles)
  - `ic_panda_happy.xml` (bright round eyes, warm smile, sky sparkle)
  - `ic_panda_idle.xml` (calm centered eyes, steady smile)
  - `ic_panda_sad.xml` (downturned frown, sky-blue teardrop)
  - `ic_panda_scolding.xml` (shifted side-eye pupils, flat skeptical mouth, amber brow)
  - `ic_panda_angry.xml` (furrowed amber brows, purple ear tint, scowl mouth)

### Interactive Widget Store, Queue, Actions, & Background Worker
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt`**:
  - Extended `ProfileView` and task parsing to support structured `TaskEntry(id, title, dueAt, snoozeCount)` objects with backward-compatible fallback for string-only arrays, plus `streak` and `lastInteractionAt`.
  - Added `@Synchronized` offline `pending_actions_json` queue (`complete` / `snooze` with `taskId`, `timestamp`, `nextDueAt`), `enqueueAndApplyAction()` (optimistic local snapshot update so widget UI responds immediately), atomic `drainPendingActions()`, and `recalculateTimeMoods()` (triggers `angry` when any open task's `dueAt < now`, or `sad` when `lastInteractionAt` > 6h ago with open tasks). Uses API-24-safe UTC ISO `SimpleDateFormat`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt`**:
  - Exposed `@PluginMethod fun drainPendingActions(call: PluginCall)` returning queued actions and clearing the queue atomically.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/CompleteTaskAction.kt` & `SnoozeTaskAction.kt`**:
  - Created Glance `ActionCallback` handlers keyed by `WidgetActionParams.TASK_ID` that enqueue & optimistically update `WidgetStore` and call `ZentoGlanceWidget().updateAll(context)`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`**:
  - Rendered mood-matched Panda `Image(ImageProvider(moodDrawableRes(v.mood)))` (`44.dp`), streak count, mood label, `>= 44.dp` **Switch Personal / Work** button (`ToggleProfileAction`, no horizontal swipe), and top 3 open tasks with `40.dp` **Complete** (`✓`) and **Snooze** (`+1d`) buttons.
  - Fixed `actionStartActivity` import (`androidx.glance.action.actionStartActivity` instead of `androidx.glance.appwidget.action.actionStartActivity`) so reified `actionStartActivity<MainActivity>()` compiles cleanly under Glance 1.1.1.
- **`apps/web/android/app/build.gradle`, `ZentoWidgetRefreshWorker.kt`, `ZentoGlanceWidgetReceiver.kt`, & `MainActivity.kt`**:
  - Added `androidx.work:work-runtime-ktx:2.10.0`.
  - Implemented `ZentoWidgetRefreshWorker` (`CoroutineWorker`) scheduled every 30 minutes via `WorkManager.enqueueUniquePeriodicWork("zento_widget_mood_refresh", ExistingPeriodicWorkPolicy.KEEP, ...)` from both `MainActivity.onCreate` and `ZentoGlanceWidgetReceiver.onEnabled`.

### JS Bridge & Dexie Drain (`apps/web/src/native/`, `apps/web/src/App.tsx`)
- **`apps/web/src/native/widgetBridge.ts`**: Added `WidgetTaskItem`, `PendingWidgetAction`, `streak`, `lastInteractionAt`, and `drainPendingWidgetActions()`.
- **`apps/web/src/native/useWidgetSync.ts` & `apps/web/src/App.tsx`**: Drains queued widget actions on mount and `visibilitychange` (`visible`) BEFORE pushing a new snapshot—applying `complete` (guarded against double-toggling already completed items) and `snooze` into Dexie (`updated_at`, `_dirty = 1`) so offline-first sync stays consistent—and includes `streakCount` and `lastInteractionAt` in pushed snapshots.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 34 files, 40ms) |
| TypeScript | `cd apps/web && npx tsc --noEmit` | Passed (exit `0`) |
| Production Build | `cd apps/web && npm run build` | Passed (`index-DkEbKwra.js 288.06 kB`, `framer-motion 149.78 kB`, `dexie 106.51 kB`, `lucide-react 11.40 kB`, CSS `30.71 kB`; **0 `> 500 kB` warnings**) |
| Mojibake & Size Scan | Python UTF-8 + line-count scan over `apps/web/src` | Passed (`MOJIBAKE_HITS=0`, `OVER_350=[]`) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.149s`, assets & plugins synced) |
| Android Debug APK | `JAVA_HOME=C:\Users\gck31\.jdks\jbr-21.0.11` + `.\gradlew.bat assembleDebug --no-daemon` | Passed (`BUILD SUCCESSFUL in 1m 4s`, 95 tasks) |

---

## 3. Manual Test Checklist (iQOO Neo 10 / OriginOS 7)
1. **Install Debug APK:**
   ```powershell
   adb install -r d:\Projects\zento\apps\web\android\app\build\outputs\apk\debug\app-debug.apk
   ```
2. **Place & Test Glance Widget:** Long-press home screen -> Widgets -> **Zento**, add a task in the app, and confirm the widget displays the Panda mood drawable, streak, and top 3 tasks.
3. **Offline Widget Actions -> Dexie Drain:** Close/swipe away Zento, tap `✓` (**Complete**) and `+1d` (**Snooze**) directly on the widget (verify immediate optimistic UI update), reopen Zento, and confirm Dexie reflects the completion/snooze (`_dirty = 1`) and syncs on **Sync Now**.
4. **Profile Switch & Background Mood Refresh:** Tap **Switch Work / Personal** on the widget (button tap, no horizontal swipe), confirm instant palette/task switch, and verify overdue/idle mood refresh updates the Panda drawable (`ic_panda_angry.xml` / `ic_panda_sad.xml`).
5. **OriginOS 7 Background Permissions:** Enable **Allow high background activity**, **Auto-start**, and lock Zento in Recents so `WorkManager` periodic updates fire reliably.

---

## 4. Release Build Notes
To build a signed release APK/AAB in Android Studio or CLI, configure `signingConfigs.release` in `apps/web/android/app/build.gradle` with a local keystore (gitignored via `*.jks` / `*.keystore` in `.gitignore`) and run `.\gradlew.bat assembleRelease` or `.\gradlew.bat bundleRelease`.
