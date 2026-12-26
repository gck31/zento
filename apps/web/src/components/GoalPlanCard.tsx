// apps/web/src/components/GoalPlanCard.tsx
import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  FileUp,
  Minus,
  Plus,
} from 'lucide-react';
import { computeGoalProgress, sortPlanSteps } from '../db/learningPlan';
import type { TodoItem } from '../types/todo';

interface Props {
  goal: TodoItem;
  planSteps: TodoItem[];
  accent: string;
  onEdit: (item: TodoItem) => void;
  onToggleStep: (id: string) => void;
  onStepProgress: (goal: TodoItem, delta: number) => void;
  onOpenPlanUpload: (goal: TodoItem) => void;
}

export function GoalPlanCard({
  goal,
  planSteps,
  accent,
  onEdit,
  onToggleStep,
  onStepProgress,
  onOpenPlanUpload,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const sorted = sortPlanSteps(planSteps);
  const hasPlan = sorted.length > 0;
  const computedPct = hasPlan ? (computeGoalProgress(sorted) ?? 0) : undefined;
  const pct =
    computedPct !== undefined
      ? computedPct
      : Math.max(0, Math.min(100, Math.round(goal.progress ?? (goal.completed ? 100 : 0))));
  const doneCount = sorted.filter((s) => s.completed).length;

  return (
    <div className="zento-card space-y-2.5 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(goal)}
          className="min-h-[44px] min-w-0 flex-1 text-left"
        >
          <div className="flex items-center gap-1.5">
            {pct >= 100 && (
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--profile-accent-text)' }}
              />
            )}
            <span className="truncate text-sm font-semibold">{goal.title}</span>
          </div>
          {goal.notes && (
            <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed opacity-75">{goal.notes}</p>
          )}
          <div className="tabular-nums mt-1 flex flex-wrap items-center gap-1.5 text-[11px] opacity-70">
            <span>{goal.category}</span>
            {hasPlan && (
              <span className="rounded bg-current/10 px-1.5 py-px font-medium">
                {doneCount}/{sorted.length} steps
              </span>
            )}
          </div>
        </button>
        <span
          className="tabular-nums shrink-0 rounded-full border border-current/15 px-2.5 py-1 text-xs font-bold"
          style={{ color: 'var(--profile-accent-text)' }}
        >
          {pct}%
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-current/10">
        <div
          className="h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${pct}%`, backgroundColor: accent }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenPlanUpload(goal)}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold"
        >
          <FileUp className="h-3.5 w-3.5" />
          <span>{hasPlan ? 'Update Plan' : 'Import Plan'}</span>
        </button>

        {hasPlan ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="tabular-nums flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-semibold text-white"
            style={{ backgroundColor: accent }}
          >
            <span>{expanded ? 'Hide Steps' : `View Steps (${sorted.length})`}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStepProgress(goal, -10)}
              disabled={pct <= 0}
              aria-label={`Decrease progress for ${goal.title} by 10%`}
              className="tabular-nums flex min-h-[40px] min-w-[44px] items-center justify-center gap-1 rounded-xl border border-current/15 px-3 text-xs font-semibold disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" /> 10%
            </button>
            <button
              type="button"
              onClick={() => onStepProgress(goal, 10)}
              disabled={pct >= 100}
              aria-label={`Increase progress for ${goal.title} by 10%`}
              className="tabular-nums flex min-h-[40px] min-w-[44px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: accent }}
            >
              <Plus className="h-3.5 w-3.5" /> 10%
            </button>
          </div>
        )}
      </div>

      {hasPlan && expanded && (
        <ul className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)]">
          {sorted.map((step, idx) => {
            const dueLabel = step.dueAt
              ? new Date(step.dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              : null;
            return (
              <li key={step.id} className="flex items-center gap-1 px-1 py-1">
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-label={step.completed ? `Mark ${step.title} active` : `Complete ${step.title}`}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl hover:bg-current/5"
                >
                  {step.completed ? (
                    <CheckCircle2 className="h-4.5 w-4.5" style={{ color: 'var(--profile-accent-text)' }} />
                  ) : (
                    <Circle className="h-4.5 w-4.5 opacity-65" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(step)}
                  className="min-h-[44px] min-w-0 flex-1 py-1 pr-2 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="tabular-nums shrink-0 text-[10px] font-bold opacity-65">
                      Step {idx + 1}/{sorted.length}
                    </span>
                    <span className={`truncate text-xs font-medium ${step.completed ? 'line-through opacity-65' : ''}`}>
                      {step.title}
                    </span>
                  </div>
                  <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] opacity-70">
                    {dueLabel && <span>Due {dueLabel}</span>}
                    {step.planUpdated && !step.completed && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-px font-semibold text-amber-700 dark:text-amber-300">
                        Updated
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
