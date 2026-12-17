// apps/web/src/db/streakLogic.ts
import type { AppMeta, TodoItem } from '../types/todo';

export const STREAK_COUNT_KEY = 'streak_count';
export const STREAK_LAST_DATE_KEY = 'streak_last_date';
export const STREAK_PREV_COUNT_KEY = 'streak_prev_count';
export const STREAK_PREV_DATE_KEY = 'streak_prev_date';

export function localDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function yesterdayDateKey(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return localDateKey(d);
}

export function getEffectiveStreak(metaRows: Pick<AppMeta, 'key' | 'value'>[], now = new Date()): number {
  const lastDate = metaRows.find((m) => m.key === STREAK_LAST_DATE_KEY)?.value;
  if (!lastDate) return 0;
  const today = localDateKey(now);
  const yesterday = yesterdayDateKey(now);
  if (lastDate !== today && lastDate !== yesterday) return 0;
  const rawCount = Number(metaRows.find((m) => m.key === STREAK_COUNT_KEY)?.value ?? '0');
  return Number.isFinite(rawCount) && rawCount > 0 ? rawCount : 0;
}

export function isCompletedToday(
  item: Pick<TodoItem, 'completed' | 'completedAt' | 'is_deleted'>,
  now = new Date(),
): boolean {
  if (item.is_deleted !== 0 || !item.completed || !item.completedAt) return false;
  const parsed = new Date(item.completedAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return localDateKey(parsed) === localDateKey(now);
}

export function countCompletedToday(
  items: Pick<TodoItem, 'completed' | 'completedAt' | 'is_deleted'>[],
  now = new Date(),
): number {
  return items.reduce((count, item) => count + (isCompletedToday(item, now) ? 1 : 0), 0);
}

export interface StreakAdvancePlan {
  advanced: boolean;
  nextCount: number;
  nextDate: string;
  prevCount: number;
  prevDate: string;
}

export function planStreakAdvance(params: {
  lastDate?: string;
  currentCount: number;
  now?: Date;
}): StreakAdvancePlan {
  const now = params.now ?? new Date();
  const today = localDateKey(now);
  const yesterday = yesterdayDateKey(now);
  const cleanCount = Number.isFinite(params.currentCount) && params.currentCount > 0 ? params.currentCount : 0;

  if (params.lastDate === today) {
    return {
      advanced: false,
      nextCount: cleanCount,
      nextDate: today,
      prevCount: cleanCount,
      prevDate: today,
    };
  }

  const prevCount = params.lastDate === yesterday ? cleanCount : 0;
  const prevDate = params.lastDate === yesterday ? yesterday : '';
  return {
    advanced: true,
    nextCount: prevCount + 1,
    nextDate: today,
    prevCount,
    prevDate,
  };
}

export interface StreakRollbackPlan {
  rolledBack: boolean;
  nextCount: number;
  nextDate: string;
}

export function planStreakRollback(params: {
  lastDate?: string;
  prevCountRaw?: string;
  prevDateRaw?: string;
  remainingCompletedToday: number;
  now?: Date;
}): StreakRollbackPlan {
  const today = localDateKey(params.now ?? new Date());
  if (params.lastDate !== today || params.remainingCompletedToday > 0) {
    return { rolledBack: false, nextCount: 0, nextDate: params.lastDate ?? '' };
  }
  const parsedPrev = Number(params.prevCountRaw ?? '0');
  const nextCount = Number.isFinite(parsedPrev) && parsedPrev > 0 ? parsedPrev : 0;
  return {
    rolledBack: true,
    nextCount,
    nextDate: params.prevDateRaw ?? '',
  };
}
