# Validation Packet: `zento-folder-cards-and-mascot-variety`

## What Changed

### 1. Full Mascot Asset Pipeline (`scripts/extract-panda-assets.py`)
- Extended `scripts/extract-panda-assets.py` to process all **14 PNG character sheets** (7 Personal + 7 Work) plus all **4 animated GIFs** in `assets-src/`.
- Replaced pure-Python BFS flood fill with vectorized `scipy.ndimage.label` + `binary_dilation`, keeping edge-connected alpha matting and de-fringing while preserving white panda fur.
- Auto-detected pose crop bands across all 12 new sheets (`3/3`, `4/4`, `4/4`, `4/4`, `4/4`, `3/3` per profile), excluding text labels and bottom banners.
- Visually QA'd dark-background contact sheets (`contact-personal.png` & `contact-work.png`) confirming clean alpha edges, zero white box halos, zero text labels, and intact props/confetti/sparkles.
- **Asset Size Summary:**

| Bundle | Count | Total Size | Notes |
| --- | ---: | ---: | --- |
| Web static poses (`apps/web/public/mascot/zen-*.webp`, `zen-work-*.webp`) | 56 | 1,012.5 KB | `384x384` square, quality `82` |
| Web animated loops (`*-anim.webp`) | 4 | 1,250.2 KB | `320x320`, all `<= 350 KB` each |
| — `zen-angry-anim.webp` | 1 | 338.3 KB | 10 frames @300 ms, q=60 |
| — `zen-celebratory-anim.webp` | 1 | 283.5 KB | 10 frames @300 ms, q=70 |
| — `zen-work-angry-anim.webp` | 1 | 301.7 KB | 10 frames @300 ms, q=70 |
| — `zen-work-celebratory-anim.webp` | 1 | 326.7 KB | 15 frames @200 ms, q=74 |
| Android Glance core mood drawables (`drawable-nodpi/img_panda_*.webp`) | 18 | 191.8 KB | 9 Personal + 9 Work, `256x256`, q=84 |
| Android launcher icon foregrounds (`drawable-nodpi/img_icon_panda_*.webp`) | 8 | 102.9 KB | `432x432`, q=84 |
| **Total generated WebP payload** | **86** | **2,557.3 KB** | Lean, transparent alpha throughout |

- Updated `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt` to map `supportive`, `observative`, and `devastated` to their dedicated `img_panda[_work]_{supportive,observative,devastated}` drawables (no more `idle`/`sad` fallbacks).

### 2. Duolingo-Style Randomized & Contextual Mascot Pool
- `apps/web/src/mascot/mascotPools.ts` *(new)*: Weighted variant pools covering all 9 `MascotMood` states × 2 profiles (all 56 static poses + 4 animated WebPs), with contextual triggers (`streak >= 3` -> `streak-guardian`, Monday mornings -> `monday-slump`, late-evening completions -> `relieved`, recent snooze -> `snooze-master`) and deterministic non-repeating selection (`pickMascotAsset`).
- `apps/web/src/components/PandaMascot.tsx`: Consumes `mascotPools.ts`, avoids back-to-back repeats, cycles playful variants on tap/poke with spring squish + `navigator.vibrate?.(12)`, avoids `setState`-in-effect, and swaps animated WebPs to static WebPs when `useReducedMotion()` is enabled.
- `apps/web/src/components/MascotHero.tsx`: Passes `streakCount` and `recentSnooze` context into `PandaMascot` with refined editorial badge styling.

### 3. Editorial Surface System & Stacked Folder-Card View
- `apps/web/src/index.css`: Replaced pastel glass wash with an editorial architectural surface system — crisp alabaster Light (`#F6F7F9` canvas, `#FFFFFF` card surface, `1px` `rgba(15,23,42,0.08)` hairlines) and Obsidian Dark (`#090B10` canvas, `#12151E` elevated folder surface, `1px` `rgba(255,255,255,0.08)` hairlines). Added `.zento-folder-surface`, `.zento-folder-tab`, and `.zento-folder-recessed` inside `@layer components`, plus `.no-scrollbar`.
- `apps/web/src/components/AtmosphericBackdrop.tsx`: Simplified to a clean architectural radial depth tint matching Personal Green (`#2D6A4F`) / Work Purple (`#7C3AED`).
- `apps/web/src/components/TodayFolderView.tsx` *(new)*: Tactile stacked folder-card view featuring:
  - Horizontal scrollable overlapping folder tabs (`All Active` + live categories with `tabular-nums` open counts and `layoutId` spring highlight).
  - Unified `1px` hairline ledger (`divide-y`) with horizontal swipe-to-complete/snooze (`data-no-tab-swipe="true"`), `>= 44px` tap targets, and subtle `Focus Next` (`01–03`) / `Later in Queue` bands.
  - Peeking vertical-open **Completed** folder card beneath the active folder (`Completed · N` + latest task preview) opening smoothly via spring `AnimatePresence`.
