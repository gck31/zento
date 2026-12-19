// apps/web/src/db/prioritySort.ts
import type { DueWindow, TodoItem } from '../types/todo.ts';

const HOUR_MS = 3600 * 1000;
const DAY_MS = 24 * HOUR_MS;
const FINAL_WINDOW_MS = 2 * HOUR_MS;
const FINAL_DAY_MS = 3 * HOUR_MS;

export const DEFAULT_DUE_WINDOW: DueWindow = 'night';

export const DUE_WINDOW_OPTIONS: { value: DueWindow; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'night', label: 'Tonight' },
];

const WINDOW_HOURS: Record<DueWindow, { start: number; end: number }> = {
  morning: { start: 5, end: 12 },
  afternoon: { start: 12, end: 17 },
  evening: { start: 17, end: 21 },
  night: { start: 21, end: 24 },
};

export function normalizeDueWindow(raw: unknown): DueWindow | undefined {
  if (raw === 'morning' || raw === 'afternoon' || raw === 'evening' || raw === 'night') {
    return raw;
  }
  return undefined;
}

export function formatDueWindowLabel(window?: DueWindow): string {
  const key = window ?? DEFAULT_DUE_WINDOW;
  return DUE_WINDOW_OPTIONS.find((o) => o.value === key)?.label ?? 'Tonight';
}

export function startOfLocalDayMs(dateOrMs: Date | number): number {
  const d = typeof dateOrMs === 'number' ? new Date(dateOrMs) : dateOrMs;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function getDueWindowBounds(
  window: DueWindow,
  dayStartMs: number,
): { startMs: number; endMs: number } {
  const spec = WINDOW_HOURS[window];
  const d = new Date(dayStartMs);
  const startMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), spec.start, 0, 0, 0).getTime();
  const endMs =
    spec.end === 24
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime()
      : new Date(d.getFullYear(), d.getMonth(), d.getDate(), spec.end, 0, 0, 0).getTime();
  return { startMs, endMs };
}

export type TaskDuePhase =
  | 'unscheduled'
  | 'past_day'
  | 'today_passed'
  | 'today_final_2h'
  | 'today_active'
  | 'today_later'
  | 'tomorrow'
  | 'this_week'
  | 'upcoming';

export interface TaskDueClassification {
  phase: TaskDuePhase;
  daysOverdue: number;
  window: DueWindow;
  inFinalDayHours: boolean;
}

export function classifyTaskDueState(
  task: Pick<TodoItem, 'dueAt' | 'dueWindow'>,
  now: Date | number = Date.now(),
): TaskDueClassification {
  const window = task.dueWindow ?? DEFAULT_DUE_WINDOW;
  if (!task.dueAt) {
    return { phase: 'unscheduled', daysOverdue: 0, window, inFinalDayHours: false };
  }
  const dueMs = new Date(task.dueAt).getTime();
  if (Number.isNaN(dueMs)) {
    return { phase: 'unscheduled', daysOverdue: 0, window, inFinalDayHours: false };
  }

  const nowMs = typeof now === 'number' ? now : now.getTime();
  const todayStart = startOfLocalDayMs(nowMs);
  const todayEnd = startOfLocalDayMs(todayStart + DAY_MS + 2 * HOUR_MS);
  const dueDayStart = startOfLocalDayMs(dueMs);

  // Calendar day diff rounded safely across DST shifts
  const dayDiff = Math.round((todayStart - dueDayStart) / DAY_MS);
  if (dayDiff >= 1) {
    return { phase: 'past_day', daysOverdue: dayDiff, window, inFinalDayHours: false };
  }

  if (dayDiff === 0) {
    const { startMs, endMs } = getDueWindowBounds(window, todayStart);
    const inFinalDayHours = nowMs >= todayEnd - FINAL_DAY_MS && nowMs < todayEnd;
    if (nowMs >= endMs) {
      return { phase: 'today_passed', daysOverdue: 0, window, inFinalDayHours };
    }
    if (nowMs >= endMs - FINAL_WINDOW_MS) {
      return { phase: 'today_final_2h', daysOverdue: 0, window, inFinalDayHours };
    }
    if (nowMs >= startMs) {
      return { phase: 'today_active', daysOverdue: 0, window, inFinalDayHours };
    }
    return { phase: 'today_later', daysOverdue: 0, window, inFinalDayHours };
  }

  const daysAhead = -dayDiff;
  if (daysAhead === 1) {
    return { phase: 'tomorrow', daysOverdue: 0, window, inFinalDayHours: false };
  }
  if (daysAhead <= 7) {
    return { phase: 'this_week', daysOverdue: 0, window, inFinalDayHours: false };
  }
  return { phase: 'upcoming', daysOverdue: 0, window, inFinalDayHours: false };
}

export function isTaskOverdue(
  task: Pick<TodoItem, 'dueAt' | 'dueWindow' | 'completed'>,
  now: Date | number = Date.now(),
): boolean {
  if (task.completed) return false;
  const { phase } = classifyTaskDueState(task, now);
  return phase === 'past_day' || phase === 'today_passed';
}

export function computeTaskUrgency(
  task: Pick<TodoItem, 'dueAt' | 'dueWindow' | 'snoozeCount'>,
  now: Date | number = Date.now(),
): number {
  const { phase, daysOverdue } = classifyTaskDueState(task, now);
  const snoozeScore = 12 * Math.min(Math.max(0, task.snoozeCount || 0), 4);

  let base = 0;
  switch (phase) {
    case 'past_day':
      base = 100 + 15 * daysOverdue;
      break;
    case 'today_passed':
      base = 80;
      break;
    case 'today_final_2h':
      base = 65;
      break;
    case 'today_active':
      base = 45;
      break;
    case 'today_later':
      base = 25;
      break;
    case 'tomorrow':
      base = 15;
      break;
    case 'this_week':
      base = 5;
      break;
    case 'upcoming':
    case 'unscheduled':
      base = 0;
      break;
  }

  return base + snoozeScore;
}

function compareCreatedAtAsc(a: TodoItem, b: TodoItem): number {
  const diff = a.createdAt.localeCompare(b.createdAt);
  return diff !== 0 ? diff : a.id.localeCompare(b.id);
}

export function partitionAndSortTasks(
  tasks: TodoItem[],
  now: Date | number = Date.now(),
): { pending: TodoItem[]; completed: TodoItem[] } {
  const nowMs = typeof now === 'number' ? now : now.getTime();
  const pending: TodoItem[] = [];
  const completed: TodoItem[] = [];

  for (const task of tasks) {
    if (task.completed) completed.push(task);
    else pending.push(task);
  }

  pending.sort((a, b) => {
    const scoreDiff = computeTaskUrgency(b, nowMs) - computeTaskUrgency(a, nowMs);
    return scoreDiff !== 0 ? scoreDiff : compareCreatedAtAsc(a, b);
  });

  completed.sort((a, b) => {
    const aStamp = a.completedAt ?? a.updated_at;
    const bStamp = b.completedAt ?? b.updated_at;
    const diff = bStamp.localeCompare(aStamp);
    return diff !== 0 ? diff : compareCreatedAtAsc(a, b);
  });

  return { pending, completed };
}
