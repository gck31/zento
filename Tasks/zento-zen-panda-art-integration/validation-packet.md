# Validation Packet: `zento-zen-panda-art-integration`

## 1. What Changed

### Asset Slicing & WebP Pipeline
- **`scripts/extract-panda-assets.py`** *(new)*:
  - Parameterized `SheetSpec` pipeline reading both `assets-src/zen-panda-sheet.png` (`2720x1530`, Personal) and `assets-src/zen-panda-work-sheet.png` (`2688x1512`, Work) via `Pillow` + `numpy`.
  - Crops all 6 individual poses (`idle`, `celebratory`, `happy`, `sad`, `scolding`, `angry`) strictly above text labels (`y=[330, 928)` Personal, `y=[330, 918)` Work) and extracts both bottom-center icon busts (`icon_default`, `icon_work_default`), excluding outer bezels and watermark stars.
  - Removes backgrounds via bilinear studio estimation, 4-connected flood-fill (including trophy handle loops, largest-component filtering on `icon_default`, and purple-chroma guarding against the dark Work blazer), 2 px soft anti-aliased alpha, and color de-fringing.
  - Exports 32 transparent WebP assets (`quality=88`, `method=6`):
    - **Web (`512x512`)**: `apps/web/public/mascot/zen-{mood}.webp` & `zen-work-{mood}.webp`
    - **Android Widgets (`256x256`)**: `apps/web/android/app/src/main/res/drawable-nodpi/img_panda_{mood}.webp` & `img_panda_work_{mood}.webp`
    - **Android Adaptive Launcher Foregrounds (`432x432`)**: `apps/web/android/app/src/main/res/drawable-nodpi/img_icon_panda_{variant}.webp` & `img_icon_panda_work_{variant}.webp`

### Generated WebP Asset Inventory (`588.5 KB` / `602,584 bytes` total across Personal + Work)
| Asset | Personal Web (`512x512`) | Personal Android (`256x256` / `432x432`) | Work Web (`512x512`) | Work Android (`256x256` / `432x432`) |
| --- | --- | --- | --- | --- |
| `idle` | `24.1 KB` | `10.2 KB` | `27.4 KB` | `11.0 KB` |
| `celebratory` | `28.5 KB` | `12.1 KB` | `30.8 KB` | `12.5 KB` |
| `happy` | `24.2 KB` | `10.3 KB` | `26.9 KB` | `10.8 KB` |
| `sad` | `25.9 KB` | `11.0 KB` | `25.7 KB` | `10.6 KB` |
| `scolding` | `30.2 KB` | `12.4 KB` | `30.2 KB` | `12.0 KB` |
| `angry` | `31.2 KB` | `13.0 KB` | `30.0 KB` | `12.4 KB` |
| `icon_default` | — | `16.5 KB` | — | `18.8 KB` |
| `icon_celebratory` | — | `13.7 KB` | — | `14.0 KB` |
| `icon_sad` | — | `12.2 KB` | — | `11.8 KB` |
| `icon_angry` | — | `14.5 KB` | — | `13.6 KB` |
| **Subtotal** | — | **`289.9 KB`** | — | **`298.6 KB`** |

### In-App Animated Mascot
- **`apps/web/src/components/PandaMascot.tsx`** (`136` lines):
  - Renders `<motion.img key={`${profile}-${mood}`} src={`/mascot/${assetPrefix}-${mood}.webp`} ... />` (`zen-` for Personal, `zen-work-` for Work) inside `AnimatePresence mode="wait"`.
  - Preserves tactile Framer Motion physics (idle float, celebratory hop, angry micro-shake, scolding tilt, hover scale, tap-to-poke spring squish + `navigator.vibrate?.(12)`), profile-tinted radial aura glow, and `useReducedMotion()`.

### Android Glance Widgets & Dynamic App Icons
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetUpdater.kt`**:
  - Updated `moodDrawableRes(mood, profile = WidgetStore.PERSONAL)` to return `R.drawable.img_panda_*` (Personal) or `R.drawable.img_panda_work_*` (Work).
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoStreakWidget.kt`**:
  - Passes `profile` into `StreakWidgetContent(profile, view)` and renders the bottom-anchored Panda `Image` at `108.dp` with `ContentScale.Fit`.
