// apps/web/tests/quote-and-widgets.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { QUOTES_BANK } from '../src/data/quotesBank.ts';
import {
  IDLE_THRESHOLD_MS,
  pickNextQuote,
  shouldShowQuoteSanctuary,
} from '../src/db/quoteSanctuary.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const WEB_SRC = path.join(WEB_ROOT, 'src');
const ANDROID_MAIN = path.join(WEB_ROOT, 'android/app/src/main');

test('1: shouldShowQuoteSanctuary enforces idle_30m, every_open, and off cadences', () => {
  const now = 1_800_000_000_000;

  assert.equal(IDLE_THRESHOLD_MS, 30 * 60 * 1000);

  // off -> never shown
  assert.equal(
    shouldShowQuoteSanctuary({ cadence: 'off', isColdStart: true, lastActiveAtMs: null, nowMs: now }),
    false,
  );
  assert.equal(
    shouldShowQuoteSanctuary({
      cadence: 'off',
      isColdStart: false,
      lastActiveAtMs: now - IDLE_THRESHOLD_MS * 4,
      nowMs: now,
    }),
    false,
  );

  // every_open -> shown on cold start regardless of idle time
  assert.equal(
    shouldShowQuoteSanctuary({ cadence: 'every_open', isColdStart: true, lastActiveAtMs: now - 1000, nowMs: now }),
    true,
  );
  assert.equal(
    shouldShowQuoteSanctuary({ cadence: 'every_open', isColdStart: false, lastActiveAtMs: now - 1000, nowMs: now }),
    false,
  );

  // idle_30m -> shown when never active or idle >= 30m
  assert.equal(
    shouldShowQuoteSanctuary({ cadence: 'idle_30m', isColdStart: true, lastActiveAtMs: null, nowMs: now }),
    true,
  );
  assert.equal(
    shouldShowQuoteSanctuary({
      cadence: 'idle_30m',
      isColdStart: false,
      lastActiveAtMs: now - (IDLE_THRESHOLD_MS - 1),
      nowMs: now,
    }),
    false,
  );
  assert.equal(
    shouldShowQuoteSanctuary({
      cadence: 'idle_30m',
      isColdStart: false,
      lastActiveAtMs: now - IDLE_THRESHOLD_MS,
      nowMs: now,
    }),
    true,
  );
});

test('2: quotes bank is curated and pickNextQuote cycles without immediate repeats', () => {
  assert.ok(QUOTES_BANK.length >= 80 && QUOTES_BANK.length <= 100, `Expected 80-100 quotes, got ${QUOTES_BANK.length}`);
  const uniqueIds = new Set(QUOTES_BANK.map((q) => q.id));
  assert.equal(uniqueIds.size, QUOTES_BANK.length, 'Quote IDs must be unique');

  // Cycle through the entire bank using deterministic RNG
  let seen: string[] = [];
  const picked: string[] = [];
  for (let i = 0; i < QUOTES_BANK.length; i += 1) {
    const res = pickNextQuote(QUOTES_BANK, seen, () => 0);
    assert.ok(!picked.includes(res.quote.id), `Quote ${res.quote.id} repeated before exhaustion`);
    picked.push(res.quote.id);
    seen = res.nextSeenIds;
  }
  assert.equal(seen.length, QUOTES_BANK.length);

  // After exhaustion, resets cleanly and does not immediately repeat the last quote
  const lastShown = picked[picked.length - 1];
  const afterReset = pickNextQuote(QUOTES_BANK, seen, () => 0.99);
  assert.notEqual(afterReset.quote.id, lastShown, 'Reset must avoid immediate back-to-back repeat');
  assert.equal(afterReset.nextSeenIds.length, 1);
  assert.equal(afterReset.nextSeenIds[0], afterReset.quote.id);
});

