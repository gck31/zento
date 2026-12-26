# Plan: `zento-learning-plans-and-goal-separation`

## Goal
Add a **Learning Guide / Goal Plan** engine to Zento (100% offline-first Dexie + SQLite LAN sync) and strictly separate **Daily Todos** from **Goals & Ideas** across `TodayFolderView`, `HomeSummary`, and the Android Glance `Zento · Task Board` widget.

## Files to Create / Modify

### Backend (`sync-server/app/`)
- `sync-server/app/db.py` — Add `goal_id`, `plan_step_key`, `plan_order`, `plan_content_hash`, `plan_updated` to `SCHEMA`, `COLUMNS`, and idempotent `ALTER TABLE` migration in `_ensure_columns`.
- `sync-server/app/sync.py` — Add matching optional fields to `TodoRow` and normalize in `_row_value`.

### Data Model & Pure Engine (`apps/web/src/`)
- `apps/web/src/types/todo.ts` — Add optional `goalId`, `planStepKey`, `planOrder`, `planContentHash`, `planUpdated` fields to `TodoItem`.
- `apps/web/src/db/learningPlan.ts` *(new)* — Pure module exporting:
  - `parseLearningPlan(input)` (JSON `{ steps }` or bare array, and Markdown checklists `- [ ] Title | YYYY-MM-DD | notes` / numbered steps)
  - `computePlanContentHash(title, notes)` (deterministic FNV-1a hex hash)
  - `diffLearningPlan(existingSteps, incomingSteps)` (`unchanged` / `modified` / `added` / `removed`)
  - `computeRippleShift(planSteps, targetStepId, oldDueAt, newDueAt)` (exact DST-safe calendar-day delta to downstream incomplete steps)
  - `computeGoalProgress(planSteps)`
  - `getNextActiveGoalSteps(allItems)` (single earliest incomplete step per active Goal with `{ goalTitle, stepIndex, totalSteps }`)
  - `filterDailyTodoItems(items)` (`bucket === 'today' && !goalId`)
  - `buildWidgetTaskList(profileItems)` (standalone daily tasks first, then each planned Goal's single next active step)
  - `AI_PLAN_PROMPT_TEMPLATE`
- `apps/web/src/db/learningPlanOps.ts` *(new)* — Transactional Dexie operations (keeps `zentoDb.ts <= 350` lines):
  - `recalcGoalProgressInTx(goalId, ts)`
  - `applyLearningPlanUpload(goalId, parsedSteps)`
  - `shiftGoalPlanDates(taskId, newDueAt)`
  - `revertRipplePatches(patches)`
- `apps/web/src/db/zentoDb.ts` — Upgrade Dexie to version 2 (adding `goalId` index without wiping v1 data), re-export `applyLearningPlanUpload`, `shiftGoalPlanDates`, `revertRipplePatches`, clear `planUpdated: false` on completion, and recalculate parent Goal `progress` on plan step toggle/update/delete/restore.
- `apps/web/src/sync/syncMapper.ts` — Map `goal_id`, `plan_step_key`, `plan_order`, `plan_content_hash`, `plan_updated` bidirectionally.

### Android Widget (`apps/web/`)
- `apps/web/src/native/widgetBridge.ts` — Add optional `goalTitle` and `stepLabel` to `WidgetTaskItem`.
- `apps/web/src/native/useWidgetSync.ts` — Use `buildWidgetTaskList` so raw `goal`/`inbox` never enter `Zento · Task Board`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt` — Parse optional `goalTitle`/`stepLabel` fields.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt` — Display `goalTitle · stepLabel` metadata on Goal Focus widget rows.

### Frontend UI (`apps/web/src/components/` & `App.tsx`)
- `apps/web/src/components/GoalPlanUploadSheet.tsx` *(new)* — Shared `<BottomSheet>` upload/paste sheet with `.json`/`.md` file picker, 1-tap **Copy AI Prompt**, inline errors, and live diff preview.
- `apps/web/src/components/GoalPlanCard.tsx` *(new)* — Goal card with progress bar, `Import Plan`/`Update Plan` CTA (`>= 44px`), expandable sequential plan checklist, `Updated` pill, and manual `-10%`/`+10%` fallback when no plan exists.
- `apps/web/src/components/GoalFocusSection.tsx` *(new)* — Dedicated Goal Focus card/list projecting only 1 next active step per planned Goal with Goal title + `Step X/Y` pill + `Updated` badge.
- `apps/web/src/components/VaultView.tsx` — Render `<GoalPlanCard>` with plan import/toggle handlers while preserving `<span>Ideas</span>`.
- `apps/web/src/components/TodayFolderView.tsx` — Keep Daily Todo folder strictly standalone (`bucket === 'today' && !goalId`) and render dedicated `<GoalFocusSection>`.
- `apps/web/src/components/HomeSummary.tsx` — Show standalone Today count and compact **Goal Focus** band separate from daily tasks.
- `apps/web/src/components/SwipeTaskRow.tsx` — Support subtle `Updated` pill and optional `metaBadge` (e.g. `Goal · Step X/Y`).
- `apps/web/src/components/UndoToast.tsx` — Support `type: 'ripple'` undo action (`Shifted N upcoming step(s)` · `Keep single`).
- `apps/web/src/components/AppOverlays.tsx` & `apps/web/src/App.tsx` — Wire `GoalPlanUploadSheet`, ripple shift on due-date edit/snooze, and 1-tap ripple undo. Keep `App.tsx <= 350` lines.

### Tests & Verification
- `apps/web/tests/learning-plan.test.ts` *(new)* — Unit & static regression tests covering all 5 acceptance criteria.
- Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `sync-server` `py_compile` + legacy SQLite `ALTER TABLE` smoke test, `npx cap sync android`, and `.\gradlew.bat assembleDebug assembleRelease --no-daemon`.
- Output `Tasks/zento-learning-plans-and-goal-separation/validation-packet.md`.
