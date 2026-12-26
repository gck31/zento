// apps/web/src/db/learningPlan.ts
import { partitionAndSortTasks, startOfLocalDayMs } from './prioritySort.ts';
import {
  AI_PLAN_PROMPT_TEMPLATE,
  computePlanContentHash,
  parseLearningPlan,
  slugifyStepKey,
  type ParsedPlanStep,
} from './learningPlanParser.ts';
import type { DueWindow, TodoItem } from '../types/todo.ts';

export {
  AI_PLAN_PROMPT_TEMPLATE,
  computePlanContentHash,
  parseLearningPlan,
  slugifyStepKey,
  type ParsedPlanStep,
};

const DAY_MS = 24 * 3600 * 1000;

export interface PlanDiffEntry {
  existing: TodoItem;
  incoming: ParsedPlanStep;
}

export interface PlanDiffResult {
  unchanged: PlanDiffEntry[];
  modified: PlanDiffEntry[];
  added: ParsedPlanStep[];
  removed: TodoItem[];
  counts: {
    added: number;
    modified: number;
    unchanged: number;
    removed: number;
  };
}

export interface RippleDatePatch {
  id: string;
  oldDueAt: string;
  newDueAt: string;
}

export interface ActiveGoalStep {
  step: TodoItem;
  goal: TodoItem;
  goalTitle: string;
  stepIndex: number;
  totalSteps: number;
  completedSteps: number;
}

export interface WidgetProjectedTask {
  id: string;
  title: string;
  dueAt?: string;
  dueWindow?: DueWindow;
  snoozeCount: number;
  goalTitle?: string;
  stepLabel?: string;
}

export function diffLearningPlan(
  existingSteps: TodoItem[],
  incomingSteps: ParsedPlanStep[],
): PlanDiffResult {
  const activeExisting = existingSteps.filter((t) => t.is_deleted === 0);
  const existingByKey = new Map<string, TodoItem>();
  for (const step of activeExisting) {
    existingByKey.set(step.planStepKey || slugifyStepKey(step.title), step);
  }

  const unchanged: PlanDiffEntry[] = [];
  const modified: PlanDiffEntry[] = [];
  const added: ParsedPlanStep[] = [];
  const seenKeys = new Set<string>();

  for (const incoming of incomingSteps) {
    seenKeys.add(incoming.planStepKey);
    const existing = existingByKey.get(incoming.planStepKey);
    if (!existing) {
      added.push(incoming);
      continue;
    }
    const prevHash = existing.planContentHash || computePlanContentHash(existing.title, existing.notes);
    if (prevHash === incoming.planContentHash) {
      unchanged.push({ existing, incoming });
    } else {
      modified.push({ existing, incoming });
    }
  }

  const removed = activeExisting.filter(
    (step) => !seenKeys.has(step.planStepKey || slugifyStepKey(step.title)),
  );

  return {
    unchanged,
    modified,
    added,
    removed,
    counts: {
      added: added.length,
      modified: modified.length,
      unchanged: unchanged.length,
      removed: removed.length,
    },
  };
}

export function computeCalendarDayDelta(oldDueAt: string, newDueAt: string): number {
  const oldMs = new Date(oldDueAt).getTime();
  const newMs = new Date(newDueAt).getTime();
  if (Number.isNaN(oldMs) || Number.isNaN(newMs)) return 0;
  return Math.round((startOfLocalDayMs(newMs) - startOfLocalDayMs(oldMs)) / DAY_MS);
}

function shiftIsoByDays(iso: string, deltaDays: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString();
}

export function computeRippleShift(
  planSteps: TodoItem[],
  targetStepId: string,
  oldDueAt: string | undefined,
  newDueAt: string | undefined,
): RippleDatePatch[] {
  if (!oldDueAt || !newDueAt) return [];
  const deltaDays = computeCalendarDayDelta(oldDueAt, newDueAt);
  if (deltaDays === 0) return [];

  const target = planSteps.find((s) => s.id === targetStepId && s.is_deleted === 0);
  if (!target || !target.goalId || target.completed || target.planOrder === undefined) return [];

  const targetOrder = target.planOrder;
  return planSteps
    .filter(
      (s) =>
        s.is_deleted === 0 &&
        s.id !== targetStepId &&
        s.goalId === target.goalId &&
        !s.completed &&
        s.planOrder !== undefined &&
        s.planOrder > targetOrder &&
        typeof s.dueAt === 'string' &&
        !Number.isNaN(new Date(s.dueAt).getTime()),
    )
    .sort((a, b) => (a.planOrder ?? 0) - (b.planOrder ?? 0))
    .map((step) => ({
      id: step.id,
      oldDueAt: step.dueAt!,
      newDueAt: shiftIsoByDays(step.dueAt!, deltaDays),
    }));
}

