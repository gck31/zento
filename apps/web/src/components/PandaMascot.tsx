// apps/web/src/components/PandaMascot.tsx
import { motion, useReducedMotion } from 'framer-motion';
import { getProfileTheme, type MascotState } from '../mascot/mascotEngine';
import type { ProfileId } from '../types/todo';

interface PandaMascotProps {
  state: MascotState;
  profile: ProfileId;
  onPoke?: () => void;
  size?: 'sm' | 'lg';
}

export function PandaMascot({ state, profile, onPoke, size = 'lg' }: PandaMascotProps) {
  const prefersReduced = useReducedMotion();
  const dim = size === 'lg' ? 116 : 64;
  const theme = getProfileTheme(profile);
  const earTint = profile === 'work' ? theme.primary : theme.secondary;

  return (
    <motion.button
      type="button"
      onClick={onPoke}
      aria-label={`Panda mascot mood: ${state.mood}`}
      whileTap={prefersReduced ? undefined : { scale: 0.92, rotate: -2 }}
      animate={
        prefersReduced
          ? undefined
          : state.mood === 'celebratory'
            ? { y: [0, -8, 0], rotate: [0, -3, 3, 0] }
            : state.mood === 'angry'
              ? { x: [0, -3, 3, -2, 2, 0] }
              : { y: [0, -3.5, 0] }
      }
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              repeat: Infinity,
              duration: state.mood === 'celebratory' ? 1.4 : 3.2,
              ease: 'easeInOut',
            }
      }
      className="relative inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2"
      style={{ width: dim, height: dim, minWidth: 44, minHeight: 44 }}
    >
      <svg
        viewBox="0 0 120 120"
        width={dim}
        height={dim}
        className="overflow-visible select-none"
        style={{ filter: 'var(--panda-glow)' }}
      >
        {/* Soft mood aura behind panda */}
        <circle cx="60" cy="62" r="46" fill={state.accentHex} fillOpacity="0.18" />

        {/* Ears */}
        <circle cx="28" cy="28" r="15" fill="#18181B" stroke="var(--panda-rim)" strokeWidth="2" />
        <circle cx="92" cy="28" r="15" fill="#18181B" stroke="var(--panda-rim)" strokeWidth="2" />
        <circle cx="28" cy="28" r="7" fill={earTint} fillOpacity="0.5" />
        <circle cx="92" cy="28" r="7" fill={earTint} fillOpacity="0.5" />

        {/* Head */}
        <ellipse cx="60" cy="60" rx="40" ry="35" fill="#F8FAFC" stroke="var(--panda-outline)" strokeWidth="3" />

        {/* Eye patches */}
        <ellipse
          cx="43"
          cy="56"
          rx="11"
          ry="13"
          transform={state.mood === 'scolding' ? 'rotate(-8 43 56)' : 'rotate(-16 43 56)'}
          fill="#18181B"
          stroke="var(--panda-rim)"
          strokeWidth="1"
        />
        <ellipse
          cx="77"
          cy="56"
          rx="11"
          ry="13"
          transform={state.mood === 'scolding' ? 'rotate(8 77 56)' : 'rotate(16 77 56)'}
          fill="#18181B"
          stroke="var(--panda-rim)"
          strokeWidth="1"
        />

        {/* Eyes & expressions */}
        {state.mood === 'celebratory' ? (
          <>
            <path d="M37 56 Q43 49 49 56" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M71 56 Q77 49 83 56" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : state.mood === 'angry' ? (
          <>
            <circle cx="44" cy="56" r="4.5" fill="#FFFFFF" />
            <circle cx="76" cy="56" r="4.5" fill="#FFFFFF" />
            <path d="M34 42 L52 48" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
            <path d="M86 42 L68 48" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx={state.mood === 'scolding' ? '47' : '43'} cy="56" r="4.2" fill="#FFFFFF" />
            <circle cx={state.mood === 'scolding' ? '80' : '77'} cy="56" r="4.2" fill="#FFFFFF" />
            {state.mood === 'sad' && <ellipse cx="83" cy="66" rx="2.2" ry="3.5" fill="#38BDF8" />}
          </>
        )}

        {/* Nose & Mouth */}
        <ellipse cx="60" cy="66" rx="5.5" ry="3.8" fill="#18181B" />
        {state.mood === 'sad' || state.mood === 'angry' ? (
          <path d="M52 76 Q60 70 68 76" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        ) : state.mood === 'scolding' ? (
          <path d="M53 74 L67 73" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
        ) : (
          <path d="M52 72 Q60 79 68 72" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        )}

        {/* Outfit / Accessory layer: Bamboo Scarf + Sky Visor (Personal) vs Velvet Blazer + Glasses (Work) */}
        {profile === 'personal' ? (
          <>
            <path
              d="M32 91 Q60 101 88 91 L85 103 Q60 111 35 103 Z"
              fill={theme.primary}
              stroke="var(--panda-rim)"
              strokeWidth="1.2"
            />
            <rect x="36" y="34" width="48" height="6" rx="3" fill={theme.secondary} fillOpacity="0.9" />
          </>
        ) : (
          <>
            <path
              d="M34 92 L60 106 L86 92 L82 106 L38 106 Z"
              fill={theme.secondary}
              stroke="var(--panda-work-rim)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect
              x="33"
              y="50"
              width="20"
              height="12"
              rx="3"
              fill={theme.primary}
              fillOpacity="0.16"
              stroke="var(--panda-work-rim)"
              strokeWidth="2.2"
            />
            <rect
              x="67"
              y="50"
              width="20"
              height="12"
              rx="3"
              fill={theme.primary}
              fillOpacity="0.16"
              stroke="var(--panda-work-rim)"
              strokeWidth="2.2"
            />
            <line x1="53" y1="56" x2="67" y2="56" stroke="var(--panda-work-rim)" strokeWidth="2.2" />
          </>
        )}
      </svg>
    </motion.button>
  );
}
