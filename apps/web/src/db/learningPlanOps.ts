// apps/web/src/db/learningPlanOps.ts
import type { Table } from 'dexie';
import type { AppMeta, TodoItem } from '../types/todo';
import {
  computeCalendarDayDelta,
  computeGoalProgress,
  computeRippleShift,
  diffLearningPlan,
  type ParsedPlanStep,
  type PlanDiffResult,
  type RippleDatePatch,
} from './learningPlan';

export interface LearningPlanDbSlice {
  todos: Table<TodoItem, string>;
  meta: Table<AppMeta, string>;
  transaction: (
    mode: 'rw',
    t1: Table<TodoItem, string>,
    t2: Table<AppMeta, string>,
    fn: () => Promise<void>,
  ) => Promise<void>;
}

export interface PlanUploadResult {
  counts: PlanDiffResult['counts'];
  progress: number;
  totalSteps: number;
}

export interface RippleShiftResult {
  targetId: string;
  oldDueAt?: string;
  newDueAt: string;
  deltaDays: number;
  patches: RippleDatePatch[];
}

export async function recalcGoalProgressInTx(
  todosTable: Table<TodoItem, string>,
  goalId: string,
  ts: string,
): Promise<number | undefined> {
  const goal = await todosTable.get(goalId);
  if (!goal || goal.is_deleted !== 0 || goal.bucket !== 'goal') return undefined;
  const steps = await todosTable
    .filter((t) => t.is_deleted === 0 && t.goalId === goalId)
    .toArray();
  const nextProgress = computeGoalProgress(steps);
  if (nextProgress === undefined) return undefined;
  const nextCompleted = nextProgress >= 100;
  if (goal.progress !== nextProgress || goal.completed !== nextCompleted) {
    await todosTable.put({
      ...goal,
      progress: nextProgress,
      completed: nextCompleted,
      completedAt: nextCompleted ? (goal.completedAt ?? ts) : undefined,
      updated_at: ts,
      _dirty: 1,
    });
  }
  return nextProgress;
}

export async function applyLearningPlanUploadWithDb(
  database: LearningPlanDbSlice,
  goalId: string,
  parsedSteps: ParsedPlanStep[],
  onAfterRevert?: (ts: string, now: Date) => Promise<void>,
): Promise<PlanUploadResult> {
  let result: PlanUploadResult = {
    counts: { added: 0, modified: 0, unchanged: 0, removed: 0 },
    progress: 0,
    totalSteps: 0,
  };

  await database.transaction('rw', database.todos, database.meta, async () => {
    const goal = await database.todos.get(goalId);
    if (!goal || goal.is_deleted !== 0 || goal.bucket !== 'goal') {
      throw new Error('Parent goal no longer exists.');
    }
    const existingSteps = await database.todos
      .filter((t) => t.goalId === goalId && t.is_deleted === 0)
      .toArray();
    const diff = diffLearningPlan(existingSteps, parsedSteps);
    const now = new Date();
    const ts = now.toISOString();
    let hadCompletedReverted = false;

    for (const { existing, incoming } of diff.unchanged) {
      const nextDueAt = existing.dueAt ?? incoming.dueAt;
      const nextDueWindow = existing.dueAt ? existing.dueWindow : incoming.dueWindow;
      const orderChanged = existing.planOrder !== incoming.planOrder;
      const dueFilled = existing.dueAt !== nextDueAt;
      const hashFilled = existing.planContentHash !== incoming.planContentHash;
      if (orderChanged || dueFilled || hashFilled) {
        await database.todos.put({
          ...existing,
          planStepKey: incoming.planStepKey,
          planOrder: incoming.planOrder,
          planContentHash: incoming.planContentHash,
          dueAt: nextDueAt,
          dueWindow: nextDueWindow,
          updated_at: ts,
          _dirty: 1,
        });
      }
    }

    for (const { existing, incoming } of diff.modified) {
      if (existing.completed) hadCompletedReverted = true;
      await database.todos.put({
        ...existing,
        title: incoming.title,
        notes: incoming.notes,
        dueAt: incoming.dueAt ?? existing.dueAt,
        dueWindow: incoming.dueAt ? incoming.dueWindow : existing.dueWindow,
        planStepKey: incoming.planStepKey,
        planOrder: incoming.planOrder,
        planContentHash: incoming.planContentHash,
        planUpdated: true,
        completed: false,
        completedAt: undefined,
        updated_at: ts,
        _dirty: 1,
      });
    }

    for (const incoming of diff.added) {
      await database.todos.put({
        id: crypto.randomUUID(),
        profile: goal.profile,
        bucket: 'today',
        title: incoming.title,
        notes: incoming.notes,
        category: goal.category,
        dueAt: incoming.dueAt,
        dueWindow: incoming.dueAt ? (incoming.dueWindow ?? 'night') : undefined,
        recurrence: 'none',
        goalId: goal.id,
        planStepKey: incoming.planStepKey,
        planOrder: incoming.planOrder,
        planContentHash: incoming.planContentHash,
        planUpdated: false,
        completed: false,
        snoozeCount: 0,
        createdAt: ts,
        updated_at: ts,
        is_deleted: 0,
        _dirty: 1,
      });
    }

    for (const removed of diff.removed) {
      if (removed.completed) hadCompletedReverted = true;
      await database.todos.put({
        ...removed,
        is_deleted: 1,
        updated_at: ts,
        _dirty: 1,
      });
    }

    if (hadCompletedReverted && onAfterRevert) {
      await onAfterRevert(ts, now);
    }

    const progress = (await recalcGoalProgressInTx(database.todos, goalId, ts)) ?? 0;
    await database.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
    result = {
      counts: diff.counts,
      progress,
      totalSteps: parsedSteps.length,
    };
  });

  return result;
}

