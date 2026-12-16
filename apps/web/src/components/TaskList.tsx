// apps/web/src/components/TaskList.tsx
import { useEffect, useState } from 'react';
import { AlarmClock, CheckCircle2, Circle } from 'lucide-react';
import type { TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  emptyLabel: string;
  onToggle: (id: string) => void;
  onSnooze: (id: string) => void;
}

function formatDueLabel(dueAt: string | undefined, completed: boolean, now: number): {
  text: string;
  overdue: boolean;
} | null {
  if (!dueAt) return null;
  const dueMs = new Date(dueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const overdue = !completed && dueMs < now;
  const formatted = new Date(dueMs).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  return { text: overdue ? `Overdue (${formatted})` : `Due ${formatted}`, overdue };
}

export function TaskList({ items, emptyLabel, onToggle, onSnooze }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (items.length === 0) {
    return <div className="zento-card p-6 text-center text-sm opacity-75">{emptyLabel}</div>;
  }

  return (
    <section className="space-y-2">
      {items.map((item) => {
        const due = formatDueLabel(item.dueAt, item.completed, now);
        return (
          <div key={item.id} className="zento-card flex items-center justify-between gap-2 px-3.5 py-2">
            <button
              type="button"
              onClick={() => onToggle(item.id)}
              className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
            >
              {item.completed ? (
                <CheckCircle2
                  className="h-5 w-5 shrink-0"
                  style={{ color: 'var(--profile-accent-text)' }}
                />
              ) : (
                <Circle className="h-5 w-5 shrink-0 opacity-60" />
              )}
              <div className="min-w-0 flex-1">
                <div className={`truncate text-sm font-medium ${item.completed ? 'line-through opacity-50' : ''}`}>
                  {item.title}
                </div>
                <div className="tabular-nums flex flex-wrap items-center gap-1.5 text-[11px] opacity-75">
                  <span>{item.category}</span>
                  <span>·</span>
                  <span>Snoozed {item.snoozeCount}x</span>
                  {due && (
                    <>
                      <span>·</span>
                      <span className={due.overdue ? 'font-semibold text-rose-500 dark:text-rose-400' : ''}>
                        {due.text}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </button>
            {!item.completed && (
              <button
                type="button"
                onClick={() => onSnooze(item.id)}
                title="Snooze to tomorrow"
                aria-label={`Snooze ${item.title} by 1 day`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-current/15 px-2.5 text-xs font-medium opacity-85 hover:opacity-100"
              >
                <AlarmClock className="h-3.5 w-3.5" />
                <span className="tabular-nums">+1d</span>
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}
