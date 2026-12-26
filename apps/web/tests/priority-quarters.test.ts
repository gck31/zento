// apps/web/tests/priority-quarters.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  computeTaskUrgency,
  isTaskOverdue,
  partitionAndSortTasks,
} from '../src/db/prioritySort.ts';
import { evaluateMascotState } from '../src/mascot/mascotEngine.ts';
import type { TodoItem } from '../src/types/todo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDGET_DIR = path.resolve(
  __dirname,
  '../android/app/src/main/kotlin/com/zento/app/widget',
);

function makeTodo(overrides: Partial<TodoItem> = {}): TodoItem {
  const ts = '2026-12-19T06:00:00.000Z';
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

function localIso(year: number, monthIndex: number, day: number, hour: number, minute = 0): string {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).toISOString();
}

test('completing task moves it to completed[0] (completedAt DESC) and unchecking restores exact prior pending index', () => {
  const now = new Date(2026, 11, 19, 9, 0, 0);
  const todayDue = localIso(2026, 11, 19, 18, 0);

  const overdueTask = makeTodo({
    id: 'p0',
    title: 'Past-day overdue',
    dueAt: localIso(2026, 11, 18, 18, 0),
    createdAt: '2026-12-18T08:00:00.000Z',
  });
  const morningTask = makeTodo({
    id: 'p1',
    title: 'Morning task',
    dueAt: todayDue,
    dueWindow: 'morning',
    createdAt: '2026-12-19T07:00:00.000Z',
  });
  const nightTask = makeTodo({
    id: 'p2',
    title: 'Tonight task',
    dueAt: todayDue,
    dueWindow: 'night',
    createdAt: '2026-12-19T07:05:00.000Z',
  });
  const alreadyDone = makeTodo({
    id: 'd-old',
    title: 'Earlier win',
    completed: true,
    completedAt: localIso(2026, 11, 19, 8, 0),
    createdAt: '2026-12-19T06:00:00.000Z',
  });

  const initial = partitionAndSortTasks([nightTask, alreadyDone, morningTask, overdueTask], now);
  assert.deepEqual(initial.pending.map((t) => t.id), ['p0', 'p1', 'p2']);
  assert.deepEqual(initial.completed.map((t) => t.id), ['d-old']);

  // Complete index 1 (morningTask)
  const completedMorning: TodoItem = {
    ...morningTask,
    completed: true,
    completedAt: localIso(2026, 11, 19, 9, 1),
  };
  const afterComplete = partitionAndSortTasks([nightTask, alreadyDone, completedMorning, overdueTask], now);
  assert.deepEqual(afterComplete.pending.map((t) => t.id), ['p0', 'p2']);
  assert.deepEqual(afterComplete.completed.map((t) => t.id), ['p1', 'd-old']);

  // Uncheck morningTask (clears completedAt) -> restores exact index 1
  const uncheckedMorning: TodoItem = {
    ...completedMorning,
    completed: false,
    completedAt: undefined,
  };
  const afterUncheck = partitionAndSortTasks([nightTask, alreadyDone, uncheckedMorning, overdueTask], now);
  assert.deepEqual(afterUncheck.pending.map((t) => t.id), ['p0', 'p1', 'p2']);
  assert.deepEqual(afterUncheck.completed.map((t) => t.id), ['d-old']);
});

test('weighted auto-priority ranks overdue > due-soon-quarter > snoozed > later-today > unscheduled', () => {
  const now = new Date(2026, 11, 19, 10, 30, 0); // 10:30 AM local
  const todayIso = localIso(2026, 11, 19, 18, 0);

  const overdue = makeTodo({
    id: 'overdue',
    dueAt: localIso(2026, 11, 18, 18, 0),
    dueWindow: 'night',
  });
  const dueSoonQuarter = makeTodo({
    id: 'due-soon',
    dueAt: todayIso,
    dueWindow: 'morning', // ends 12:00 -> within final 2h at 10:30
  });
  const snoozed = makeTodo({
    id: 'snoozed',
    snoozeCount: 3, // +36
  });
  const laterToday = makeTodo({
    id: 'later-today',
    dueAt: todayIso,
    dueWindow: 'night', // +25
  });
  const unscheduled = makeTodo({
    id: 'unscheduled',
  });

  const sorted = partitionAndSortTasks(
    [unscheduled, laterToday, snoozed, dueSoonQuarter, overdue],
    now,
  ).pending;

  assert.deepEqual(
    sorted.map((t) => t.id),
    ['overdue', 'due-soon', 'snoozed', 'later-today', 'unscheduled'],
  );
  assert.ok(computeTaskUrgency(overdue, now) > computeTaskUrgency(dueSoonQuarter, now));
  assert.ok(computeTaskUrgency(dueSoonQuarter, now) > computeTaskUrgency(snoozed, now));
  assert.ok(computeTaskUrgency(snoozed, now) > computeTaskUrgency(laterToday, now));
  assert.ok(computeTaskUrgency(laterToday, now) > computeTaskUrgency(unscheduled, now));

  // Verify createdAt ASC tie-break for equal urgency
  const older = makeTodo({ id: 'older', createdAt: '2026-12-19T05:00:00.000Z' });
  const newer = makeTodo({ id: 'newer', createdAt: '2026-12-19T08:00:00.000Z' });
  assert.deepEqual(
    partitionAndSortTasks([newer, older], now).pending.map((t) => t.id),
    ['older', 'newer'],
  );
});