export async function shiftGoalPlanDatesWithDb(
  database: LearningPlanDbSlice,
  taskId: string,
  newDueAt: string | undefined,
  options?: { incrementSnooze?: boolean; explicitOldDueAt?: string },
): Promise<RippleShiftResult | null> {
  let result: RippleShiftResult | null = null;

  await database.transaction('rw', database.todos, database.meta, async () => {
    const target = await database.todos.get(taskId);
    if (!target || target.is_deleted !== 0 || !target.goalId || target.completed || !newDueAt) return;

    const oldDueAt = options?.explicitOldDueAt ?? target.dueAt;
    const ts = new Date().toISOString();

    if (!options?.explicitOldDueAt) {
      await database.todos.put({
        ...target,
        dueAt: newDueAt,
        snoozeCount: options?.incrementSnooze ? target.snoozeCount + 1 : target.snoozeCount,
        updated_at: ts,
        _dirty: 1,
      });
    }

    if (!oldDueAt) {
      await database.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
      return;
    }

    const deltaDays = computeCalendarDayDelta(oldDueAt, newDueAt);
    if (deltaDays === 0) return;

    const siblings = await database.todos
      .filter((t) => t.is_deleted === 0 && t.goalId === target.goalId)
      .toArray();
    const patches = computeRippleShift(siblings, taskId, oldDueAt, newDueAt);
    if (patches.length === 0) return;

    const patchMap = new Map(patches.map((p) => [p.id, p.newDueAt]));
    for (const step of siblings) {
      const shifted = patchMap.get(step.id);
      if (!shifted) continue;
      await database.todos.put({
        ...step,
        dueAt: shifted,
        updated_at: ts,
        _dirty: 1,
      });
    }

    await database.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
    result = { targetId: taskId, oldDueAt, newDueAt, deltaDays, patches };
  });

  return result;
}

export async function revertRipplePatchesWithDb(
  database: LearningPlanDbSlice,
  patches: RippleDatePatch[],
): Promise<void> {
  if (patches.length === 0) return;
  await database.transaction('rw', database.todos, database.meta, async () => {
    const ts = new Date().toISOString();
    for (const patch of patches) {
      const step = await database.todos.get(patch.id);
      if (!step || step.is_deleted !== 0) continue;
      await database.todos.put({
        ...step,
        dueAt: patch.oldDueAt,
        updated_at: ts,
        _dirty: 1,
      });
    }
    await database.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
  });
}
