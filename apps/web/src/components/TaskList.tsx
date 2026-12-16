// apps/web/src/components/TaskList.tsx
import { AlarmClock, CheckCircle2, Circle } from 'lucide-react';
import type { TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  accent: string;
  emptyLabel: string;
  onToggle: (id: string) => void;
  onSnooze: (id: string) => void;
}

export function TaskList({ items, accent, emptyLabel, onToggle, onSnooze }: Props) {
  if (items.length === 0) {
    return <div className="zento-card p-6 text-center text-sm opacity-70">{emptyLabel}</div>;
  }
  return (
    <section className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="zento-card flex items-center justify-between gap-2 px-3.5 py-2">
          <button
            type="button"
            onClick={() => onToggle(item.id)}
            className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
          >
            {item.completed ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: accent }} />
            ) : (
              <Circle className="h-5 w-5 shrink-0 opacity-55" />
            )}
            <div className="min-w-0 flex-1">
              <div className={`truncate text-sm font-medium ${item.completed ? 'line-through opacity-50' : ''}`}>
                {item.title}
              </div>
              <div className="tabular-nums text-[11px] opacity-65">
                {item.category} · Snoozed {item.snoozeCount}x
              </div>
            </div>
          </button>
          {!item.completed && (
            <button
              type="button"
              onClick={() => onSnooze(item.id)}
              title="Snooze to tomorrow"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-current/15 px-2.5 text-xs font-medium opacity-80 hover:opacity-100"
            >
              <AlarmClock className="h-3.5 w-3.5" />
              <span className="tabular-nums">+1d</span>
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
