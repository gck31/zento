// apps/web/src/db/zentoDb.ts
import Dexie, { type Table } from 'dexie';
import type { AppMeta, DueWindow, ProfileId, RecurrenceRule, TaskBucket, TodoItem } from '../types/todo';
import { buildNextOccurrence } from './recurrence';
import type { ParsedPlanStep, RippleDatePatch } from './learningPlan';
import {
  applyLearningPlanUploadWithDb, recalcGoalProgressInTx,
  revertRipplePatchesWithDb, shiftGoalPlanDatesWithDb, type RippleShiftResult,
} from './learningPlanOps';
import {
  STREAK_COUNT_KEY,
  STREAK_LAST_DATE_KEY,
  STREAK_PREV_COUNT_KEY,
  STREAK_PREV_DATE_KEY,
  countCompletedToday,
  getEffectiveStreak,
  localDateKey,
  planStreakAdvance,
  planStreakRollback,
} from './streakLogic';

export {
  STREAK_COUNT_KEY, STREAK_LAST_DATE_KEY, STREAK_PREV_COUNT_KEY,
  STREAK_PREV_DATE_KEY, getEffectiveStreak, localDateKey,
};

class ZentoDatabase extends Dexie {
  todos!: Table<TodoItem, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('zento_offline_db');
    this.version(1).stores({
      todos: 'id, profile, bucket, completed, snoozeCount, updated_at, is_deleted, _dirty',
      meta: 'key, updated_at, _dirty',
    });
    this.version(2).stores({
      todos: 'id, profile, bucket, goalId, completed, snoozeCount, updated_at, is_deleted, _dirty',
      meta: 'key, updated_at, _dirty',
    });
  }
}

export const db = new ZentoDatabase();
export const LAST_WRAPUP_DATE_KEY = 'last_wrapup_date';

