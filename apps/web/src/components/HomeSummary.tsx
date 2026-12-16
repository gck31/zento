// apps/web/src/components/HomeSummary.tsx
import { useEffect, useState } from 'react';
import { AlarmClock, CheckCircle2, Compass, Inbox, Plus, TriangleAlert } from 'lucide-react';
import type { TabId, TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  accent: string;
  onNavigate: (t: TabId) => void;
  onNewTask: () => void;
}

export function HomeSummary({ items, accent, onNavigate, onNewTask }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const open = items.filter((t) => !t.completed);
  const snoozed = open.filter((t) => t.snoozeCount > 0).length;
  const overdue = open.filter((t) => t.dueAt && new Date(t.dueAt).getTime() < now).length;
  const pill =
    'flex min-h-[44px] items-center gap-1.5 rounded-full border border-current/15 px-4 text-xs font-semibold';
  const stats = [
    { label: 'Active', value: open.length, Icon: CheckCircle2 },
    { label: 'Snoozed', value: snoozed, Icon: AlarmClock },
    { label: 'Overdue', value: overdue, Icon: TriangleAlert },
  ];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onNewTask}
          className={`${pill} text-white`}
          style={{ backgroundColor: accent, borderColor: accent }}
        >
          <Plus className="h-4 w-4" /> New task
        </button>
        <button type="button" onClick={() => onNavigate('today')} className={pill}>
          <CheckCircle2 className="h-4 w-4" /> Today
        </button>
        <button type="button" onClick={() => onNavigate('inbox')} className={pill}>
          <Inbox className="h-4 w-4" /> Inbox
        </button>
        <button type="button" onClick={() => onNavigate('horizons')} className={pill}>
          <Compass className="h-4 w-4" /> Horizons
        </button>
      </div>
      <section className="zento-card grid grid-cols-3 divide-x divide-current/10 py-3 text-center">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="space-y-0.5">
            <Icon className="mx-auto h-4 w-4 opacity-60" />
            <div className="tabular-nums text-xl font-semibold">{value}</div>
            <div className="text-[11px] opacity-65">{label}</div>
          </div>
        ))}
      </section>
    </>
  );
}
