# Validation Packet: `zento-quote-sanctuary-and-premium-widgets`

## What Changed

### 1. Offline Quote Sanctuary Engine
- **Created** `apps/web/src/data/quotesBank.ts` (111 lines): 90 curated offline quotes (`{ id, text, author, topic }`) spanning `clarity`, `execution`, `calm`, `craft`, and `compounding` (18 per topic).
- **Created** `apps/web/src/db/quoteSanctuary.ts` (118 lines):
  - `QuoteCadence = 'idle_30m' | 'every_open' | 'off'` (persisted under `zento_quote_cadence`, default `'idle_30m'`).
  - `IDLE_THRESHOLD_MS = 30 * 60 * 1000`.
  - `shouldShowQuoteSanctuary({ cadence, isColdStart, lastActiveAtMs, nowMs })`: honors `'off'`, cold-start `'every_open'`, and `'idle_30m'` (`!lastActiveAtMs || (nowMs - lastActiveAtMs) >= IDLE_THRESHOLD_MS`).
  - `pickNextQuote(quotes, seenIds, randomFn?)`: non-repeating cycle with clean reset avoiding immediate back-to-back repeats across cycle boundaries.
  - Safe `localStorage` getters/setters for cadence, `zento_last_active_at`, and `zento_quote_seen_ids`.
- **Created** `apps/web/src/hooks/useQuoteSanctuary.ts` (98 lines): Manages cold-start launch check, `visibilitychange` (`hidden` records timestamp, `visible` re-evaluates idle threshold) and `pagehide` tracking, cadence state, preview trigger, and dismissal.

### 2. Full-Screen Quote Sanctuary UI & Settings
- **Created** `apps/web/src/components/QuoteSanctuary.tsx` (209 lines):
  - Portaled full-screen overlay (`fixed inset-0 z-50`, safe-area padded) with Obsidian `#090B10` (Dark) / Alabaster `#F6F7F9` (Light), profile-tinted radial glow, crisp hairline dividers, `font-serif` editorial quote typography, and uppercase tracked author attribution.
  - Horizontal swipe-to-enter (`drag="x"`, threshold `|offset.x| > 72` or `|velocity.x| > 350`) with spring off-screen exit (`navigator.vibrate?.(10)`) and `useReducedMotion()` cross-fade fallback.
  - Bottom `>= 44px` `"Swipe to enter →"` fallback button and quiet `>= 44px` `"Save to Ideas"` button (`bucket: 'inbox'` in Dexie with quote + author, showing a `Saved` tick).
  - Registered on the central LIFO back-stack via `useBackHandler({ id: 'quote-sanctuary', priority: BACK_PRIORITY.SHEET, active, onBack })` (handles both Android hardware back and `Escape` without duplicate listeners).
- **Modified** `apps/web/src/components/sync/DeviceWidgetsView.tsx` (213 lines): Added **Quote Sanctuary** card with `30m Idle` | `Every Open` | `Off` segmented control (`min-h-[40px]`) and `Preview Quote` button (`min-h-[44px]`).
- **Modified** `apps/web/src/components/SyncPanel.tsx` (326 lines), `apps/web/src/components/AppOverlays.tsx` (167 lines), `apps/web/src/App.tsx` (291 lines): Wired state and overlay props cleanly while keeping every file `<= 350` lines.

### 3. Premium Frosted Obsidian Glance Widgets
- **Created drawables** (`apps/web/android/app/src/main/res/drawable/`):
  - `bg_widget_board_personal.xml` (`#E6090D12` -> `#DE0B1715`, `24dp` corners, `1dp` `#24FFFFFF` rim).
  - `bg_widget_board_work.xml` (`#E60A0914` -> `#DE150F24`, `24dp` corners, `1dp` `#24FFFFFF` rim).
  - `bg_widget_pill_frosted.xml` (`#1AFFFFFF` fill, `1dp` `#26FFFFFF` stroke, `999dp` radius).
  - `bg_widget_check_ring_personal.xml` (`20dp` hollow oval, `1.75dp` `#34D399` stroke).
  - `bg_widget_check_ring_work.xml` (`20dp` hollow oval, `1.75dp` `#A78BFA` stroke).
  - `bg_widget_snooze_ghost.xml` (`#14FFFFFF`, `10dp` radius).
- **Refined** all 6 `bg_widget_mood_*.xml` drawables: Added `1dp` `#26FFFFFF` specular border with `24dp` corners, preserved `happy`/`celebratory` exact hexes (`batch-c.test.ts`), and deepened 3 gradient stops (`idle` `#0891B2` -> `#0E7490`, `sad` `#0284C7` -> `#0369A1`, `scolding` `#D97706` -> `#B45309`) so all stops meet `>= 4.5:1` WCAG AA contrast for white text.
- **Modified** `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`:
  - Preserved `PreferencesGlanceStateDefinition`, `RENDER_TICK`, `ACTIVE_PROFILE`, `runCatching`, `LazyColumn` (`25`-task cap), click-conflict-free root `Column`, and `BoardPalette.accentText` (`0xFFA78BFA` Work, `0xFF34D399` Personal).
  - Compact `36.dp` panda avatar header + frosted `Work ⇄` / `Personal ⇄` switcher (`height(44.dp)`).
  - Hairline-divided rows (`1.dp` `#18FFFFFF`): left `size(40.dp)` hollow check ring (`CompleteTaskAction`), center title (`14.sp`) + single-line meta (`accentText` for goal steps), right `size(40.dp)` ghost `+1d` action (`SnoozeTaskAction`).
  - Partitioned `dailyTasks` vs `goalTasks` with a unified **`NEXT GOAL STEP`** eyebrow divider row and composed `N daily · M goal · K overdue` footer.
