# Plan: `zento-folder-cards-and-mascot-variety`

## Goal
Deliver Zento's visual and personality signature across desktop and Android (`<= 3` hops):
1. Slice and alpha-matte all **56 Zen the Panda poses** (`28` Personal + `28` Work) from the 14 PNG sheets in `assets-src/` + convert the **4 animated GIFs** into lean transparent animated WebPs (`<= 350 KB` each) + export **18 dedicated Android Glance widget mood drawables** (9 Personal + 9 Work).
2. Wire a Duolingo-style randomized & contextual mascot pool (`mascotPools.ts`) into `PandaMascot.tsx` (no back-to-back repeats, poke-to-cycle, reduced-motion static fallback).
3. Overhaul `index.css` / `AtmosphericBackdrop.tsx` into a crisp editorial Light/Dark surface system and build `TodayFolderView.tsx` (overlapping category folder tabs + hairline ledger + peeking vertical-open Completed folder card).

## Files to Create / Modify

### Asset Pipeline & Android Widgets
- `scripts/extract-panda-assets.py`: Extend to auto-detect pose bands (and keep exact clean crops above text labels and bottom icon banners) across all 14 PNG sheets, apply edge-connected flood-fill alpha matting + soft de-fringing + preserve white fur, and export:
  - 56 static WebPs (`384x384` max, quality `82`) to `apps/web/public/mascot/zen-<pose>.webp` and `zen-work-<pose>.webp`.
  - 4 transparent looping animated WebPs (`320x320` max, `<= 350 KB` each) to `apps/web/public/mascot/zen-{angry,celebratory}-anim.webp` and `zen-work-{angry,celebratory}-anim.webp`.
  - 18 core Android Glance drawables (`256x256` max, quality `84`) to `apps/web/android/app/src/main/res/drawable-nodpi/img_panda_{...}.webp` and `img_panda_work_{...}.webp`, plus keeping launcher icon foregrounds intact (regenerating any missing).
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt`: Map `supportive`, `observative`, and `devastated` to their dedicated `img_panda[_work]_{supportive,observative,devastated}` drawables (removing `idle`/`sad` fallbacks).

### Mascot Pool & Variety (`apps/web/src`)
- `apps/web/src/mascot/mascotPools.ts` *(new)*: Weighted variant pools for all 9 `MascotMood` states across Personal and Work (referencing all 56 static poses + 4 animated WebPs), plus contextual weighting (`streak >= 3`, Monday mornings, late-evening completions, recent snooze) and deterministic non-repeating selection (`pickMascotAsset`).
- `apps/web/src/components/PandaMascot.tsx`: Consume `mascotPools.ts`, cycle variant on poke with spring squish + `navigator.vibrate?.(12)`, and swap animated WebPs to static WebPs when `useReducedMotion()` is enabled.
- `apps/web/src/components/MascotHero.tsx`: Pass `streakCount` and `recentSnooze` context into `PandaMascot`.
- `apps/web/src/App.tsx`: Pass `streakCount`, `recentSnooze` context, and wire `TodayFolderView` into the `today` tab.

### Editorial Surface System & Stacked Folder-Card View
- `apps/web/src/index.css`: Crisp alabaster Light mode (`#F6F7F9` canvas, `#FFFFFF` surfaces, `1px` `rgba(15,23,42,0.08)` hairlines) and Obsidian Dark mode (`#090B10` canvas, `#12151E` elevated folder surfaces, `1px` `rgba(255,255,255,0.08)` hairlines). Reserve Personal Green (`#2D6A4F`) and Work Purple (`#7C3AED`) for active accents, focus ranks, and primary CTAs.
- `apps/web/src/components/AtmosphericBackdrop.tsx`: Replace pastel gradient wash with subtle architectural Light/Dark surface ambiance.
- `apps/web/src/components/TodayFolderView.tsx` *(new, `<= 320` lines)*: Overlapping horizontal category folder tabs (`All Active` + live categories with `tabular-nums` open counts, `layoutId` spring highlight), unified hairline ledger inside the active folder (`divide-y`, swipe-to-complete/snooze, `>= 44px` targets, subtle `Focus Next` band for ranks `01`–`03`), and a peeking vertical-open **Completed** folder card (`Completed · N` + latest task preview, spring `AnimatePresence` expand/collapse).

### Tests & Verification
- `apps/web/tests/mascot-and-folders.test.ts` *(new)*:
  1. Every asset path referenced in `mascotPools.ts` exists on disk in `apps/web/public/mascot/`.
  2. Pool selection never repeats back-to-back when a mood has >= 2 variants, and respects contextual triggers (`streak >= 3`, `snooze`).
  3. `WidgetUpdater.kt` maps `supportive`, `observative`, and `devastated` to dedicated `img_panda_*` drawables (no `idle`/`sad` fallback).
  4. Zero UTF-8 mojibake hits across `apps/web/src/`.
- Update `apps/web/tests/priority-quarters.test.ts` if needed (since `WidgetUpdater.kt` now maps `devastated` -> `img_panda_devastated` instead of `img_panda_sad`).
- Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npx cap sync android`, `.\gradlew.bat assembleDebug assembleRelease --no-daemon` (0 errors, 0 `flatDir` warnings, release APK `< 6 MB`).
- Output `Tasks/zento-folder-cards-and-mascot-variety/validation-packet.md`.
