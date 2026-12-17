// apps/web/tests/streak-and-widget.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  STREAK_COUNT_KEY,
  STREAK_LAST_DATE_KEY,
  countCompletedToday,
  getEffectiveStreak,
  localDateKey,
  planStreakAdvance,
  planStreakRollback,
  yesterdayDateKey,
} from '../src/db/streakLogic.ts';
import { evaluateMascotState } from '../src/mascot/mascotEngine.ts';
import type { TodoItem } from '../src/types/todo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDGET_DIR = path.resolve(
  __dirname,
  '../android/app/src/main/kotlin/com/zento/app/widget',
);

function makeTodo(overrides: Partial<TodoItem> = {}): TodoItem {
  const ts = '2026-12-17T10:00:00.000Z';
  return {
    id: 't1',
    profile: 'personal',
    bucket: 'today',
    title: 'Test task',
    category: 'Life',
    completed: false,
    snoozeCount: 0,
    createdAt: ts,
    updated_at: ts,
    is_deleted: 0,
    _dirty: 1,
    ...overrides,
  };
}

test('streak increments on complete and rolls back to 0 when unchecked', () => {
  const now = new Date('2026-12-17T14:00:00.000Z');
  const today = localDateKey(now);

  // 1. Complete only task today -> streak 0 -> 1
  const adv = planStreakAdvance({ lastDate: undefined, currentCount: 0, now });
  assert.equal(adv.advanced, true);
  assert.equal(adv.nextCount, 1);
  assert.equal(adv.nextDate, today);
  assert.equal(adv.prevCount, 0);
  assert.equal(adv.prevDate, '');

  // 2. Uncheck it -> 0 completed today -> streak rolls back to 0
  const rb = planStreakRollback({
    lastDate: adv.nextDate,
    prevCountRaw: String(adv.prevCount),
    prevDateRaw: adv.prevDate,
    remainingCompletedToday: 0,
    now,
  });
  assert.equal(rb.rolledBack, true);
  assert.equal(rb.nextCount, 0);
  assert.equal(rb.nextDate, '');

  const effective = getEffectiveStreak(
    [
      { key: STREAK_COUNT_KEY, value: String(rb.nextCount) },
      { key: STREAK_LAST_DATE_KEY, value: rb.nextDate },
    ],
    now,
  );
  assert.equal(effective, 0);
});

test('streak rolls back to yesterday streak when today task is unchecked or deleted', () => {
  const now = new Date('2026-12-17T14:00:00.000Z');
  const yesterday = yesterdayDateKey(now);

  const adv = planStreakAdvance({ lastDate: yesterday, currentCount: 2, now });
  assert.equal(adv.nextCount, 3);
  assert.equal(adv.prevCount, 2);
  assert.equal(adv.prevDate, yesterday);

  // Another task still completed today -> no rollback
  const stay = planStreakRollback({
    lastDate: adv.nextDate,
    prevCountRaw: String(adv.prevCount),
    prevDateRaw: adv.prevDate,
    remainingCompletedToday: 1,
    now,
  });
  assert.equal(stay.rolledBack, false);

  // Last completed today deleted/unchecked -> rolls back to 2 @ yesterday
  const rb = planStreakRollback({
    lastDate: adv.nextDate,
    prevCountRaw: String(adv.prevCount),
    prevDateRaw: adv.prevDate,
    remainingCompletedToday: 0,
    now,
  });
  assert.equal(rb.rolledBack, true);
  assert.equal(rb.nextCount, 2);
  assert.equal(rb.nextDate, yesterday);
  assert.equal(
    getEffectiveStreak(
      [
        { key: STREAK_COUNT_KEY, value: String(rb.nextCount) },
        { key: STREAK_LAST_DATE_KEY, value: rb.nextDate },
      ],
      now,
    ),
    2,
  );
});

test('countCompletedToday excludes deleted, open, and prior-day items', () => {
  const now = new Date(2026, 11, 17, 15, 0, 0);
  const todayIso = new Date(2026, 11, 17, 10, 0, 0).toISOString();
  const yesterdayIso = new Date(2026, 11, 16, 10, 0, 0).toISOString();

  const items = [
    makeTodo({ id: 'a', completed: true, completedAt: todayIso }),
    makeTodo({ id: 'b', completed: true, completedAt: todayIso, is_deleted: 1 }),
    makeTodo({ id: 'c', completed: true, completedAt: yesterdayIso }),
    makeTodo({ id: 'd', completed: false, completedAt: undefined }),
  ];
  assert.equal(countCompletedToday(items, now), 1);
});

