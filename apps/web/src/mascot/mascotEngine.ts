// apps/web/src/mascot/mascotEngine.ts
import { countCompletedToday } from '../db/streakLogic.ts';
import type { MascotMood, ProfileId, TodoItem } from '../types/todo';

export interface MascotState {
  mood: MascotMood;
  headline: string;
  subline: string;
  outfitLabel: string;
  accentHex: string;
  secondaryHex: string;
}

export function getProfileTheme(profile: ProfileId) {
  if (profile === 'work') {
    return {
      label: 'Work',
      primary: '#7C3AED', // Sophisticated Premium Purple
      secondary: '#090B10', // Cold Majestic Black
      outfitLabel: 'Velvet Blazer & Glasses',
    };
  }
  return {
    label: 'Personal',
    primary: '#2D6A4F', // Forest Calm Green
    secondary: '#38BDF8', // Sky Peaceful Blue
    outfitLabel: 'Bamboo Scarf & Sky Visor',
  };
}

export function evaluateMascotState(params: {
  profile: ProfileId;
  items: TodoItem[];
  lastInteractionAt?: string;
  justCompleted?: boolean;
  nowMs?: number;
}): MascotState {
  const { profile, items, lastInteractionAt, justCompleted } = params;
  const theme = getProfileTheme(profile);
  const active = items.filter((t) => !t.is_deleted && t.profile === profile);
  const open = active.filter((t) => !t.completed);
  const now = params.nowMs ?? Date.now();
  const nowDate = new Date(now);
  const completedToday = countCompletedToday(active, nowDate);

  const hasOverdue = open.some((t) => t.dueAt && new Date(t.dueAt).getTime() < now);
  const maxSnoozes = open.reduce((max, t) => Math.max(max, t.snoozeCount), 0);

  const idleHours = lastInteractionAt
    ? (now - new Date(lastInteractionAt).getTime()) / (1000 * 60 * 60)
    : 0;

  if (active.length > 0 && open.length === 0) {
    return {
      mood: 'celebratory',
      headline: 'Zero open items. Clean slate.',
      subline:
        profile === 'work'
          ? 'Shipped and locked in. Cold-black focus earned.'
          : 'Forest calm unlocked. Go touch some grass.',
      outfitLabel: theme.outfitLabel,
      accentHex: theme.primary,
      secondaryHex: theme.secondary,
    };
  }

  if (hasOverdue) {
    return {
      mood: 'angry',
      headline: 'A deadline slipped past us.',
      subline:
        profile === 'work'
          ? 'Purple aura activated—triage the overdue item before it snowballs.'
          : 'Even calm forests get a storm cloud when deadlines pass.',
      outfitLabel: theme.outfitLabel,
      accentHex: '#E11D48',
      secondaryHex: theme.secondary,
    };
  }

  if (maxSnoozes >= 3) {
    return {
      mood: 'scolding',
      headline: `Snoozed ${maxSnoozes}x? Be so serious.`,
      subline: 'Either do it now, break it down, or admit you are dropping it.',
      outfitLabel: theme.outfitLabel,
      accentHex: '#F59E0B',
      secondaryHex: theme.secondary,
    };
  }

  if (idleHours >= 6 && open.length > 0) {
    return {
      mood: 'sad',
      headline: `${Math.floor(idleHours)}h of radio silence...`,
      subline: `${open.length} ${theme.label.toLowerCase()} ${open.length === 1 ? 'task is' : 'tasks are'} waiting for you.`,
      outfitLabel: theme.outfitLabel,
      accentHex: profile === 'work' ? '#6366F1' : theme.secondary,
      secondaryHex: theme.secondary,
    };
  }

  if (justCompleted || (completedToday > 0 && open.length <= 2)) {
    return {
      mood: 'happy',
      headline: 'Momentum is looking real good.',
      subline:
        profile === 'work'
          ? 'Sharp pace—keep that executive rhythm going.'
          : 'Breezy sky energy—one smooth step at a time.',
      outfitLabel: theme.outfitLabel,
      accentHex: theme.primary,
      secondaryHex: theme.secondary,
    };
  }

  const idleHeadline =
    open.length > 0 && completedToday === 0
      ? `${open.length} ${theme.label.toLowerCase()} ${open.length === 1 ? 'task' : 'tasks'} waiting today.`
      : `${open.length} ${theme.label.toLowerCase()} items in orbit.`;

  return {
    mood: 'idle',
    headline: idleHeadline,
    subline: 'Steady pace, zero panic. Tap me anytime for a nudge.',
    outfitLabel: theme.outfitLabel,
    accentHex: theme.primary,
    secondaryHex: theme.secondary,
  };
}
