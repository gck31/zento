// apps/web/src/components/HomeSummary.tsx
import { useEffect, useState } from 'react';
import {
  AlarmClock,
  Archive,
  CalendarDays,
  CheckCircle2,
  MoonStar,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import type { TabId, TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  accent: string;
  wrappedToday: boolean;
  onNavigate: (t: TabId) => void;
  onNewTask: () => void;
  onOpenWrapUp: () => void;
}

export function HomeSummary({
  items,
  accent,
  wrappedToday,
  onNavigate,
  onNewTask,
  onOpenWrapUp,
}: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const open = items.filter((t) => !t.completed);
  const openTodayCount = open.filter((t) => t.bucket === 'today').length;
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
        <button type="button" onClick={() => onNavigate('vault')} className={pill}>
          <Archive className="h-4 w-4" /> Vault
        </button>
        <button type="button" onClick={() => onNavigate('schedule')} className={pill}>
          <CalendarDays className="h-4 w-4" /> Schedule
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

      <button
        type="button"
        onClick={onOpenWrapUp}
        className="zento-card flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:border-current/25 motion-reduce:transition-none"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: accent }}
          >
            <MoonStar className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold">2-Min Evening Wrap-Up</div>
            <div className="tabular-nums truncate text-xs opacity-75">
              {wrappedToday
                ? 'Celebrate wins or adjust tomorrow anytime.'
                : `${openTodayCount} open today task${openTodayCount === 1 ? '' : 's'} to review`}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            wrappedToday
              ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
              : 'text-white'
          }`}
          style={wrappedToday ? undefined : { backgroundColor: accent }}
        >
          {wrappedToday ? 'Wrapped for today ✓' : 'Start'}
        </span>
      </button>
    </>
  );
}
