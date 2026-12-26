// apps/web/src/components/HomeSummary.tsx
import {
  AlarmClock,
  Archive,
  CalendarDays,
  CheckCircle2,
  Circle,
  MoonStar,
  Plus,
  Target,
  TriangleAlert,
} from 'lucide-react';
import { isStandaloneDailyTask, type ActiveGoalStep } from '../db/learningPlan';
import { isTaskOverdue } from '../db/prioritySort';
import { PondRippleOverlay } from './PondRipple';
import { usePondRipple } from '../hooks/usePondRipple';
import type { TabId, TodoItem } from '../types/todo';

interface Props {
  items: TodoItem[];
  goalFocus?: ActiveGoalStep[];
  accent: string;
  wrappedToday: boolean;
  nowMs: number;
  onNavigate: (t: TabId) => void;
  onNewTask: () => void;
  onOpenWrapUp: () => void;
  onToggleGoalStep?: (id: string) => void;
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
  goalFocus = [],
  accent,
  wrappedToday,
  nowMs,
  onNavigate,
  onNewTask,
  onOpenWrapUp,
  onToggleGoalStep,
}: Props) {
  const openDaily = items.filter((t) => !t.completed && isStandaloneDailyTask(t));
  const snoozed = openDaily.filter((t) => t.snoozeCount > 0).length;
  const overdue = openDaily.filter((t) => isTaskOverdue(t, nowMs)).length;
  const stats = [
    { label: 'Daily', value: openDaily.length, Icon: CheckCircle2 },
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
                : `${openDaily.length} open daily task${openDaily.length === 1 ? '' : 's'} to review`}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
            wrappedToday
              ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'text-white'
          }`}
          style={wrappedToday ? undefined : { backgroundColor: accent }}
        >
          {wrappedToday ? 'Wrapped for today ✓' : 'Start'}
        </span>
      </button>

      {goalFocus.length > 0 && (
        <section aria-label="Goal Focus" className="zento-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-current/[0.025] px-4 py-2">
            <div className="flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5" style={{ color: 'var(--profile-accent-text)' }} />
              <span className="text-[10px] font-bold tracking-[0.12em] uppercase opacity-80">
                Goal Focus
              </span>
            </div>
            <span
              className="tabular-nums text-[10px] font-bold"
              style={{ color: 'var(--profile-accent-text)' }}
            >
              {goalFocus.length} next
            </span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {goalFocus.map((entry) => (
              <div key={entry.step.id} className="flex items-center gap-1.5 px-2 py-1.5">
                {onToggleGoalStep && (
                  <button
                    type="button"
                    onClick={() => onToggleGoalStep(entry.step.id)}
                    aria-label={`Complete ${entry.step.title}`}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl hover:bg-current/5"
                  >
                    <Circle className="h-5 w-5 opacity-65" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('today')}
                  className="min-h-[44px] min-w-0 flex-1 pr-2 text-left"
                >
                  <div className="truncate text-sm font-medium">{entry.step.title}</div>
                  <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] opacity-75">
                    <span
                      className="max-w-[190px] truncate rounded px-1.5 py-px font-semibold"
                      style={{ color: 'var(--profile-accent-text)', backgroundColor: 'var(--profile-glow)' }}
                    >
                      {entry.goalTitle} · Step {entry.stepIndex}/{entry.totalSteps}
                    </span>
                    {entry.step.planUpdated && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-px font-semibold text-amber-700 dark:text-amber-300">
                        Updated
                      </span>
                    )}
                  </div>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