- **Modified** `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoStreakWidget.kt`: Preserved vertical `Column` + `Image(defaultWeight())` + `maxLines = 2`, added frosted `STREAK` eyebrow pill and bold `30.sp` count hierarchy.

### 4. Widget Snooze Ripple Sync & Tests
- **Modified** `apps/web/src/native/useWidgetSync.ts` (147 lines): Pending widget `snooze` actions on active Goal plan steps (`existing.goalId && !existing.completed`) now call `shiftGoalPlanDates(action.taskId, nextDue, { incrementSnooze: true })` so downstream plan dates cascade cleanly.
- **Created** `apps/web/tests/quote-and-widgets.test.ts`: Covers all 5 acceptance criteria.
- **Modified** `apps/web/tests/batch-b.test.ts`: Updated the switch pill label regex to accept both legacy `Switch $other` and the new frosted `$other ⇄` label while keeping `height(44.dp)` and padding assertions intact.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Unit & structural tests | `npm test` | **PASS** — 40/40 tests passed (797 ms) |
| Lint | `npm run lint` (`oxlint`) | **PASS** — 0 warnings, 0 errors (71 files, 164 ms) |
| Type-check | `npx tsc --noEmit` | **PASS** — 0 errors |
| Production build | `npm run build` | **PASS** — built in 701 ms; max chunk `index-CAqmU4GF.js` **373.19 kB** (`0` `> 500 kB` warnings) |
| Capacitor sync | `npx cap sync android` | **PASS** — finished in 0.186 s |
| Android build & R8 | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** — `BUILD SUCCESSFUL in 2m 21s`, **0 `flatDir` warnings**, `lintVitalRelease` passed |
| UTF-8 mojibake & line limits | `mascot-and-folders.test.ts` + `batch-c.test.ts` + manual line count | **PASS** — 0 mojibake hits; every file in `apps/web/src/` `<= 350` lines (max touched: `SyncPanel.tsx` at 326 lines) |

### APK Artifacts
- **Release (R8 shrunk, unsigned):** `apps/web/android/app/build/outputs/apk/release/app-release-unsigned.apk` — **5.13 MB** (`5,378,944` bytes)
- **Debug:** `apps/web/android/app/build/outputs/apk/debug/app-debug.apk` — **10.88 MB** (`11,409,930` bytes)

## Manual Test Checklist
1. **Quote Sanctuary Cadence & Preview:** Open `Sync -> Device`, switch cadence between `30m Idle`, `Every Open`, and `Off`, then tap **Preview Quote**. Confirm typography reads crisply in both Dark (`#090B10`) and Light (`#F6F7F9`) modes with zero overflow at `360px` width.
2. **Swipe, Save & Back Dismissal:** On the Quote Sanctuary canvas, tap **Save to Ideas** (verify brief `Saved` tick and item appears under `Vault -> Ideas` with quote + author). Open another preview and drag horizontally past ~1/4 screen width to confirm smooth spring dismissal into `Home`. Test Android back gesture / `Escape` dismissal as well.
3. **Idle Re-entry:** Set cadence to `30m Idle`, background Zento for >= 30 min (or clear `zento_last_active_at` / set it back 31m in DevTools), and reopen to confirm Quote Sanctuary greets you without repeating the previous quote.
4. **Task Board Widget Overhaul:** Place/refresh `Zento · Task Board` on Android home screen. Verify frosted obsidian background, subtle rim, `Work ⇄` / `Personal ⇄` frosted pill toggle (no text clipping), hollow left check rings (`40dp` tap area), quiet `+1d` ghost pills, and the **`NEXT GOAL STEP`** divider separating standalone daily tasks from active Goal steps.
5. **Widget Snooze Ripple:** With a multi-step Goal plan active, tap `+1d` on its next step from the Task Board widget, then open Zento and verify the snoozed step **and** downstream incomplete steps shifted forward by `+1d`.
6. **Streak Panda Widget Resize:** Resize `Zento · Streak Panda` down to minimum height and confirm the `STREAK` pill, flame count, 2-line mood copy, and panda sprite never overlap.

## Trade-offs / Notes for Review
- **Single-listener back stack:** `QuoteSanctuary` delegates `Escape` key dismissal to the existing global `backStack.ts` listener via `useBackHandler` rather than attaching a duplicate `keydown` listener, staying consistent with `back-stack.test.ts` and `zento-ux-ideology.md`.
- **Deepened mood gradients:** Three sub-4.5:1 hex stops in `bg_widget_mood_{idle,sad,scolding}.xml` were darkened slightly to guarantee WCAG AA contrast for white text while keeping the exact hue identity.
- **Legacy board drawables left in place:** `bg_board_personal.xml`, `bg_board_work.xml`, and `bg_board_row.xml` remain unused in `res/drawable/` in case any external reference exists; R8 `shrinkResources true` already strips them from the release APK.
- **Gradle deprecation notice:** Non-blocking Gradle 10 deprecation notice appeared in stdout; zero `flatDir` warnings were emitted.
