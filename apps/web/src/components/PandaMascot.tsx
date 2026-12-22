// apps/web/src/components/PandaMascot.tsx
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getProfileTheme, type MascotState } from '../mascot/mascotEngine';
import { pickContextualMascotAsset, pickMascotAsset } from '../mascot/mascotPools';
import type { MascotMood, ProfileId } from '../types/todo';

interface PandaMascotProps {
  state: MascotState;
  profile: ProfileId;
  streakCount?: number;
  recentSnooze?: boolean;
  onPoke?: () => void;
  size?: 'sm' | 'lg';
}

const MOOD_MOTION: Record<
  MascotMood,
  { animate: Record<string, number[]>; duration: number }
> = {
  celebratory: { animate: { y: [0, -6, 0], rotate: [0, -2, 2, 0] }, duration: 1.55 },
  happy: { animate: { y: [0, -4, 0] }, duration: 2.8 },
  idle: { animate: { y: [0, -2.8, 0] }, duration: 3.4 },
  supportive: { animate: { y: [0, -3.2, 0] }, duration: 3.1 },
  observative: { animate: { rotate: [0, -1.2, 1.2, 0] }, duration: 3.6 },
  sad: { animate: { y: [0, 2, 0] }, duration: 3.8 },
  scolding: { animate: { rotate: [0, -1.8, 1.8, 0] }, duration: 2.2 },
  angry: { animate: { x: [0, -2.2, 2.2, -1.2, 1.2, 0] }, duration: 0.65 },
  devastated: { animate: { y: [0, 2.5, 0], rotate: [0, -1.2, 1.2, 0] }, duration: 2.9 },
};

export function PandaMascot({
  state,
  profile,
  streakCount = 0,
  recentSnooze = false,
  onPoke,
  size = 'lg',
}: PandaMascotProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [pokeActive, setPokeActive] = useState(false);
  const timerRef = useRef<number | null>(null);
  const moodKey = `${profile}:${state.mood}:${recentSnooze ? 'snz' : 'std'}:${streakCount >= 3 ? 'stk' : 'n'}`;
  const [selection, setSelection] = useState<{ key: string; slug: string; seed: number }>(() => {
    const initial = pickContextualMascotAsset({
      profile,
      mood: state.mood,
      reducedMotion: prefersReduced,
      context: { streakCount, recentSnooze },
    });
    return { key: moodKey, slug: initial.slug, seed: 1 };
  });

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const dim = size === 'lg' ? 120 : 64;
  const theme = getProfileTheme(profile);
  const { mood } = state;

  // Derive active asset cleanly without setState-in-effect; fallback resets on mood/profile switch.
  const activeAsset =
    selection.key === moodKey
      ? pickMascotAsset({
          profile,
          mood,
          seed: selection.seed,
          reducedMotion: prefersReduced,
          context: { streakCount, recentSnooze },
        })
      : pickContextualMascotAsset({
          profile,
          mood,
          reducedMotion: prefersReduced,
          context: { streakCount, recentSnooze },
          previousSlug: selection.slug,
        });

  const resolvedAsset =
    selection.key === moodKey && selection.slug ? { ...activeAsset, slug: selection.slug, src: `/mascot/${profile === 'work' ? 'zen-work' : 'zen'}-${selection.slug}.webp` } : activeAsset;

  const auraPrimary = mood === 'angry' || mood === 'devastated' ? '#E11D48' : theme.primary;
  const auraSecondary =
    profile === 'work' ? '#090B10' : mood === 'angry' || mood === 'devastated' ? '#F59E0B' : theme.secondary;

  const handleTap = () => {
    navigator.vibrate?.(12);
    const nextSeed = selection.seed + 1 + Date.now();
    const next = pickMascotAsset({
      profile,
      mood,
      seed: nextSeed,
      previousSlug: resolvedAsset.slug,
      reducedMotion: prefersReduced,
      context: { streakCount, recentSnooze },
    });
    setSelection({ key: moodKey, slug: next.slug, seed: nextSeed });

    if (!prefersReduced) {
      setPokeActive(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setPokeActive(false), 420);
    }
    onPoke?.();
  };

  const motionSpec = MOOD_MOTION[mood];
  const displaySlug = prefersReduced
    ? resolvedAsset.slug.replace(/-anim$/, '')
    : resolvedAsset.slug;
  const imgSrc =
    displaySlug === resolvedAsset.slug
      ? resolvedAsset.src
      : `/mascot/${profile === 'work' ? 'zen-work' : 'zen'}-${displaySlug}.webp`;

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      aria-label={`Panda mascot mood: ${mood}, pose: ${displaySlug}. Tap to cycle pose.`}
      whileHover={prefersReduced ? undefined : { scale: 1.04 }}
      whileTap={
        prefersReduced
          ? undefined
          : {
              scaleX: 1.1,
              scaleY: 0.86,
              y: 3,
              transition: { type: 'spring', stiffness: 540, damping: 16 },
            }
      }
      className="relative inline-flex shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2"
      style={{ width: dim, height: dim, minWidth: 44, minHeight: 44 }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full opacity-55"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${auraPrimary}38 0%, ${auraSecondary}14 60%, transparent 78%)`,
        }}
      />

      <motion.div
        className="relative flex h-full w-full items-center justify-center"
        animate={
          prefersReduced
            ? undefined
            : pokeActive
              ? { scale: [1, 1.08, 1], rotate: [0, -4, 3, 0] }
              : resolvedAsset.animated
                ? undefined
                : motionSpec.animate
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : pokeActive
              ? { duration: 0.36, ease: 'easeOut' }
              : { repeat: Infinity, duration: motionSpec.duration, ease: 'easeInOut' }
        }
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={`${profile}-${displaySlug}-${prefersReduced ? 's' : 'm'}`}
            src={imgSrc}
            alt={`Zen the Panda (${profile} ${mood} - ${displaySlug})`}
            width={dim}
            height={dim}
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-contain"
            initial={prefersReduced ? false : { opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.92 }}
            transition={{ duration: prefersReduced ? 0 : 0.18, ease: 'easeOut' }}
          />
        </AnimatePresence>
      </motion.div>
    </motion.button>
  );
}