test('3: QuoteSanctuary supports drag="x", BACK_PRIORITY.SHEET, reduced motion, and Save to Ideas', () => {
  const sanctuarySrc = fs.readFileSync(path.join(WEB_SRC, 'components/QuoteSanctuary.tsx'), 'utf8');
  assert.match(sanctuarySrc, /createPortal\(/);
  assert.match(sanctuarySrc, /drag=\{prefersReduced\s*\?\s*false\s*:\s*'x'\}/);
  assert.match(sanctuarySrc, /Math\.abs\(info\.offset\.x\)\s*>\s*72/);
  assert.match(sanctuarySrc, /Math\.abs\(info\.velocity\.x\)\s*>\s*350/);
  assert.match(sanctuarySrc, /useReducedMotion\(\)/);
  assert.match(sanctuarySrc, /useBackHandler\(\{[\s\S]*?id:\s*'quote-sanctuary'[\s\S]*?priority:\s*BACK_PRIORITY\.SHEET/);
  assert.doesNotMatch(sanctuarySrc, /addEventListener\('keydown'/);
  assert.match(sanctuarySrc, /bucket:\s*'inbox'/);
  assert.match(sanctuarySrc, /Save to Ideas/);
  assert.match(sanctuarySrc, /Swipe to enter/);
  assert.match(sanctuarySrc, /min-h-\[44px\]/);

  const deviceViewSrc = fs.readFileSync(path.join(WEB_SRC, 'components/sync/DeviceWidgetsView.tsx'), 'utf8');
  assert.match(deviceViewSrc, /30m Idle/);
  assert.match(deviceViewSrc, /Every Open/);
  assert.match(deviceViewSrc, /Preview Quote/);
  assert.match(deviceViewSrc, /min-h-\[40px\]/);
});

test('4: ZentoGlanceWidget uses frosted obsidian, hollow check rings, NEXT GOAL STEP divider, and safe root Column', () => {
  const widgetSrc = fs.readFileSync(
    path.join(ANDROID_MAIN, 'kotlin/com/zento/app/widget/ZentoGlanceWidget.kt'),
    'utf8',
  );
  assert.match(widgetSrc, /bg_widget_board_personal/);
  assert.match(widgetSrc, /bg_widget_board_work/);
  assert.match(widgetSrc, /bg_widget_pill_frosted/);
  assert.match(widgetSrc, /bg_widget_check_ring_personal/);
  assert.match(widgetSrc, /bg_widget_check_ring_work/);
  assert.match(widgetSrc, /bg_widget_snooze_ghost/);
  assert.match(widgetSrc, /val dailyTasks = cappedTasks\.filter \{ it\.goalTitle\.isNullOrBlank\(\) \}/);
  assert.match(widgetSrc, /val goalTasks = cappedTasks\.filter \{ !it\.goalTitle\.isNullOrBlank\(\) \}/);
  assert.match(widgetSrc, /NEXT GOAL STEP/);
  assert.match(widgetSrc, /\.size\(40\.dp\)/);
  assert.match(widgetSrc, /\.height\(44\.dp\)/);
  assert.match(widgetSrc, /PreferencesGlanceStateDefinition/);
  assert.match(widgetSrc, /Color\(0xFFA78BFA\)/);
  assert.match(widgetSrc, /Color\(0xFF34D399\)/);

  // Root Column before Header must not attach clickable()
  const rootStart = widgetSrc.indexOf('private fun BoardWidgetContent(');
  const rootColEnd = widgetSrc.indexOf('// Frosted Obsidian Header', rootStart);
  assert.ok(rootStart !== -1 && rootColEnd > rootStart);
  assert.doesNotMatch(widgetSrc.slice(rootStart, rootColEnd), /\.clickable\(/);

  // Verify all 6 new drawables exist and mood drawables carry specular rim
  for (const name of [
    'bg_widget_board_personal.xml',
    'bg_widget_board_work.xml',
    'bg_widget_pill_frosted.xml',
    'bg_widget_check_ring_personal.xml',
    'bg_widget_check_ring_work.xml',
    'bg_widget_snooze_ghost.xml',
  ]) {
    assert.equal(fs.existsSync(path.join(ANDROID_MAIN, 'res/drawable', name)), true, `Missing ${name}`);
  }
  for (const mood of ['angry', 'celebratory', 'happy', 'idle', 'sad', 'scolding']) {
    const xml = fs.readFileSync(path.join(ANDROID_MAIN, 'res/drawable', `bg_widget_mood_${mood}.xml`), 'utf8');
    assert.match(xml, /stroke android:width="1dp" android:color="#26FFFFFF"/, `bg_widget_mood_${mood}.xml missing specular rim`);
  }

  const streakSrc = fs.readFileSync(
    path.join(ANDROID_MAIN, 'kotlin/com/zento/app/widget/ZentoStreakWidget.kt'),
    'utf8',
  );
  assert.match(streakSrc, /STREAK/);
  assert.match(streakSrc, /bg_widget_pill_frosted/);
});

test('5: useWidgetSync routes widget snoozes on Goal plan steps through shiftGoalPlanDates', () => {
  const syncSrc = fs.readFileSync(path.join(WEB_SRC, 'native/useWidgetSync.ts'), 'utf8');
  assert.match(syncSrc, /shiftGoalPlanDates/);
  assert.match(syncSrc, /if\s*\(\s*existing\.goalId\s*&&\s*!existing\.completed\s*\)/);
  assert.match(syncSrc, /shiftGoalPlanDates\(\s*action\.taskId,\s*nextDue,\s*\{\s*incrementSnooze:\s*true\s*\}\s*\)/);
});
