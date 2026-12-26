// apps/web/src/components/GoalFocusSection.tsx
import { Target } from 'lucide-react';
import type { ActiveGoalStep } from '../db/learningPlan';
import type { SnoozePreset } from '../db/recurrence';
import type { TodoItem } from '../types/todo';
import { SwipeTaskRow } from './SwipeTaskRow';

interface Props {
  entries: ActiveGoalStep[];
  nowMs: number;
  prefersReduced: boolean;
  snoozePickerId: string | null;
  onToggleSnoozePicker: (id: string) => void;
  onCloseSnoozePicker: () => void;
  onToggle: (id: string) => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

export function GoalFocusSection({
  entries,
  nowMs,
  prefersReduced,
  snoozePickerId,
  onToggleSnoozePicker,
  onCloseSnoozePicker,
  onToggle,
  onSnooze,
  onEdit,
}: Props) {
  if (entries.length === 0) return null;

  return (
    <section
      aria-label="Goal Focus"
      className="zento-folder-surface overflow-hidden rounded-2xl"
    >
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
          {entries.length} next
        </span>
      </div>
      <div className="divide-y divide-[var(--border-hairline)]">
        {entries.map((entry) => (
          <SwipeTaskRow
            key={entry.step.id}
            item={entry.step}
            rankIdx={null}
            nowMs={nowMs}
            prefersReduced={prefersReduced}
            snoozeExpanded={snoozePickerId === entry.step.id}
            variant="ledger"
            showCategory={false}
            metaBadge={`${entry.goalTitle} · Step ${entry.stepIndex}/${entry.totalSteps}`}
            onToggle={onToggle}
            onToggleSnoozePicker={onToggleSnoozePicker}
            onCloseSnoozePicker={onCloseSnoozePicker}
            onSnooze={onSnooze}
            onEdit={onEdit}
          />
        ))}
      </div>
    </section>
  );
}
