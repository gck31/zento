# Plan: `zento-vault-schedule-and-wrapup`

## Scope & Files

### 1. Schema, Dexie Offline Store, & SQLite Migration
- **Modify `apps/web/src/types/todo.ts`:**
  - Update `TabId` to `'today' | 'vault' | 'home' | 'schedule' | 'sync'`.
  - Add optional `notes?: string` and `progress?: number` (`0`–`100`) to `TodoItem`.
- **Modify `apps/web/src/db/zentoDb.ts`:**
  - Support `notes` and clamped `progress` in `createTodoItem` and `updateTodoItem`.
  - Export `LAST_WRAPUP_DATE_KEY = 'last_wrapup_date'` and `completeEveningWrapUp()`.
- **Modify `apps/web/src/sync/syncMapper.ts`:**
  - Map `notes` and `progress` in `ServerTodo`, `toServer()`, and `fromServer()`.
- **Modify `sync-server/app/db.py` & `sync-server/app/sync.py`:**
  - Add `notes TEXT NOT NULL DEFAULT ''` and `progress INTEGER NOT NULL DEFAULT 0` to `SCHEMA` and `COLUMNS`.
  - Add idempotent `ALTER TABLE` column check in `init_db()` using `PRAGMA table_info(todos)` so existing SQLite DBs upgrade without data loss.
  - Add `notes` and `progress` to `TodoRow` and normalize during `merge()`.

### 2. Navigation, Vault, Schedule, & Evening Wrap-Up UI
- **Modify `apps/web/src/components/TabBar.tsx`:**
  - Map 5 tabs to `Today` (`today`), `Vault` (`vault`), raised center `Home` (`home`), `Schedule` (`schedule`), and `Sync` (`sync`).
- **Modify `apps/web/src/components/HomeSummary.tsx`:**
  - Update quick-nav pills to `Today`, `Vault`, `Schedule`.
  - Add 1-tap **Evening Wrap-Up** CTA card/button showing `"Wrapped for today ✓"` when completed today.
- **Create `apps/web/src/components/VaultView.tsx`:**
  - Segmented toggle (`min-h-[40px]`): **Ideas / Scratchpad** (`bucket === 'inbox'`) and **Goals** (`bucket === 'goal'`).
  - Ideas cards with `notes` preview, 1-tap **Promote to Today** (`min-h-[44px]`, `navigator.vibrate?.(10)` + seal feedback), and tap-to-edit.
  - Goals cards with `tabular-nums` progress bar (`0%`–`100%`), `-10%` / `+10%` (`min-h-[40px]`) steppers, and tap-to-edit.
- **Create `apps/web/src/components/ScheduleView.tsx`:**
  - Segmented filter (`min-h-[40px]`): **Timeline** (`Overdue`, `Today`, `Tomorrow`, `This Week`, `Upcoming`, `Unscheduled`) and **Recurring** (`recurrence !== 'none'`), reusing `TaskList`.
- **Create `apps/web/src/components/EveningWrapUpSheet.tsx`:**
  - Portaled to `document.body` (`z-50`), dismissible via backdrop, pull-down-at-top, `Escape`, and `zento:android-back`.
  - Displays today's wins (`tabular-nums`), remaining `Today` tasks with 1-tap **Done**, **Tomorrow**, or **To Ideas**, and **Finish Wrap-Up** CTA (`min-h-[44px]`).
- **Modify `apps/web/src/components/QuickAddForm.tsx` & `TaskEditSheet.tsx`:**
  - Add `notes` field (and `progress` controls for `goal` items in `TaskEditSheet.tsx`) with Light/Dark parity and `<= 350` lines per file.
- **Modify `apps/web/src/App.tsx`:**
  - Wire `vault`, `schedule`, `EveningWrapUpSheet`, `wrappedToday`, goal progress stepping, and idea promotion while staying `<= 350` lines.
