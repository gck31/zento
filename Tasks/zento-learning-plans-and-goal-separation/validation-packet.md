# Validation Packet: `zento-learning-plans-and-goal-separation`

## What Changed

### Data Model & Sync Server
- `apps/web/src/types/todo.ts` — Added optional additive `TodoItem` fields: `goalId`, `planStepKey`, `planOrder`, `planContentHash`, `planUpdated`.
- `apps/web/src/sync/syncMapper.ts` — Mapped `goal_id`, `plan_step_key`, `plan_order`, `plan_content_hash`, and `plan_updated` bidirectionally between Dexie and SQLite sync payloads.
- `sync-server/app/db.py` — Added the 5 columns to `SCHEMA`, `COLUMNS`, and idempotent `ALTER TABLE` migrations in `_ensure_columns`.
- `sync-server/app/sync.py` — Added matching optional fields to `TodoRow` and normalized `plan_updated` to `0`/`1` in `_row_value`.

### Pure Learning Plan Engine & Dexie Transactions
- `apps/web/src/db/learningPlanParser.ts` *(new)* — Pure JSON (`{ steps: [...] }` or bare array) & Markdown checklist (`- [ ] Title | YYYY-MM-DD | notes` / numbered steps) parser, deterministic dual-lane FNV-1a `computePlanContentHash`, `slugifyStepKey` with duplicate disambiguation, and `AI_PLAN_PROMPT_TEMPLATE`.
- `apps/web/src/db/learningPlan.ts` *(new)* — Pure `diffLearningPlan`, DST-safe `computeRippleShift` / `computeCalendarDayDelta`, `sortPlanSteps`, `computeGoalProgress`, `isStandaloneDailyTask`, `filterDailyTodoItems`, `getNextActiveGoalSteps`, and `buildWidgetTaskList`.
- `apps/web/src/db/learningPlanOps.ts` *(new)* — Transactional Dexie helpers: `recalcGoalProgressInTx`, `applyLearningPlanUploadWithDb`, `shiftGoalPlanDatesWithDb`, and `revertRipplePatchesWithDb`.
- `apps/web/src/db/zentoDb.ts` — Upgraded Dexie schema to version 2 (adding `goalId` index without wiping v1 data), re-exported `applyLearningPlanUpload`, `shiftGoalPlanDates`, and `revertRipplePatches`, cleared `planUpdated: false` on completion, and auto-recalculated parent Goal `progress` on plan step toggle/update/delete/restore.

### Frontend UI & Separation Views
- `apps/web/src/components/GoalPlanUploadSheet.tsx` *(new)* — Portaled via shared `<BottomSheet>` (`BACK_PRIORITY.SHEET`), supporting `.json`/`.md` file upload or direct paste, 1-tap **Copy AI Prompt**, inline parse errors, and live **Diff Preview** (`+N new · M updated (reverts to todo) · K unchanged · R removed`).
- `apps/web/src/components/GoalPlanCard.tsx` *(new)* — Goal card with `tabular-nums` progress bar, `Import Plan`/`Update Plan` button (`>= 44px`), expandable sequential checklist (`Step 1/N`, due dates, checkboxes, `Updated` pill), and manual `-10%`/`+10%` controls when no plan exists.
- `apps/web/src/components/GoalFocusSection.tsx` *(new)* — Dedicated **Goal Focus** section projecting only the single earliest incomplete step per planned Goal (`Goal Title · Step X/Y` pill + `Updated` badge) using `<SwipeTaskRow>`.
- `apps/web/src/components/VaultView.tsx` — Renders `<GoalPlanCard>` under Goals while keeping `<span>Ideas</span>` intact.
- `apps/web/src/components/TodayFolderView.tsx` — Filters the Daily Todo folder strictly to standalone tasks (`bucket === 'today' && !goalId`) and renders `<GoalFocusSection>` separately below it.
- `apps/web/src/components/HomeSummary.tsx` — Uses standalone daily task counts (`Daily`, `Snoozed`, `Overdue`, wrap-up subtitle) and renders a compact **Goal Focus** band separate from daily tasks.
- `apps/web/src/components/SwipeTaskRow.tsx` — Added optional `metaBadge` pill and subtle `Updated` pill for reverted plan steps.
- `apps/web/src/components/UndoToast.tsx` — Extended `UndoAction` with `{ type: 'ripple', count, patches }` (`Shifted N upcoming step(s)` · `Keep single`).
- `apps/web/src/components/AppOverlays.tsx` & `apps/web/src/App.tsx` — Wired `GoalPlanUploadSheet`, ripple shift on due-date edit and snooze, and 1-tap cascade undo.

