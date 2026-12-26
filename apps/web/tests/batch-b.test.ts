// apps/web/tests/batch-b.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseBackupText } from '../src/sync/backupPreview.ts';
import { EDGE_BACK_ZONE_PX, isEdgeBackStart } from '../src/components/swipeRowHelpers.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_SRC = path.resolve(__dirname, '../src');
const WIDGET_FILE = path.resolve(
  __dirname,
  '../android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt',
);

test('parseBackupText counts valid todo records and invalid skipped rows', () => {
  const payload = JSON.stringify({
    app: 'zento',
    version: 1,
    exported_at: '2026-12-23T00:00:00.000Z',
    todos: [
      {
        id: 'ok-1',
        profile: 'personal',
        bucket: 'today',
        title: 'Walk',
        category: 'Life',
        completed: false,
        snoozeCount: 0,
        createdAt: '2026-12-23T00:00:00.000Z',
        updated_at: '2026-12-23T00:00:00.000Z',
        is_deleted: 0,
        _dirty: 0,
      },
      {
        id: 'ok-2',
        profile: 'work',
        bucket: 'goal',
        title: 'Ship release',
        category: 'Sprint',
        completed: false,
        snoozeCount: 0,
        createdAt: '2026-12-23T00:00:00.000Z',
        updated_at: '2026-12-23T00:00:00.000Z',
        is_deleted: 0,
        _dirty: 0,
      },
      { id: 'bad-bucket', profile: 'work', bucket: 'archive', title: 'Bad', updated_at: '2026-12-23T00:00:00.000Z' },
      null,
    ],
  });

  const result = parseBackupText(payload);
  assert.equal(result.validCount, 2);
  assert.equal(result.skippedCount, 2);
  assert.equal(result.validRows.length, 2);

  assert.throws(() => parseBackupText('{not json'), /Invalid JSON backup file/);
  assert.throws(() => parseBackupText(JSON.stringify({ app: 'other', todos: [] })), /Not a Zento backup file/);
});

