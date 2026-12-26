// apps/web/src/native/useWidgetSync.ts
import { useEffect, useRef, useState } from 'react';
import { isTaskOverdue } from '../db/prioritySort';
import { buildWidgetTaskList } from '../db/learningPlan';
import { countCompletedToday } from '../db/streakLogic';
import { db, shiftGoalPlanDates, snoozeTodoItem, toggleTodoCompleted } from '../db/zentoDb';
import { evaluateMascotState } from '../mascot/mascotEngine';
import type { MascotMood, ProfileId, TodoItem } from '../types/todo';
import {
  drainPendingWidgetActions,
  isNativeAndroid,
  pushWidgetSnapshot,
  readWidgetProfile,
  setAppIconMood,
  type PendingWidgetAction,
  type ProfileSnapshot,
  type WidgetSnapshot,
} from './widgetBridge';

const MAX_WIDGET_TASKS = 25;

function buildProfile(
  profile: ProfileId,
  todos: TodoItem[],
  streakCount: number,
  lastInteractionAt?: string,
): ProfileSnapshot {
  const profileItems = todos.filter((t) => t.profile === profile && t.is_deleted === 0);
  const now = Date.now();
  const widgetTasks = buildWidgetTaskList(profileItems, now);
  const completedToday = countCompletedToday(profileItems, new Date(now));
  const mascot = evaluateMascotState({ profile, items: todos, lastInteractionAt, nowMs: now });
  return {
    active: widgetTasks.length,
    completedToday,
    snoozed: widgetTasks.filter((t) => t.snoozeCount > 0).length,
    overdue: widgetTasks.filter((t) => isTaskOverdue({ ...t, completed: false }, now)).length,
    streak: streakCount,
    tasks: widgetTasks.slice(0, MAX_WIDGET_TASKS),
    mood: mascot.mood,
    headline: mascot.headline,
  };
}

async function applyPendingActions(actions: PendingWidgetAction[]): Promise<void> {
  for (const action of actions) {
    if (!action.taskId) continue;
    const existing = await db.todos.get(action.taskId);
    if (!existing || existing.is_deleted !== 0 || existing.completed) continue;

    if (action.type === 'complete') {
      await toggleTodoCompleted(action.taskId);
    } else if (action.type === 'snooze') {
      const nextDue =
        action.nextDueAt ?? new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      if (existing.goalId && !existing.completed) {
        await shiftGoalPlanDates(action.taskId, nextDue, { incrementSnooze: true });
      } else {
        await snoozeTodoItem(action.taskId, nextDue);
      }
    }
  }
}

/**
 * Drains offline widget actions into Dexie, adopts profile toggles from the Android widget,
 * pushes fresh task/mood snapshots back to SharedPreferences, and defers launcher icon changes
 * until the app moves to background so OriginOS never kills the active foreground session.
 */
export function useWidgetSync(
  todos: TodoItem[],
  loaded: boolean,
  lastInteractionAt: string | undefined,
  streakCount: number,
  profile: ProfileId,
  onAdoptProfile: (p: ProfileId) => void,
  dynamicAppIcon: boolean,
): void {
  const [widgetAdopted, setWidgetAdopted] = useState<boolean>(() => !isNativeAndroid());
  const pendingIconRef = useRef<{ mood: MascotMood; profile: ProfileId } | null>(null);
  const lastAppliedIconKeyRef = useRef<string | null>(null);
  const wasDynamicRef = useRef(dynamicAppIcon);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    let cancelled = false;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        const queued = pendingIconRef.current;
        const queuedKey = queued ? `${queued.profile}:${queued.mood}` : null;
        if (queued && queuedKey && queuedKey !== lastAppliedIconKeyRef.current) {
          pendingIconRef.current = null;
          lastAppliedIconKeyRef.current = queuedKey;
          void setAppIconMood(queued.mood, queued.profile);
        }
        return;
      }

      const syncFromWidget = async () => {
        if (document.visibilityState !== 'visible') return;
        const fromWidget = await readWidgetProfile();
        const pending = await drainPendingWidgetActions();
        if (pending.length > 0) {
          await applyPendingActions(pending);
        }
        if (cancelled) return;
        if (fromWidget) onAdoptProfile(fromWidget);
        setWidgetAdopted(true);
      };

      void syncFromWidget();
    };

    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [onAdoptProfile]);

  useEffect(() => {
    if (!isNativeAndroid() || !loaded || !widgetAdopted) return;
    const personalSnap = buildProfile('personal', todos, streakCount, lastInteractionAt);
    const workSnap = buildProfile('work', todos, streakCount, lastInteractionAt);
    const snapshot: WidgetSnapshot = {
      profile,
      updatedAt: new Date().toISOString(),
      lastInteractionAt,
      profiles: {
        personal: personalSnap,
        work: workSnap,
      },
    };
    void pushWidgetSnapshot(snapshot);

    if (dynamicAppIcon) {
      const activeMood = profile === 'work' ? workSnap.mood : personalSnap.mood;
      pendingIconRef.current = { mood: activeMood, profile };
      wasDynamicRef.current = true;
    } else if (wasDynamicRef.current) {
      pendingIconRef.current = { mood: 'happy', profile: 'personal' };
      wasDynamicRef.current = false;
    }
  }, [todos, loaded, widgetAdopted, lastInteractionAt, streakCount, profile, dynamicAppIcon]);
}
