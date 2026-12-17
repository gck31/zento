# Implementation Plan: `zento-sync-hub-and-mascot-upgrade`

## 1. Goal
- Upgrade Zento's Sync tab from a single long stacked form into a calm, CRED-grade **3-Mode Sync Hub** (`Sync` | `Device & Widgets` | `Backups`) with per-mode **Visual Steps** (`<= 2` hops) and deterministic `zento:android-back` drawer unwinding.
- Upgrade the Panda mascot in-app (`PandaMascot.tsx`) and across all 6 Android widget vector drawables (`ic_panda_*.xml`) into an expressive, Duolingo-inspired character with soft radial shading, rosy cheeks, blinking, ear wiggle, tap-squish physics, and mood-specific props—at `$0` cost and near-zero APK size impact.

## 2. Exact Files to Create / Modify / Remove

### Frontend (`apps/web/src/`)
- **Modify `apps/web/src/components/SyncPanel.tsx`** (`<= 350` lines):
  - Implement the 3-mode segmented switcher (`Sync` | `Device & Widgets` | `Backups`) with `min-h-[44px]` pills and `data-no-tab-swipe="true"`.
  - Keep shared Dexie `useLiveQuery` telemetry (`pending`, `savedUrl`, `savedToken`, `lastSync`, `activeCount`, `totalCount`), LAN scan `AbortController`, and drawer state (`serverOpen`, `stepsOpen`).
  - Register `zento:android-back` with a ref-backed `useEffect(..., [])` so an active Wi-Fi scan aborts first, then any open `Server & Auth` or `Visual Steps` drawer closes before `App.tsx`'s `useBackUnwind` navigates back to `Home`.
- **Create `apps/web/src/components/sync/SyncModeView.tsx`** (`<= 350` lines):
  - Top status card: live **Pending Changes** (`tabular-nums`), **Last Synced**, connection status dot, and configured host/token badge.
  - Primary upfront actions: full-width **Sync Now** (`min-h-[48px]`, `PondRippleOverlay` + haptic) and 1-tap **Scan Wi-Fi Server** (`min-h-[44px]`).
  - Collapsible **Server & Auth** drawer (Host server address, optional `ZENTO_SYNC_TOKEN`, **Save**, **Test Connection**) tucked closed when configured (auto-expands if **Sync Now** is tapped without a server URL).
  - Compact **Visual Steps** toggle revealing a 3-step connected card guide (`1. Start host script/Docker -> 2. Tap Scan Wi-Fi -> 3. Tap Sync Now`).
- **Create `apps/web/src/components/sync/DeviceWidgetsView.tsx`** (`<= 350` lines):
  - Opt-in **Dynamic Mood App Icon** switch (`role="switch"`, `min-h-[44px]`).
  - **Widget & OriginOS 7 Setup** card (replaces `AndroidNotesCard`) with step badges (`Streak Panda` + `Task Board` widgets, *Allow high background activity* & *Auto-start*, lock in Recents, same Wi-Fi/firewall) and `v0.3.0` app version badge.
  - Per-mode **Visual Steps** toggle for device & widget setup.
- **Create `apps/web/src/components/sync/BackupsView.tsx`** (`<= 350` lines):
  - Local item count telemetry (`Active Items`, `Snapshot Records`, `Pending Sync`, all `tabular-nums`).
  - **Export JSON Snapshot** & **Import JSON Backup** cards (`min-h-[44px]` controls) + plain-English offline safety note (`updated_at` merge semantics).
  - Per-mode **Visual Steps** toggle for backup/restore.
- **Modify `apps/web/src/App.tsx`**:
  - Remove `<AndroidNotesCard />` and its import from the `activeTab === 'sync'` view since `Device & Widgets` now owns that setup guide.
- **Remove `apps/web/src/components/AndroidNotesCard.tsx`**:
  - Dead code cleanup after moving into `DeviceWidgetsView.tsx`.
- **Modify `apps/web/src/components/PandaMascot.tsx`** (`<= 350` lines):
  - Add unique-ID SVG `<radialGradient>` shading for head, ears, and mood aura.
  - Add rosy cheek blush ovals, glossy nose highlight, and expressive eyes with catchlights.
  - Add periodic eye-blinking (`scaleY` keyframes), ear wiggle on hover/poke, and spring squish-and-bounce on tap (`whileTap` + haptic), plus mood-specific animated props (floating sparkles for `celebratory`/`happy`, animated teardrop for `sad`, tilted glasses + raised brow for `scolding`, pulsing amber aura for `angry`)—all strictly guarded by `useReducedMotion()`.

### Android Widget Vectors (`apps/web/android/app/src/main/res/drawable/`)
- **Modify all 6 vector drawables** (`ic_panda_idle.xml`, `ic_panda_happy.xml`, `ic_panda_celebratory.xml`, `ic_panda_sad.xml`, `ic_panda_scolding.xml`, `ic_panda_angry.xml`):
  - Enrich with soft cheek blush ovals, cleaner eye pupils + dual catchlights, subtle lower-head shading, and subtle scarf/collar hints—with **zero red accents**.

## 3. Schema / Storage & Offline-First Behavior
- Zero Dexie schema changes (`todos` and `meta` tables remain identical).
- All sync config saves, backups, and dynamic icon toggles persist locally first and work 100% offline.
- Existing `CapacitorHttp`, `targetSdkVersion = 36`, `ZENTO_SYNC_TOKEN`, and `useWidgetSync` guardrails in `.agents/rules/learned-mistakes.md` remain untouched.

## 4. Edge Cases & Verification Plan
- **Android Back Order:** `SyncPanel` registers its `zento:android-back` listener once on mount with ref-backed drawer state so opening/closing drawers never re-orders listeners behind `App.tsx`'s `useBackUnwind`.
- **Reduced Motion:** Every keyframe, blink, ear wiggle, squish, and mood prop in `PandaMascot.tsx` checks `useReducedMotion()`.
- **Verification Commands:**
  - `npm run lint` (`oxlint`)
  - `npx tsc --noEmit`
  - `npm run build` (assert `0` `> 500 kB` chunk warnings)
  - `npx cap sync android`
  - `.\gradlew.bat assembleDebug assembleRelease --no-daemon` (JDK 21, `0` `flatDir` warnings, release APK `~2 MB`)
