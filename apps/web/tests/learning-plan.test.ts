// apps/web/tests/learning-plan.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  buildWidgetTaskList,
  computeGoalProgress,
  computePlanContentHash,
  computeRippleShift,
  diffLearningPlan,
  filterDailyTodoItems,
  getNextActiveGoalSteps,
  parseLearningPlan,
} from '../src/db/learningPlan.ts';
import type { TodoItem } from '../src/types/todo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const WEB_SRC = path.resolve(__dirname, '../src');

function makeTodo(overrides: Partial<TodoItem> = {}): TodoItem {
  const ts = '2026-12-26T10:00:00.000Z';
  return {
    id: crypto.randomUUID(),
    profile: 'personal',
    bucket: 'today',
    title: 'Sample task',
    category: 'Study',
    completed: false,
    snoozeCount: 0,
    createdAt: ts,
    updated_at: ts,
    is_deleted: 0,
    _dirty: 1,
    ...overrides,
  };
}

test('1. parseLearningPlan parses JSON and Markdown with stable keys and deterministic hashes', () => {
  const jsonInput = JSON.stringify({
    steps: [
      { key: 'intro', title: 'Read   Introduction', notes: 'Ch 1 overview', dueAt: '2026-12-27', dueWindow: 'morning' },
      { title: 'Practice Exercises', notes: 'Do 5 drills', dueAt: '2026-12-29' },
      { title: 'Practice Exercises', notes: 'Review drills', dueAt: '2026-12-30' },
    ],
  });
  const jsonSteps = parseLearningPlan(jsonInput);
  assert.equal(jsonSteps.length, 3);
  assert.equal(jsonSteps[0].planStepKey, 'intro');
  assert.equal(jsonSteps[0].planOrder, 1);
  assert.equal(jsonSteps[0].title, 'Read Introduction');
  assert.equal(jsonSteps[0].dueWindow, 'morning');
  assert.equal(jsonSteps[1].planStepKey, 'practice-exercises');
  assert.equal(jsonSteps[2].planStepKey, 'practice-exercises-2');
  assert.equal(
    jsonSteps[0].planContentHash,
    computePlanContentHash('Read Introduction', 'Ch 1 overview'),
  );
  // Cosmetic whitespace differences produce identical hash.
  assert.equal(
    computePlanContentHash('  Read   Introduction ', 'Ch 1   overview  '),
    jsonSteps[0].planContentHash,
  );

  // Bare array JSON works too.
  const arraySteps = parseLearningPlan(JSON.stringify([{ title: 'Single step' }]));
  assert.equal(arraySteps.length, 1);
  assert.equal(arraySteps[0].planStepKey, 'single-step');

  // Markdown checklist and numbered lines.
  const md = `# React Guide
- [ ] Setup Vite | 2026-12-27 | Install node and pnpm
* [x] Build Components | 2026-12-28 | Props and state
3. Deploy App | Practice hosting notes`;
  const mdSteps = parseLearningPlan(md);
  assert.equal(mdSteps.length, 3);
  assert.equal(mdSteps[0].planStepKey, 'setup-vite');
  assert.equal(mdSteps[0].notes, 'Install node and pnpm');
  assert.ok(mdSteps[0].dueAt);
  assert.equal(mdSteps[1].planOrder, 2);
  assert.equal(mdSteps[2].planOrder, 3);
  assert.equal(mdSteps[2].dueAt, undefined);
  assert.equal(mdSteps[2].notes, 'Practice hosting notes');

  assert.throws(() => parseLearningPlan('   '), /Paste a JSON or Markdown plan/);
  assert.throws(() => parseLearningPlan('{bad'), /Invalid JSON plan/);
  assert.throws(() => parseLearningPlan('# Just a heading\nNo checklist here'), /No steps found/);
});

