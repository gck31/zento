// apps/web/src/native/widgetBridge.ts
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { DueWindow, MascotMood, ProfileId } from '../types/todo';

export interface WidgetTaskItem {
  id: string;
  title: string;
  dueAt?: string;
  dueWindow?: DueWindow;
  snoozeCount: number;
  goalTitle?: string;
  stepLabel?: string;
}

export interface ProfileSnapshot {
  active: number;
  completedToday: number;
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
  setAppIconMood(options: { mood: MascotMood; profile?: ProfileId }): Promise<{ alias: string; changed: boolean }>;
  exportBackupJson(options: { filename: string; json: string }): Promise<{ shared: boolean; filename: string }>;
  refresh(): Promise<void>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export const DYNAMIC_APP_ICON_KEY = 'zento_dynamic_app_icon';

export const isNativeAndroid = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export function readDynamicAppIconEnabled(): boolean {
  try {
    return localStorage.getItem(DYNAMIC_APP_ICON_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writeDynamicAppIconEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(DYNAMIC_APP_ICON_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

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

/** Switches the Android launcher activity-alias icon to match Panda's mood and profile. */
export async function setAppIconMood(
  mood: MascotMood,
  profile: ProfileId = 'personal',
): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await WidgetBridge.setAppIconMood({ mood, profile });
  } catch {
    // Never disrupt app flows if launcher refuses alias toggle.
  }
}

/** Shares a JSON backup file via native Android FileProvider ACTION_SEND chooser. */
export async function exportBackupJson(filename: string, json: string): Promise<void> {
  if (!isNativeAndroid()) return;
  await WidgetBridge.exportBackupJson({ filename, json });
}