### Android Glance Widget
- `apps/web/src/native/widgetBridge.ts` — Added optional `goalTitle` and `stepLabel` to `WidgetTaskItem`.
- `apps/web/src/native/useWidgetSync.ts` — Switched snapshot projection to `buildWidgetTaskList` (standalone daily tasks first, then 1 next incomplete step per planned Goal; raw `goal`/`inbox` excluded).
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt` — Parses optional `goalTitle`/`stepLabel` JSON keys.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt` — Prepends `goalTitle · stepLabel` to row metadata when present.

### Tests
- `apps/web/tests/learning-plan.test.ts` *(new)* — Covers all 5 acceptance criteria plus static UI/Kotlin/sync-server guards.
- `apps/web/tests/priority-quarters.test.ts` — Updated widget sync assertion to verify `buildWidgetTaskList` in `useWidgetSync.ts` and `partitionAndSortTasks` in `learningPlan.ts`.

## Verification Results
- `npm test` (`apps/web`): **PASS** — 35/35 passed, 0 failed (`learning-plan.test.ts` 6/6, `batch-c.test.ts` `<= 350` lines/file & zero mojibake passed; max file size in `apps/web/src` is `zentoDb.ts` at 347 lines).
- `npm run lint` (`oxlint`): **PASS** — 0 warnings, 0 errors across 66 files.
- `npx tsc --noEmit`: **PASS** — 0 errors.
- `npm run build` (`tsc -b && vite build`): **PASS** — 0 `> 500 kB` warnings (largest chunk `index-DnaCbB9p.js` at `354.56 kB` / `105.24 kB` gzip).
- `sync-server`:
  - `python -m py_compile app/db.py app/sync.py app/main.py`: **PASS** (exit 0).
  - Legacy SQLite `ALTER TABLE` idempotent migration + `sync.merge` smoke test (via `sync-server/.venv/Scripts/python.exe`): **PASS** (`MIGRATION_SMOKE_OK 20 ... sync_merge: True`).
- `npx cap sync android`: **PASS** (`Sync finished in 0.336s`).
- `.\gradlew.bat assembleDebug assembleRelease --no-daemon`: **PASS** (`BUILD SUCCESSFUL in 2m 44s`, `147 actionable tasks: 25 executed, 122 up-to-date`, `flatDir hits: 0`).

## Manual Test Checklist
1. **Import Plan (Vault → Goals):** Create a Goal, tap `Import Plan`, tap `Copy AI Prompt`, paste a Markdown checklist (`- [ ] Step A | 2026-12-27 | Notes`), verify the Diff Preview, and tap `Import Plan`. Expand `View Steps (N)` to verify sequential numbering and `0%` progress.
2. **Smart Diff-Sync Re-upload:** Check off Step 1 and Step 2 (confirm progress updates automatically). Tap `Update Plan`, modify Step 2's notes, add Step 3, and remove an unused step. Verify preview shows `+1 new · 1 updated (reverts to todo) · 1 unchanged · 1 removed`. Confirm Step 1 stays completed, Step 2 reverts to unchecked with an `Updated` pill, and progress recalculates.
3. **Auto-Ripple + 1-Tap Undo:** Edit or snooze Step 2 forward by `+3d`. Verify downstream incomplete steps shift by `+3d` while completed Step 1 stays untouched, and `UndoToast` displays `Shifted N upcoming step(s)` with `Keep single`. Tap `Keep single` to revert the cascade.
4. **Daily Todo vs Goal Focus Separation:** Open `Today` and `Home`. Confirm raw Goals and Ideas never appear in the Daily Todo folder or stats, and that only the **1 next incomplete step** per planned Goal appears under **Goal Focus**. Complete it and verify the next step promotes automatically.
5. **Android Widget Board & Light/Dark 360px Check:** Confirm `Zento · Task Board` displays standalone daily tasks first followed only by each planned Goal's single next active step tagged `Goal Title · Step X/Y` (no raw Goals/Ideas). Verify zero horizontal overflow and crisp contrast in both Light and Dark themes at `360px`.

## Trade-offs / Open Questions
- **Step key stability in Markdown:** JSON plans accept explicit `"key"` values so renaming a step's title preserves identity and triggers `modified`. Markdown checklist lines derive `planStepKey` from the slugified title (with numeric collision suffixes) for clean UX; renaming a Markdown step's title therefore appears as `removed` + `added` rather than `modified`.
- **Plan step edits vs `EveningWrapUpSheet`:** `EveningWrapUpSheet` still lists all open `bucket === 'today'` items (including active plan steps). If you want Wrap-Up strictly scoped to standalone daily tasks too, that can be a 1-line follow-up using `isStandaloneDailyTask`.
- **Unmodified existing goal cards:** Goals without imported plan steps retain their manual `-10%` / `+10%` progress buttons, and `computeGoalProgress` returns `undefined` when a Goal has 0 active plan steps so manual progress is never overwritten.
