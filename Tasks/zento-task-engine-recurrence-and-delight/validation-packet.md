# Validation Packet: `zento-task-engine-recurrence-and-delight`

## 1. What Changed

### Offline-First Storage, Recurrence & Streak Engine
- **`apps/web/src/types/todo.ts`**: Added `RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly'` and applied it to `TodoItem.recurrence`.
- **`apps/web/src/db/recurrence.ts`**: Added pure recurrence and date helpers (`computeNextDueAt`, `buildNextOccurrence`, `resolveDatePresetIso`, `resolveSnoozePresetIso`, `toDateInputValue`, `fromDateInputValue`, `formatRecurrenceLabel`, `RECURRENCE_OPTIONS`). `weekdays` skips Saturday/Sunday, `monthly` clamps end-of-month days (e.g., Jan 31 -> Feb 28), and overdue completed tasks re-anchor to today's date (preserving time-of-day) so spawned tasks do not start overdue.
- **`apps/web/src/db/zentoDb.ts`**:
  - Added `updateTodoItem(id, patch)` and `restoreTodoItem(id)`, and updated `softDeleteTodoItem(id)` to return the deleted `TodoItem` for Undo support. All mutations update `updated_at`, `_dirty = 1`, and `last_interaction_at`.
  - Upgraded `toggleTodoCompleted(id)` inside a Dexie `rw` transaction to spawn the next occurrence on completion of recurring tasks (`completed: false`, `snoozeCount: 0`, rolled `dueAt`, `_dirty: 1`) and update daily streak metadata (`streak_count`, `streak_last_date`) in `db.meta`.
  - Added `getEffectiveStreak(metaRows)` so broken streaks automatically read as `0`.
- **`apps/web/src/sync/syncMapper.ts`**: Added `'weekdays'` mapping in `fromServer()`.
- **`sync-server/app/db.py` & `sync-server/app/sync.py`**: Verified SQLite schema and LWW merge preserve `due_at`, `recurrence`, `snooze_count`, `category`, `bucket`, and `is_deleted` across `POST /api/sync`.

### Frontend UI, Gestures, & Delight
- **`apps/web/src/components/QuickAddForm.tsx`**: Added quick-select **Due Date** chips (`Today`, `Tomorrow`, `Next Week`, plus styled `<input type="date">` with Light/Dark `color-scheme` parity), **Recurrence** chips (`None`, `Daily`, `Weekdays`, `Weekly`, `Monthly`), and expandable category presets/input.
- **`apps/web/src/components/TaskEditSheet.tsx`**: Created portaled edit sheet (`document.body`, `z-50` above `TabBar`), dismissible via backdrop tap, pull-down-at-top drag gesture, `Escape`, and `zento:android-back`, supporting title, profile (`Personal` <-> `Work`), bucket, category, due date, recurrence, and **Delete** (with 5-second **Undo** toast in `App.tsx`).
- **`apps/web/src/components/TaskList.tsx`**: Added `data-no-tab-swipe="true"` horizontal swipe-to-act rows (swipe right -> Complete with emerald reveal + `navigator.vibrate?.(10)`, swipe left -> Snooze preset strip `+3h` / `Tomorrow` / `Next Week` with amber reveal), preserved `>= 44px` tap buttons, and displayed recurrence badges + `tabular-nums` due/overdue/snooze metadata.
- **`apps/web/src/components/AppHeader.tsx`**: Added compact `tabular-nums` **Streak flame pill** while keeping `360px` viewports overflow-free.
- **`apps/web/src/components/CelebrationBurst.tsx`**: Created lightweight GPU-only (`transform` + `opacity`) particle burst (`pointer-events-none`, `prefers-reduced-motion` guarded) triggered on task completion, streak extension, or clearing all open tasks.
- **`apps/web/src/hooks/useBackUnwind.ts` & `apps/web/src/App.tsx`**: Extracted `useBackUnwind` to keep `App.tsx` modular (`310` lines <= `350`), wired QuickAdd state, `TaskEditSheet`, 5s Undo toast, `CelebrationBurst`, and `streakCount`.
- **`apps/web/src/index.css`**: Wrapped `.zento-card` / `.zento-glass` in `@layer components` so utility radius overrides (`rounded-t-3xl` on `TaskEditSheet`) apply cleanly.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 28 files, 49ms) |
| TypeScript | `cd apps/web && npx tsc --noEmit` | Passed (exit `0`) |
| Production Build | `cd apps/web && npm run build` | Passed (`index-09vUwDBA.js 270.70 kB`, `framer-motion 149.78 kB`, `dexie 106.51 kB`, `lucide-react 10.20 kB`, CSS `28.61 kB`; **0 `> 500 kB` warnings**) |
| Mojibake & Size Scan | Python UTF-8 + line-count scan over `apps/web/src` | Passed (`MOJIBAKE_HITS=0`; max file `App.tsx` = `310` lines) |
| Recurrence Rollover | Node 24 direct TS execution of `computeNextDueAt` | Passed (`RECURRENCE_OK`: `weekdays` Fri->Mon, `monthly` Jan 31->Feb 28, `daily`, `weekly`) |
| Sync Server Syntax & Round-Trip | `python -m py_compile` + live `POST /api/sync` on temp SQLite DB | Passed (`received: 2, applied: 2, total: 2`, preserved `due_at`, `recurrence: weekdays/monthly`, `snooze_count`, `category`, `bucket`, `is_deleted: 1`) |

---

## 3. Manual Test Checklist
1. **Quick-Add Chips & Recurrence Rollover:** Open `Today`, tap `Tomorrow` + `Weekdays` chips, add `"Standup"`, complete it via checkbox or right-swipe, and verify a celebration burst fires, the streak pill increments to `1`, and the next weekday occurrence spawns automatically (`completed: false`, `snoozeCount: 0`).
2. **Swipe-to-Snooze & Edit Sheet Undo:** Swipe left on a task card (or tap `Snooze`) and pick `+3h` / `Next Week`; then tap the task body to open `TaskEditSheet`, change profile/due date/recurrence or tap **Delete**, and verify the 5-second **Undo** toast restores the task cleanly.
3. **Android Back & Pull-Down Dismissal:** Open `TaskEditSheet` on mobile/emulator and test backdrop tap, pull-down-at-top, `Escape`, and hardware Back (`zento:android-back`) to confirm it dismisses cleanly without exiting the app.
4. **LAN Sync Round-Trip:** Run `.\scripts\start-sync-server.ps1`, sync tasks with `weekdays` recurrence, custom `dueAt`, and soft-deleted rows (`is_deleted = 1`), and verify they sync cleanly to another browser/device.

---

## 4. Learned Guardrails
- **React 19 / Oxlint `react(set-state-in-effect)`:** Avoid resetting form state inside `useEffect` when opening a sheet or triggering a burst; mount the inner sheet keyed by `${task.id}-${task.updated_at}` and derive burst particles from an auto-cleared prop instead.
- **Tailwind v4 `@layer components`:** Custom surface classes (`.zento-glass`, `.zento-card`) must live inside `@layer components` so utility classes like `rounded-t-3xl` on modal sheets are not overridden by cascade order.
