// apps/web/src/components/TodayFolderView.tsx
import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { AlarmClock, Check, CheckCircle2, ChevronDown, Circle, Repeat } from 'lucide-react';
import { classifyTaskDueState, formatDueWindowLabel } from '../db/prioritySort';
import { formatRecurrenceLabel, type SnoozePreset } from '../db/recurrence';
import type { ProfileId, TodoItem } from '../types/todo';

interface Props {
  profile: ProfileId;
  pending: TodoItem[];
  completed: TodoItem[];
  accent: string;
  nowMs: number;
  onToggle: (id: string) => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

const SNOOZE_PRESETS: { id: SnoozePreset; label: string }[] = [
  { id: '3h', label: '+3h' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

const ALL_TAB = '__all__';

function formatDueText(
  item: Pick<TodoItem, 'dueAt' | 'dueWindow' | 'completed'>,
  now: number,
): { text: string; overdue: boolean } | null {
  if (!item.dueAt) return null;
  const dueMs = new Date(item.dueAt).getTime();
  if (Number.isNaN(dueMs)) return null;
  const formatted = new Date(dueMs).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const winLabel = formatDueWindowLabel(item.dueWindow);
  if (item.completed) return { text: `Due ${formatted} · ${winLabel}`, overdue: false };
  const cls = classifyTaskDueState(item, now);
  if (cls.phase === 'past_day') return { text: `Overdue · ${formatted}`, overdue: true };
  if (cls.phase === 'today_passed') return { text: `Window passed · ${winLabel}`, overdue: true };
  return { text: `${formatted} · ${winLabel}`, overdue: false };
}

export function TodayFolderView({
  profile,
  pending,
  completed,
  accent,
  nowMs,
  onToggle,
  onSnooze,
  onEdit,
}: Props) {
  const prefersReduced = useReducedMotion() ?? false;
  const [selectedTab, setSelectedTab] = useState<string>(ALL_TAB);
  const [completedOpen, setCompletedOpen] = useState(false);
  const [snoozePickerId, setSnoozePickerId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of pending) {
      const cat = item.category.trim() || (profile === 'work' ? 'Sprint' : 'Life');
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({ key: label, label, count }));
  }, [pending, profile]);

  // Safely fall back to All Active if the selected category empties out.
  const activeTab =
    selectedTab === ALL_TAB || categories.some((c) => c.key === selectedTab) ? selectedTab : ALL_TAB;

  const visiblePending = useMemo(
    () =>
      activeTab === ALL_TAB
        ? pending
        : pending.filter((t) => (t.category.trim() || (profile === 'work' ? 'Sprint' : 'Life')) === activeTab),
    [pending, activeTab, profile],
  );

  const focusItems = visiblePending.slice(0, 3);
  const restItems = visiblePending.slice(3);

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

  function renderLedgerRow(item: TodoItem, rankIdx: number | null, recessed = false) {
    const due = formatDueText(item, nowMs);
    const recLabel = formatRecurrenceLabel(item.recurrence);
    const showPresets = !item.completed && snoozePickerId === item.id;
    const rank = rankIdx !== null ? String(rankIdx + 1).padStart(2, '0') : null;

    return (
      <div key={item.id} data-no-tab-swipe="true" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-xs font-semibold"
        >
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <Check className="h-4 w-4" /> Complete
          </span>
          {!item.completed && (
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              Snooze <AlarmClock className="h-4 w-4" />
            </span>
          )}
        </div>

        <motion.div
          drag={prefersReduced ? false : 'x'}
          dragSnapToOrigin
          dragElastic={0.2}
          dragConstraints={{ left: item.completed ? 0 : -110, right: 110 }}
          onDragEnd={(_, info) => handleSwipeEnd(item, info)}
          className={`relative z-10 px-3 py-1.5 ${
            recessed ? 'bg-[var(--surface-folder-recessed)]' : 'bg-[var(--surface-card)]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSnoozePickerId(null);
                onToggle(item.id);
              }}
              aria-label={item.completed ? `Mark ${item.title} active` : `Complete ${item.title}`}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition hover:bg-current/5 motion-reduce:transition-none"
            >
              {item.completed ? (
                <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--profile-accent-text)' }} />
              ) : (
                <Circle className="h-5 w-5 opacity-45" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="min-h-[44px] min-w-0 flex-1 py-1 text-left"
            >
              <div className="flex items-center gap-2">
                {rank && (
                  <span
                    aria-label={`Focus rank ${rankIdx! + 1}`}
                    className="tabular-nums shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider"
                    style={{
                      color: 'var(--profile-accent-text)',
                      backgroundColor: 'var(--profile-glow)',
                    }}
                  >
                    {rank}
                  </span>
                )}
                <span className={`truncate text-sm font-medium ${item.completed ? 'line-through opacity-50' : ''}`}>
                  {item.title}
                </span>
              </div>
              <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] opacity-65">
                {activeTab === ALL_TAB && <span>{item.category}</span>}
                {recLabel && (
                  <span className="inline-flex items-center gap-0.5 rounded border border-current/15 px-1 py-px text-[10px] font-medium">
                    <Repeat className="h-2.5 w-2.5" />
                    {recLabel}
                  </span>
                )}
                {item.snoozeCount > 0 && (
                  <span className="font-medium text-amber-600 dark:text-amber-300">
                    Snoozed {item.snoozeCount}x
                  </span>
                )}
                {due && (
                  <span className={due.overdue ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
                    {due.text}
                  </span>
                )}
              </div>
            </button>

            {!item.completed && (
              <button
                type="button"
                onClick={() => setSnoozePickerId((prev) => (prev === item.id ? null : item.id))}
                aria-expanded={showPresets}
                aria-label={`Snooze options for ${item.title}`}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl opacity-65 transition hover:bg-current/5 hover:opacity-100 motion-reduce:transition-none"
              >
                <AlarmClock className="h-4 w-4" />
              </button>
            )}
          </div>

          {showPresets && (
            <div className="mb-1.5 mt-1 flex gap-1.5 border-t border-[var(--border-hairline)] pt-2">
              {SNOOZE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSnoozePickerId(null);
                    onSnooze(item.id, preset.id);
                  }}
                  className="tabular-nums min-h-[40px] flex-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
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

  const tabs = [{ key: ALL_TAB, label: 'All Active', count: pending.length }, ...categories];
  const latestDone = completed[0];

  return (
    <section className="relative" aria-label="Today task folder">
      {/* Overlapping Folder Tabs */}
      <div
        data-no-tab-swipe="true"
        role="tablist"
        aria-label="Category folders"
        className="no-scrollbar relative z-20 -mb-px flex items-end gap-1 overflow-x-auto px-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setSnoozePickerId(null);
                setSelectedTab(tab.key);
              }}
              className={`relative flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-t-xl px-3.5 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                isActive
                  ? 'z-10 border border-b-0 border-[var(--border-hairline)] bg-[var(--surface-card)]'
                  : 'zento-folder-tab border-b-0 opacity-70 hover:opacity-100'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeFolderAccent"
                  transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-x-3 top-0 h-[2px] rounded-full"
                  style={{ backgroundColor: accent }}
                />
              )}
              <span>{tab.label}</span>
              <span className="tabular-nums rounded px-1 py-px text-[10px] opacity-75">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Front Folder Card (Unified Hairline Ledger) */}
      <div className="zento-folder-surface relative z-10 overflow-hidden rounded-2xl rounded-tl-none">
        {visiblePending.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm opacity-65">
            No active {profile} items in this folder. Capture one above or pull from Vault.
          </div>
        ) : (
          <>
            {focusItems.length > 0 && (
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-current/[0.025] px-4 py-2">
                  <span className="text-[10px] font-bold tracking-[0.12em] uppercase opacity-70">
                    Focus Next
                  </span>
                  <span
                    className="tabular-nums text-[10px] font-bold"
                    style={{ color: 'var(--profile-accent-text)' }}
                  >
                    01–{String(focusItems.length).padStart(2, '0')}
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {focusItems.map((item, idx) => renderLedgerRow(item, idx))}
                </div>
              </div>
            )}

            {restItems.length > 0 && (
              <div className="border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-current/[0.015] px-4 py-1.5">
                  <span className="text-[10px] font-semibold tracking-[0.1em] uppercase opacity-55">
                    Later in Queue
                  </span>
                  <span className="tabular-nums text-[10px] opacity-55">{restItems.length}</span>
                </div>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {restItems.map((item) => renderLedgerRow(item, null))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Peeking Vertical-Open Completed Folder Card */}
      {completed.length > 0 && (
        <div className="zento-folder-recessed relative z-0 mx-2 -mt-2 overflow-hidden rounded-b-2xl pt-2">
          <button
            type="button"
            onClick={() => setCompletedOpen((prev) => !prev)}
            aria-expanded={completedOpen}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2 text-left transition hover:bg-current/[0.03] motion-reduce:transition-none"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full opacity-45" style={{ backgroundColor: accent }} />
              <span className="tabular-nums shrink-0 text-xs font-semibold opacity-80">
                Completed · {completed.length}
              </span>
              {!completedOpen && latestDone && (
                <span className="truncate text-xs opacity-50">{latestDone.title}</span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 opacity-60 transition-transform motion-reduce:transition-none ${
                completedOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {completedOpen && (
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={prefersReduced ? { duration: 0.1 } : { type: 'spring', stiffness: 360, damping: 32 }}
                className="overflow-hidden border-t border-[var(--border-hairline)]"
              >
                <div className="divide-y divide-[var(--border-hairline)]">
                  {completed.map((item) => renderLedgerRow(item, null, true))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
