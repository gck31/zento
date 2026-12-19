// apps/web/src/mascot/mascotPools.ts
import type { MascotMood, ProfileId } from '../types/todo.ts';

export interface MascotContext {
  streakCount?: number;
  recentSnooze?: boolean;
  now?: Date;
}

export interface MascotVariantEntry {
  slug: string;
  weight: number;
  animated?: boolean;
  staticFallback?: string;
}

export interface SelectedMascotAsset {
  slug: string;
  src: string;
  animated: boolean;
}

function buildPool(profile: ProfileId, mood: MascotMood): MascotVariantEntry[] {
  const isWork = profile === 'work';
  switch (mood) {
    case 'idle':
      return [
        { slug: 'idle', weight: 3 },
        { slug: isWork ? 'coffee-break' : 'tea-break', weight: 2 },
        { slug: isWork ? 'researching' : 'reading', weight: 2 },
        { slug: 'flow-state', weight: 2 },
      ];
    case 'supportive':
      return [
        { slug: 'supportive', weight: 3 },
        { slug: 'start-small', weight: 2 },
        { slug: 'on-your-side', weight: 2 },
        { slug: 'monday-slump', weight: 1 },
      ];
    case 'observative':
      return [
        { slug: 'observative', weight: 3 },
        { slug: 'detective', weight: 2 },
        { slug: 'watching-you', weight: 2 },
        { slug: 'laser-focus', weight: 2 },
        { slug: 'clock-watcher', weight: 1 },
      ];
    case 'happy':
      return [
        { slug: 'happy', weight: 3 },
        { slug: 'high-five', weight: 2 },
        { slug: 'snack-attack', weight: 2 },
        { slug: 'relieved', weight: 1 },
      ];
    case 'celebratory':
      return [
        { slug: 'celebratory-anim', weight: 3, animated: true, staticFallback: 'celebratory' },
        { slug: 'celebratory', weight: 2 },
        { slug: 'standing-ovation', weight: 2 },
        { slug: 'streak-guardian', weight: 1 },
        { slug: 'vip-winner', weight: 2 },
      ];
    case 'sad':
      return [
        { slug: 'sad', weight: 3 },
        { slug: 'monday-slump', weight: 2 },
        { slug: 'clock-watcher', weight: 2 },
      ];
    case 'scolding':
      return [
        { slug: 'scolding', weight: 3 },
        { slug: 'side-eye', weight: 2 },
        { slug: 'procrastinator', weight: 2 },
        { slug: 'snooze-master', weight: 1 },
      ];
    case 'angry':
      return [
        { slug: 'angry-anim', weight: 3, animated: true, staticFallback: 'angry' },
        { slug: 'angry', weight: 2 },
        { slug: 'side-eye', weight: 1 },
        { slug: 'clock-watcher', weight: 1 },
      ];
    case 'devastated':
      return [
        { slug: 'devastated', weight: 3 },
        { slug: 'sad', weight: 1 },
      ];
  }
}

export function getMascotPool(
  profile: ProfileId,
  mood: MascotMood,
  ctx: MascotContext = {},
): MascotVariantEntry[] {
  const pool = buildPool(profile, mood).map((entry) => ({ ...entry }));
  const now = ctx.now ?? new Date();
  const isMondayMorning = now.getDay() === 1 && now.getHours() >= 5 && now.getHours() < 12;
  const isLateEvening = now.getHours() >= 19 || now.getHours() < 4;

  const boost = (slug: string, delta: number) => {
    const target = pool.find((e) => e.slug === slug);
    if (target) target.weight += delta;
  };

  if (mood === 'supportive' && isMondayMorning) boost('monday-slump', 6);
  if (mood === 'happy' && isLateEvening) boost('relieved', 6);
  if (mood === 'celebratory' && (ctx.streakCount ?? 0) >= 3) boost('streak-guardian', 7);
  if (mood === 'scolding' && ctx.recentSnooze) boost('snooze-master', 7);

  return pool;
}