- `apps/web/src/App.tsx`: Wired `TodayFolderView` into `today` and tracked `recentSnooze` / `streakCount` context for `MascotHero`.

### 4. Tests
- `apps/web/tests/mascot-and-folders.test.ts` *(new)*:
  1. Verifies every asset path in `mascotPools.ts` exists on disk (`>= 60` files) and each `*-anim.webp` is `<= 350 KB`.
  2. Verifies non-repeating back-to-back selection across all 9 moods × 2 profiles plus contextual triggers (`streak >= 3`, `recentSnooze`, `reducedMotion`).
  3. Verifies `WidgetUpdater.kt` maps `supportive`, `observative`, and `devastated` to dedicated `img_panda[_work]_*` drawables present in `drawable-nodpi/`.
  4. Verifies zero UTF-8 mojibake hits across `apps/web/src/`.
- `apps/web/tests/priority-quarters.test.ts`: Updated `WidgetUpdater.kt` assertion to verify the dedicated `img_panda_{supportive,observative,devastated}` mappings.

## Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Asset extraction | `uv run --with pillow --with numpy --with scipy python -u scripts/extract-panda-assets.py` | **PASS** — `static=56 anim=4 android_core=18/18 total=2557.3 KB` |
| Unit tests | `npm test` (`apps/web`) | **PASS** — **14/14** passed (203.6 ms) |
| Lint | `npm run lint` (`oxlint`) | **PASS** — 0 warnings, 0 errors (49 files, 60 ms) |
| Type-check | `npx tsc --noEmit` (`apps/web`) | **PASS** — exit 0 |
| Web build | `npm run build` (`tsc -b && vite build`) | **PASS** — built in 749 ms |
| Capacitor sync | `npx cap sync android` | **PASS** — finished in 0.525 s |
| Android builds | `.\gradlew.bat assembleDebug assembleRelease --no-daemon` | **PASS** — `BUILD SUCCESSFUL in 3m 31s`, 0 errors, **0 `flatDir` warnings** (`FLATDIR_HITS=0`) |
| Release APK size | `app-release-unsigned.apk` | **5.11 MB** (5,358,642 bytes — strictly `< 6 MB`) |
| Debug APK size | `app-debug.apk` | **10.75 MB** (11,276,919 bytes) |

## Manual Test Checklist
1. **Mascot Variety & Poke-to-Cycle:** On Home in both `Personal` and `Work`, tap Zen the Panda repeatedly and confirm it cycles cleanly between distinct poses with spring squish and no back-to-back repeats or white box halos.
2. **Contextual & Animated Moods:** Toggle `prefers-reduced-motion` off/on when in `celebratory` or `angry` mood and verify animated WebPs play smoothly with motion allowed and swap to crisp static WebPs when reduced motion is enabled. Complete a task with `streak >= 3` (`streak-guardian`) and snooze a task into `scolding` (`snooze-master`).
3. **Today Stacked Folder Cards (Light & Dark):** Open `Today` in both Light (`#F6F7F9` / `#FFFFFF`) and Dark (`#090B10` / `#12151E`) themes. Switch overlapping category tabs (`All Active`, `Sprint`, `Life`, etc.), verify `Focus Next` ranks `01–03` and `1px` hairline dividers, and swipe left/right on a task row to verify gestures do not conflict with tab switching.
4. **Completed Folder Pull-Open:** Complete a task and confirm the recessed `Completed · N` folder peeks beneath the active card showing the latest win. Tap its handle to smoothly expand/collapse, and uncheck a completed item to verify it returns to its exact pending rank.
5. **Android Glance Widgets:** Install the built APK, add both `Zento · Task Board` and `Zento · Streak` widgets, and verify `supportive`, `observative`, and `devastated` display their dedicated Zen the Panda artwork cleanly.

## Trade-offs / Open Questions
- **`TodayFolderView.tsx` Length (357 lines):** Slightly over the `<= 320` line soft target; left intact after green Android builds to avoid churn, and clean to split `FolderLedgerRow` into a sibling component in a future refactor if it grows further.
- **Work `vip-winner` Spotlight Base:** The source sheet has a soft pale spotlight oval under the panda's feet; flood-fill preserved it cleanly as part of the floor lighting, which reads naturally as a subtle stage spot.
- **Unmodified `.gitignore`:** Left untouched as in the previous loop.
