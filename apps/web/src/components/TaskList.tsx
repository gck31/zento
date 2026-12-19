// apps/web/src/components/TaskList.tsx
import { useEffect, useState } from 'react';
import { motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { AlarmClock, Check, CheckCircle2, Circle, Repeat } from 'lucide-react';
import { classifyTaskDueState, formatDueWindowLabel } from '../db/prioritySort';
import { formatRecurrenceLabel, type SnoozePreset } from '../db/recurrence';
import type { TodoItem } from '../types/todo';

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

const SNOOZE_PRESETS: { id: SnoozePreset; label: string }[] = [
  { id: '3h', label: '+3h' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

function formatDueLabel(
  item: Pick<TodoItem, 'dueAt' | 'dueWindow' | 'completed'>,
  now: number,
): { text: string; overdue: boolean; pastDay: boolean } | null {
  if (!item.dueAt) return null;
  const dueMs = new Date(item.dueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const formatted = new Date(dueMs).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const winLabel = formatDueWindowLabel(item.dueWindow);
  if (item.completed) {
    return { text: `Due ${formatted} · ${winLabel}`, overdue: false, pastDay: false };
  }
  const cls = classifyTaskDueState(item, now);
  if (cls.phase === 'past_day') {
    return { text: `Overdue (${formatted})`, overdue: true, pastDay: true };
  }
  if (cls.phase === 'today_passed') {
    return { text: `Window passed · ${winLabel}`, overdue: true, pastDay: false };
  }
  return { text: `Due ${formatted} · ${winLabel}`, overdue: false, pastDay: false };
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
  const prefersReduced = useReducedMotion();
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

  function handleSwipeEnd(item: TodoItem, info: PanInfo) {
    if (info.offset.x > 72) {
      setSnoozePickerId(null);
      onToggle(item.id);
      return;
    }
    if (!item.completed && info.offset.x < -72) {
      navigator.vibrate?.(10);
      setSnoozePickerId((prev) => (prev === item.id ? null : item.id));
    }
  }

  function renderRow(item: TodoItem, idx: number, isCompletedSection: boolean) {
    const due = formatDueLabel(item, now);
    const recLabel = formatRecurrenceLabel(item.recurrence);
    const showPresets = !item.completed && snoozePickerId === item.id;
    const rank =
      showFocusRank && !isCompletedSection && !item.completed && idx < 3
        ? String(idx + 1).padStart(2, '0')
        : null;

    return (
      <div key={item.id} data-no-tab-swipe="true" className="relative overflow-hidden rounded-2xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-xs font-semibold"
        >
          <span className="flex items-center gap-1 text-emerald-500">
            <Check className="h-4 w-4" /> Complete
          </span>
          {!item.completed && (
            <span className="flex items-center gap-1 text-amber-500">
              Snooze <AlarmClock className="h-4 w-4" />
            </span>
          )}
        </div>

        <motion.div
          drag={prefersReduced ? false : 'x'}
          dragSnapToOrigin
          dragElastic={0.22}
          dragConstraints={{ left: item.completed ? 0 : -110, right: 110 }}
          onDragEnd={(_, info) => handleSwipeEnd(item, info)}
          className="zento-card relative z-10 px-3 py-2"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setSnoozePickerId(null);
                onToggle(item.id);
              }}
              aria-label={item.completed ? `Mark ${item.title} active` : `Complete ${item.title}`}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl"
            >
              {item.completed ? (
                <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--profile-accent-text)' }} />
              ) : (
                <Circle className="h-5 w-5 opacity-60" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="min-h-[44px] min-w-0 flex-1 py-1 text-left"
            >
              <div className="flex items-center gap-1.5">
                {rank && (
                  <span
                    aria-label={`Focus rank ${idx + 1}`}
                    className="tabular-nums shrink-0 rounded-md border border-current/15 bg-current/5 px-1.5 py-0.5 text-[10px] font-bold tracking-wider"
                    style={{ color: 'var(--profile-accent-text)' }}
                  >
                    {rank}
                  </span>
                )}
                <span className={`truncate text-sm font-medium ${item.completed ? 'line-through opacity-50' : ''}`}>
                  {item.title}
                </span>
              </div>
              <div className="tabular-nums flex flex-wrap items-center gap-1.5 text-[11px] opacity-75">
                <span>{item.category}</span>
                {recLabel && (
                  <span className="inline-flex items-center gap-0.5 rounded-full border border-current/20 px-1.5 py-0.25 text-[10px] font-medium">
                    <Repeat className="h-2.5 w-2.5" />
                    {recLabel}
                  </span>
                )}
                {item.snoozeCount > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-amber-600 dark:text-amber-300">
                      Snoozed {item.snoozeCount}x
                    </span>
                  </>
                )}
                {due && (
                  <>
                    <span>·</span>
                    <span className={due.overdue ? 'font-semibold text-rose-500 dark:text-rose-400' : ''}>
                      {due.text}
                    </span>
                  </>
                )}
              </div>
            </button>

            {!item.completed && (
              <button
                type="button"
                onClick={() => setSnoozePickerId((prev) => (prev === item.id ? null : item.id))}
                aria-expanded={showPresets}
                aria-label={`Snooze options for ${item.title}`}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-current/15 px-2.5 text-xs font-medium opacity-85 hover:opacity-100"
              >
                <AlarmClock className="h-3.5 w-3.5" />
                <span className="tabular-nums">Snooze</span>
              </button>
            )}
          </div>

          {showPresets && (
            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-current/10 pt-2">
              {SNOOZE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSnoozePickerId(null);
                    onSnooze(item.id, preset.id);
                  }}
                  className="tabular-nums min-h-[40px] flex-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-600 dark:text-amber-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>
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
