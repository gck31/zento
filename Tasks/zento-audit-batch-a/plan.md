# Plan: `zento-audit-batch-a`

Resolves all 8 Batch A defects (`A1`–`A8`) from `Tasks/zento-ui-ux-audit/audit-report.md` without altering existing `<= 3`-hop workflows, Dexie/SQLite LAN sync, or Glance widget behavior.

## Files to Create
- `apps/web/src/hooks/backStack.ts` — Priority-aware LIFO back-stack (`registerBackHandler`, `dispatchBack`, `createBackStack`, single module-level `zento:android-back` + `Escape` listeners).
- `apps/web/src/hooks/useKeyboardOpen.ts` — Rotation-safe `window.visualViewport` keyboard detector (`baseW` + `baseH` refs, resets baseline on width delta `> 50px`, true when `vv.height < baseH - 120`).
- `apps/web/android/app/src/main/res/values-night/styles.xml` — Dark launch/window theme (`#090B10`) preserving `AppTheme.NoActionBarLaunch`.
- `apps/web/tests/back-stack.test.ts` — Unit tests for priority/LIFO ordering, pop-before-invoke, fallback on `false`, duplicate-id re-arm, and single `Escape` dispatch.

## Files to Modify
- `apps/web/src/hooks/useBackUnwind.ts` — Export `useBackHandler` (keeping `onBack` fresh via ref inside `useEffect` and registering into `backStack.ts`).
- `apps/web/src/App.tsx` — Use `useBackHandler` for `UndoToast` (`20`) and tab unwind (`10`), remove `envelopePayload` from back-stack, dynamically update `meta[name="theme-color"]`, add `relative isolate` and safe-area bottom padding, and keep `<= 350` lines.
- `apps/web/src/components/TaskComposerSheet.tsx` — Register via `useBackHandler` (`30`), remove duplicate `Escape` & `zento:android-back` listeners, add safe-area bottom padding, and keep `<= 350` lines.
- `apps/web/src/components/TaskEditSheet.tsx` — Register via `useBackHandler` (`30`), add safe-area bottom padding, and keep `<= 350` lines.
- `apps/web/src/components/EveningWrapUpSheet.tsx` — Register via `useBackHandler` (`30`), add safe-area bottom padding.
- `apps/web/src/components/SyncPanel.tsx` — Register via `useBackHandler` (`15`, sub-stage `id`) unwinding `scan` → `serverOpen` → `stepsOpen` → `mode !== 'sync'`.
- `apps/web/src/components/TabBar.tsx` — Hide smoothly when `useKeyboardOpen()` is `true`.
- `apps/web/src/components/AppHeader.tsx` — Add `pt-[max(0.625rem,env(safe-area-inset-top))]` and raise to `z-30`.
- `apps/web/src/components/UndoToast.tsx` — Raise to `bottom-[calc(6.5rem+env(safe-area-inset-bottom))]`.
- `apps/web/src/components/TodayFolderView.tsx` — Add `isolate` on `<section>` and keep `<= 350` lines.
- `apps/web/index.html` — Add `viewport-fit=cover`, `<meta name="theme-color" content="#090B10" />`, and synchronous pre-paint `<script>` for `zento_theme` + `zento_profile`.
- `apps/web/src/main.tsx` — Wrap `<App />` in `<MotionConfig reducedMotion="user">`.
- `apps/web/src/index.css` — Add global `@media (prefers-reduced-motion: reduce)` catch-all.
- `apps/web/src/native/widgetBridge.ts` — Add `exportBackupJson(filename, json)`.
- `apps/web/src/sync/backup.ts` — Use `exportBackupJson` on native Android; defer `URL.revokeObjectURL` by `1000ms` on web.
- `apps/web/android/app/src/main/AndroidManifest.xml` — Add `android:windowSoftInputMode="adjustResize"` on `.MainActivity`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/MainActivity.kt` — Guard async `evaluateJavascript` callback with `isFinishing || isDestroyed`.
- `apps/web/android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt` — Add `@PluginMethod fun exportBackupJson(call: PluginCall)` using `cacheDir` + `FileProvider` `ACTION_SEND` chooser wrapped in `try/catch (t: Throwable)`.
- `apps/web/android/app/src/main/res/xml/file_paths.xml` — Ensure `<cache-path name="zento_backups" path="." />` is present.

## Verification
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`
- `npx cap sync android` and `.\gradlew.bat assembleDebug assembleRelease --no-daemon`
- UTF-8 mojibake scan & `<= 350` line-count check across `apps/web/src/`
- Output `Tasks/zento-audit-batch-a/validation-packet.md`
