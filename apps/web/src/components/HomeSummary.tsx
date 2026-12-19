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
import { isTaskOverdue } from '../db/prioritySort';
import { PondRippleOverlay } from './PondRipple';
import { usePondRipple } from '../hooks/usePondRipple';
import type { TabId, TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  accent: string;
  wrappedToday: boolean;
  onNavigate: (t: TabId) => void;
  onNewTask: () => void;
  onOpenWrapUp: () => void;
}

function DockButton({
  label,
  Icon,
  primary,
  accent,
  onClick,
}: {
  label: string;
  Icon: typeof Plus;
  primary?: boolean;
  accent: string;
  onClick: () => void;
}) {
  const { waves, trigger } = usePondRipple();

  return (
    <button
      type="button"
      onPointerDown={trigger}
      onClick={onClick}
      className={`relative flex min-h-[64px] flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl px-1 py-2 text-[11px] font-semibold transition active:scale-[0.97] motion-reduce:transition-none ${
        primary ? 'text-white shadow-md' : 'zento-card hover:border-current/25'
      }`}
      style={primary ? { backgroundColor: accent } : undefined}
    >
      <PondRippleOverlay waves={waves} color={primary ? 'rgba(255,255,255,0.45)' : accent} />
      <span
        className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-xl ${
          primary ? 'bg-white/20' : 'bg-current/5'
        }`}
        style={primary ? undefined : { color: 'var(--profile-accent-text)' }}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="relative z-10 truncate">{label}</span>
    </button>
  );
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
  const overdue = open.filter((t) => isTaskOverdue(t, now)).length;
  const stats = [
    { label: 'Active', value: open.length, Icon: CheckCircle2 },
    { label: 'Snoozed', value: snoozed, Icon: AlarmClock },
    { label: 'Overdue', value: overdue, Icon: TriangleAlert },
  ];

  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        <DockButton label="+ New" Icon={Plus} primary accent={accent} onClick={onNewTask} />
        <DockButton label="Today" Icon={CheckCircle2} accent={accent} onClick={() => onNavigate('today')} />
        <DockButton label="Vault" Icon={Archive} accent={accent} onClick={() => onNavigate('vault')} />
        <DockButton label="Schedule" Icon={CalendarDays} accent={accent} onClick={() => onNavigate('schedule')} />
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
