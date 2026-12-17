// apps/web/src/native/widgetBridge.ts
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { MascotMood, ProfileId } from '../types/todo';

export interface WidgetTaskItem {
  id: string;
  title: string;
  dueAt?: string;
  snoozeCount: number;
}

export interface ProfileSnapshot {
  active: number;
  snoozed: number;
  overdue: number;
  streak: number;
  tasks: WidgetTaskItem[];
  mood: MascotMood;
  headline: string;
}

export interface WidgetSnapshot {
  profile: ProfileId;
  updatedAt: string;
  lastInteractionAt?: string;
  profiles: Record<ProfileId, ProfileSnapshot>;
}

export interface PendingWidgetAction {
  type: 'complete' | 'snooze';
  taskId: string;
  timestamp: string;
  nextDueAt?: string;
}

interface WidgetBridgePlugin {
  setSnapshot(options: { snapshot: string; profile: ProfileId }): Promise<void>;
  getProfile(): Promise<{ profile: ProfileId }>;
  drainPendingActions(): Promise<{ actions: PendingWidgetAction[] }>;
  refresh(): Promise<void>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export const isNativeAndroid = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

/** No-ops on the web so browser behavior is unchanged. */
export async function pushWidgetSnapshot(snapshot: WidgetSnapshot): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await WidgetBridge.setSnapshot({ snapshot: JSON.stringify(snapshot), profile: snapshot.profile });
  } catch {
    // Widget is a nicety; never break the app.
  }
}

export async function readWidgetProfile(): Promise<ProfileId | null> {
  if (!isNativeAndroid()) return null;
  try {
    const { profile } = await WidgetBridge.getProfile();
    return profile === 'work' ? 'work' : 'personal';
  } catch {
    return null;
  }
}

export async function drainPendingWidgetActions(): Promise<PendingWidgetAction[]> {
  if (!isNativeAndroid()) return [];
  try {
    const { actions } = await WidgetBridge.drainPendingActions();
    return Array.isArray(actions) ? actions : [];
  } catch {
    return [];
  }
}
