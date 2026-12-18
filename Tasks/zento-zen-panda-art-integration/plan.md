# Implementation Plan: `zento-zen-panda-art-integration`

## 1. Goal
- Replace Zento's hand-coded geometric SVG/XML panda with the illustrated **Zen the Panda** character sheet (`assets-src/zen-panda-sheet.png`) across:
  1. In-app `PandaMascot.tsx` Hero (animated WebP poses with `AnimatePresence`, breathing/hop/shake/tap-squish, profile aura, `useReducedMotion()`).
  2. Both Jetpack Glance widgets (`ZentoStreakWidget` at `108.dp` `ContentScale.Fit`, `ZentoGlanceWidget` at `44.dp` header / `84.dp` empty state) via `WidgetUpdater.moodDrawableRes`.
  3. Dynamic Android launcher icons (`res/drawable-v26/ic_launcher_mood_*.xml` and `res/drawable/ic_launcher_mood_*.xml`) using `img_icon_panda_{default,celebratory,sad,angry}.webp`.
- Keep animations tactile, backgrounds cleanly transparent (no white halos, no text labels, no clipped fur), and APK size lean (`< 3.2 MB` release, total WebP assets `< 300 KB`).

## 2. Exact Files to Create / Modify / Remove

### Asset Pipeline (`scripts/`)
- **Create `scripts/extract-panda-assets.py`**:
  - Reads `assets-src/zen-panda-sheet.png` using `Pillow` + `numpy`.
  - Crops the 6 individual poses (`idle`, `celebratory`, `happy`, `sad`, `scolding`, `angry`) and the bottom-center rounded-square icon (`icon_default`), excluding text labels and bottom-right watermark star.
  - Performs edge-connected flood-fill + soft chroma-distance alpha matting (preserving white panda fur while eliminating light studio background halos).
  - Trims transparent bounds, centers on square canvases with balanced margins, and exports:
    - Web (`512x512` max, WebP q88): `apps/web/public/mascot/zen-{idle,celebratory,happy,sad,scolding,angry}.webp`
    - Android Widget/Mascot (`256x256` max, WebP q88): `apps/web/android/app/src/main/res/drawable-nodpi/img_panda_{idle,celebratory,happy,sad,scolding,angry}.webp`
    - Android Launcher Foregrounds (`432x432` adaptive-safe padded, WebP q88): `apps/web/android/app/src/main/res/drawable-nodpi/img_icon_panda_{default,celebratory,sad,angry}.webp`
  - Prints exact pixel dimensions and file sizes for all generated WebP files.

### Frontend (`apps/web/`)
- **Create `apps/web/public/mascot/zen-*.webp`** (6 pose WebP files).
- **Modify `apps/web/src/components/PandaMascot.tsx`** (`<= 180` lines):
  - Render `<img src={`/mascot/zen-${mood}.webp`} ... />` inside Framer Motion interactive rig.
  - Preserve `AnimatePresence` mood cross-fade/pop, gentle idle breathing float, celebratory hop, angry micro-shake, spring tap-to-poke squish + `navigator.vibrate?.(12)`, profile-tinted radial aura glow (Personal: Forest Green / Sky Blue; Work: Purple / Obsidian), and `useReducedMotion()`.
  - Remove unused `--panda-rim` / `--panda-outline` SVG coupling while keeping `PandaMascotProps` intact.

### Android (`apps/web/android/app/src/main/`)
- **Create `res/drawable-nodpi/img_panda_*.webp`** (6 files) and **`res/drawable-nodpi/img_icon_panda_*.webp`** (4 files).
- **Modify `kotlin/com/zento/app/widget/WidgetUpdater.kt`**:
  - Update `moodDrawableRes(mood)` to return `R.drawable.img_panda_*`.
- **Modify `kotlin/com/zento/app/widget/ZentoStreakWidget.kt`**:
  - Set bottom-anchored Panda `Image` to `108.dp` with `contentScale = ContentScale.Fit`.
- **Modify `kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`**:
  - Use `44.dp` with `ContentScale.Fit` in header and `84.dp` with `ContentScale.Fit` in centered empty state.
- **Modify `res/drawable-v26/ic_launcher_mood_{default,celebratory,sad,angry}.xml`** and **`res/drawable/ic_launcher_mood_{default,celebratory,sad,angry}.xml`**:
  - Reference `@drawable/img_icon_panda_{default,celebratory,sad,angry}` (removing excess inset since `432x432` already has adaptive-safe padding).
- **Remove legacy `res/drawable/ic_panda_{idle,celebratory,happy,sad,scolding,angry}.xml`** once unreferenced so APK remains lean.

## 3. Schema / Storage & Offline-First Behavior
- Zero Dexie schema or sync API changes; local WebP assets live in `public/mascot/` and are bundled offline inside `dist/` and Capacitor `assets/public/`.
- Existing `useWidgetSync`, `WidgetBridgePlugin`, `proguard-rules.pro`, and `capacitor.config.ts` rules remain untouched.

## 4. Verification Plan
- Visually inspect cropped WebP outputs (composited on light + dark backgrounds if needed via verification script/image inspection).
- Web: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` (`0` `> 500 kB` chunk warnings).
- Android: `npx cap sync android` and `.\gradlew.bat assembleDebug assembleRelease --no-daemon` (JDK 21, `0` `flatDir` warnings, release APK `< 3.2 MB`).
- Write `Tasks/zento-zen-panda-art-integration/validation-packet.md`.
