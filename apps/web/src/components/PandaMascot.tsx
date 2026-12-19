// apps/web/src/components/PandaMascot.tsx
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getProfileTheme, type MascotState } from '../mascot/mascotEngine';
import type { MascotMood, ProfileId } from '../types/todo';

interface PandaMascotProps {
  state: MascotState;
  profile: ProfileId;
  onPoke?: () => void;
  size?: 'sm' | 'lg';
}

const MOOD_MOTION: Record<
  MascotMood,
  { animate: Record<string, number[]>; duration: number }
> = {
  celebratory: { animate: { y: [0, -7, 0], rotate: [0, -2.5, 2.5, 0] }, duration: 1.45 },
  happy: { animate: { y: [0, -4, 0] }, duration: 2.8 },
  idle: { animate: { y: [0, -3.2, 0] }, duration: 3.4 },
  supportive: { animate: { y: [0, -3.5, 0] }, duration: 3.1 },
  observative: { animate: { rotate: [0, -1.2, 1.2, 0] }, duration: 3.6 },
  sad: { animate: { y: [0, 2, 0] }, duration: 3.8 },
  scolding: { animate: { rotate: [0, -1.8, 1.8, 0] }, duration: 2.2 },
  angry: { animate: { x: [0, -2.5, 2.5, -1.5, 1.5, 0] }, duration: 0.65 },
  devastated: { animate: { y: [0, 3, 0], rotate: [0, -1.5, 1.5, 0] }, duration: 2.8 },
};

// Safe WebP fallback mapping until dedicated art is sliced for the 3 new moods.
const MOOD_ASSET_MAP: Record<MascotMood, string> = {
  celebratory: 'celebratory',
  happy: 'happy',
  idle: 'idle',
  supportive: 'idle',
  observative: 'idle',
  sad: 'sad',
  scolding: 'scolding',
  angry: 'angry',
  devastated: 'sad',
};

export function PandaMascot({ state, profile, onPoke, size = 'lg' }: PandaMascotProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [pokeActive, setPokeActive] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const dim = size === 'lg' ? 116 : 64;
  const theme = getProfileTheme(profile);
  const { mood } = state;
  const assetPrefix = profile === 'work' ? 'zen-work' : 'zen';

  const auraPrimary = mood === 'angry' || mood === 'devastated' ? '#F59E0B' : theme.primary;
  const auraSecondary =
    profile === 'work' ? '#090B10' : mood === 'angry' || mood === 'devastated' ? '#E11D48' : theme.secondary;
  const rimFilter =
    profile === 'work'
      ? 'drop-shadow(0 0 8px rgba(124, 58, 237, 0.45)) drop-shadow(0 3px 8px rgba(9, 11, 16, 0.45))'
      : 'drop-shadow(0 4px 10px rgba(45, 106, 79, 0.25))';

  const handleTap = () => {
    navigator.vibrate?.(12);
    if (!prefersReduced) {
      setPokeActive(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setPokeActive(false), 420);
    }
    onPoke?.();
  };

  const motionSpec = MOOD_MOTION[mood];

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      aria-label={`Panda mascot mood: ${mood}`}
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
      {/* Profile-tinted radial aura behind Zen */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1 rounded-full"
        style={{
          background: `radial-gradient(circle at 48% 46%, ${auraPrimary}55 0%, ${auraSecondary}26 56%, transparent 74%)`,
        }}
        animate={
          !prefersReduced && (mood === 'angry' || mood === 'devastated' || mood === 'celebratory')
            ? { scale: [0.95, 1.08, 0.95], opacity: [0.72, 1, 0.72] }
            : { scale: 1, opacity: 0.85 }
        }
        transition={
          !prefersReduced && (mood === 'angry' || mood === 'devastated' || mood === 'celebratory')
            ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
            : { duration: 0.25 }
        }
      />

      <motion.div
        className="relative flex h-full w-full items-center justify-center"
        animate={
          prefersReduced
            ? undefined
            : pokeActive
              ? { scale: [1, 1.08, 1], rotate: [0, -4, 3, 0] }
              : motionSpec.animate
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : pokeActive
              ? { duration: 0.38, ease: 'easeOut' }
              : { repeat: Infinity, duration: motionSpec.duration, ease: 'easeInOut' }
        }
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={`${profile}-${mood}`}
            src={`/mascot/${assetPrefix}-${MOOD_ASSET_MAP[mood]}.webp`}
            alt={`Zen the Panda (${profile} ${mood})`}
            width={dim}
            height={dim}
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-contain"
            style={{ filter: rimFilter }}
            initial={prefersReduced ? false : { opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0, scale: 0.9 }}
            transition={{ duration: prefersReduced ? 0 : 0.2, ease: 'easeOut' }}
          />
        </AnimatePresence>
      </motion.div>
    </motion.button>
  );
}
