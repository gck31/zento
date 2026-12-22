# Zento Audit Batch C Plan (`zento-audit-batch-c`)

## Scope
Resolve all Batch C defects (`C1`–`C6`) from `Tasks/zento-ui-ux-audit/audit-report.md` and codify permanent Zento UI/UX & Android craft rules.

## Files to Modify / Create / Delete

### Web UI (`apps/web/src/`)
- `App.tsx`: pass `nowMs` prop into `HomeSummary` and `ScheduleView` (single `30_000` interval).
- `components/AppHeader.tsx`: `text-amber-600` -> `text-amber-700`; hide `dirtyCount` pill below `380px` (`hidden min-[380px]:inline-flex`) and tighten mobile gap so header stays `<= 320px` at `360px`.
- `components/EveningWrapUpSheet.tsx`: `text-amber-600` -> `text-amber-700`, `text-emerald-600` -> `text-emerald-700`.
- `components/HomeSummary.tsx`: accept `nowMs` prop (remove duplicate 30s interval); `text-emerald-600` -> `text-emerald-700`.
- `components/ScheduleView.tsx`: accept `nowMs` prop (remove duplicate 30s interval); `text-rose-500` -> `text-rose-600`.
- `components/TaskList.tsx`: remove redundant `setInterval` fallback (require `nowMs: number` prop or keep single source from `App` via `ScheduleView`).
- `components/SyncPanel.tsx`: shorten `"Device & Widgets"` -> `"Device"`; remove `data-no-tab-swipe="true"`.
- `components/VaultView.tsx`: shorten `"Ideas / Scratchpad"` -> `"Ideas"`.
- `components/TaskEditSheet.tsx`: use `"Morning"` / `"Midday"` / `"Evening"` / `"Night"` labels in the 4-col Time-of-Day grid.
- `components/TaskComposerSheet.tsx`: upgrade `placeholder:opacity-55` -> `placeholder:opacity-65`.
- `components/TodayFolderView.tsx`: upgrade `opacity-45` / `opacity-50` / `opacity-55` -> `opacity-65`; remove `data-no-tab-swipe="true"`; add right-edge scroll fade hint (`pointer-events-none`) on folder tablist.
- `components/SwipeTaskRow.tsx`: upgrade `opacity-55` / `opacity-60` -> `opacity-65`; soften snooze-reveal swipe haptic to `navigator.vibrate?.(6)`; remove `data-no-tab-swipe="true"`.
- `components/GlassShatterOverlay.tsx`: reduce shards from 8 to 6 and skip shatter when `navigator.deviceMemory <= 4`.
- `components/sync/DeviceWidgetsView.tsx`: add `bg-current/15` on unchecked `dynamicAppIcon` toggle track; remove `data-no-tab-swipe="true"`.
- `components/sync/BackupsView.tsx`, `components/sync/SyncModeView.tsx`, `components/sync/VisualStepsDrawer.tsx`: remove `data-no-tab-swipe="true"`.
- `components/PandaMascot.tsx`: normalize `displaySlug = prefersReduced ? resolvedAsset.slug.replace(/-anim$/, '') : resolvedAsset.slug` once for `imgSrc`, `aria-label`, `alt`, and `key`.

### Android (`apps/web/android/app/src/main/`)
- `kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`: add `accentText` to `BoardPalette` (`WORK_BOARD.accentText = Color(0xFFA78BFA)`, `PERSONAL_BOARD.accentText = Color(0xFF34D399)`); use `accentText` for subtitle and empty CTA text.
- `kotlin/com/zento/app/widget/ZentoStreakWidget.kt`: replace overlapping `Box` with vertical `Column` (`Image` using `GlanceModifier.fillMaxWidth().defaultWeight()`) and `maxLines = 2` on `compactMoodLine`.
- `res/drawable/bg_widget_mood_happy.xml`: `#14532D` -> `#0F766E` -> `#0369A1`.
- `res/drawable/bg_widget_mood_celebratory.xml`: `#047857` -> `#0F766E` -> `#0369A1`.
- `res/xml/zento_widget_info.xml`: raise `android:minResizeWidth` from `180dp` to `220dp`.

### Dead Assets to Delete (verified zero references)
- `apps/web/src/assets/hero.png`
- `apps/web/src/assets/react.svg`
- `apps/web/src/assets/vite.svg`
- `apps/web/public/icons.svg`

### Permanent Rules (byte-identical)
- `.agents/rules/zento-ux-ideology.md`
- `.cursor/rules/zento-ux-ideology.mdc`

### Tests & Verification
- Create `apps/web/tests/batch-c.test.ts`.
- Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- Run `npx cap sync android` and `.\gradlew.bat assembleDebug assembleRelease --no-daemon`.
- Run UTF-8 mojibake scan and `<= 350` lines/file check across `apps/web/src/`.
- Write `Tasks/zento-audit-batch-c/validation-packet.md`.

## Offline-First & Safety Notes
No Dexie schema changes, migrations, or destructive data operations. All changes are visual, layout, accessibility, perf, cleanup, and widget UI improvements.
