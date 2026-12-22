// apps/web/src/components/TaskList.tsx
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { SnoozePreset } from '../db/recurrence';
import type { TodoItem } from '../types/todo';
import { SwipeTaskRow } from './SwipeTaskRow';

interface Props {
  items: TodoItem[];
  completedItems?: TodoItem[];
  showFocusRank?: boolean;
  emptyLabel: string;
  nowMs?: number;
  onToggle: (id: string) => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

export function TaskList({
  items,
  completedItems = [],
  showFocusRank = false,
  emptyLabel,
  nowMs,
  onToggle,
  onSnooze,
  onEdit,
}: Props) {
  const prefersReduced = useReducedMotion() ?? false;
  const [internalNow, setInternalNow] = useState(() => Date.now());
  const [snoozePickerId, setSnoozePickerId] = useState<string | null>(null);
  const now = nowMs ?? internalNow;

  useEffect(() => {
    if (nowMs !== undefined) return;
    const id = window.setInterval(() => setInternalNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [nowMs]);

  if (items.length === 0 && completedItems.length === 0) {
    return <div className="zento-card p-6 text-center text-sm opacity-75">{emptyLabel}</div>;
  }

  const toggleSnoozePicker = (id: string) => setSnoozePickerId((prev) => (prev === id ? null : id));
  const closeSnoozePicker = () => setSnoozePickerId(null);

  function renderRow(item: TodoItem, idx: number, isCompletedSection: boolean) {
    const rankIdx =
      showFocusRank && !isCompletedSection && !item.completed && idx < 3 ? idx : null;
    return (
      <SwipeTaskRow
        key={item.id}
        item={item}
        rankIdx={rankIdx}
        nowMs={now}
        prefersReduced={prefersReduced}
        snoozeExpanded={snoozePickerId === item.id}
        variant="card"
        showCategory
        showSnoozeLabel
        onToggle={onToggle}
        onToggleSnoozePicker={toggleSnoozePicker}
        onCloseSnoozePicker={closeSnoozePicker}
        onSnooze={onSnooze}
        onEdit={onEdit}
      />
    );
  }

  return (
    <section className="space-y-4">
      {items.length > 0 && (
        <div className="space-y-2">
          {items.map((item, idx) => renderRow(item, idx, false))}
        </div>
      )}

      {completedItems.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold tracking-wide uppercase opacity-65">Completed</h3>
            <span className="tabular-nums text-xs opacity-60">{completedItems.length}</span>
          </div>
          <div className="space-y-2">
            {completedItems.map((item, idx) => renderRow(item, idx, true))}
          </div>
        </div>
      )}
    </section>
  );
}
