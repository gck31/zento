// apps/web/src/native/useWidgetSync.ts
import { useEffect } from 'react';
import { evaluateMascotState } from '../mascot/mascotEngine';
import type { ProfileId, TodoItem } from '../types/todo';
import {
  isNativeAndroid,
  pushWidgetSnapshot,
  readWidgetProfile,
  type ProfileSnapshot,
  type WidgetSnapshot,
} from './widgetBridge';

function buildProfile(profile: ProfileId, todos: TodoItem[], lastInteractionAt?: string): ProfileSnapshot {
  const open = todos.filter((t) => t.profile === profile && !t.completed && t.is_deleted === 0);
  const now = Date.now();
  const mascot = evaluateMascotState({ profile, items: todos, lastInteractionAt });
  return {
    active: open.length,
    snoozed: open.filter((t) => t.snoozeCount > 0).length,
    overdue: open.filter((t) => t.dueAt && new Date(t.dueAt).getTime() < now).length,
    tasks: open.slice(0, 3).map((t) => t.title),
    mood: mascot.mood,
    headline: mascot.headline,
  };
}

/** Pushes task/mood snapshots to the Android widget and adopts a profile toggled on the widget. */
export function useWidgetSync(
  todos: TodoItem[],
  lastInteractionAt: string | undefined,
  profile: ProfileId,
  setProfile: (p: ProfileId) => void,
): void {
  useEffect(() => {
    if (!isNativeAndroid()) return;
    const snapshot: WidgetSnapshot = {
      profile,
      updatedAt: new Date().toISOString(),
      profiles: {
        personal: buildProfile('personal', todos, lastInteractionAt),
        work: buildProfile('work', todos, lastInteractionAt),
      },
    };
    void pushWidgetSnapshot(snapshot);
  }, [todos, lastInteractionAt, profile]);

  useEffect(() => {
    if (!isNativeAndroid()) return;
    const adopt = async () => {
      if (document.visibilityState !== 'visible') return;
      const fromWidget = await readWidgetProfile();
      if (fromWidget) setProfile(fromWidget);
    };
    void adopt();
    document.addEventListener('visibilitychange', adopt);
    return () => document.removeEventListener('visibilitychange', adopt);
  }, [setProfile]);
}