test('2. diffLearningPlan preserves unchanged, reverts modified with planUpdated, adds new, removes deleted', () => {
  const existing: TodoItem[] = [
    makeTodo({
      id: 's1',
      goalId: 'g1',
      planStepKey: 'basics',
      planOrder: 1,
      title: 'Learn Basics',
      notes: 'Old notes',
      planContentHash: computePlanContentHash('Learn Basics', 'Old notes'),
      completed: true,
      completedAt: '2026-12-25T12:00:00.000Z',
      snoozeCount: 1,
    }),
    makeTodo({
      id: 's2',
      goalId: 'g1',
      planStepKey: 'hooks',
      planOrder: 2,
      title: 'Master Hooks',
      notes: 'v1 guide',
      planContentHash: computePlanContentHash('Master Hooks', 'v1 guide'),
      completed: true,
      completedAt: '2026-12-26T08:00:00.000Z',
    }),
    makeTodo({
      id: 's3',
      goalId: 'g1',
      planStepKey: 'legacy',
      planOrder: 3,
      title: 'Removed Legacy Step',
      planContentHash: computePlanContentHash('Removed Legacy Step', undefined),
      completed: false,
    }),
  ];

  const incoming = parseLearningPlan(JSON.stringify({
    steps: [
      { key: 'basics', title: 'Learn Basics', notes: 'Old notes' },
      { key: 'hooks', title: 'Master Hooks', notes: 'v2 updated with useOptimistic' },
      { key: 'testing', title: 'Write Tests', notes: 'Vitest basics' },
    ],
  }));

  const diff = diffLearningPlan(existing, incoming);
  assert.deepEqual(diff.counts, { added: 1, modified: 1, unchanged: 1, removed: 1 });
  assert.equal(diff.unchanged[0].existing.id, 's1');
  assert.equal(diff.unchanged[0].existing.completed, true);
  assert.equal(diff.unchanged[0].existing.snoozeCount, 1);
  assert.equal(diff.modified[0].existing.id, 's2');
  assert.equal(diff.modified[0].incoming.notes, 'v2 updated with useOptimistic');
  assert.equal(diff.added[0].planStepKey, 'testing');
  assert.equal(diff.removed[0].id, 's3');

  // Verify progress math after simulated apply: 1 unchanged done / 3 active = 33%
  const simulated = [
    diff.unchanged[0].existing,
    { ...diff.modified[0].existing, completed: false, completedAt: undefined, planUpdated: true },
    makeTodo({ id: 's4', goalId: 'g1', completed: false }),
  ];
  assert.equal(computeGoalProgress(simulated), 33);
  assert.equal(computeGoalProgress([]), undefined);
});

test('3. computeRippleShift shifts downstream incomplete steps by +3d and leaves completed steps untouched', () => {
  const day = (d: number) => new Date(2026, 11, d, 18, 0, 0, 0).toISOString();
  const steps: TodoItem[] = [
    makeTodo({ id: 's1', goalId: 'g1', planOrder: 1, dueAt: day(1), completed: true }),
    makeTodo({ id: 's2', goalId: 'g1', planOrder: 2, dueAt: day(3), completed: false }),
    makeTodo({ id: 's3', goalId: 'g1', planOrder: 3, dueAt: day(5), completed: false }),
    makeTodo({ id: 's4', goalId: 'g1', planOrder: 4, dueAt: day(7), completed: true }),
    makeTodo({ id: 's5', goalId: 'g1', planOrder: 5, dueAt: day(9), completed: false }),
    makeTodo({ id: 'other', goalId: 'g2', planOrder: 3, dueAt: day(5), completed: false }),
  ];

  const patches = computeRippleShift(steps, 's2', day(3), day(6));
  assert.equal(patches.length, 2);
  assert.equal(patches[0].id, 's3');
  assert.equal(patches[0].oldDueAt, day(5));
  assert.equal(new Date(patches[0].newDueAt).getDate(), 8);
  assert.equal(patches[1].id, 's5');
  assert.equal(patches[1].oldDueAt, day(9));
  assert.equal(new Date(patches[1].newDueAt).getDate(), 12);

  // Zero-day delta is a no-op.
  assert.deepEqual(computeRippleShift(steps, 's2', day(3), day(3)), []);
});