test('BottomSheet uses portal, inner role="dialog", useDragControls, sticky footer, scroll lock, and backStack', () => {
  const src = fs.readFileSync(path.join(WEB_SRC, 'components/BottomSheet.tsx'), 'utf8');
  assert.match(src, /createPortal\(/);
  assert.match(src, /useDragControls\(/);
  assert.match(src, /dragListener=\{false\}/);
  assert.match(src, /dragControls=\{dragControls\}/);
  assert.match(src, /overflow-y-auto\s+overscroll-contain/);
  assert.match(src, /pb-\[max\(1rem,env\(safe-area-inset-bottom\)\)\]/);
  assert.match(src, /document\.body\.style\.overflow\s*=\s*'hidden'/);
  assert.match(src, /useBackHandler\(/);
  assert.match(src, /BACK_PRIORITY\.SHEET/);
  assert.match(src, /h-11\s+w-11/);

  // role="dialog" must sit on the inner <motion.div>, not the outer backdrop <div>.
  const dialogIdx = src.indexOf('role="dialog"');
  const motionIdx = src.indexOf('<motion.div');
  assert.ok(motionIdx !== -1 && dialogIdx > motionIdx, 'role="dialog" must be on the inner sheet container');

  for (const sheet of ['TaskComposerSheet.tsx', 'TaskEditSheet.tsx', 'EveningWrapUpSheet.tsx']) {
    const sheetSrc = fs.readFileSync(path.join(WEB_SRC, 'components', sheet), 'utf8');
    assert.match(sheetSrc, /<BottomSheet\b/, `${sheet} must use shared <BottomSheet>`);
    assert.doesNotMatch(sheetSrc, /createPortal\(/, `${sheet} must not duplicate createPortal`);
  }
});

test('SwipeTaskRow enforces touch-pan-y, dragDirectionLock, 24px edge-back exclusion, and onPointerCancel reset', () => {
  assert.equal(EDGE_BACK_ZONE_PX, 24);
  assert.equal(isEdgeBackStart(0, 360), true);
  assert.equal(isEdgeBackStart(23, 360), true);
  assert.equal(isEdgeBackStart(24, 360), false);
  assert.equal(isEdgeBackStart(336, 360), false);
  assert.equal(isEdgeBackStart(337, 360), true);
  assert.equal(isEdgeBackStart(360, 360), true);
  assert.equal(isEdgeBackStart(10, 0), false);

  const src = fs.readFileSync(path.join(WEB_SRC, 'components/SwipeTaskRow.tsx'), 'utf8');
  assert.match(src, /touch-pan-y/);
  assert.match(src, /dragDirectionLock/);
  assert.match(src, /isEdgeBackStart/);
  assert.match(src, /edgeBlockedRef/);
  assert.match(src, /onPointerCancel=\{handlePointerCancel\}/);

  // Ensure handlePointerCancel never calls onToggle, onSnooze, or vibrate.
  const cancelBody = src.match(/function handlePointerCancel\(\)\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  assert.ok(cancelBody.length > 0, 'handlePointerCancel must exist');
  assert.doesNotMatch(cancelBody, /onToggle|onSnooze|vibrate/);

  for (const list of ['TodayFolderView.tsx', 'TaskList.tsx']) {
    const listSrc = fs.readFileSync(path.join(WEB_SRC, 'components', list), 'utf8');
    assert.match(listSrc, /<SwipeTaskRow\b/, `${list} must reuse <SwipeTaskRow>`);
    assert.doesNotMatch(listSrc, /dragSnapToOrigin/, `${list} must not duplicate swipe drag logic`);
  }
});

test('B2/B4/B5/B6 touch targets, UndoToast 7s, Goal confirm, backup preview, sync clear confirm & sessionStorage', () => {
  const composer = fs.readFileSync(path.join(WEB_SRC, 'components/TaskComposerSheet.tsx'), 'utf8');
  assert.doesNotMatch(composer, /min-h-\[38px\]/);
  assert.match(composer, /bucket === 'today' && timeOfDayChips/);

  const edit = fs.readFileSync(path.join(WEB_SRC, 'components/TaskEditSheet.tsx'), 'utf8');
  assert.match(edit, /accentColor:\s*accent/);
  assert.match(edit, /min-h-\[44px\]\s+w-full\s+py-2/);
  assert.match(edit, /task\.bucket === 'goal' && !confirmDelete/);
  assert.match(edit, /Tap to confirm/);

  const quick = fs.readFileSync(path.join(WEB_SRC, 'components/QuickCaptureBar.tsx'), 'utf8');
  assert.match(quick, /min-h-\[52px\]/);
  assert.match(quick, /type="submit"[\s\S]*min-h-\[44px\]/);

  const app = fs.readFileSync(path.join(WEB_SRC, 'App.tsx'), 'utf8');
  assert.match(app, /useAutoClear\(undoAction,\s*7000,\s*clearUndo\)/);
  assert.match(app, /type:\s*'complete'/);

  const backups = fs.readFileSync(path.join(WEB_SRC, 'components/sync/BackupsView.tsx'), 'utf8');
  assert.match(backups, /previewBackupFile/);
  assert.match(backups, /Cancel/);
  assert.match(backups, /Confirm/);

  const syncPanel = fs.readFileSync(path.join(WEB_SRC, 'components/SyncPanel.tsx'), 'utf8');
  assert.match(syncPanel, /savedUrl && !urlValue\.trim\(\) && !confirmClearServer/);
  assert.match(syncPanel, /zento_sync_mode/);

  const today = fs.readFileSync(path.join(WEB_SRC, 'components/TodayFolderView.tsx'), 'utf8');
  assert.match(today, /zento_today_tab_\$\{profile\}/);
  assert.match(today, /zento_completed_open/);

  const schedule = fs.readFileSync(path.join(WEB_SRC, 'components/ScheduleView.tsx'), 'utf8');
  assert.match(schedule, /zento_schedule_filter/);
});

test('ZentoGlanceWidget uses size(40.dp) icon buttons and height(44.dp) switch pill without clipping vertical padding', () => {
  const kt = fs.readFileSync(WIDGET_FILE, 'utf8');
  assert.equal((kt.match(/\.size\(40\.dp\)/g) ?? []).length >= 2, true);
  assert.match(kt, /Box\(\s*modifier\s*=\s*GlanceModifier\s*\.height\(44\.dp\)[\s\S]*?(?:Switch \$other|\$other ⇄)/);
  assert.doesNotMatch(kt, /vertical\s*=\s*1[013]\.dp/);
});
