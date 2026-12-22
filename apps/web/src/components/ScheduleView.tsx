// apps/web/src/components/ScheduleView.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Repeat } from 'lucide-react';
import { classifyTaskDueState, partitionAndSortTasks } from '../db/prioritySort';
import type { SnoozePreset } from '../db/recurrence';
import { useSessionState } from '../hooks/useSessionState';
import type { ProfileId, TodoItem } from '../types/todo';
import { TaskList } from './TaskList';

type ScheduleFilter = 'timeline' | 'recurring';

interface Props {
  profile: ProfileId;
  items: TodoItem[];
  accent: string;
  onToggle: (id: string) => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

interface TimelineGroup {
  key: string;
  label: string;
  items: TodoItem[];
}

function groupTimeline(pending: TodoItem[], nowMs: number): TimelineGroup[] {
  const buckets: Record<'overdue' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'unscheduled', TodoItem[]> = {
    overdue: [],
    today: [],
    tomorrow: [],
    week: [],
    upcoming: [],
    unscheduled: [],
  };

  for (const item of pending) {
    const { phase } = classifyTaskDueState(item, nowMs);
    if (phase === 'past_day' || phase === 'today_passed') {
      buckets.overdue.push(item);
    } else if (phase === 'today_final_2h' || phase === 'today_active' || phase === 'today_later') {
      buckets.today.push(item);
    } else if (phase === 'tomorrow') {
      buckets.tomorrow.push(item);
    } else if (phase === 'this_week') {
      buckets.week.push(item);
    } else if (phase === 'upcoming') {
      buckets.upcoming.push(item);
    } else {
      buckets.unscheduled.push(item);
    }
  }

  return [
    { key: 'overdue', label: 'Overdue', items: buckets.overdue },
    { key: 'today', label: 'Today', items: buckets.today },
    { key: 'tomorrow', label: 'Tomorrow', items: buckets.tomorrow },
    { key: 'week', label: 'This Week', items: buckets.week },
    { key: 'upcoming', label: 'Upcoming', items: buckets.upcoming },
    { key: 'unscheduled', label: 'Unscheduled', items: buckets.unscheduled },
  ].filter((g) => g.items.length > 0);
}

export function ScheduleView({ profile, items, accent, onToggle, onSnooze, onEdit }: Props) {
  const isScheduleFilter = useCallback(
    (v: string | null): v is ScheduleFilter => v === 'timeline' || v === 'recurring',
    [],
  );
  const [filter, setFilter] = useSessionState<ScheduleFilter>(
    'zento_schedule_filter',
    'timeline',
    isScheduleFilter,
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const { pending, completed } = useMemo(() => partitionAndSortTasks(items, nowMs), [items, nowMs]);
  const groups = useMemo(() => groupTimeline(pending, nowMs), [pending, nowMs]);
  const recurringPending = useMemo(
    () => pending.filter((t) => t.recurrence && t.recurrence !== 'none'),
    [pending],
  );
  const recurringCompleted = useMemo(
    () => completed.filter((t) => t.recurrence && t.recurrence !== 'none'),
    [completed],
  );

  const chipCls = (active: boolean) =>
    `flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'opacity-75 hover:opacity-100'
    }`;

  return (
    <section className="space-y-3">
      <div className="zento-card flex gap-1.5 p-1.5">
        <button
          type="button"
          onClick={() => setFilter('timeline')}
          aria-pressed={filter === 'timeline'}
          className={chipCls(filter === 'timeline')}
          style={filter === 'timeline' ? { backgroundColor: accent } : undefined}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span>Timeline</span>
          <span className="tabular-nums opacity-85">({pending.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilter('recurring')}
          aria-pressed={filter === 'recurring'}
          className={chipCls(filter === 'recurring')}
          style={filter === 'recurring' ? { backgroundColor: accent } : undefined}
        >
          <Repeat className="h-3.5 w-3.5" />
          <span>Recurring</span>
          <span className="tabular-nums opacity-85">({recurringPending.length})</span>
        </button>
      </div>

      {filter === 'timeline' ? (
        groups.length === 0 && completed.length === 0 ? (
          <div className="zento-card p-6 text-center text-sm opacity-75">
            All clear on your {profile} timeline. Add a task in Today or Vault to schedule it.
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.key} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3
                    className={`text-xs font-semibold tracking-wide uppercase ${
                      group.key === 'overdue' ? 'text-rose-500 dark:text-rose-400' : 'opacity-75'
                    }`}
                  >
                    {group.label}
                  </h3>
                  <span className="tabular-nums text-xs opacity-65">{group.items.length}</span>
                </div>
                <TaskList
                  items={group.items}
                  showFocusRank={group.key === 'overdue' || group.key === 'today'}
                  emptyLabel=""
                  nowMs={nowMs}
                  onToggle={onToggle}
                  onSnooze={onSnooze}
                  onEdit={onEdit}
                />
              </div>
            ))}
            {completed.length > 0 && (
              <TaskList
                items={[]}
                completedItems={completed}
                emptyLabel=""
                nowMs={nowMs}
                onToggle={onToggle}
                onSnooze={onSnooze}
                onEdit={onEdit}
              />
            )}
          </div>
        )
      ) : (
        <TaskList
          items={recurringPending}
          completedItems={recurringCompleted}
          emptyLabel={`No active recurring ${profile} reminders yet. Pick Daily, Weekdays, Weekly, or Monthly when adding a task.`}
          nowMs={nowMs}
          onToggle={onToggle}
          onSnooze={onSnooze}
          onEdit={onEdit}
        />
      )}
    </section>
  );
}
