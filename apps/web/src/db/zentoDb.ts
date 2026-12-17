// apps/web/src/db/zentoDb.ts
import Dexie, { type Table } from 'dexie';
import type { AppMeta, ProfileId, RecurrenceRule, TaskBucket, TodoItem } from '../types/todo';
import { buildNextOccurrence } from './recurrence';

class ZentoDatabase extends Dexie {
  todos!: Table<TodoItem, string>;
  meta!: Table<AppMeta, string>;

  constructor() {
    super('zento_offline_db');
    this.version(1).stores({
      todos: 'id, profile, bucket, completed, snoozeCount, updated_at, is_deleted, _dirty',
      meta: 'key, updated_at, _dirty',
    });
  }
}

export const db = new ZentoDatabase();

export const STREAK_COUNT_KEY = 'streak_count';
export const STREAK_LAST_DATE_KEY = 'streak_last_date';
export const LAST_WRAPUP_DATE_KEY = 'last_wrapup_date';

function clampProgress(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function nowIso(): string {
  return new Date().toISOString();
}

export function localDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayDateKey(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return localDateKey(d);
}

export function getEffectiveStreak(metaRows: AppMeta[], now = new Date()): number {
  const lastDate = metaRows.find((m) => m.key === STREAK_LAST_DATE_KEY)?.value;
  if (!lastDate) return 0;
  const today = localDateKey(now);
  const yesterday = yesterdayDateKey(now);
  if (lastDate !== today && lastDate !== yesterday) return 0;
  const rawCount = Number(metaRows.find((m) => m.key === STREAK_COUNT_KEY)?.value ?? '0');
  return Number.isFinite(rawCount) && rawCount > 0 ? rawCount : 0;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const ts = nowIso();
  await db.meta.put({ key, value, updated_at: ts, _dirty: 1 });
}

export async function createTodoItem(input: {
  profile: ProfileId;
  bucket: TaskBucket;
  title: string;
  notes?: string;
  progress?: number;
  category?: string;
  dueAt?: string;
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
    'title' | 'notes' | 'progress' | 'profile' | 'bucket' | 'category' | 'dueAt' | 'recurrence' | 'completed' | 'snoozeCount'
  >
>;

export async function updateTodoItem(id: string, patch: TodoPatch): Promise<TodoItem | undefined> {
  const existing = await db.todos.get(id);
  if (!existing) return undefined;
  const ts = nowIso();
  const nextBucket = patch.bucket ?? existing.bucket;
  const nextNotes = patch.notes !== undefined ? patch.notes.trim() || undefined : existing.notes;
  const nextProgress =
    patch.progress !== undefined
      ? clampProgress(patch.progress)
      : nextBucket === 'goal'
        ? (existing.progress ?? 0)
        : existing.progress;
  const updated: TodoItem = {
    ...existing,
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : existing.title,
    notes: nextNotes,
    progress: nextProgress,
    category: patch.category !== undefined ? patch.category.trim() || existing.category : existing.category,
    updated_at: ts,
    _dirty: 1,
  };
  await db.todos.put(updated);
  await setMeta('last_interaction_at', ts);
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
      updated_at: ts,
      _dirty: 1,
    });

    let spawned: TodoItem | undefined;
    let streakUpdated = false;
    let streakCount = Number((await db.meta.get(STREAK_COUNT_KEY))?.value ?? '0') || 0;

    if (nextCompleted) {
      const nextOccurrence = buildNextOccurrence(existing, ts, now);
      if (nextOccurrence) {
        await db.todos.put(nextOccurrence);
        spawned = nextOccurrence;
      }

      const today = localDateKey(now);
      const yesterday = yesterdayDateKey(now);
      const lastDate = (await db.meta.get(STREAK_LAST_DATE_KEY))?.value;

      if (lastDate !== today) {
        streakCount = lastDate === yesterday ? streakCount + 1 : 1;
        streakUpdated = true;
        await db.meta.put({ key: STREAK_COUNT_KEY, value: String(streakCount), updated_at: ts, _dirty: 1 });
        await db.meta.put({ key: STREAK_LAST_DATE_KEY, value: today, updated_at: ts, _dirty: 1 });
      }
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
  const existing = await db.todos.get(id);
  if (!existing) return undefined;
  const ts = nowIso();
  const deleted: TodoItem = {
    ...existing,
    is_deleted: 1,
    updated_at: ts,
    _dirty: 1,
  };
  await db.todos.put(deleted);
  await setMeta('last_interaction_at', ts);
  return deleted;
}

export async function restoreTodoItem(id: string): Promise<void> {
  const existing = await db.todos.get(id);
  if (!existing) return;
  const ts = nowIso();
  await db.todos.put({
    ...existing,
    is_deleted: 0,
    updated_at: ts,
    _dirty: 1,
  });
  await setMeta('last_interaction_at', ts);
}