export function resolveMascotAssetPath(profile: ProfileId, slug: string): string {
  const prefix = profile === 'work' ? 'zen-work' : 'zen';
  return `/mascot/${prefix}-${slug}.webp`;
}

/** Lists every unique asset path referenced across both profiles and all 9 moods. */
export function listAllReferencedMascotAssets(): string[] {
  const moods: MascotMood[] = [
    'idle', 'supportive', 'observative', 'happy', 'celebratory',
    'sad', 'scolding', 'angry', 'devastated',
  ];
  const seen = new Set<string>();
  for (const profile of ['personal', 'work'] as const) {
    for (const mood of moods) {
      for (const entry of buildPool(profile, mood)) {
        seen.add(resolveMascotAssetPath(profile, entry.slug));
        if (entry.staticFallback) {
          seen.add(resolveMascotAssetPath(profile, entry.staticFallback));
        }
      }
    }
  }
  return [...seen].sort();
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Selects a weighted mascot variant deterministically from a seed while guaranteeing
 * no back-to-back repeats when the pool has >= 2 distinct variants.
 */
export function pickMascotAsset(params: {
  profile: ProfileId;
  mood: MascotMood;
  seed: number | string;
  previousSlug?: string;
  reducedMotion?: boolean;
  context?: MascotContext;
}): SelectedMascotAsset {
  const { profile, mood, seed, previousSlug, reducedMotion = false, context } = params;
  const rawPool = getMascotPool(profile, mood, context).map((entry) => {
    if (reducedMotion && entry.animated && entry.staticFallback) {
      return { slug: entry.staticFallback, weight: entry.weight, animated: false };
    }
    return entry;
  });

  // Deduplicate slugs (e.g. celebratory-anim + celebratory collapse when reducedMotion is on)
  const merged = new Map<string, MascotVariantEntry>();
  for (const entry of rawPool) {
    const existing = merged.get(entry.slug);
    if (existing) existing.weight += entry.weight;
    else merged.set(entry.slug, { ...entry });
  }
  const uniquePool = [...merged.values()];

  const candidates =
    uniquePool.length > 1 && previousSlug
      ? uniquePool.filter((e) => e.slug !== previousSlug)
      : uniquePool;

  const totalWeight = candidates.reduce((sum, e) => sum + e.weight, 0);
  const rawNum = typeof seed === 'number' ? Math.abs(Math.floor(seed)) : hashSeed(seed);
  let target = totalWeight > 0 ? rawNum % totalWeight : 0;

  let chosen = candidates[0];
  for (const entry of candidates) {
    target -= entry.weight;
    if (target < 0) {
      chosen = entry;
      break;
    }
  }

  return {
    slug: chosen.slug,
    src: resolveMascotAssetPath(profile, chosen.slug),
    animated: Boolean(chosen.animated),
  };
}

/** Highest-weight slug for contextual trigger verification and initial display. */
export function pickContextualMascotAsset(params: {
  profile: ProfileId;
  mood: MascotMood;
  reducedMotion?: boolean;
  context?: MascotContext;
  previousSlug?: string;
}): SelectedMascotAsset {
  const { profile, mood, reducedMotion = false, context, previousSlug } = params;
  const pool = getMascotPool(profile, mood, context)
    .map((entry) =>
      reducedMotion && entry.animated && entry.staticFallback
        ? { slug: entry.staticFallback, weight: entry.weight, animated: false }
        : entry,
    )
    .sort((a, b) => b.weight - a.weight);

  const chosen =
    pool.length > 1 && previousSlug
      ? pool.find((e) => e.slug !== previousSlug) ?? pool[0]
      : pool[0];

  return {
    slug: chosen.slug,
    src: resolveMascotAssetPath(profile, chosen.slug),
    animated: Boolean(chosen.animated),
  };
}
