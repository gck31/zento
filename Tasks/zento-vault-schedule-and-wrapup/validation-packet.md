# Validation Packet: `zento-vault-schedule-and-wrapup`

## 1. What Changed

### Schema, Offline-First Dexie Store, & SQLite Migration
- **`apps/web/src/types/todo.ts`**: Updated `TabId` to `'today' | 'vault' | 'home' | 'schedule' | 'sync'` and added optional `notes?: string` and `progress?: number` (`0`–`100`) to `TodoItem`.
- **`apps/web/src/db/zentoDb.ts`**: Extended `createTodoItem` and `updateTodoItem` with `notes` and clamped `progress` (`0..100`); added `LAST_WRAPUP_DATE_KEY = 'last_wrapup_date'` and `completeEveningWrapUp()` persisting `YYYY-MM-DD` to `db.meta`. Existing `zento_offline_db` rows remain 100% compatible without a destructive version migration.
- **`apps/web/src/sync/syncMapper.ts`**: Mapped `notes` and `progress` across `ServerTodo`, `toServer()`, and `fromServer()`.
- **`sync-server/app/db.py` & `sync-server/app/sync.py`**: Added `notes TEXT NOT NULL DEFAULT ''` and `progress INTEGER NOT NULL DEFAULT 0` to `SCHEMA` and `COLUMNS`, added idempotent `_ensure_columns()` (`PRAGMA table_info(todos)` + `ALTER TABLE`) in `init_db()` so legacy SQLite databases upgrade cleanly with zero data loss, and normalized `notes`/`progress` in `TodoRow` / `merge()`.

### 5-Tab Navigation, Vault, Schedule, & Evening Wrap-Up
- **`apps/web/src/components/TabBar.tsx`**: Upgraded the 5-tab bottom bar to `Today` (`today`), `Vault` (`vault`), raised center `Home` (`home`, `56px`), `Schedule` (`schedule`), and `Sync` (`sync`).
- **`apps/web/src/components/HomeSummary.tsx`**: Updated quick-nav pills (`Today`, `Vault`, `Schedule`) and added a 1-tap **2-Min Evening Wrap-Up** card showing open `Today` count or `"Wrapped for today ✓"` once completed today.
- **`apps/web/src/components/VaultView.tsx`**: Added segmented **Ideas / Scratchpad** (`bucket === 'inbox'`) and **Goals** (`bucket === 'goal'`) views. Ideas show `notes` previews, 1-tap **Promote** (`bucket -> 'today'`, `navigator.vibrate?.(10)`, envelope seal feedback), and tap-to-edit; Goals show `tabular-nums` progress bars (`0%`–`100%`), `-10%` / `+10%` steppers (`min-h-[40px]`), and tap-to-edit.
- **`apps/web/src/components/ScheduleView.tsx`**: Added segmented **Timeline** (`Overdue`, `Today`, `Tomorrow`, `This Week`, `Upcoming`, `Unscheduled`) and **Recurring** (`recurrence !== 'none'`) views reusing `TaskList` for consistent swipe/complete/snooze/edit interactions.
- **`apps/web/src/components/EveningWrapUpSheet.tsx`**: Created portaled (`document.body`, `z-50`) wrap-up ritual sheet dismissible via backdrop tap, pull-down-at-top, `Escape`, and `zento:android-back`, summarizing today's wins + streak, offering 1-tap **Done**, **Tomorrow**, and **To Ideas** actions for remaining `Today` tasks, and a **Finish Wrap-Up** CTA saving `last_wrapup_date` and firing `CelebrationBurst`.
- **`apps/web/src/components/QuickAddForm.tsx` & `apps/web/src/components/TaskEditSheet.tsx`**: Added optional `notes` textarea (plus `progress` slider for `goal` items in `TaskEditSheet`).
- **`apps/web/src/components/MascotHero.tsx`, `UndoToast.tsx`, `apps/web/src/hooks/useAutoClear.ts`, & `apps/web/src/App.tsx`**: Extracted reusable UI/hook helpers so `App.tsx` stays modular (`345` lines <= `350`).

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Oxlint | `cd apps/web && npm run lint` | Passed (`0 warnings`, `0 errors`, 34 files, 38ms) |
| TypeScript | `cd apps/web && npx tsc --noEmit` | Passed (exit `0`) |
| Production Build | `cd apps/web && npm run build` | Passed (`index-zk6IEjl0.js 287.51 kB`, `framer-motion 149.78 kB`, `dexie 106.51 kB`, `lucide-react 11.40 kB`, CSS `30.71 kB`; **0 `> 500 kB` warnings**) |
| Mojibake & Size Scan | Python UTF-8 + line-count scan over `apps/web/src` | Passed (`MOJIBAKE_HITS=0`, `OVER_350=[]`; max file `App.tsx` = `345` lines) |
| Sync Server Migration & Round-Trip | `python -m py_compile` + live `uvicorn` booted on a seeded legacy SQLite DB without `notes`/`progress` + `POST /api/sync` | Passed (`MIGRATION_AND_ROUNDTRIP_OK`: `ALTER TABLE` preserved `legacy-1` with defaults and synced `goal-1` with `notes` and `progress: 70`) |

---

## 3. Manual Test Checklist
1. **Vault Ideas -> Today:** Open `Vault`, capture an Idea with notes under the options drawer, tap **Promote**, and verify it appears in `Today` with envelope seal feedback.
2. **Vault Goals Progress:** Switch to `Goals` inside `Vault`, add a milestone, tap `+10%` / `-10%` steppers and edit via `TaskEditSheet` slider, and confirm `100%` marks the goal completed with a celebration burst.
3. **Schedule Timeline & Recurring:** Open `Schedule`, inspect tasks grouped across `Overdue`, `Today`, `Tomorrow`, `This Week`, `Upcoming`, and `Unscheduled`, and toggle to **Recurring** to confirm recurring items filter cleanly.
4. **2-Min Evening Wrap-Up:** Tap **2-Min Evening Wrap-Up** on `Home`, triage unfinished `Today` tasks (**Done** / **Tomorrow** / **To Ideas**), tap **Finish Wrap-Up**, and verify `"Wrapped for today ✓"` badge appears and persists after reload.
5. **SQLite Sync Upgrade:** Start `.\scripts\start-sync-server.ps1` against an existing `zento.db`, tap **Sync Now**, and verify goals (`progress`) and scratchpad `notes` sync across devices without errors.
