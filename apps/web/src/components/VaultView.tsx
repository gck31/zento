// apps/web/src/components/VaultView.tsx
import { ArrowUpRight, Lightbulb, Target } from 'lucide-react';
import type { ProfileId, TodoItem } from '../types/todo';
import { GoalPlanCard } from './GoalPlanCard';

export type VaultTab = 'ideas' | 'goals';

interface Props {
  profile: ProfileId;
  items: TodoItem[];
  subTab: VaultTab;
  onSubTab: (t: VaultTab) => void;
  accent: string;
  onPromoteToToday: (item: TodoItem) => void;
  onStepProgress: (item: TodoItem, delta: number) => void;
  onToggleStep: (id: string) => void;
  onOpenPlanUpload: (goal: TodoItem) => void;
  onEdit: (item: TodoItem) => void;
}

export function VaultView({
  profile,
  items,
  subTab,
  onSubTab,
  accent,
  onPromoteToToday,
  onStepProgress,
  onToggleStep,
  onOpenPlanUpload,
  onEdit,
}: Props) {
  const ideas = items.filter((t) => t.bucket === 'inbox' && !t.completed);
  const goals = items.filter((t) => t.bucket === 'goal');
  const stepsByGoal = new Map<string, TodoItem[]>();
  for (const item of items) {
    if (item.is_deleted !== 0 || !item.goalId) continue;
    const list = stepsByGoal.get(item.goalId) ?? [];
    list.push(item);
    stepsByGoal.set(item.goalId, list);
  }

  const segCls = (active: boolean) =>
    `flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'opacity-75 hover:opacity-100'
    }`;

  return (
    <section className="space-y-3">
      <div className="zento-card flex gap-1.5 p-1.5">
        <button
          type="button"
          onClick={() => onSubTab('ideas')}
          aria-pressed={subTab === 'ideas'}
          className={segCls(subTab === 'ideas')}
          style={subTab === 'ideas' ? { backgroundColor: accent } : undefined}
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>Ideas</span>
          <span className="tabular-nums opacity-85">({ideas.length})</span>
        </button>
        <button
          type="button"
          onClick={() => onSubTab('goals')}
          aria-pressed={subTab === 'goals'}
          className={segCls(subTab === 'goals')}
          style={subTab === 'goals' ? { backgroundColor: accent } : undefined}
        >
          <Target className="h-3.5 w-3.5" />
          <span>Goals</span>
          <span className="tabular-nums opacity-85">({goals.length})</span>
        </button>
      </div>

      {subTab === 'ideas' ? (
        ideas.length === 0 ? (
          <div className="zento-card p-6 text-center text-sm opacity-75">
            No {profile} ideas or scratchpad notes yet. Capture one above and promote it to Today anytime.
          </div>
        ) : (
          <div className="space-y-2">
            {ideas.map((item) => (
              <div key={item.id} className="zento-card flex items-start justify-between gap-2 p-3">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="min-h-[44px] min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-sm font-medium">{item.title}</div>
                  {item.notes && (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed opacity-75">{item.notes}</p>
                  )}
                  <div className="mt-1 text-[11px] opacity-65">{item.category}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onPromoteToToday(item)}
                  className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white"
                  style={{ backgroundColor: accent }}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Promote
                </button>
              </div>
            ))}
          </div>
        )
      ) : goals.length === 0 ? (
        <div className="zento-card p-6 text-center text-sm opacity-75">
          No {profile} goals yet. Add a long-term milestone above and track its progress here.
        </div>
      ) : (
        <div className="space-y-2.5">
          {goals.map((goal) => (
            <GoalPlanCard
              key={goal.id}
              goal={goal}
              planSteps={stepsByGoal.get(goal.id) ?? []}
              accent={accent}
              onEdit={onEdit}
              onToggleStep={onToggleStep}
              onStepProgress={onStepProgress}
              onOpenPlanUpload={onOpenPlanUpload}
            />
          ))}
        </div>
      )}
    </section>
  );
}
