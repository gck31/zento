// apps/web/src/components/ScheduleView.tsx
import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Repeat } from 'lucide-react';
import type { SnoozePreset } from '../db/recurrence';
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

function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function groupTimeline(items: TodoItem[], nowMs: number): TimelineGroup[] {
  const nowDate = new Date(nowMs);
  const todayStart = startOfLocalDay(nowDate);
  const dayMs = 24 * 3600 * 1000;
  const tomorrowStart = todayStart + dayMs;
  const dayAfterStart = todayStart + 2 * dayMs;
  const weekEnd = todayStart + 8 * dayMs;

  const buckets: Record<'overdue' | 'today' | 'tomorrow' | 'week' | 'upcoming' | 'unscheduled', TodoItem[]> = {
    overdue: [],
    today: [],
    tomorrow: [],
    week: [],
    upcoming: [],
    unscheduled: [],
  };

  const sorted = [...items].sort((a, b) => {
    if (!a.dueAt && !b.dueAt) return a.createdAt.localeCompare(b.createdAt);
    if (!a.dueAt) return 1;
    if (!b.dueAt) return -1;
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  });

  for (const item of sorted) {
    if (!item.dueAt) {
      buckets.unscheduled.push(item);
      continue;
    }
    const dueMs = new Date(item.dueAt).getTime();
    if (Number.isNaN(dueMs)) {
      buckets.unscheduled.push(item);
      continue;
    }
    if (!item.completed && dueMs < nowMs) {
      buckets.overdue.push(item);
    } else if (dueMs < tomorrowStart) {
      buckets.today.push(item);
    } else if (dueMs < dayAfterStart) {
      buckets.tomorrow.push(item);
    } else if (dueMs < weekEnd) {
      buckets.week.push(item);
    } else {
      buckets.upcoming.push(item);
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
  const [filter, setFilter] = useState<ScheduleFilter>('timeline');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const activeItems = useMemo(() => items.filter((t) => !t.completed), [items]);
  const groups = useMemo(() => groupTimeline(activeItems, nowMs), [activeItems, nowMs]);
  const recurringItems = useMemo(
    () => activeItems.filter((t) => t.recurrence && t.recurrence !== 'none'),
    [activeItems],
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
          <span className="tabular-nums opacity-85">({activeItems.length})</span>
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
          <span className="tabular-nums opacity-85">({recurringItems.length})</span>
        </button>
      </div>

      {filter === 'timeline' ? (
        groups.length === 0 ? (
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
                  emptyLabel=""
                  onToggle={onToggle}
                  onSnooze={onSnooze}
                  onEdit={onEdit}
                />
              </div>
            ))}
          </div>
        )
      ) : (
        <TaskList
          items={recurringItems}
          emptyLabel={`No active recurring ${profile} reminders yet. Pick Daily, Weekdays, Weekly, or Monthly when adding a task.`}
          onToggle={onToggle}
          onSnooze={onSnooze}
          onEdit={onEdit}
        />
      )}
    </section>
  );
}
