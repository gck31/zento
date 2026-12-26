# Plan: `zento-quote-sanctuary-and-premium-widgets`

## Goal
Deliver Zento's final two premium-feel upgrades (<= 3 hops, 100% offline-first, WCAG 2.2 AA Light/Dark, zero AI slop):
1. **Full-Screen Quote Sanctuary on App Open** — Editorial full-screen offline quote overlay after 30 minutes of idle (configurable in `Sync -> Device`: `30m Idle` | `Every Open` | `Off`), with horizontal spring swipe-to-enter, `Save to Ideas` (`bucket: 'inbox'`), `BACK_PRIORITY.SHEET` back handling, and `prefers-reduced-motion` support.
2. **Premium Frosted Obsidian Glance Widgets** — Upgrade `Zento · Task Board` (`ZentoGlanceWidget.kt`) and `Zento · Streak Panda` (`ZentoStreakWidget.kt`) to frosted translucent obsidian surfaces with hollow check rings, ghost `+1d` actions, frosted profile switcher, unified `NEXT GOAL STEP` divider, refined `bg_widget_mood_*.xml` specular rims with WCAG AA contrast, and widget snooze ripple sync for Goal plan steps.

## Files to Create
- `apps/web/src/data/quotesBank.ts` — 90 curated, concise, offline quotes (`{ id, text, author, topic }`).
- `apps/web/src/db/quoteSanctuary.ts` — Pure cadence, idle-threshold, non-repeating quote picker, and localStorage helpers.
- `apps/web/src/hooks/useQuoteSanctuary.ts` — Lifecycle hook tracking cold start, `visibilitychange` (`hidden`) / `pagehide` timestamps, cadence persistence, and non-repeating seen IDs.
- `apps/web/src/components/QuoteSanctuary.tsx` — Portaled editorial overlay (`drag="x"`, spring exit, `BACK_PRIORITY.SHEET`, `Save to Ideas` with `Saved` tick, `>= 44px` controls).
- `apps/web/android/app/src/main/res/drawable/bg_widget_board_personal.xml` — Frosted obsidian + subtle emerald depth, `24dp` radius, `1dp` `#24FFFFFF` rim.
- `apps/web/android/app/src/main/res/drawable/bg_widget_board_work.xml` — Frosted obsidian + subtle violet depth, `24dp` radius, `1dp` `#24FFFFFF` rim.
- `apps/web/android/app/src/main/res/drawable/bg_widget_pill_frosted.xml` — Translucent frosted pill (`#1AFFFFFF` fill, `1dp` `#26FFFFFF` stroke, `999dp` radius).
- `apps/web/android/app/src/main/res/drawable/bg_widget_check_ring_personal.xml` — `20dp` hollow ring (`1.75dp` stroke `#34D399`).
- `apps/web/android/app/src/main/res/drawable/bg_widget_check_ring_work.xml` — `20dp` hollow ring (`1.75dp` stroke `#A78BFA`).
- `apps/web/android/app/src/main/res/drawable/bg_widget_snooze_ghost.xml` — Translucent ghost rounded rect (`#14FFFFFF`, `10dp` radius).
- `apps/web/tests/quote-and-widgets.test.ts` — Unit and structural tests covering cadence, non-repeating rotation, `QuoteSanctuary.tsx`, `ZentoGlanceWidget.kt`, and `useWidgetSync.ts`.

## Files to Modify
- `apps/web/src/App.tsx` — Wire `useQuoteSanctuary`, pass cadence/preview callbacks to `SyncPanel`, and render `QuoteSanctuary` via `AppOverlays` (keeping `App.tsx <= 350` lines).
- `apps/web/src/components/AppOverlays.tsx` — Accept and render `<QuoteSanctuary />`.
- `apps/web/src/components/SyncPanel.tsx` — Forward Quote Sanctuary cadence & preview props to `DeviceWidgetsView`.
- `apps/web/src/components/sync/DeviceWidgetsView.tsx` — Add `30m Idle` | `Every Open` | `Off` segmented control (`min-h-[40px]`) and `Preview Quote` button (`min-h-[44px]`).
- `apps/web/src/native/useWidgetSync.ts` — Route widget `snooze` actions for active Goal plan steps (`item?.goalId && !item.completed`) through `shiftGoalPlanDates(action.taskId, nextDue, { incrementSnooze: true })`.
- `apps/web/android/app/src/main/res/drawable/bg_widget_mood_*.xml` — Add `1dp` `#26FFFFFF` specular border while keeping `24dp` corners and `>= 4.5:1` white-text contrast (preserving `batch-c.test.ts` happy/celebratory hex assertions).
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt` — Frosted obsidian header, hairline-divided task rows with hollow check rings + ghost `+1d`, unified `NEXT GOAL STEP` divider, composed footer, preserving `PreferencesGlanceStateDefinition`, `RENDER_TICK`, `accentText`, `LazyColumn` cap, and click-conflict-free root `Column`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoStreakWidget.kt` — Refined `STREAK` eyebrow pill and bold `tabular-nums` hierarchy keeping vertical `Column` + `Image(defaultWeight())` + `maxLines = 2`.

## Storage & Offline Notes
- No Dexie schema version bump required (`Save to Ideas` creates a normal `bucket: 'inbox'` todo with `_dirty: 1`).
- Quote preferences live in `localStorage`: `zento_quote_cadence`, `zento_last_active_at`, `zento_quote_seen_ids`.
- All quote assets and drawables are bundled offline.

## Edge Cases & Guardrails
- `localStorage` unavailable/corrupted falls back cleanly to defaults (`'idle_30m'`, empty seen set).
- `pickNextQuote` avoids immediate back-to-back repeat when cycling after exhausting the bank.
- `QuoteSanctuary` uses `BACK_PRIORITY.SHEET` (no duplicate `Escape` listeners).
- Every file in `apps/web/src/` remains `<= 350` lines with `0` UTF-8 mojibake.
- All existing `batch-b`, `batch-c`, `streak-and-widget`, and `learning-plan` tests stay green.
