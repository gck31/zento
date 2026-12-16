# Plan: `zento-audit-and-core-fixes`

## Scope & Files to Modify / Create

### 1. Offline-First Sync & LAN Discovery (`apps/web/src/sync/`, `apps/web/src/components/`)
- **Modify `apps/web/src/sync/syncService.ts`:**
  - Fix stale strings: `'Set the Mac server URL first.'` -> `'Set the host server URL first.'`, and `'Timed out. Is the Mac server running on the same Wi-Fi?'` -> `'Timed out. Is the host server running on the same Wi-Fi?'`.
- **Create `apps/web/src/sync/lanDiscovery.ts`:**
  - Implement `discoverLanServerUrl(options?)` probing `/api/health` (`status === 'ok'`) with `1200ms` per-request timeout:
    1. Saved URL first (if valid).
    2. Priority range `.100`–`.120` on `192.168.1.x` and `192.168.0.x` in batches of `30`.
    3. Remaining `.2`–`.254` on `192.168.1.x` and `192.168.0.x` in batches of `30`.
  - Honors custom port from `savedUrl` or explicit `port` option (default `8765`), supports `AbortSignal` and `onProgress(checked, total)`, and cancels remaining probes in a batch on first hit.
- **Modify `apps/web/src/components/SyncPanel.tsx`:**
  - Add 1-tap **Scan Wi-Fi Server** (`min-h-[44px]`) button with `tabular-nums` scan progress, auto-save on hit, and `zento:android-back` listener to cancel an active scan cleanly.
- **Modify `apps/web/src/components/AndroidNotesCard.tsx`:**
  - Update host/firewall notes to cover both Windows (`scripts/start-sync-server.ps1`) and Mac (`scripts/start-sync-server.sh`) and respect `prefers-reduced-motion`.

### 2. Navigation, Android Back, Theme Parity, & Tactile Hygiene (`apps/web/src/`, `apps/web/vite.config.ts`, `apps/web/index.html`)
- **Modify `apps/web/index.html`:** Set `<title>Zento</title>`.
- **Modify `apps/web/src/index.css`:**
  - Add `--profile-accent-text` for Light (`#2D6A4F` / `#7C3AED`) and Dark (`#34D399` / `#A78BFA`) parity so colored icons/labels never lose contrast on dark cards, plus Work dark vignette token.
- **Modify `apps/web/src/components/AppHeader.tsx`:**
  - Use `--profile-accent-text` / safe contrast on inactive labels, ensure `>= 40px` profile pills (`44px` theme toggle) without horizontal overflow on `360px` viewports, and add `motion-reduce:transition-none`.
- **Modify `apps/web/src/components/AtmosphericBackdrop.tsx`:**
  - Reinforce Work Cold Majestic Black (`#090B10`) + Purple (`#7C3AED`) vs Personal Forest Green (`#2D6A4F`) + Sky Blue (`#38BDF8`) in both Light and Dark themes, and add `motion-reduce:transition-none`.
- **Modify `apps/web/src/components/EnvelopeSealOverlay.tsx`:**
  - Fix `prefers-reduced-motion` transition (`{ duration: 0.12 }` instead of 4-keyframe `times` array) and use an accessible `<motion.button>` (`min-h-[44px]`).
- **Modify `apps/web/src/components/TabBar.tsx`:**
  - Keep 5-tab bar with raised center Home (`h-14 w-14`, `>= 44px`), add safe-area bottom offset, `--profile-accent-text` active indicator, and `motion-reduce:transition-none`.
- **Modify `apps/web/src/components/TaskList.tsx` & `apps/web/src/components/QuickAddForm.tsx`:**
  - Display `tabular-nums` due/overdue status in `TaskList.tsx`, preserve `>= 44px` CTAs (`>= 40px` secondary pills), and add `motion-reduce:transition-none`.
- **Modify `apps/web/src/App.tsx`:**
  - Persist `profile` (`db.meta` `active_profile`) and `darkMode` (`localStorage` + `db.meta` `theme_mode`) offline.
  - Add `navigator.vibrate?.(10)` haptics on complete, snooze, and profile switch.
  - Add cancelable `zento:android-back` `CustomEvent` + `Escape` listener unwinding `envelopePayload` -> `composerOpen` -> non-home `activeTab` -> `'home'` before exiting.
  - Add `tabular-nums` to mascot headline/subline.
  - Defer `useWidgetSync` pushing until Dexie `useLiveQuery` has loaded (`undefined` sentinel) so initial empty state never overwrites Android widget `SharedPreferences`.
- **Modify `apps/web/vite.config.ts`:**
  - Configure `build.rollupOptions.output.manualChunks(id)` for `framer-motion`, `dexie`, and `lucide-react` (function form required by Vite 8 / Rolldown) to clear the `> 500 kB` warning.

### 3. Mascot & Android Glance Widget Contract (`apps/web/src/`, `apps/web/android/`)
- **Modify `apps/web/src/types/todo.ts`, `apps/web/src/mascot/mascotEngine.ts`, `apps/web/src/components/PandaMascot.tsx`:**
  - Align `MascotMood` to canonical states: `'celebratory' | 'happy' | 'idle' | 'sad' | 'scolding' | 'angry'` (`scolding` at `snoozeCount >= 3`, `angry` on missed deadline).
  - Fix `dramatic_sad`/`sad` Work accent leak (`#090B10` aura on dark background) and keep Personal outfit (`#2D6A4F` scarf + `#38BDF8` visor) and Work outfit (`#090B10` blazer + `#7C3AED`/`#A78BFA` lapel & glasses) crisp in both Light and Dark themes.
  - Pass `duration: 0` transition when `prefersReduced` is enabled in `PandaMascot.tsx`.
- **Modify `apps/web/src/native/useWidgetSync.ts`:**
  - Guard against pushing before Dexie loads and before initial `readWidgetProfile()` resolves so widget-toggled profiles are adopted instead of clobbered.
- **Modify `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt`:**
  - Add `OnBackPressedCallback` dispatching cancelable `zento:android-back` `CustomEvent` to the WebView and falling back to system back when not canceled.
- **Modify `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt`, `ToggleProfileAction.kt`, `ZentoGlanceWidget.kt`:**
  - Normalize mood states in `WidgetStore.kt` to canonical names (`celebratory`, `happy`, `idle`, `sad`, `scolding`, `angry`) with `"idle"` default.
  - Update `ToggleProfileAction.kt` to `updateAll(context)` on tap (no horizontal swipe).
  - Update `ZentoGlanceWidget.kt` pill tap target to `44.dp` and render canonical mood status cleanly.