test('mascotEngine shows idle waiting message instead of happy when completedToday is 0', () => {
  const nowMs = new Date(2026, 11, 17, 15, 0, 0).getTime();
  const oneOpen = [makeTodo({ id: '1', profile: 'personal', completed: false })];
  const state = evaluateMascotState({
    profile: 'personal',
    items: oneOpen,
    justCompleted: false,
    nowMs,
  });
  assert.equal(state.mood, 'idle');
  assert.equal(state.headline, '1 personal task waiting today.');

  const twoOpenWork = [
    makeTodo({ id: '1', profile: 'work', completed: false }),
    makeTodo({ id: '2', profile: 'work', completed: false }),
  ];
  const workState = evaluateMascotState({
    profile: 'work',
    items: twoOpenWork,
    justCompleted: false,
    nowMs,
  });
  assert.equal(workState.mood, 'idle');
  assert.equal(workState.headline, '2 work tasks waiting today.');

  const withCompletedToday = [
    makeTodo({ id: '1', profile: 'personal', completed: false }),
    makeTodo({
      id: '2',
      profile: 'personal',
      completed: true,
      completedAt: new Date(2026, 11, 17, 11, 0, 0).toISOString(),
    }),
  ];
  const happyState = evaluateMascotState({
    profile: 'personal',
    items: withCompletedToday,
    justCompleted: false,
    nowMs,
  });
  assert.equal(happyState.mood, 'happy');
  assert.equal(happyState.headline, 'Momentum is looking real good.');
});

test('Glance widgets use PreferencesGlanceStateDefinition and read state inside provideContent', () => {
  const updaterSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetUpdater.kt'), 'utf8');
  assert.match(updaterSrc, /RENDER_TICK\s*=\s*longPreferencesKey/);
  assert.match(updaterSrc, /ACTIVE_PROFILE\s*=\s*stringPreferencesKey/);
  assert.match(updaterSrc, /updateAppWidgetState\(/);
  assert.match(updaterSrc, /PreferencesGlanceStateDefinition/);

  for (const file of ['ZentoGlanceWidget.kt', 'ZentoStreakWidget.kt']) {
    const src = fs.readFileSync(path.join(WIDGET_DIR, file), 'utf8');
    assert.match(
      src,
      /override\s+val\s+stateDefinition:\s*GlanceStateDefinition<\*>\s*=\s*PreferencesGlanceStateDefinition/,
      `${file} must define PreferencesGlanceStateDefinition`,
    );
    const provideContentIdx = src.indexOf('provideContent {');
    const currentStateIdx = src.indexOf('currentState<Preferences>()');
    const viewForIdx = src.indexOf('WidgetStore.viewFor(');
    assert.ok(provideContentIdx !== -1, `${file} missing provideContent`);
    assert.ok(currentStateIdx > provideContentIdx, `${file} must read currentState<Preferences>() inside provideContent`);
    assert.ok(viewForIdx > provideContentIdx, `${file} must read WidgetStore.viewFor inside provideContent`);
  }

  const streakSrc = fs.readFileSync(path.join(WIDGET_DIR, 'ZentoStreakWidget.kt'), 'utf8');
  assert.match(streakSrc, /view\.completedToday/);
});

test('WidgetBridgePlugin and WidgetUpdater isolate errors and ProGuard preserves Glance/DataStore', () => {
  const pluginSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetBridgePlugin.kt'), 'utf8');
  assert.doesNotMatch(pluginSrc, /CoroutineScope\(Dispatchers\.Main\)/);
  assert.match(pluginSrc, /SupervisorJob\(\)/);
  assert.match(pluginSrc, /CoroutineExceptionHandler/);
  assert.match(pluginSrc, /catch\s*\(\s*t:\s*Throwable\s*\)/);

  const updaterSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetUpdater.kt'), 'utf8');
  assert.match(updaterSrc, /Mutex\(\)/);
  assert.match(updaterSrc, /updateMutex\.withLock/);
  assert.match(updaterSrc, /catch\s*\(\s*t:\s*Throwable\s*\)/);

  const proguardSrc = fs.readFileSync(
    path.resolve(__dirname, '../android/app/proguard-rules.pro'),
    'utf8',
  );
  assert.match(proguardSrc, /-keep\s+class\s+androidx\.glance\.\*\*/);
  assert.match(proguardSrc, /-keep\s+class\s+androidx\.datastore\.\*\*/);
  assert.match(proguardSrc, /-keep\s+class\s+\*\s+extends\s+androidx\.glance\.appwidget\.GlanceAppWidget/);
  assert.match(proguardSrc, /-keep\s+class\s+\*\s+extends\s+androidx\.glance\.appwidget\.GlanceAppWidgetReceiver/);
  assert.match(proguardSrc, /-keep\s+class\s+\*\s+implements\s+androidx\.glance\.appwidget\.action\.ActionCallback/);

  const hookSrc = fs.readFileSync(
    path.resolve(__dirname, '../src/native/useWidgetSync.ts'),
    'utf8',
  );
  const hiddenIdx = hookSrc.indexOf("document.visibilityState === 'hidden'");
  const iconCallIdx = hookSrc.indexOf('setAppIconMood(');
  assert.ok(hiddenIdx !== -1, 'useWidgetSync must check document.visibilityState === hidden');
  assert.ok(iconCallIdx > hiddenIdx, 'setAppIconMood must only run after checking hidden visibilityState');

  const appSrc = fs.readFileSync(path.resolve(__dirname, '../src/App.tsx'), 'utf8');
  assert.doesNotMatch(appSrc, /setAppIconMood/);
});