function clampProgress(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function setMeta(key: string, value: string): Promise<void> {
  const ts = nowIso();
  await db.meta.put({ key, value, updated_at: ts, _dirty: 1 });
}

async function applyStreakAdvanceInTx(ts: string, now: Date): Promise<{ streakUpdated: boolean; streakCount: number }> {
  const rawCount = Number((await db.meta.get(STREAK_COUNT_KEY))?.value ?? '0') || 0;
  const lastDate = (await db.meta.get(STREAK_LAST_DATE_KEY))?.value;
  const plan = planStreakAdvance({ lastDate, currentCount: rawCount, now });

  if (!plan.advanced) {
    return { streakUpdated: false, streakCount: plan.nextCount };
  }

  await db.meta.put({ key: STREAK_PREV_COUNT_KEY, value: String(plan.prevCount), updated_at: ts, _dirty: 1 });
  await db.meta.put({ key: STREAK_PREV_DATE_KEY, value: plan.prevDate, updated_at: ts, _dirty: 1 });
  await db.meta.put({ key: STREAK_COUNT_KEY, value: String(plan.nextCount), updated_at: ts, _dirty: 1 });
  await db.meta.put({ key: STREAK_LAST_DATE_KEY, value: plan.nextDate, updated_at: ts, _dirty: 1 });
  return { streakUpdated: true, streakCount: plan.nextCount };
}

async function maybeRollbackStreakInTx(ts: string, now: Date): Promise<{ rolledBack: boolean; streakCount: number }> {
  const lastDate = (await db.meta.get(STREAK_LAST_DATE_KEY))?.value;
  const prevCountRaw = (await db.meta.get(STREAK_PREV_COUNT_KEY))?.value;
  const prevDateRaw = (await db.meta.get(STREAK_PREV_DATE_KEY))?.value;
  const allActive = await db.todos.filter((t) => t.is_deleted === 0).toArray();
  const remainingCompletedToday = countCompletedToday(allActive, now);
  const plan = planStreakRollback({ lastDate, prevCountRaw, prevDateRaw, remainingCompletedToday, now });

  if (!plan.rolledBack) {
    const current = Number((await db.meta.get(STREAK_COUNT_KEY))?.value ?? '0') || 0;
    return { rolledBack: false, streakCount: current };
  }

  await db.meta.put({ key: STREAK_COUNT_KEY, value: String(plan.nextCount), updated_at: ts, _dirty: 1 });
  await db.meta.put({ key: STREAK_LAST_DATE_KEY, value: plan.nextDate, updated_at: ts, _dirty: 1 });
  return { rolledBack: true, streakCount: plan.nextCount };
}

export async function createTodoItem(input: {
  profile: ProfileId;
  bucket: TaskBucket;
  title: string;
  notes?: string;
  progress?: number;
  category?: string;
  dueAt?: string;
  dueWindow?: DueWindow;
  recurrence?: RecurrenceRule;
}): Promise<TodoItem> {
  const ts = nowIso();
  const cleanCategory = input.category?.trim();
  const cleanNotes = input.notes?.trim();
  const progress =
    input.progress !== undefined
      ? clampProgress(input.progress)
      : input.bucket === 'goal'
        ? 0
        : undefined;
  const item: TodoItem = {
    id: crypto.randomUUID(),
    profile: input.profile,
    bucket: input.bucket,
    title: input.title.trim(),
    notes: cleanNotes || undefined,
    progress,
    category: cleanCategory || (input.profile === 'work' ? 'Sprint' : 'Life'),
    dueAt: input.dueAt,
    dueWindow: input.dueWindow ?? (input.dueAt ? 'night' : undefined),
    recurrence: input.recurrence ?? 'none',
    completed: false,
    snoozeCount: 0,
    createdAt: ts,
    updated_at: ts,
    is_deleted: 0,
    _dirty: 1,
  };
  await db.todos.put(item);
  await setMeta('last_interaction_at', ts);
  return item;
}

export type TodoPatch = Partial<
  Pick<
    TodoItem,
    'title' | 'notes' | 'progress' | 'profile' | 'bucket' | 'category' | 'dueAt' | 'dueWindow' | 'recurrence' | 'completed' | 'snoozeCount'
  >
>;

export async function updateTodoItem(id: string, patch: TodoPatch): Promise<TodoItem | undefined> {
  let updated: TodoItem | undefined;
  await db.transaction('rw', db.todos, db.meta, async () => {
    const existing = await db.todos.get(id);
    if (!existing) return;
    const now = new Date();
    const ts = now.toISOString();
    const nextBucket = patch.bucket ?? existing.bucket;
    const nextNotes = patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes;
    const nextProgress =
      patch.progress !== undefined
        ? clampProgress(patch.progress)
        : nextBucket === 'goal'
          ? (existing.progress ?? 0)
          : existing.progress;
    const nextCompleted = patch.completed ?? existing.completed;
    const nextCompletedAt =
      patch.completed === undefined
        ? existing.completedAt
        : nextCompleted
          ? (existing.completedAt ?? ts)
          : undefined;

    updated = {
      ...existing,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : existing.title,
      notes: nextNotes,
      progress: nextProgress,
      completed: nextCompleted,
      completedAt: nextCompletedAt,
      planUpdated: nextCompleted ? false : existing.planUpdated,
      category: patch.category !== undefined ? patch.category.trim() || existing.category : existing.category,
      updated_at: ts,
      _dirty: 1,
    };
    await db.todos.put(updated);
    if (!existing.completed && nextCompleted) {
      await applyStreakAdvanceInTx(ts, now);
    } else if (existing.completed && !nextCompleted) {
      await maybeRollbackStreakInTx(ts, now);
    }
    if (existing.goalId && existing.completed !== nextCompleted) {
      await recalcGoalProgressInTx(db.todos, existing.goalId, ts);
    }
    await db.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
  });
  return updated;
}

export async function completeEveningWrapUp(now = new Date()): Promise<string> {
  const today = localDateKey(now);
  await setMeta(LAST_WRAPUP_DATE_KEY, today);
  await setMeta('last_interaction_at', now.toISOString());
  return today;
}

export interface ToggleResult {
  completed: boolean;
  spawned?: TodoItem;
  streakUpdated: boolean;
  streakCount: number;
  clearedAll: boolean;
}

export async function toggleTodoCompleted(id: string): Promise<ToggleResult> {
  let result: ToggleResult = {
    completed: false,
    streakUpdated: false,
    streakCount: 0,
    clearedAll: false,
  };

  await db.transaction('rw', db.todos, db.meta, async () => {
    const existing = await db.todos.get(id);
    if (!existing) return;

    const now = new Date();
    const ts = now.toISOString();
    const nextCompleted = !existing.completed;

    await db.todos.put({
      ...existing,
      completed: nextCompleted,
      completedAt: nextCompleted ? ts : undefined,
      planUpdated: nextCompleted ? false : existing.planUpdated,
      updated_at: ts,
      _dirty: 1,
    });
    if (existing.goalId) await recalcGoalProgressInTx(db.todos, existing.goalId, ts);

    let spawned: TodoItem | undefined;
    let streakUpdated = false;
    let streakCount = Number((await db.meta.get(STREAK_COUNT_KEY))?.value ?? '0') || 0;

    if (nextCompleted) {
      const nextOccurrence = buildNextOccurrence(existing, ts, now);
      if (nextOccurrence) {
        await db.todos.put(nextOccurrence);
        spawned = nextOccurrence;
      }
      const adv = await applyStreakAdvanceInTx(ts, now);
      streakUpdated = adv.streakUpdated;
      streakCount = adv.streakCount;
    } else {
      const rb = await maybeRollbackStreakInTx(ts, now);
      streakUpdated = rb.rolledBack;
      streakCount = rb.streakCount;
    }

    await db.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });

    const profileActive = await db.todos
      .filter((t) => t.is_deleted === 0 && t.profile === existing.profile)
      .toArray();
    const clearedAll =
      nextCompleted && profileActive.length > 0 && profileActive.every((t) => t.completed);

    result = {
      completed: nextCompleted,
      spawned,
      streakUpdated,
      streakCount,
      clearedAll,
    };
  });

  return result;
}

