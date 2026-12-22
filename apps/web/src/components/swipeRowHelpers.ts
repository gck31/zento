// apps/web/src/components/swipeRowHelpers.ts
import { classifyTaskDueState, formatDueWindowLabel } from '../db/prioritySort.ts';
import type { SnoozePreset } from '../db/recurrence.ts';
import type { TodoItem } from '../types/todo.ts';

export const EDGE_BACK_ZONE_PX = 24;

export const SNOOZE_PRESETS: { id: SnoozePreset; label: string }[] = [
  { id: '3h', label: '+3h' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

export function isEdgeBackStart(
  clientX: number,
  viewportWidth: number,
  margin = EDGE_BACK_ZONE_PX,
): boolean {
  if (!Number.isFinite(clientX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return false;
  }
  return clientX < margin || clientX > viewportWidth - margin;
}

export function formatTaskDueText(
  item: Pick<TodoItem, 'dueAt' | 'dueWindow' | 'completed'>,
  now: number,
  compact = false,
): { text: string; overdue: boolean } | null {
  if (!item.dueAt) return null;
  const dueMs = new Date(item.dueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const formatted = new Date(dueMs).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const winLabel = formatDueWindowLabel(item.dueWindow);
  if (item.completed) {
    return { text: `Due ${formatted} · ${winLabel}`, overdue: false };
  }
  const cls = classifyTaskDueState(item, now);
  if (cls.phase === 'past_day') {
    return { text: compact ? `Overdue · ${formatted}` : `Overdue (${formatted})`, overdue: true };
  }
  if (cls.phase === 'today_passed') {
    return { text: `Window passed · ${winLabel}`, overdue: true };
  }
  return { text: compact ? `${formatted} · ${winLabel}` : `Due ${formatted} · ${winLabel}`, overdue: false };
}
