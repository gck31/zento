# Validation Packet: `zento-zen-panda-art-integration`

## 1. What Changed

### Asset Slicing & WebP Pipeline
- **`scripts/extract-panda-assets.py`** *(new)*:
  - Reads `assets-src/zen-panda-sheet.png` (`2720x1530` RGBA) using `Pillow` + `numpy`.
  - Crops all 6 individual poses (`idle`, `celebratory`, `happy`, `sad`, `scolding`, `angry`) from `y=[330, 928)` (strictly above text labels) and extracts the bottom-center rounded-square portrait (`icon_default`) from `x=[1203, 1518), y=[1152, 1483)` (excluding the outer bezel and bottom-right watermark star).
  - Removes studio and rounded-square backgrounds via bilinear background estimation, edge-connected 4-way flood-fill (plus interior trophy handle seeds and largest-component filtering on `icon_default`), 2 px soft anti-aliased edge alpha, and color de-fringing so dark backgrounds never show white halos and white fur stays opaque.
  - Exports 16 transparent WebP assets (`quality=88`, `method=6`):
    - **Web (`512x512`)**: `apps/web/public/mascot/zen-{idle,celebratory,happy,sad,scolding,angry}.webp`
    - **Android Widgets (`256x256`)**: `apps/web/android/app/src/main/res/drawable-nodpi/img_panda_{idle,celebratory,happy,sad,scolding,angry}.webp`
    - **Android Adaptive Launcher Foregrounds (`432x432`)**: `apps/web/android/app/src/main/res/drawable-nodpi/img_icon_panda_{default,celebratory,sad,angry}.webp`

### Generated WebP Asset Inventory (`289.9 KB` / `296,866 bytes` total)
| Asset | Web (`apps/web/public/mascot/`) | Android (`res/drawable-nodpi/`) |
| --- | --- | --- |
| `idle` | `512x512` · `24.1 KB` | `256x256` · `10.2 KB` |
| `celebratory` | `512x512` · `28.5 KB` | `256x256` · `12.1 KB` |
| `happy` | `512x512` · `24.2 KB` | `256x256` · `10.3 KB` |
| `sad` | `512x512` · `25.9 KB` | `256x256` · `11.0 KB` |
| `scolding` | `512x512` · `30.2 KB` | `256x256` · `12.4 KB` |
| `angry` | `512x512` · `31.2 KB` | `256x256` · `13.0 KB` |
| `icon_default` | — | `432x432` · `16.5 KB` |
| `icon_celebratory` | — | `432x432` · `13.7 KB` |
| `icon_sad` | — | `432x432` · `12.2 KB` |
| `icon_angry` | — | `432x432` · `14.5 KB` |

### In-App Animated Mascot
- **`apps/web/src/components/PandaMascot.tsx`** (`135` lines):
  - Replaced inline SVG panda geometry with `<motion.img src={`/mascot/zen-${mood}.webp`} ... />` inside `AnimatePresence mode="wait"` for smooth mood transitions.
  - Preserved tactile Framer Motion physics: idle breathing float, celebratory hop/tilt, angry micro-shake, scolding tilt, sad settle, hover scale, spring tap-to-poke squish (`whileTap` + poke bounce) with `navigator.vibrate?.(12)`, profile-tinted radial aura glow (`Personal`: `#2D6A4F`/`#38BDF8`, `Work`: `#7C3AED`/`#090B10` + rim shadow), and `useReducedMotion()` support.

### Android Glance Widgets & Dynamic App Icons
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt`**:
  - Switched `moodDrawableRes(mood)` to `R.drawable.img_panda_{celebratory,happy,sad,scolding,angry,idle}`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoStreakWidget.kt`**:
  - Bumped the bottom-anchored Panda `Image` to `108.dp` with `contentScale = ContentScale.Fit`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`**:
  - Updated header Panda `Image` to `44.dp` and centered empty-state Panda `Image` to `84.dp`, both with `contentScale = ContentScale.Fit`.
- **`apps/web/android/app/src/main/res/drawable-v26/ic_launcher_mood_{default,celebratory,sad,angry}.xml`** & **`res/drawable/ic_launcher_mood_{default,celebratory,sad,angry}.xml`**:
  - Referenced `@drawable/img_icon_panda_{default,celebratory,sad,angry}` foregrounds directly (removing redundant inner inset since the `432x432` WebPs are already adaptive-safe padded).
- **Removed `apps/web/android/app/src/main/res/drawable/ic_panda_{idle,celebratory,happy,sad,scolding,angry}.xml`**:
  - Deleted obsolete vector panda drawables after confirming zero remaining references.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Asset Slicing & Visual Compositing | `scripts/extract-panda-assets.py` + preview compositing on `#0D0D0F`, `#F6F7F9`, and circular adaptive masks | Passed (`289.9 KB` total across 16 WebPs; visually inspected zero halos, zero text labels, clean trophy handle holes, and clean circular icon framing) |
