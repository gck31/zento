// apps/web/src/components/PandaMascot.tsx
import { motion, useReducedMotion } from 'framer-motion';
import type { MascotState } from '../mascot/mascotEngine';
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

  return (
    <motion.button
      type="button"
      onClick={onPoke}
      aria-label={`Panda mascot mood: ${state.mood}`}
      whileTap={prefersReduced ? undefined : { scale: 0.92, rotate: -2 }}
      animate={
        prefersReduced
          ? undefined
          : state.mood === 'party'
            ? { y: [0, -8, 0], rotate: [0, -3, 3, 0] }
            : state.mood === 'villain'
              ? { x: [0, -3, 3, -2, 2, 0] }
              : { y: [0, -3.5, 0] }
      }
      transition={{
        repeat: Infinity,
        duration: state.mood === 'party' ? 1.4 : 3.2,
        ease: 'easeInOut',
      }}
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
        {/* Soft aura behind panda */}
        <circle
          cx="60"
          cy="62"
          r="46"
          fill={state.accentHex}
          fillOpacity="0.16"
        />

        {/* Ears */}
        <circle cx="28" cy="28" r="15" fill="#18181B" stroke="var(--panda-rim)" strokeWidth="2" />
        <circle cx="92" cy="28" r="15" fill="#18181B" stroke="var(--panda-rim)" strokeWidth="2" />
        <circle
          cx="28"
          cy="28"
          r="7"
          fill={state.secondaryHex}
          fillOpacity="0.45"
        />
        <circle
          cx="92"
          cy="28"
          r="7"
          fill={state.secondaryHex}
          fillOpacity="0.45"
        />

        {/* Head */}
        <ellipse cx="60" cy="60" rx="40" ry="35" fill="#F8FAFC" stroke="var(--panda-outline)" strokeWidth="3" />

        {/* Eye patches */}
        <ellipse
          cx="43"
          cy="56"
          rx="11"
          ry="13"
          transform={state.mood === 'side_eye' ? 'rotate(-8 43 56)' : 'rotate(-16 43 56)'}
          fill="#18181B"
          stroke="var(--panda-rim)"
          strokeWidth="1"
        />
        <ellipse
          cx="77"
          cy="56"
          rx="11"
          ry="13"
          transform={state.mood === 'side_eye' ? 'rotate(8 77 56)' : 'rotate(16 77 56)'}
          fill="#18181B"
          stroke="var(--panda-rim)"
          strokeWidth="1"
        />

        {/* Eyes & expressions */}
        {state.mood === 'party' ? (
          <>
            <path d="M37 56 Q43 49 49 56" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M71 56 Q77 49 83 56" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : state.mood === 'villain' ? (
          <>
            <circle cx="44" cy="56" r="4.5" fill="#FFFFFF" />
            <circle cx="76" cy="56" r="4.5" fill="#FFFFFF" />
            <path d="M34 42 L52 48" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
            <path d="M86 42 L68 48" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle
              cx={state.mood === 'side_eye' ? '47' : '43'}
              cy="56"
              r="4.2"
              fill="#FFFFFF"
            />
            <circle
              cx={state.mood === 'side_eye' ? '80' : '77'}
              cy="56"
              r="4.2"
              fill="#FFFFFF"
            />
          </>
        )}

        {/* Nose & Mouth */}
        <ellipse cx="60" cy="66" rx="5.5" ry="3.8" fill="#18181B" />
        {state.mood === 'dramatic_sad' ? (
          <path d="M52 76 Q60 70 68 76" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        ) : state.mood === 'side_eye' ? (
          <path d="M53 74 L67 73" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
        ) : (
          <path d="M52 72 Q60 79 68 72" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        )}

        {/* Outfit / Accessory layer: Scarf + Visor for Personal, Lapel + Glasses for Work */}
        {profile === 'personal' ? (
          <>
            <path
              d="M32 91 Q60 101 88 91 L85 103 Q60 111 35 103 Z"
              fill={state.accentHex}
              stroke="var(--panda-rim)"
              strokeWidth="1.2"
            />
            <rect
              x="36"
              y="34"
              width="48"
              height="6"
              rx="3"
              fill={state.secondaryHex}
              fillOpacity="0.85"
            />
          </>
        ) : (
          <>
            <path
              d="M34 92 L60 106 L86 92 L82 106 L38 106 Z"
              fill={state.secondaryHex}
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
              fill="none"
              stroke="var(--panda-work-rim)"
              strokeWidth="2.2"
            />
            <rect
              x="67"
              y="50"
              width="20"
              height="12"
              rx="3"
              fill="none"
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