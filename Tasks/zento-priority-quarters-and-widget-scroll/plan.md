# Plan: `zento-priority-quarters-and-widget-scroll`

## Goal
Upgrade Zento's task prioritization, time-of-day emotional intelligence, and Android Task Board Glance widget without adding manual complexity:
1. Deterministic weighted auto-sort for pending tasks (`01`–`03` focus rank indicators) and `completedAt DESC` section for completed tasks (unchecking restores exact prior pending position).
2. 1-tap **Day-Quarter (`dueWindow`)** windows (`morning` | `afternoon` | `evening` | `night`, default `night`/Tonight) driving a progressive emotional arc (`idle` -> `supportive` -> `observative` -> `happy` -> `celebratory` -> `sad` -> `scolding` -> `angry` -> `devastated`).
3. Scrollable Jetpack Glance `LazyColumn` in `ZentoGlanceWidget` showing up to 25 pre-sorted open tasks so tall widgets fill cleanly.

## Files to Create / Modify

### Types, Storage, & Pure Logic (`apps/web`)
- `apps/web/src/types/todo.ts`: Add `DueWindow`, optional `dueWindow?: DueWindow` on `TodoItem`, extend `MascotMood` with `'supportive' | 'observative' | 'devastated'`.
- `apps/web/src/db/prioritySort.ts` *(new)*: Pure module exporting `DUE_WINDOW_OPTIONS`, `getDueWindowBounds`, `classifyTaskDueState`, `isTaskOverdue`, `computeTaskUrgency`, `partitionAndSortTasks`.
- `apps/web/src/db/zentoDb.ts`: Accept/persist optional `dueWindow` in `createTodoItem` (defaults to `'night'` when `dueAt` is set) and `TodoPatch`/`updateTodoItem`. Keep Dexie schema version intact (non-indexed optional property, zero destructive wipe).
- `apps/web/src/mascot/mascotEngine.ts`: Implement day-quarter emotional arc (`devastated` past-day overdue, `angry` passed window today, `sad` final 2h of window / final 3h of day / 6h idle, `scolding` snooze >= 3, `happy` momentum, `observative` active window or snooze 1–2, `supportive` later-today task, `idle` fallback).
- `apps/web/src/sync/syncMapper.ts`: Map `dueWindow` <-> `due_window` with strict validation.

### Sync Server (`sync-server`)
- `sync-server/app/db.py`: Add `due_window TEXT` to `SCHEMA` and `COLUMNS`, plus idempotent `ALTER TABLE todos ADD COLUMN due_window TEXT` in `_ensure_columns`.
- `sync-server/app/sync.py`: Add `due_window: Optional[str] = None` to `TodoRow` and validate in `_row_value`.

### Frontend UI (`apps/web/src`)
- `apps/web/src/components/PandaMascot.tsx`: Add `MOOD_MOTION` entries and safe WebP fallback mapping (`supportive`/`observative` -> `idle`, `devastated` -> `sad`).
- `apps/web/src/components/TaskComposerSheet.tsx`: Add compact 1-tap `Time of Day` picker (`Morning`, `Afternoon`, `Evening`, `Tonight`) inside the `Due` drawer (`>= 40px` targets, Light/Dark parity, default `night`).
- `apps/web/src/components/TaskEditSheet.tsx`: Add compact 1-tap `Time of Day` picker in Due Date section; hide `Snoozed 0x` subtitle.
- `apps/web/src/components/TaskList.tsx`: Support `showFocusRank` (`01`–`03` `tabular-nums` indicator on top 3 pending), optional `completedItems` section (`completedAt DESC`), day-quarter-aware due status labels, and suppress `Snoozed 0x`.
- `apps/web/src/components/ScheduleView.tsx`: Use `partitionAndSortTasks` and day-quarter `classifyTaskDueState` to separate overdue/today/tomorrow/week/upcoming/unscheduled pending items and show a `Completed` section in `completedAt DESC` order.
- `apps/web/src/components/HomeSummary.tsx`: Use `isTaskOverdue` so `Tonight` tasks never inflate morning overdue counts.
- `apps/web/src/App.tsx`: Wire `partitionAndSortTasks` into `Today`, pass `dueWindow` from `ComposerDraft` into `createTodoItem`, and pass live `nowMs` tick cleanly.

### Android Glance Widget (`apps/web/src/native` + `apps/web/android`)
- `apps/web/src/native/widgetBridge.ts`: Add optional `dueWindow?: DueWindow` on `WidgetTaskItem`.
- `apps/web/src/native/useWidgetSync.ts`: Pre-sort open tasks via `partitionAndSortTasks`, raise cap from `3` to `25`, include `dueWindow`, and use `isTaskOverdue`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt`: Add `dueWindow` to `TaskEntry`, cap parsed tasks at `25`, extend `normalizeMood` with `supportive`/`observative`/`devastated`, update `recalculateTimeMoods` for day-quarter windows (past-day `devastated`, passed window today `angry`, final 2h/3h or idle `sad`).
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt`: Map `supportive`/`observative` -> `img_panda[_work]_idle` + `bg_widget_mood_idle`, `devastated` -> `img_panda[_work]_sad` + `bg_widget_mood_sad`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt`: Map `devastated` to sad launcher alias; `supportive`/`observative` fall through to default alias.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`: Replace static `v.tasks.take(3).forEach` with Glance `LazyColumn` + `items`, displaying up to 25 tasks while keeping `✓` (`40.dp`), `+1d` (`40.dp`), `Switch Work / Personal` (`44.dp`), and pinned footer working cleanly.

### Verification
- New unit tests in `apps/web/tests/priority-quarters.test.ts` covering:
  1. Complete -> moves to `completed[0]` (`completedAt DESC`); uncheck -> restores exact prior pending index.
  2. Urgency ordering: overdue > passed-today > due-soon-quarter > snoozed > later-today > tomorrow > this week > unscheduled.
  3. Day-quarter emotional arc: morning check on `Tonight` returns `supportive` (never `angry`); crossing `Morning` at 1 PM returns `angry`; past-day overdue returns `devastated`; final 2h of window / final 3h of day returns `sad`.
- Commands: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `sync-server` `py_compile` + idempotent migration smoke test, `npx cap sync android`, `.\gradlew.bat assembleDebug assembleRelease --no-daemon` (0 errors, 0 `flatDir` warnings).
- Output `Tasks/zento-priority-quarters-and-widget-scroll/validation-packet.md`.

## Offline-First & Migration Notes
- Dexie remains the offline source of truth; `dueWindow` is optional so existing local records seamlessly default to `'night'` when a `dueAt` is present.
- `sync-server` uses an idempotent `ALTER TABLE` check in `_ensure_columns`, so existing `zento.db` files migrate cleanly on startup without losing rows.
- All widget updates remain fault-isolated (`Mutex` + `try/catch`) with safe fallback drawables for R8 shrinking.
