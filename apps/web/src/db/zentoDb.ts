// apps/web/src/db/zentoDb.ts
import Dexie, { type Table } from 'dexie';
import type { AppMeta, ProfileId, TaskBucket, TodoItem } from '../types/todo';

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

function nowIso(): string {
  return new Date().toISOString();
}

export async function createTodoItem(input: {
  profile: ProfileId;
  bucket: TaskBucket;
  title: string;
  category?: string;
  dueAt?: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
}): Promise<TodoItem> {
  const ts = nowIso();
  const item: TodoItem = {
    id: crypto.randomUUID(),
    profile: input.profile,
    bucket: input.bucket,
    title: input.title.trim(),
    category: input.category ?? (input.profile === 'work' ? 'Sprint' : 'Life'),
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

export async function toggleTodoCompleted(id: string): Promise<void> {
  const existing = await db.todos.get(id);
  if (!existing) return;
  const ts = nowIso();
  await db.todos.put({
    ...existing,
    completed: !existing.completed,
    updated_at: ts,
    _dirty: 1,
  });
  await setMeta('last_interaction_at', ts);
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

export async function softDeleteTodoItem(id: string): Promise<void> {
  const existing = await db.todos.get(id);
  if (!existing) return;
  const ts = nowIso();
  await db.todos.put({
    ...existing,
    is_deleted: 1,
    updated_at: ts,
    _dirty: 1,
  });
  await setMeta('last_interaction_at', ts);
}

export async function setMeta(key: string, value: string): Promise<void> {
  const ts = nowIso();
  await db.meta.put({ key, value, updated_at: ts, _dirty: 1 });
}