test('day-quarter emotional arc transitions cleanly without morning anger', () => {
  const todayIso = localIso(2026, 11, 19, 18, 0);

  // 1. Morning check (9 AM) on task due Tonight -> supportive (never angry)
  const nineAm = new Date(2026, 11, 19, 9, 0, 0).getTime();
  const tonightTask = makeTodo({ id: 'tonight', dueAt: todayIso, dueWindow: 'night' });
  assert.equal(isTaskOverdue(tonightTask, nineAm), false);
  const morningOnTonight = evaluateMascotState({
    profile: 'personal',
    items: [tonightTask],
    nowMs: nineAm,
  });
  assert.equal(morningOnTonight.mood, 'supportive');

  // 2. Active quarter check (9 AM on Morning task, 3h left) -> observative
  const morningTask = makeTodo({ id: 'morning', dueAt: todayIso, dueWindow: 'morning' });
  const activeQuarter = evaluateMascotState({
    profile: 'personal',
    items: [morningTask],
    nowMs: nineAm,
  });
  assert.equal(activeQuarter.mood, 'observative');

  // 3. Final 2h of Morning window (10:30 AM) -> sad
  const tenThirtyAm = new Date(2026, 11, 19, 10, 30, 0).getTime();
  const final2h = evaluateMascotState({
    profile: 'personal',
    items: [morningTask],
    nowMs: tenThirtyAm,
  });
  assert.equal(final2h.mood, 'sad');

  // 4. Crossing Morning window at 1 PM -> angry (same day)
  const onePm = new Date(2026, 11, 19, 13, 0, 0).getTime();
  assert.equal(isTaskOverdue(morningTask, onePm), true);
  const crossedMorning = evaluateMascotState({
    profile: 'personal',
    items: [morningTask],
    nowMs: onePm,
  });
  assert.equal(crossedMorning.mood, 'angry');

  // 5. Final 3h of day (9:30 PM) on Tonight task -> sad (not angry yet)
  const nineThirtyPm = new Date(2026, 11, 19, 21, 30, 0).getTime();
  const lateEvening = evaluateMascotState({
    profile: 'personal',
    items: [tonightTask],
    nowMs: nineThirtyPm,
  });
  assert.equal(lateEvening.mood, 'sad');

  // 6. Past-day overdue -> devastated
  const yesterdayTask = makeTodo({
    id: 'yesterday',
    dueAt: localIso(2026, 11, 18, 18, 0),
    dueWindow: 'night',
  });
  const pastDay = evaluateMascotState({
    profile: 'personal',
    items: [yesterdayTask],
    nowMs: nineAm,
  });
  assert.equal(pastDay.mood, 'devastated');
});

test('Glance widget uses LazyColumn with 25-task cap and safe fallback drawables', () => {
  const widgetSrc = fs.readFileSync(path.join(WIDGET_DIR, 'ZentoGlanceWidget.kt'), 'utf8');
  assert.match(widgetSrc, /androidx\.glance\.appwidget\.lazy\.LazyColumn/);
  assert.match(widgetSrc, /LazyColumn\(/);
  assert.match(widgetSrc, /items\(/);
  assert.match(widgetSrc, /MAX_WIDGET_TASKS/);

  const storeSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetStore.kt'), 'utf8');
  assert.match(storeSrc, /MAX_WIDGET_TASKS\s*=\s*25/);
  assert.match(storeSrc, /"supportive"/);
  assert.match(storeSrc, /"observative"/);
  assert.match(storeSrc, /"devastated"/);

  const updaterSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetUpdater.kt'), 'utf8');
  assert.match(updaterSrc, /img_panda_supportive/);
  assert.match(updaterSrc, /img_panda_observative/);
  assert.match(updaterSrc, /img_panda_devastated/);
  assert.match(updaterSrc, /img_panda_idle/);
  assert.match(updaterSrc, /img_panda_sad/);

  const hookSrc = fs.readFileSync(path.resolve(__dirname, '../src/native/useWidgetSync.ts'), 'utf8');
  assert.match(hookSrc, /MAX_WIDGET_TASKS\s*=\s*25/);
  assert.match(hookSrc, /buildWidgetTaskList/);
  const planSrc = fs.readFileSync(path.resolve(__dirname, '../src/db/learningPlan.ts'), 'utf8');
  assert.match(planSrc, /partitionAndSortTasks/);
});
