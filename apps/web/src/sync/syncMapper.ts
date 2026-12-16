// apps/web/src/sync/syncMapper.ts
import type { TodoItem } from '../types/todo';

export interface ServerTodo {
  id: string;
  profile: string;
  bucket: string;
  title: string;
  category: string;
  due_at: string | null;
  recurrence: string;
  completed: number;
  snooze_count: number;
  created_at: string;
  updated_at: string;
  is_deleted: number;
}

export interface SyncStats {
  received: number;
  applied: number;
  skipped: number;
  returned: number;
  total: number;
}

export function toServer(t: TodoItem): ServerTodo {
  return {
    id: t.id,
    profile: t.profile,
    bucket: t.bucket,
    title: t.title,
    category: t.category,
    due_at: t.dueAt ?? null,
    recurrence: t.recurrence ?? 'none',
    completed: t.completed ? 1 : 0,
    snooze_count: t.snoozeCount,
    created_at: t.createdAt,
    updated_at: t.updated_at,
    is_deleted: t.is_deleted,
  };
}

export function fromServer(s: ServerTodo): TodoItem {
  return {
    id: s.id,
    profile: s.profile === 'work' ? 'work' : 'personal',
    bucket: s.bucket === 'inbox' || s.bucket === 'goal' ? s.bucket : 'today',
    title: s.title,
    category: s.category,
    dueAt: s.due_at ?? undefined,
    recurrence: (['daily', 'weekly', 'monthly'] as const).find((r) => r === s.recurrence) ?? 'none',
    completed: s.completed === 1,
    snoozeCount: s.snooze_count,
    createdAt: s.created_at,
    updated_at: s.updated_at,
    is_deleted: s.is_deleted,
    _dirty: 0,
  };
}
