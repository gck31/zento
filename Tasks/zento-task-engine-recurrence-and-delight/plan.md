# Plan: `zento-task-engine-recurrence-and-delight`

## Scope & Files

### 1. Offline-First Storage, Recurrence & Streak (`apps/web/src/`)
- **Modify `apps/web/src/types/todo.ts`:**
  - Expand `RecurrenceRule` to `'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly'`.
- **Create `apps/web/src/db/recurrence.ts`:**
  - Pure `computeNextDueAt`, `buildNextOccurrence`, `resolveDatePresetIso`, `toDateInputValue`, `fromDateInputValue`, and `RECURRENCE_OPTIONS`.
  - Handles `daily`, `weekdays` (skips Sat/Sun), `weekly`, and `monthly` (clamps end-of-month dates cleanly).
- **Modify `apps/web/src/db/zentoDb.ts`:**
  - Add `updateTodoItem` and `restoreTodoItem`, and return deleted item from `softDeleteTodoItem` for Undo support.
  - Enhance `toggleTodoCompleted` inside a Dexie `rw` transaction to:
    - Spawn the next occurrence when completing a recurring task (`completed: false`, `snoozeCount: 0`, rolled `dueAt`, `_dirty: 1`).
    - Persist `streak_count` and `streak_last_date` in `db.meta` (`_dirty: 1`, `updated_at`).
    - Return `{ completed, spawned, streakUpdated, streakCount, clearedAll }`.
  - Export `getEffectiveStreak(metaRows)` and `snoozePresetIso(preset)`.
- **Modify `apps/web/src/sync/syncMapper.ts`:**
  - Map `'weekdays'` alongside `'daily' | 'weekly' | 'monthly'`.
- **Verify `sync-server/app/db.py` & `sync-server/app/sync.py`:**
  - Confirm `due_at`, `recurrence`, `snooze_count`, `category`, `bucket`, and `is_deleted` round-trip cleanly via `POST /api/sync`.

### 2. Frontend UI, Gestures & Delight (`apps/web/src/components/`, `apps/web/src/App.tsx`)
- **Modify `apps/web/src/components/QuickAddForm.tsx`:**
  - Add quick-select **Due Date** chips (`Today`, `Tomorrow`, `Next Week`, styled `<input type="date">` with Light/Dark `color-scheme` parity), **Recurrence** chips (`None`, `Daily`, `Weekdays`, `Weekly`, `Monthly`), and quick **Category** input/chips while keeping 1-tap `Seal` CTA (`min-h-[44px]`).
- **Create `apps/web/src/components/TaskEditSheet.tsx`:**
  - Portaled to `document.body` (`z-50`, above `TabBar`).
  - Dismissible via backdrop tap, pull-down-at-top gesture, `Escape`, and `zento:android-back`.
  - Edits title, profile (`Personal` <-> `Work`), bucket (`Today`, `Inbox`, `Horizon`), category, due date, recurrence, and **Delete** (triggers 5s **Undo** toast).
- **Modify `apps/web/src/components/TaskList.tsx`:**
  - Add `data-no-tab-swipe="true"` horizontal swipe-to-act rows: swipe right -> Complete (`navigator.vibrate?.(10)`), swipe left -> open Snooze presets (`+3h`, `Tomorrow`, `Next Week`), preserving `>= 44px` tap buttons for desktop/tap accessibility.
  - Display recurrence badge and `tabular-nums` due/overdue/snooze metadata.
- **Modify `apps/web/src/components/AppHeader.tsx`:**
  - Add compact `tabular-nums` **Streak flame pill** while keeping `360px` mobile header overflow-free.
- **Create `apps/web/src/components/CelebrationBurst.tsx`:**
  - GPU-only (`transform` + `opacity`) confetti/fireworks burst (`pointer-events-none`, `prefers-reduced-motion` guarded) triggered on task completion, streak extension, or clearing all tasks.
- **Modify `apps/web/src/App.tsx`:**
  - Wire QuickAdd state, `TaskEditSheet`, 5s Delete **Undo** toast, `streakCount`, `CelebrationBurst`, and `zento:android-back` / `Escape` unwinding order (`TaskEditSheet` -> `envelopePayload` -> `undoToast` -> `composerOpen` -> non-home tab).
