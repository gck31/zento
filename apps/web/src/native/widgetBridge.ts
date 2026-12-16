// apps/web/src/native/widgetBridge.ts
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { ProfileId } from '../types/todo';

export interface ProfileSnapshot {
  active: number;
  snoozed: number;
  overdue: number;
  tasks: string[];
  mood: string;
  headline: string;
}

export interface WidgetSnapshot {
  profile: ProfileId;
  updatedAt: string;
  profiles: Record<ProfileId, ProfileSnapshot>;
}

interface WidgetBridgePlugin {
  setSnapshot(options: { snapshot: string; profile: ProfileId }): Promise<void>;
  getProfile(): Promise<{ profile: ProfileId }>;
  refresh(): Promise<void>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export const isNativeAndroid = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

/** No-ops on the web so Phase 1/2 behavior is unchanged in the browser. */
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