export function sortPlanSteps(steps: TodoItem[]): TodoItem[] {
  return [...steps].sort((a, b) => {
    const orderDiff = (a.planOrder ?? Number.MAX_SAFE_INTEGER) - (b.planOrder ?? Number.MAX_SAFE_INTEGER);
    if (orderDiff !== 0) return orderDiff;
    const createdDiff = a.createdAt.localeCompare(b.createdAt);
    return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
  });
}

export function computeGoalProgress(planSteps: TodoItem[]): number | undefined {
  const active = planSteps.filter((s) => s.is_deleted === 0);
  if (active.length === 0) return undefined;
  return Math.round((active.filter((s) => s.completed).length / active.length) * 100);
}

export function isStandaloneDailyTask(item: Pick<TodoItem, 'bucket' | 'goalId'>): boolean {
  return item.bucket === 'today' && !item.goalId;
}

export function filterDailyTodoItems(items: TodoItem[]): TodoItem[] {
  return items.filter(isStandaloneDailyTask);
}

export function getNextActiveGoalSteps(allItems: TodoItem[]): ActiveGoalStep[] {
  const goals = new Map<string, TodoItem>();
  const stepsByGoal = new Map<string, TodoItem[]>();

  for (const item of allItems) {
    if (item.is_deleted === 0 && item.bucket === 'goal') goals.set(item.id, item);
  }
  for (const item of allItems) {
    if (item.is_deleted !== 0 || !item.goalId || !goals.has(item.goalId)) continue;
    const list = stepsByGoal.get(item.goalId) ?? [];
    list.push(item);
    stepsByGoal.set(item.goalId, list);
  }

  const projected: ActiveGoalStep[] = [];
  for (const [goalId, rawSteps] of stepsByGoal) {
    const goal = goals.get(goalId)!;
    const sorted = sortPlanSteps(rawSteps);
    const nextIdx = sorted.findIndex((s) => !s.completed);
    if (nextIdx === -1) continue;
    projected.push({
      step: sorted[nextIdx],
      goal,
      goalTitle: goal.title,
      stepIndex: nextIdx + 1,
      totalSteps: sorted.length,
      completedSteps: sorted.filter((s) => s.completed).length,
    });
  }

  projected.sort((a, b) => {
    const dueDiff = (a.step.dueAt ?? '9999').localeCompare(b.step.dueAt ?? '9999');
    return dueDiff !== 0 ? dueDiff : a.goal.createdAt.localeCompare(b.goal.createdAt);
  });
  return projected;
}

export function buildWidgetTaskList(
  profileItems: TodoItem[],
  nowMs: number = Date.now(),
): WidgetProjectedTask[] {
  const active = profileItems.filter((t) => t.is_deleted === 0);
  const { pending: dailyPending } = partitionAndSortTasks(filterDailyTodoItems(active), nowMs);
  const goalSteps = getNextActiveGoalSteps(active);

  const dailyTasks: WidgetProjectedTask[] = dailyPending.map((t) => ({
    id: t.id,
    title: t.title,
    dueAt: t.dueAt,
    dueWindow: t.dueAt ? (t.dueWindow ?? 'night') : undefined,
    snoozeCount: t.snoozeCount,
  }));

  const goalTasks: WidgetProjectedTask[] = goalSteps.map((entry) => ({
    id: entry.step.id,
    title: entry.step.title,
    dueAt: entry.step.dueAt,
    dueWindow: entry.step.dueAt ? (entry.step.dueWindow ?? 'night') : undefined,
    snoozeCount: entry.step.snoozeCount,
    goalTitle: entry.goalTitle,
    stepLabel: `Step ${entry.stepIndex}/${entry.totalSteps}`,
  }));

  return [...dailyTasks, ...goalTasks];
}