export async function snoozeTodoItem(id: string, nextDueIso: string): Promise<void> {
  const existing = await db.todos.get(id);
  if (!existing) return;
  const ts = nowIso();
  await db.todos.put({
    ...existing,
    bucket: 'today',
    dueAt: nextDueIso,
    snoozeCount: existing.snoozeCount + 1,
    updated_at: ts,
    _dirty: 1,
  });
  await setMeta('last_interaction_at', ts);
}

export async function softDeleteTodoItem(id: string): Promise<TodoItem | undefined> {
  let deleted: TodoItem | undefined;
  await db.transaction('rw', db.todos, db.meta, async () => {
    const existing = await db.todos.get(id);
    if (!existing) return;
    const now = new Date();
    const ts = now.toISOString();
    deleted = {
      ...existing,
      is_deleted: 1,
      updated_at: ts,
      _dirty: 1,
    };
    await db.todos.put(deleted);
    if (existing.goalId) await recalcGoalProgressInTx(db.todos, existing.goalId, ts);
    if (existing.completed) {
      await maybeRollbackStreakInTx(ts, now);
    }
    await db.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
  });
  return deleted;
}

export async function restoreTodoItem(id: string): Promise<void> {
  await db.transaction('rw', db.todos, db.meta, async () => {
    const existing = await db.todos.get(id);
    if (!existing) return;
    const now = new Date();
    const ts = now.toISOString();
    await db.todos.put({
      ...existing,
      is_deleted: 0,
      updated_at: ts,
      _dirty: 1,
    });
    if (existing.goalId) await recalcGoalProgressInTx(db.todos, existing.goalId, ts);
    if (existing.completed) {
      await applyStreakAdvanceInTx(ts, now);
    }
    await db.meta.put({ key: 'last_interaction_at', value: ts, updated_at: ts, _dirty: 1 });
  });
}

export const applyLearningPlanUpload = (goalId: string, parsedSteps: ParsedPlanStep[]) =>
  applyLearningPlanUploadWithDb(db, goalId, parsedSteps, async (ts, now) => {
    await maybeRollbackStreakInTx(ts, now);
  });

export const shiftGoalPlanDates = (
  taskId: string,
  newDueAt: string | undefined,
  options?: { incrementSnooze?: boolean; explicitOldDueAt?: string },
): Promise<RippleShiftResult | null> => shiftGoalPlanDatesWithDb(db, taskId, newDueAt, options);

export const revertRipplePatches = (patches: RippleDatePatch[]) =>
  revertRipplePatchesWithDb(db, patches);

export type { RippleShiftResult };
