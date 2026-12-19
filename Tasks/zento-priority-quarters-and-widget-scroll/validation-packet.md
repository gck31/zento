# Validation Packet: `zento-priority-quarters-and-widget-scroll`

## What Changed

### Types, Urgency Engine, & Sync Schema
- `apps/web/src/types/todo.ts`: Added `DueWindow = 'morning' | 'afternoon' | 'evening' | 'night'`, optional `dueWindow?: DueWindow` on `TodoItem`, and extended `MascotMood` with `'supportive' | 'observative' | 'devastated'`.
- `apps/web/src/db/prioritySort.ts` *(new)*: Pure, dependency-free module defining local day-quarter boundaries (`morning` 05:00–12:00, `afternoon` 12:00–17:00, `evening` 17:00–21:00, `night` 21:00–24:00, default `'night'` / Tonight), `classifyTaskDueState`, `isTaskOverdue`, `computeTaskUrgency` (`past_day`: `100 + 15*days`, `today_passed`: `80`, `today_final_2h`: `65`, `today_active`: `45`, `today_later`: `25`, `tomorrow`: `15`, `this_week`: `5`, snooze escalation `12 * min(snoozeCount, 4)`, `createdAt ASC` tie-break), and `partitionAndSortTasks` (`pending` by urgency DESC, `completed` by `completedAt DESC` with `updated_at DESC` fallback).
- `apps/web/src/db/zentoDb.ts`: Persisted optional `dueWindow` in `createTodoItem` (defaults to `'night'` when `dueAt` is set) and `TodoPatch`/`updateTodoItem`. Dexie store schema remains version 1 (non-indexed optional property, zero destructive migration).
- `apps/web/src/sync/syncMapper.ts`: Added `due_window <-> dueWindow` mapping with strict validation via `normalizeDueWindow`.
- `sync-server/app/db.py`: Added `due_window TEXT` to `SCHEMA` and `COLUMNS`, plus idempotent `ALTER TABLE todos ADD COLUMN due_window TEXT` in `_ensure_columns`.
- `sync-server/app/sync.py`: Added `due_window: Optional[str] = None` to `TodoRow` and whitelisted valid windows in `_row_value`.

