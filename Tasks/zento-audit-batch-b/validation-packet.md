# Validation Packet: Zento Audit Batch B (`B1`–`B6`)

## What Changed

### B1 — Shared `<BottomSheet>` Primitive
- **Added** `apps/web/src/components/BottomSheet.tsx:1-177`:
  - Props contract: `open`, `onClose`, `backId`, `ariaLabel`, `title?`, `subtitle?`, `headerRight?`, `footer?`, `onSubmit?`, `children` (`BottomSheet.tsx:9-20`).
  - Portals to `document.body` at `z-50` (`BottomSheet.tsx:42,118`).
  - Places `role="dialog" aria-modal="true"` on the inner `<motion.div>` container, not the backdrop (`BottomSheet.tsx:122-125`).
  - Locks `document.body.style.overflow = 'hidden'` while open and restores on unmount (`BottomSheet.tsx:59-75`).
  - Saves `document.activeElement`, focuses `[data-sheet-autofocus], [autofocus]` (or the dialog container), wraps `Tab`/`Shift+Tab` inside visible focusables, and restores focus on close (`BottomSheet.tsx:61-101`).
  - Uses grab-handle-only `useDragControls()` (`drag="y"`, `dragListener={false}`, `dragControls={dragControls}`) on the non-scrolling header (`BottomSheet.tsx:128-145`) so the `overflow-y-auto overscroll-contain` body scrolls freely (`BottomSheet.tsx:103-107`).
  - Unified `h-11 w-11` (`44×44px`) close `X` button (`BottomSheet.tsx:161-168`) and sticky footer (`pb-[max(1rem,env(safe-area-inset-bottom))]`, `BottomSheet.tsx:109-115`).
  - Registers with `useBackHandler({ id: props.backId, priority: BACK_PRIORITY.SHEET, active: props.open, ... })` (`BottomSheet.tsx:31-39`).
- **Migrated:**
  - `apps/web/src/components/TaskComposerSheet.tsx:136-162` (removed duplicated portal/backdrop/drag/back logic; task title `<input>` lives at top of scrollable body with `data-sheet-autofocus="true"` so text selection never drags the sheet).
  - `apps/web/src/components/TaskEditSheet.tsx:108-140`.
  - `apps/web/src/components/EveningWrapUpSheet.tsx:34-63`.

