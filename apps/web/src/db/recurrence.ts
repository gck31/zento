// apps/web/src/db/recurrence.ts
import type { RecurrenceRule, TodoItem } from '../types/todo';

export const RECURRENCE_OPTIONS: { value: RecurrenceRule; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export type DuePreset = 'today' | 'tomorrow' | 'next_week';
export type SnoozePreset = '3h' | 'tomorrow' | 'next_week';

function endOfDayLocal(base: Date, addDays: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + addDays);
  d.setHours(18, 0, 0, 0);
  return d;
}

export function resolveDatePresetIso(preset: DuePreset, now = new Date()): string {
  if (preset === 'today') {
    const plus3h = new Date(now.getTime() + 3 * 3600 * 1000);
    // Keep same calendar day if +3h spills past midnight.
    if (plus3h.getDate() === now.getDate()) return plus3h.toISOString();
    const late = new Date(now);
    late.setHours(23, 59, 0, 0);
    return late.toISOString();
  }
  if (preset === 'tomorrow') return endOfDayLocal(now, 1).toISOString();
  return endOfDayLocal(now, 7).toISOString();
}

export function resolveSnoozePresetIso(preset: SnoozePreset, now = new Date()): string {
  if (preset === '3h') return new Date(now.getTime() + 3 * 3600 * 1000).toISOString();
  if (preset === 'tomorrow') return endOfDayLocal(now, 1).toISOString();
  return endOfDayLocal(now, 7).toISOString();
}

export function toDateInputValue(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateInputValue(yyyyMmDd: string): string | undefined {
  if (!yyyyMmDd) return undefined;
  const parts = yyyyMmDd.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return undefined;
  const [y, m, day] = parts;
  const d = new Date(y, m - 1, day, 18, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export function formatRecurrenceLabel(rule?: RecurrenceRule): string | null {
  if (!rule || rule === 'none') return null;
  return RECURRENCE_OPTIONS.find((o) => o.value === rule)?.label ?? null;
}

function addMonthsClamped(source: Date, months: number): Date {
  const targetMonth = source.getMonth() + months;
  const day = source.getDate();
  const d = new Date(source);
  d.setDate(1);
  d.setMonth(targetMonth);
  const lastDayOfTargetMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDayOfTargetMonth));
  return d;
}

/**
 * Computes the next due ISO timestamp for a recurring task.
 * If the completed task's due date was in the past, anchors to today's date
 * (preserving the original time-of-day) so the spawned task isn't born overdue.
 */
export function computeNextDueAt(
  currentDueAt: string | undefined,
  recurrence: RecurrenceRule,
  now = new Date(),
): string | undefined {
  if (recurrence === 'none') return undefined;

  const parsed = currentDueAt ? new Date(currentDueAt) : null;
  const hasValidDue = parsed !== null && !Number.isNaN(parsed.getTime());

  let anchor: Date;
  if (hasValidDue) {
    anchor = new Date(parsed);
    if (anchor.getTime() < now.getTime()) {
      anchor.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
    }
  } else {
    anchor = endOfDayLocal(now, 0);
  }

  if (recurrence === 'daily') {
    anchor.setDate(anchor.getDate() + 1);
  } else if (recurrence === 'weekdays') {
    do {
      anchor.setDate(anchor.getDate() + 1);
    } while (anchor.getDay() === 0 || anchor.getDay() === 6);
  } else if (recurrence === 'weekly') {
    anchor.setDate(anchor.getDate() + 7);
  } else if (recurrence === 'monthly') {
    anchor = addMonthsClamped(anchor, 1);
  }

  return anchor.toISOString();
}

export function buildNextOccurrence(
  completedTask: TodoItem,
  tsIso: string,
  now = new Date(),
): TodoItem | null {
  const rule = completedTask.recurrence ?? 'none';
  if (rule === 'none') return null;

  return {
    ...completedTask,
    id: crypto.randomUUID(),
    completed: false,
    completedAt: undefined,
    snoozeCount: 0,
    dueAt: computeNextDueAt(completedTask.dueAt, rule, now),
    createdAt: tsIso,
    updated_at: tsIso,
    is_deleted: 0,
    _dirty: 1,
  };
}
