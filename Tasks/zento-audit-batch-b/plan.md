# Plan: Zento Audit Batch B (`B1`–`B6`)

## Goal
Resolve all 6 Batch B defects from `Tasks/zento-ui-ux-audit/audit-report.md`:
- **B1:** Unified portaled `<BottomSheet>` with grab-handle-only `useDragControls()`, sticky footer CTAs, inner `role="dialog" aria-modal="true"`, body scroll lock, focus save/restore/trap, `h-11 w-11` close `X`, and `BACK_PRIORITY.SHEET`.
- **B2:** Meet `>= 40px` web inputs/sliders, `>= 44px` primary CTA, and `>= 40dp` / `fontScale`-safe Android Glance buttons.
- **B3:** Extract `<SwipeTaskRow>` with `touch-pan-y`, `dragDirectionLock`, `24px` left/right edge-back exclusion, and `onPointerCancel` reset.
- **B4:** Inline 1-tap `Time of Day` chips (`Morning` / `Midday` / `Evening` / `Night`) in `TaskComposerSheet` when `bucket === 'today'` (<= 3 hops) + `"Completed — Undo"` toast.
- **B5:** 2-tap confirm on Goal deletion (4s auto-reset), `7000ms` `UndoToast`, filename + item-count confirmation before `importBackup`, and 2-tap confirm before clearing a configured Sync Server URL.
- **B6:** Persist `todayFolderTab` (per profile), `completedOpen`, `scheduleFilter`, and `syncMode` in `sessionStorage` with safe `try/catch` fallbacks.

## Files to Create
- `apps/web/src/components/BottomSheet.tsx`
- `apps/web/src/components/SwipeTaskRow.tsx`
- `apps/web/src/hooks/useSessionState.ts`
- `apps/web/src/sync/backupPreview.ts` (pure, IndexedDB-free validation helper imported by `backup.ts` and tests)
- `apps/web/tests/batch-b.test.ts`

## Files to Modify
- `apps/web/src/components/TaskComposerSheet.tsx` (B1, B2, B4)
- `apps/web/src/components/TaskEditSheet.tsx` (B1, B2, B5)
- `apps/web/src/components/EveningWrapUpSheet.tsx` (B1)
- `apps/web/src/components/QuickCaptureBar.tsx` (B2)
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt` (B2)
- `apps/web/src/components/TodayFolderView.tsx` (B3, B6)
- `apps/web/src/components/TaskList.tsx` (B3)
- `apps/web/src/components/UndoToast.tsx` (B4, B5)
- `apps/web/src/App.tsx` (B4, B5)
- `apps/web/src/components/AppOverlays.tsx` (B4, B5)
- `apps/web/src/sync/backup.ts` (B5)
- `apps/web/src/components/sync/BackupsView.tsx` (B5)
- `apps/web/src/components/SyncPanel.tsx` (B5, B6)
- `apps/web/src/components/sync/SyncModeView.tsx` (B5)
- `apps/web/src/components/ScheduleView.tsx` (B6)

## Edge Cases & Offline-First Considerations
- All mutations remain Dexie-first (`id`, `updated_at`, `is_deleted`, `_dirty`).
- `UndoToast` completion undo uses `updateTodoItem(item.id, { completed: false })` so it is idempotent and rolls back the streak when needed without accidentally re-completing an already unchecked item.
- `sessionStorage` access is wrapped in `try/catch` for restricted WebView/private modes.
- `BottomSheet` drag-to-dismiss attaches `useDragControls()` strictly to the non-scrolling handle/header row so inner scrolling never fights dismissal.
- `SwipeTaskRow` ignores drags starting within `24px` of viewport edges and resets cleanly on `onPointerCancel` without calling `onToggle`, `onSnooze`, or `navigator.vibrate`.
- Keep every file under `apps/web/src/` at `<= 350` lines.

## Verification Plan
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` (0 errors, 0 `> 500 kB` warnings).
- `npx cap sync android` and `.\gradlew.bat assembleDebug assembleRelease --no-daemon` (0 errors, 0 `flatDir` warnings).
- UTF-8 mojibake scan (0 hits) and line-count check (`<= 350` lines across `apps/web/src/`).
- Produce `Tasks/zento-audit-batch-b/validation-packet.md`.
