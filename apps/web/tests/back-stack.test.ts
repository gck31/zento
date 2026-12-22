// apps/web/tests/back-stack.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BACK_PRIORITY, createBackStack } from '../src/hooks/backStack.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_SRC = path.resolve(__dirname, '../src');

test('backStack closes highest-priority sheet before unwinding background tab', () => {
  const stack = createBackStack();
  const events: string[] = [];

  // App mounts first and registers tab unwind (priority 10).
  stack.register({
    id: 'tab:today',
    priority: BACK_PRIORITY.TAB_UNWIND,
    onBack: () => {
      events.push('tab-unwind');
      return true;
    },
  });
  // UndoToast registers at priority 20.
  stack.register({
    id: 'undo-toast',
    priority: BACK_PRIORITY.TOAST,
    onBack: () => {
      events.push('toast');
      return true;
    },
  });
  // Sheet opens later at priority 30.
  stack.register({
    id: 'sheet:composer',
    priority: BACK_PRIORITY.SHEET,
    onBack: () => {
      events.push('sheet');
      return true;
    },
  });

  let prevented = 0;
  const makeEvent = () => ({ preventDefault: () => { prevented += 1; }, defaultPrevented: false });

  assert.equal(stack.dispatch(makeEvent()), true);
  assert.deepEqual(events, ['sheet']);
  assert.equal(prevented, 1);

  assert.equal(stack.dispatch(makeEvent()), true);
  assert.deepEqual(events, ['sheet', 'toast']);
  assert.equal(prevented, 2);

  assert.equal(stack.dispatch(makeEvent()), true);
  assert.deepEqual(events, ['sheet', 'toast', 'tab-unwind']);
  assert.equal(prevented, 3);

  // Empty stack does not prevent default.
  assert.equal(stack.dispatch(makeEvent()), false);
  assert.equal(prevented, 3);
});

test('backStack breaks equal-priority ties in LIFO order and pops before invoke', () => {
  const stack = createBackStack();
  const closed: string[] = [];

  stack.register({
    id: 'sheet:first',
    priority: BACK_PRIORITY.SHEET,
    onBack: () => {
      closed.push('first');
      // Re-entrant dispatch should not double-close `first`.
      stack.dispatch();
      return true;
    },
  });
  stack.register({
    id: 'sheet:second',
    priority: BACK_PRIORITY.SHEET,
    onBack: () => {
      closed.push('second');
      return true;
    },
  });

  stack.dispatch();
  assert.deepEqual(closed, ['second']);

  // Calling dispatch for `first` triggers a re-entrant dispatch, which sees empty stack.
  stack.dispatch();
  assert.deepEqual(closed, ['second', 'first']);
});

test('backStack falls through and preserves handler when onBack returns false', () => {
  const stack = createBackStack();
  const calls: string[] = [];

  stack.register({
    id: 'tab:sync',
    priority: BACK_PRIORITY.TAB_UNWIND,
    onBack: () => {
      calls.push('tab');
      return true;
    },
  });
  stack.register({
    id: 'sync:noop',
    priority: BACK_PRIORITY.INLINE_SUBMODE,
    onBack: () => {
      calls.push('sync-noop');
      return false;
    },
  });

  assert.equal(stack.dispatch(), true);
  assert.deepEqual(calls, ['sync-noop', 'tab']);
  assert.equal(stack.size(), 1);
});

test('no component attaches duplicate zento:android-back or sheet Escape listeners', () => {
  const filesToCheck = [
    'App.tsx',
    'components/TaskComposerSheet.tsx',
    'components/TaskEditSheet.tsx',
    'components/EveningWrapUpSheet.tsx',
    'components/SyncPanel.tsx',
  ];
  for (const rel of filesToCheck) {
    const src = fs.readFileSync(path.join(WEB_SRC, rel), 'utf8');
    assert.doesNotMatch(src, /addEventListener\(['"]zento:android-back['"]/, `${rel} must use backStack`);
    assert.doesNotMatch(src, /addEventListener\(['"]keydown['"]/, `${rel} must not attach raw Escape listener`);
  }

  const appSrc = fs.readFileSync(path.join(WEB_SRC, 'App.tsx'), 'utf8');
  assert.doesNotMatch(appSrc, /envelopePayload\s*\?/);
});

test('Android lifecycle, IME, theme, safe-area, and backup guards are in place', () => {
  const mainActivity = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/kotlin/com/zento/app/MainActivity.kt'),
    'utf8',
  );
  assert.match(mainActivity, /if\s*\(isFinishing\s*\|\|\s*isDestroyed\)\s*return@evaluateJavascript/);

  const manifest = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/AndroidManifest.xml'),
    'utf8',
  );
  assert.match(manifest, /android:windowSoftInputMode="adjustResize"/);

  const filePaths = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/res/xml/file_paths.xml'),
    'utf8',
  );
  assert.match(filePaths, /<cache-path\s+name="zento_backups"\s+path="\."\s*\/>/);

  const plugin = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/kotlin/com/zento/app/widget/WidgetBridgePlugin.kt'),
    'utf8',
  );
  assert.match(plugin, /fun\s+exportBackupJson\s*\(/);
  assert.match(plugin, /FileProvider\.getUriForFile/);
  assert.match(plugin, /Intent\.ACTION_SEND/);
});