- **`apps/web/android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt`**:
  - Passes `profile` into `WidgetUpdater.moodDrawableRes(v.mood, profile)` for both header (`44.dp`) and centered empty state (`84.dp`) with `ContentScale.Fit`.
- **`apps/web/src/native/widgetBridge.ts`**, **`apps/web/src/native/useWidgetSync.ts`**, **`WidgetBridgePlugin.kt`**, **`AndroidManifest.xml`**:
  - Extended `setAppIconMood(mood, profile)` (still deferred until `document.visibilityState === 'hidden'`) and added Work launcher aliases (`MainActivityWork{Default,Celebratory,Sad,Angry}`), `bg_icon_mood_work.xml`, and `ic_launcher_mood_work_*.xml` in `drawable-v26/` and `drawable/`.
- **Removed `apps/web/android/app/src/main/res/drawable/ic_panda_{idle,celebratory,happy,sad,scolding,angry}.xml`**:
  - Deleted obsolete vector panda drawables.

---

## 2. Verification Results

| Check | Command | Result |
| --- | --- | --- |
| Asset Slicing & Visual Compositing | `scripts/extract-panda-assets.py` + preview compositing on `#0D0D0F`, `#090B10`, `#F6F7F9`, and circular adaptive masks | Passed (`588.5 KB` total across 32 WebPs; visually verified zero halos, zero text labels, preserved Work props/glasses/laptops/clipboard/trophy handles) |
| Unit Tests | `cd apps/web && npm test` | Passed (`6/6` tests passing, `0` skipped) |
| Lint | `cd apps/web && npm run lint` | Passed (`Found 0 warnings and 0 errors`, 44 files, 116 rules) |
| TypeScript Check | `cd apps/web && npx tsc --noEmit` | Passed (`0` errors) |
| Production Build | `cd apps/web && npm run build` | Passed (`index` `312.52 kB`, `framer-motion` `149.78 kB`, `dexie` `106.51 kB`, `lucide-react` `14.16 kB`, CSS `36.60 kB`; `0` `> 500 kB` warnings) |
| Capacitor Sync | `cd apps/web && npx cap sync android` | Passed (`0.133s`, Capacitor `9.2.0`) |
| Android Debug + Release APK | `.\gradlew.bat assembleDebug assembleRelease --no-daemon --warning-mode all` (JDK 21) | Passed (`BUILD SUCCESSFUL in 1m 35s`, `147` tasks, `flatDir` warnings: `0`) |

### Built APK Sizes
- **`apps/web/android/app/build/outputs/apk/debug/app-debug.apk`**: `9,213,673` bytes (`8.79 MiB` / `9.21 MB`)
- **`apps/web/android/app/build/outputs/apk/release/app-release-unsigned.apk`**: `3,324,685` bytes (`3.17 MiB` / `3.32 MB`)

---

## 3. Visual Verification & Manual Test Checklist
1. **Profile Switching In-App:** Switch between **Personal** and **Work** in both Light and Dark modes; verify smooth `AnimatePresence` swap between Personal Zen (teal scarf/bamboo) and Executive Work Zen (velvet blazer, purple tie, glasses, coffee/laptop/clipboard) with zero haloing and matching profile aura glow.
2. **Tactile Interactions & Reduced Motion:** Tap Zen to verify squish + `12ms` haptic vibration; enable OS *Reduce Motion* and verify animations pause cleanly.
3. **Glance Widgets (`Streak Panda` & `Task Board`):** Toggle profile from the Task Board widget (`Switch Work` / `Switch Personal`) and confirm both widgets swap between Personal Zen and Executive Work Zen (`108.dp` Streak Panda, `44.dp` header / `84.dp` empty state on Task Board).
4. **Dynamic Mood + Profile App Icon:** Enable Dynamic Mood App Icon in **Sync → Device & Widgets**, switch profiles/moods, background the app, and verify the launcher icon switches between Personal and Work variants (`MainActivityWork*`) cleanly without clipping.

---

## 4. Trade-offs / Open Questions
- **APK Size (`3.17 MiB` / `3.32 MB` release):** Bundling both full Personal and Work 512 px WebP pose sets (`32` total WebPs) brings `app-release-unsigned.apk` to `3,324,685` bytes (`3.17 MiB`, or `3.32 MB` decimal). If strict `< 3.0 MB` decimal is ever desired later, web assets can be capped at `384x384` (still `>3x` crisp for the `116 px` hero) or encoded at WebP `quality=82`.