### B2 — Touch Targets (Web & Android Glance)
- `apps/web/src/components/TaskComposerSheet.tsx:174-180`: Notes `<input>` bumped `min-h-[38px]` → `min-h-[44px]`.
- `apps/web/src/components/TaskEditSheet.tsx:223-233`: Goal progress `<input type="range">` bumped `h-6` → `min-h-[44px] w-full py-2` with `style={{ accentColor: accent }}`.
- `apps/web/src/components/QuickCaptureBar.tsx:34-60`: Container bumped `min-h-[48px]` → `min-h-[52px]`, submit CTA (`Seal` / `New`) bumped `min-h-[40px]` → `min-h-[44px]`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`:
  - `Switch $other` wrapped in `Box(modifier = GlanceModifier.height(44.dp)...padding(horizontal = 12.dp), contentAlignment = Alignment.Center)` with no hardcoded vertical padding (`ZentoGlanceWidget.kt:150-164`).
  - `✓` and `+1d` wrapped in `Box(modifier = GlanceModifier.size(40.dp)..., contentAlignment = Alignment.Center)` with no hardcoded vertical padding (`ZentoGlanceWidget.kt:241-285`).

### B3 — Shared `<SwipeTaskRow>` & Edge-Back Guard
- **Added** `apps/web/src/components/swipeRowHelpers.ts:1-46` (pure `EDGE_BACK_ZONE_PX = 24`, `SNOOZE_PRESETS`, `isEdgeBackStart`, `formatTaskDueText`).
- **Added** `apps/web/src/components/SwipeTaskRow.tsx:1-216`:
  - Adds `touch-pan-y` and `dragDirectionLock` on the draggable `<motion.div>` (`SwipeTaskRow.tsx:78-112`).
  - Captures `edgeBlockedRef.current = isEdgeBackStart(e.clientX, window.innerWidth)` on `onPointerDown` and skips committing complete/snooze on `onDragEnd` when blocked (`SwipeTaskRow.tsx:52-75`).
  - Resets `edgeBlockedRef.current = false` and snaps back via `useAnimationControls()` on `onPointerCancel` without invoking `onToggle`, `onSnooze`, or `navigator.vibrate` (`SwipeTaskRow.tsx:56-59`).
- **Wired into:**
  - `apps/web/src/components/TodayFolderView.tsx:68-86` (`variant="ledger"`, `recessed`, icon-only snooze).
  - `apps/web/src/components/TaskList.tsx:48-64` (`variant="card"`, `showSnoozeLabel`).

### B4 — <= 3-Hop Due-Window Capture & Completion Undo
- `apps/web/src/components/TaskComposerSheet.tsx:112-133,182`: Compact 1-tap `Time of Day` chip row (`Morning` / `Midday` / `Evening` / `Night`, `min-h-[40px]`) rendered inline when `bucket === 'today'`, cutting due-window task creation from 4 hops to **3 hops**.
- `apps/web/src/components/UndoToast.tsx:5-38`, `apps/web/src/App.tsx:59,82-95,180-191,316-318`, `apps/web/src/components/AppOverlays.tsx:48-64`:
  - Generalized `UndoToast` to `UndoAction = { type: 'delete' | 'complete'; item: TodoItem }`.
  - Completing a task shows `Completed “Title” — Undo` for 1-tap reversal via `updateTodoItem(item.id, { completed: false })` (idempotent + rolls back streak when appropriate).

### B5 — Destructive Action Safety
- `apps/web/src/components/TaskEditSheet.tsx:55-63,91-104,121-131`: 2-tap inline confirm (`Delete` → `Tap to confirm`, 4s auto-reset) when `task.bucket === 'goal'`.
- `apps/web/src/App.tsx:85`: `UndoToast` auto-clear bumped from `5000ms` → `7000ms`.
- `apps/web/src/sync/backupPreview.ts:1-60` & `apps/web/src/sync/backup.ts:1-44`: Extracted pure `parseBackupText` / `previewBackupFile` helper.
- `apps/web/src/components/sync/BackupsView.tsx:52-77,151-190`: Selecting a JSON backup shows an inline confirmation bar (`Import N items from <filename>? Cancel / Confirm`) before applying `importBackup`.
- `apps/web/src/components/SyncPanel.tsx:47,127-146` & `apps/web/src/components/sync/SyncModeView.tsx:20,213-225`: Submitting an empty URL when `savedUrl` is configured requires a 2-tap confirm (`Clear saved server?`, 4s auto-reset).

### B6 — Sticky Tab & Filter State
- **Added** `apps/web/src/hooks/useSessionState.ts:1-69` (safe `try/catch` `sessionStorage` hooks with zero `setState`-in-`useEffect`).
- `apps/web/src/components/TodayFolderView.tsx:33-39`: Persists `todayFolderTab` (`zento_today_tab_${profile}`) and `completedOpen` (`zento_completed_open`).
- `apps/web/src/components/ScheduleView.tsx:64-72`: Persists `scheduleFilter` (`zento_schedule_filter`).
- `apps/web/src/components/SyncPanel.tsx:41-45`: Persists `syncMode` (`zento_sync_mode`).

### Tests Added
- `apps/web/tests/batch-b.test.ts`: Unit & structural tests for `parseBackupText`, `isEdgeBackStart`, `BottomSheet`, `SwipeTaskRow`, B2/B4/B5/B6 contracts, and `ZentoGlanceWidget.kt` touch targets.

---

## Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| Unit & structural tests | `npm test` | **PASS** (`24/24` passed, `0` failed, `494.9ms`) |
| Lint | `npm run lint` (`oxlint`) | **PASS** (`0 warnings, 0 errors`, 58 files) |
| Type check | `npx tsc --noEmit` | **PASS** (`EXIT_TSC=0`) |
| Production build | `npm run build` | **PASS** (`688ms`, max chunk `index-tI3JgM4o.js` `332.02 kB`, `0` `> 500 kB` warnings) |
| Capacitor sync | `npx cap sync android` | **PASS** (`0.164s`, `EXIT_CAP_SYNC=0`) |
| Android Debug + Release | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** (`BUILD SUCCESSFUL in 1m 42s`, `0` errors, `0` `flatDir` warnings) |
| UTF-8 mojibake scan | Python scan across `.ts/.tsx/.css/.html/.kt/.xml` | **PASS** (`MOJIBAKE: NONE`) |
| Modularity (`<= 350` lines) | Line count check across `apps/web/src/` | **PASS** (largest file `App.tsx` = `346` lines) |

---

## Manual Test Checklist
1. **BottomSheet scroll vs dismiss (Desktop + Android):** Open `TaskComposerSheet`, `TaskEditSheet`, and `EveningWrapUpSheet`, expand pickers/keyboard, scroll body up and down (no sheet tug), then drag the top grab-handle downward to dismiss; verify `Seal Task` / `Save Changes` / `Finish Wrap-Up` stay pinned above the IME/nav bar and Android Back closes the sheet cleanly.
2. **3-hop due-window capture & completion undo:** From Home, tap `+ New` → type title + tap `Morning`/`Midday`/`Evening`/`Night` → tap `Seal Task` (3 hops). Complete a task on Today and tap `Undo` in the 7s `Completed “…”` toast to confirm it returns to Pending without opening `Completed`.
3. **Edge-back & vertical scroll on swipe rows:** On Android, scroll vertically over task rows (no accidental horizontal swipe) and start a swipe within `24px` of the left/right screen edge (system back works without triggering complete/snooze).
4. **Destructive safety checks:** Open a Goal in `TaskEditSheet` and confirm Delete takes 2 taps (`Tap to confirm`, resets after 4s). In `Sync → Backups`, pick a `.json` backup and verify the filename + item-count `Cancel / Confirm` bar appears before importing. In `Sync → Server & Auth`, clear a saved URL and tap `Save` to confirm `Clear saved server?` prompt appears before clearing.
5. **Sticky state across tabs:** Select a category folder and open `Completed` in `Today`, switch to `Schedule` → `Recurring`, switch to `Sync` → `Backups`, then return to each tab and confirm selections persist.
6. **Android Glance widget targets:** Set Android display font scale to `1.3x+` and verify `Switch Work/Personal`, `✓`, and `+1d` render unclipped and respond comfortably on tap.

---

## Trade-offs / Open Questions
- **Body scroll lock vs pure CSS `overscroll-behavior`:** Modern Web Guidance prefers CSS-only `overscroll-behavior: contain` on `<dialog>` / `::backdrop` rather than mutating `document.body.style.overflow`. Because this brief explicitly required `document.body.style.overflow = 'hidden'` with restore on unmount for the custom Framer Motion `<BottomSheet>`, we implemented both `overscroll-contain` on backdrop/body and the requested `document.body.style.overflow` lock.
- **Undo for recurring task completion:** `UndoToast` completion undo calls `updateTodoItem(item.id, { completed: false })` so it is idempotent and rolls back streak state cleanly. If the user completed a recurring task and immediately tapped Undo, any newly spawned next occurrence remains unless deleted manually—worth noting if future UX work adds a `spawnedId` undo field.
- **Batch C items still pending (out of scope here):** WCAG contrast upgrades (`C1`), `360px` header/tab truncation (`C2`), shared `nowMs` timer consolidation (`C3`), `PandaMascot` mid-session reduced-motion `aria-label` sync (`C4`), and dead template asset / `data-no-tab-swipe` cleanup (`C5`).
