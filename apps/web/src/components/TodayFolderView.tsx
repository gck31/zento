// apps/web/src/components/TodayFolderView.tsx
import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { isStandaloneDailyTask, type ActiveGoalStep } from '../db/learningPlan';
import type { SnoozePreset } from '../db/recurrence';
import { useSessionBool, useSessionState } from '../hooks/useSessionState';
import type { ProfileId, TodoItem } from '../types/todo';
import { GoalFocusSection } from './GoalFocusSection';
import { SwipeTaskRow } from './SwipeTaskRow';

interface Props {
  profile: ProfileId;
  pending: TodoItem[];
  completed: TodoItem[];
  goalFocus?: ActiveGoalStep[];
  accent: string;
  nowMs: number;
  onToggle: (id: string) => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

const ALL_TAB = '__all__';

export function TodayFolderView({
  profile,
  pending,
  completed,
  goalFocus = [],
  accent,
  nowMs,
  onToggle,
  onSnooze,
  onEdit,
}: Props) {
  const prefersReduced = useReducedMotion() ?? false;
  const isAnyString = useCallback((v: string | null): v is string => v !== null && v.length > 0, []);
  const [selectedTab, setSelectedTab] = useSessionState<string>(
    `zento_today_tab_${profile}`,
    ALL_TAB,
    isAnyString,
  );
  const [completedOpen, setCompletedOpen] = useSessionBool('zento_completed_open', false);
  const [snoozePickerId, setSnoozePickerId] = useState<string | null>(null);

  const dailyPending = useMemo(() => pending.filter(isStandaloneDailyTask), [pending]);
  const dailyCompleted = useMemo(() => completed.filter(isStandaloneDailyTask), [completed]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of dailyPending) {
      const cat = item.category.trim() || (profile === 'work' ? 'Sprint' : 'Life');
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({ key: label, label, count }));
  }, [dailyPending, profile]);

  const activeTab =
    selectedTab === ALL_TAB || categories.some((c) => c.key === selectedTab) ? selectedTab : ALL_TAB;

  const visiblePending = useMemo(
    () =>
      activeTab === ALL_TAB
        ? dailyPending
        : dailyPending.filter((t) => (t.category.trim() || (profile === 'work' ? 'Sprint' : 'Life')) === activeTab),
    [dailyPending, activeTab, profile],
  );

  const focusItems = visiblePending.slice(0, 3);
  const restItems = visiblePending.slice(3);
  const toggleSnoozePicker = (id: string) => setSnoozePickerId((prev) => (prev === id ? null : id));
  const closeSnoozePicker = () => setSnoozePickerId(null);

  function renderRow(item: TodoItem, rankIdx: number | null, recessed = false) {
    return (
      <SwipeTaskRow
        key={item.id}
        item={item}
        rankIdx={rankIdx}
        nowMs={nowMs}
        prefersReduced={prefersReduced}
        snoozeExpanded={snoozePickerId === item.id}
        variant="ledger"
        recessed={recessed}
        showCategory={activeTab === ALL_TAB}
        onToggle={onToggle}
        onToggleSnoozePicker={toggleSnoozePicker}
        onCloseSnoozePicker={closeSnoozePicker}
        onSnooze={onSnooze}
        onEdit={onEdit}
      />
    );
  }

  const tabs = [{ key: ALL_TAB, label: 'All Active', count: dailyPending.length }, ...categories];
  const latestDone = dailyCompleted[0];

  return (
    <div className="space-y-4">
      <section className="relative isolate" aria-label="Today task folder">
      {/* Overlapping Folder Tabs */}
      <div className="relative z-20 -mb-px">
        <div
          role="tablist"
          aria-label="Category folders"
          className="no-scrollbar flex items-end gap-1 overflow-x-auto px-1 pr-8"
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-30 w-8 bg-gradient-to-l from-[var(--surface-bg)] to-transparent"
        />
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
                  {focusItems.map((item, idx) => renderRow(item, idx))}
                </div>
              </div>
            )}

            {restItems.length > 0 && (
              <div className="border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-current/[0.015] px-4 py-1.5">
                  <span className="text-[10px] font-semibold tracking-[0.1em] uppercase opacity-65">
                    Later in Queue
                  </span>
                  <span className="tabular-nums text-[10px] opacity-65">{restItems.length}</span>
                </div>
                <div className="divide-y divide-[var(--border-hairline)]">
                  {restItems.map((item) => renderRow(item, null))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Peeking Vertical-Open Completed Folder Card */}
      {dailyCompleted.length > 0 && (
        <div className="zento-folder-recessed relative z-0 mx-2 -mt-2 overflow-hidden rounded-b-2xl pt-2">
          <button
            type="button"
            onClick={() => setCompletedOpen((prev) => !prev)}
            aria-expanded={completedOpen}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2 text-left transition hover:bg-current/[0.03] motion-reduce:transition-none"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full opacity-65" style={{ backgroundColor: accent }} />
              <span className="tabular-nums shrink-0 text-xs font-semibold opacity-80">
                Completed · {dailyCompleted.length}
              </span>
              {!completedOpen && latestDone && (
                <span className="truncate text-xs opacity-65">{latestDone.title}</span>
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
                  {dailyCompleted.map((item) => renderRow(item, null, true))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      </section>

      <GoalFocusSection
        entries={goalFocus}
        nowMs={nowMs}
        prefersReduced={prefersReduced}
        snoozePickerId={snoozePickerId}
        onToggleSnoozePicker={toggleSnoozePicker}
        onCloseSnoozePicker={closeSnoozePicker}
        onToggle={onToggle}
        onSnooze={onSnooze}
        onEdit={onEdit}
      />
    </div>
  );
}
