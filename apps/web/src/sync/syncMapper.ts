// apps/web/src/sync/syncMapper.ts
import { normalizeDueWindow } from '../db/prioritySort';
import type { TodoItem } from '../types/todo';

export interface ServerTodo {
  id: string;
  profile: string;
  bucket: string;
  title: string;
  notes: string;
  progress: number;
  category: string;
  due_at: string | null;
  due_window?: string | null;
  recurrence: string;
  goal_id?: string | null;
  plan_step_key?: string | null;
  plan_order?: number | null;
  plan_content_hash?: string | null;
  plan_updated?: number | null;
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
    notes: t.notes ?? '',
    progress: Math.max(0, Math.min(100, Math.round(t.progress ?? 0))),
    category: t.category,
    due_at: t.dueAt ?? null,
    due_window: t.dueWindow ?? null,
    recurrence: t.recurrence ?? 'none',
    goal_id: t.goalId ?? null,
    plan_step_key: t.planStepKey ?? null,
    plan_order: t.planOrder ?? null,
    plan_content_hash: t.planContentHash ?? null,
    plan_updated: t.planUpdated ? 1 : 0,
    completed: t.completed ? 1 : 0,
    snooze_count: t.snoozeCount,
    created_at: t.createdAt,
    updated_at: t.updated_at,
    is_deleted: t.is_deleted,
  };
}

export function fromServer(s: ServerTodo): TodoItem {
  const bucket = s.bucket === 'inbox' || s.bucket === 'goal' ? s.bucket : 'today';
  const notes = typeof s.notes === 'string' && s.notes.trim() ? s.notes : undefined;
  const progress =
    typeof s.progress === 'number' && Number.isFinite(s.progress)
      ? Math.max(0, Math.min(100, Math.round(s.progress)))
      : bucket === 'goal'
        ? 0
        : undefined;

  return {
    id: s.id,
    profile: s.profile === 'work' ? 'work' : 'personal',
    bucket,
    title: s.title,
    notes,
    progress,
    category: s.category,
    dueAt: s.due_at ?? undefined,
    dueWindow: normalizeDueWindow(s.due_window),
    recurrence:
      (['daily', 'weekdays', 'weekly', 'monthly'] as const).find((r) => r === s.recurrence) ?? 'none',
    goalId: s.goal_id ?? undefined,
    planStepKey: s.plan_step_key ?? undefined,
    planOrder: typeof s.plan_order === 'number' && Number.isFinite(s.plan_order) ? s.plan_order : undefined,
    planContentHash: s.plan_content_hash ?? undefined,
    planUpdated: s.plan_updated === 1 ? true : undefined,
    completed: s.completed === 1,
    snoozeCount: s.snooze_count,
    createdAt: s.created_at,
    updated_at: s.updated_at,
    is_deleted: s.is_deleted,
    _dirty: 0,
  };
}