### Mascot Engine & Frontend UI
- `apps/web/src/mascot/mascotEngine.ts`: Implemented progressive day-quarter emotional arc (`celebratory` -> `devastated` past-day overdue -> `angry` today's `dueWindow` passed -> `scolding` snooze >= 3 -> `sad` final 2h of `dueWindow` / final 3h of day / >= 6h idle -> `happy` momentum -> `observative` active quarter or snooze 1–2 -> `supportive` later-today task -> `idle` default).
- `apps/web/src/components/PandaMascot.tsx`: Added motion specs for `supportive`, `observative`, and `devastated` and mapped fallback WebP assets (`supportive`/`observative` -> `idle`, `devastated` -> `sad`) until dedicated art is sliced in Loop 2.
- `apps/web/src/components/TaskComposerSheet.tsx`: Added `dueWindow` to `ComposerDraft` and a compact 1-tap `Time of Day` picker (`Morning`, `Afternoon`, `Evening`, `Tonight`, `>= 40px` targets, Light/Dark parity, default `night`) inside the `Due` pill drawer.
- `apps/web/src/components/TaskEditSheet.tsx`: Added the same 1-tap `Time of Day` picker in Due Date and hid the `Snoozed 0x` subtitle when `snoozeCount === 0`.
- `apps/web/src/components/TaskList.tsx`: Added `showFocusRank` (`01`–`03` `tabular-nums` focus rank indicators on the top 3 pending items), optional `completedItems` section (`completedAt DESC`), day-quarter-aware due status labels (`Window passed · <Window>`, `Overdue (<date>)`), and suppressed `Snoozed 0x` badges everywhere.
- `apps/web/src/components/ScheduleView.tsx`: Wired `partitionAndSortTasks` and `classifyTaskDueState` into Timeline & Recurring filters with `Completed` sections at the bottom.
- `apps/web/src/components/HomeSummary.tsx`: Switched overdue stat counter to `isTaskOverdue` so `Tonight` tasks never inflate morning overdue counts.
- `apps/web/src/App.tsx`: Wired `partitionAndSortTasks` into `Today`, propagated `dueWindow` from `ComposerDraft`, and added a 30s `nowMs` tick shared across mascot & task list.

### Android Glance Widget
- `apps/web/src/native/widgetBridge.ts`: Added optional `dueWindow?: DueWindow` on `WidgetTaskItem`.
- `apps/web/src/native/useWidgetSync.ts`: Pre-sorted open tasks via `partitionAndSortTasks`, increased cap from `3` to `MAX_WIDGET_TASKS = 25`, included `dueWindow`, and switched overdue count to `isTaskOverdue`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt`: Added `dueWindow` to `TaskEntry`, raised `parseTasks` cap to `MAX_WIDGET_TASKS = 25`, extended `normalizeMood` with `supportive`/`observative`/`devastated`, and updated `recalculateTimeMoods` & `applyOptimisticToProfiles` for day-quarter windows.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt`: Mapped `supportive`/`observative` -> `img_panda[_work]_idle` + `bg_widget_mood_idle` and `devastated` -> `img_panda[_work]_sad` + `bg_widget_mood_sad`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt`: Mapped `devastated` to the sad launcher icon alias (`supportive`/`observative` fall through to default alias).
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`: Replaced the static 3-item `Column` with Jetpack Glance `LazyColumn` + `items` displaying up to 25 pre-sorted tasks, keeping `✓` (`40.dp`), `+1d` (`40.dp`), `Switch Work / Personal` (`44.dp`), and the pinned footer intact.

### Tests
- `apps/web/tests/priority-quarters.test.ts` *(new)*: Covers complete/uncheck position restoration (`completedAt DESC`), weighted urgency ordering & `createdAt ASC` tie-break, day-quarter emotional arc transitions, and static assertions on Glance `LazyColumn` / 25-task cap / fallback drawables.

## Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `npm test` (`apps/web`) | **PASS** — 10/10 tests passed (0 failed, 640.6 ms) |
| Lint | `npm run lint` (`oxlint`) | **PASS** — 0 warnings, 0 errors (46 files) |
| Type-check | `npx tsc --noEmit` (`apps/web`) | **PASS** — exit 0 |
| Web build | `npm run build` (`tsc -b && vite build`) | **PASS** — built in 7.22 s (`dist/` chunks clean) |
| Sync server | `python -m py_compile app\db.py app\sync.py app\main.py` + legacy SQLite idempotent migration smoke test | **PASS** — `MIGRATION_OK {'received': 2, 'applied': 2, 'skipped': 0} {'legacy1': None, 'w1': 'morning', 'w2': None}` |
| Capacitor sync | `npx cap sync android` | **PASS** — finished in 0.158 s |
| Android builds | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** — `BUILD SUCCESSFUL in 2m 38s`, 0 errors, **0 `flatDir` warnings** (`FLATDIR_HITS=0`) |
| APK artifacts | `app-debug.apk` / `app-release-unsigned.apk` | 9,325,723 bytes / 3,330,253 bytes |

## Manual Test Checklist
1. **Composer & Edit Time-of-Day Picker:** Open `+ New` (and edit an existing task), tap `Due`, verify `Morning` / `Afternoon` / `Evening` / `Tonight` buttons are `>= 40px`, legible in both Light & Dark themes, default to `Tonight`, and persist offline across reload.
2. **Focus Rank & Uncheck Position Restore:** Create 4 Today tasks with mixed windows/snoozes. Verify top 3 display subtle `01`–`03` badges and no task shows `Snoozed 0x`. Complete task `02` -> verify it jumps to the top of `Completed`; uncheck it -> verify it returns cleanly to slot `02`.
3. **Day-Quarter Emotional Arc:** Create a task due today with `Tonight` in the morning and verify Zen stays `supportive` (never `angry`). Switch it to `Morning` after 12:00 PM and verify Zen shifts to `angry`; set a past-day date and verify `devastated` (with safe `sad` fallback art).
4. **LAN Sync Migration:** Start `sync-server` against an existing `zento.db` and sync tasks with `dueWindow` between desktop and Android; confirm `due_window` persists cleanly and older rows stay valid with `NULL`.
5. **Android Glance Scrollable Widget:** Place `Zento · Task Board` on the home screen, resize vertically tall with >5 open tasks, verify smooth scrolling up to 25 tasks in priority order, and test `✓`, `+1d`, and `Switch Work / Personal` buttons in-place.

## Trade-offs / Open Questions
- **Dedicated Mascot Art:** `supportive`, `observative`, and `devastated` intentionally map to `idle` / `sad` fallback WebPs and drawables until dedicated art assets are sliced in Loop 2.
- **Unmodified `.gitignore`:** `git status` showed `.gitignore` already had local modifications prior to this loop; it was left untouched.
- **Day-Quarter Boundary Customization:** Quarter hours are fixed local ranges (`05–12`, `12–17`, `17–21`, `21–24`) to avoid settings bloat. Confirm if you want user-configurable wake/sleep anchors later.
- **Widget `recalculateTimeMoods` Overdue Edge:** If more than 25 open tasks exist, urgency sorting guarantees any past-day task is always in the top 25 sent to the widget; `applyOptimisticToProfiles` recomputes `devastated`/`angry` cleanly on in-widget complete/snooze.