test('4. getNextActiveGoalSteps projects only earliest incomplete step per Goal and advances on complete', () => {
  const goalA = makeTodo({ id: 'gA', bucket: 'goal', title: 'Learn Rust' });
  const goalB = makeTodo({ id: 'gB', bucket: 'goal', title: 'Run 10K' });
  const emptyGoal = makeTodo({ id: 'gC', bucket: 'goal', title: 'Manual Goal' });

  const sA1 = makeTodo({ id: 'a1', goalId: 'gA', planOrder: 1, title: 'Install rustup', completed: false, dueAt: '2026-12-27T18:00:00.000Z' });
  const sA2 = makeTodo({ id: 'a2', goalId: 'gA', planOrder: 2, title: 'Ownership', completed: false, dueAt: '2026-12-29T18:00:00.000Z' });
  const sB1 = makeTodo({ id: 'b1', goalId: 'gB', planOrder: 1, title: 'Easy 3K', completed: true });
  const sB2 = makeTodo({ id: 'b2', goalId: 'gB', planOrder: 2, title: 'Tempo 5K', completed: false, dueAt: '2026-12-28T18:00:00.000Z' });

  const first = getNextActiveGoalSteps([goalA, goalB, emptyGoal, sA1, sA2, sB1, sB2]);
  assert.equal(first.length, 2);
  assert.equal(first[0].step.id, 'a1');
  assert.equal(first[0].goalTitle, 'Learn Rust');
  assert.equal(first[0].stepIndex, 1);
  assert.equal(first[0].totalSteps, 2);
  assert.equal(first[1].step.id, 'b2');
  assert.equal(first[1].goalTitle, 'Run 10K');
  assert.equal(first[1].stepIndex, 2);
  assert.equal(first[1].totalSteps, 2);

  // Completing a1 promotes a2 automatically.
  const second = getNextActiveGoalSteps([goalA, goalB, emptyGoal, { ...sA1, completed: true }, sA2, sB1, sB2]);
  const rustEntry = second.find((e) => e.goal.id === 'gA')!;
  assert.equal(rustEntry.step.id, 'a2');
  assert.equal(rustEntry.stepIndex, 2);
  assert.equal(rustEntry.totalSteps, 2);
});

test('5. Raw goal and inbox items are excluded from Daily Todo and Widget task lists', () => {
  const daily = makeTodo({ id: 'd1', bucket: 'today', title: 'Buy groceries' });
  const rawGoal = makeTodo({ id: 'g1', bucket: 'goal', title: 'Master TypeScript' });
  const rawIdea = makeTodo({ id: 'i1', bucket: 'inbox', title: 'App idea sketch' });
  const step1 = makeTodo({ id: 's1', bucket: 'today', goalId: 'g1', planOrder: 1, title: 'Generics' });
  const step2 = makeTodo({ id: 's2', bucket: 'today', goalId: 'g1', planOrder: 2, title: 'Mapped types' });

  const all = [rawGoal, rawIdea, step2, daily, step1];
  const dailyOnly = filterDailyTodoItems(all);
  assert.deepEqual(dailyOnly.map((t) => t.id), ['d1']);

  const widgetTasks = buildWidgetTaskList(all, new Date('2026-12-26T12:00:00.000Z').getTime());
  assert.deepEqual(widgetTasks.map((t) => t.id), ['d1', 's1']);
  assert.equal(widgetTasks[0].goalTitle, undefined);
  assert.equal(widgetTasks[1].goalTitle, 'Master TypeScript');
  assert.equal(widgetTasks[1].stepLabel, 'Step 1/2');
});

test('UI sheets, separation wiring, Kotlin parsing, and sync-server migration guards', () => {
  const sheetSrc = fs.readFileSync(path.join(WEB_SRC, 'components/GoalPlanUploadSheet.tsx'), 'utf8');
  assert.match(sheetSrc, /<BottomSheet\b/);
  assert.match(sheetSrc, /AI_PLAN_PROMPT_TEMPLATE/);
  assert.match(sheetSrc, /Diff Preview/);

  const dbPy = fs.readFileSync(path.join(REPO_ROOT, 'sync-server/app/db.py'), 'utf8');
  for (const col of ['goal_id', 'plan_step_key', 'plan_order', 'plan_content_hash', 'plan_updated']) {
    assert.match(dbPy, new RegExp(`ALTER TABLE todos ADD COLUMN ${col}\\b`));
  }

  const storeKt = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/kotlin/com/zento/app/widget/WidgetStore.kt'),
    'utf8',
  );
  assert.match(storeKt, /val goalTitle: String\? = null/);
  assert.match(storeKt, /val stepLabel: String\? = null/);

  const widgetKt = fs.readFileSync(
    path.resolve(__dirname, '../android/app/src/main/kotlin/com/zento/app/widget/ZentoGlanceWidget.kt'),
    'utf8',
  );
  assert.match(widgetKt, /task\.goalTitle/);
  assert.match(widgetKt, /task\.stepLabel/);
});