| Unit Tests | `cd apps/web && npm test` | Passed (`6/6` tests passing, `0` skipped) |
| Lint | `cd apps/web && npm run lint` | Passed (`Found 0 warnings and 0 errors`, 44 files, 116 rules) |
| TypeScript Check | `cd apps/web && npx tsc --noEmit` | Passed (`0` errors) |
| Production Build | `cd apps/web && npm run build` | Passed (`index` `312.36 kB`, `framer-motion` `149.78 kB`, `dexie` `106.51 kB`, `lucide-react` `14.16 kB`, CSS `36.60 kB`; `0` `> 500 kB` warnings) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.258s`, Capacitor `9.2.0`) |
| Android Debug + Release APK | `.\gradlew.bat assembleDebug assembleRelease --no-daemon --warning-mode all` (JDK 21) | Passed (`BUILD SUCCESSFUL in 2m 20s`, `147` tasks, `flatDir` warnings: `0`) |

### Built APK Sizes
- **`apps/web/android/app/build/outputs/apk/debug/app-debug.apk`**: `9,085,255` bytes (`8.66 MiB` / `9.09 MB`)
- **`apps/web/android/app/build/outputs/apk/release/app-release-unsigned.apk`**: `3,011,987` bytes (`2.87 MiB` / `3.01 MB`) — under the `< 3.2 MB` target.

---

## 3. Visual Verification & Manual Test Checklist
1. **In-App Mascot & Themes (Desktop/WebView):** Open Zento in both **Light** (`#F6F7F9`) and **Dark** (`#0D0D0F`) modes across **Personal** and **Work** profiles; verify zero white halo around Zen's outline, confirm profile aura tinting, tap Zen to verify spring squish + `12ms` haptic vibration, and cycle through moods (`idle`, `happy`, `celebratory`, `sad`, `scolding`, `angry`) to confirm `AnimatePresence` transitions.
2. **Reduced Motion:** Toggle OS/browser *Reduce Motion* and confirm floating, hopping, angry shake, aura pulse, and tap squish animations stop cleanly.
3. **Zento · Streak Panda Widget (`2x2`):** Install `app-debug.apk` (`adb install -r apps/web/android/app/build/outputs/apk/debug/app-debug.apk`), place the Streak Panda widget on the Android home screen, and verify the `108.dp` `ContentScale.Fit` panda sits cleanly at the bottom without clipping ears or overlapping streak text.
4. **Zento · Task Board Widget (`4x2`):** Inspect both the populated header (`44.dp`) and empty state (`84.dp`) on Personal and Work palettes; verify crisp WebP transparency against widget gradients.
5. **Dynamic Mood App Icon:** Enable Dynamic Mood App Icon in **Sync → Device & Widgets**, trigger `celebratory` / `sad` / `angry` states, background the app (`visibilityState === 'hidden'`), and confirm the launcher icon updates smoothly across launcher mask shapes (circle, squircle, rounded square) without clipping.

---

## 4. Trade-offs / Open Questions
- **Python Extraction Runtime:** `scripts/extract-panda-assets.py` requires `Pillow` and `numpy` (verified in a temporary venv `$env:TEMP\zento-art-venv` without mutating `sync-server/requirements.txt`). If assets are re-sliced later, run with any Python environment that has `pillow` and `numpy`.
- **Android `res/drawable/` Fallback:** `ic_launcher_mood_*.xml` in `res/drawable/` (and `res/drawable-v26/`) now reference `img_icon_panda_*.webp` directly without extra `<inset>` because the `432x432` WebPs already include adaptive-safe margins (~58% fill for full-body mood icons and bottom-aligned 66% bust framing for `icon_default`).
