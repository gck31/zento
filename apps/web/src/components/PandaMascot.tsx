// apps/web/src/components/PandaMascot.tsx
import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getProfileTheme, type MascotState } from '../mascot/mascotEngine';
import type { ProfileId } from '../types/todo';

interface PandaMascotProps {
  state: MascotState;
  profile: ProfileId;
  onPoke?: () => void;
  size?: 'sm' | 'lg';
}

const SPARKLE_PATH = 'M0,-6 L1.5,-1.5 L6,0 L1.5,1.5 L0,6 L-1.5,1.5 L-6,0 L-1.5,-1.5 Z';

export function PandaMascot({ state, profile, onPoke, size = 'lg' }: PandaMascotProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const uid = useId().replace(/:/g, '');
  const [hovered, setHovered] = useState(false);
  const [pokeActive, setPokeActive] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const dim = size === 'lg' ? 116 : 64;
  const theme = getProfileTheme(profile);
  const earTint = profile === 'work' ? theme.primary : theme.secondary;
  const { mood } = state;

  const headGradId = `panda-head-${uid}`;
  const earGradId = `panda-ear-${uid}`;
  const auraGradId = `panda-aura-${uid}`;
  const auraColor = mood === 'angry' ? '#F59E0B' : state.accentHex;
  const blushColor = mood === 'angry' || mood === 'scolding' ? '#FBBF24' : '#F472B6';
  const blushOpacity =
    mood === 'celebratory' || mood === 'happy' ? 0.52 : mood === 'sad' ? 0.28 : 0.4;

  const handleTap = () => {
    navigator.vibrate?.(12);
    if (!prefersReduced) {
      setPokeActive(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setPokeActive(false), 480);
    }
    onPoke?.();
  };

  const wiggleActive = !prefersReduced && (hovered || pokeActive);
  const eyeOffsetX = mood === 'scolding' ? 3 : 0;
  const glassesTilt = mood === 'scolding' ? 'rotate(-6 60 56)' : undefined;

  const bodyFloat = prefersReduced
    ? undefined
    : mood === 'celebratory'
      ? { y: [0, -7, 0], rotate: [0, -2.5, 2.5, 0] }
      : mood === 'angry'
        ? { x: [0, -2.5, 2.5, -1.5, 1.5, 0] }
        : { y: [0, -3.2, 0] };

  const blinkAnim = prefersReduced ? undefined : { scaleY: [1, 1, 0.08, 1, 1] };
  const blinkTransition = {
    repeat: Infinity,
    duration: 4.2,
    times: [0, 0.91, 0.945, 0.98, 1],
    ease: 'easeInOut' as const,
  };

  return (
    <motion.button
      type="button"
      onClick={handleTap}
      onHoverStart={() => !prefersReduced && setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      aria-label={`Panda mascot mood: ${mood}`}
      whileHover={prefersReduced ? undefined : { scale: 1.03 }}
      whileTap={
        prefersReduced
          ? undefined
          : {
              scaleX: 1.09,
              scaleY: 0.87,
              y: 3,
              transition: { type: 'spring', stiffness: 540, damping: 16 },
            }
      }
      className="relative inline-flex shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2"
      style={{ width: dim, height: dim, minWidth: 44, minHeight: 44 }}
    >
      <svg
        viewBox="0 0 120 120"
        width={dim}
        height={dim}
        className="overflow-visible select-none"
        style={{ filter: 'var(--panda-glow)' }}
      >
        <defs>
          <radialGradient id={headGradId} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </radialGradient>
          <radialGradient id={earGradId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#18181B" />
          </radialGradient>
          <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={auraColor} stopOpacity="0.45" />
            <stop offset="70%" stopColor={auraColor} stopOpacity="0.16" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft mood aura (pulsing amber for angry) */}
        <motion.circle
          cx="60"
          cy="62"
          r="50"
          fill={`url(#${auraGradId})`}
          style={{ transformOrigin: '60px 62px' }}
          animate={
            !prefersReduced && mood === 'angry'
              ? { scale: [0.95, 1.1, 0.95], opacity: [0.65, 1, 0.65] }
              : undefined
          }
          transition={
            mood === 'angry'
              ? { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }
              : undefined
          }
        />

        <motion.g
          style={{ transformOrigin: '60px 62px' }}
          animate={bodyFloat}
          transition={
            prefersReduced
              ? { duration: 0 }
              : {
                  repeat: Infinity,
                  duration: mood === 'celebratory' ? 1.45 : mood === 'angry' ? 0.65 : 3.2,
                  ease: 'easeInOut',
                }
          }
        >
          {/* Ears with hover/poke wiggle */}
          <motion.g
            style={{ transformOrigin: '36px 38px' }}
            animate={wiggleActive ? { rotate: [0, -12, 9, -4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
          >
            <circle cx="28" cy="28" r="15" fill={`url(#${earGradId})`} stroke="var(--panda-rim)" strokeWidth="2" />
            <circle cx="28" cy="28" r="7" fill={earTint} fillOpacity="0.58" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: '84px 38px' }}
            animate={wiggleActive ? { rotate: [0, 12, -9, 4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
          >
            <circle cx="92" cy="28" r="15" fill={`url(#${earGradId})`} stroke="var(--panda-rim)" strokeWidth="2" />
            <circle cx="92" cy="28" r="7" fill={earTint} fillOpacity="0.58" />
          </motion.g>

          {/* Plush shaded head */}
          <ellipse
            cx="60"
            cy="60"
            rx="40"
            ry="35"
            fill={`url(#${headGradId})`}
            stroke="var(--panda-outline)"
            strokeWidth="3"
          />

          {/* Soft rosy cheeks */}
          <ellipse cx="33" cy="68" rx="6.5" ry="3.8" fill={blushColor} fillOpacity={blushOpacity} />
          <ellipse cx="87" cy="68" rx="6.5" ry="3.8" fill={blushColor} fillOpacity={blushOpacity} />

          {/* Eye patches */}
          <ellipse
            cx="43"
            cy="56"
            rx="11"
            ry="13"
            transform={mood === 'scolding' ? 'rotate(-8 43 56)' : 'rotate(-16 43 56)'}
            fill="#18181B"
            stroke="var(--panda-rim)"
            strokeWidth="1"
          />
          <ellipse
            cx="77"
            cy="56"
            rx="11"
            ry="13"
            transform={mood === 'scolding' ? 'rotate(8 77 56)' : 'rotate(16 77 56)'}
            fill="#18181B"
            stroke="var(--panda-rim)"
            strokeWidth="1"
          />

          {/* Eyes & blinking */}
          {mood === 'celebratory' ? (
            <>
              <path d="M36 57 Q43 49 50 57" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path d="M70 57 Q77 49 84 57" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <motion.g style={{ transformOrigin: '43px 56px' }} animate={blinkAnim} transition={blinkTransition}>
                <circle cx={43 + eyeOffsetX} cy="56" r="5" fill="#FFFFFF" />
                <circle cx={43.4 + eyeOffsetX} cy="56.3" r="2.7" fill="#0F172A" />
                <circle cx={41.8 + eyeOffsetX} cy="54.2" r="1.4" fill="#FFFFFF" />
                <circle cx={44.8 + eyeOffsetX} cy="57.6" r="0.7" fill="#FFFFFF" />
              </motion.g>
              <motion.g style={{ transformOrigin: '77px 56px' }} animate={blinkAnim} transition={blinkTransition}>
                <circle cx={77 + eyeOffsetX} cy="56" r="5" fill="#FFFFFF" />
                <circle cx={77.4 + eyeOffsetX} cy="56.3" r="2.7" fill="#0F172A" />
                <circle cx={75.8 + eyeOffsetX} cy="54.2" r="1.4" fill="#FFFFFF" />
                <circle cx={78.8 + eyeOffsetX} cy="57.6" r="0.7" fill="#FFFFFF" />
              </motion.g>
            </>
          )}

          {/* Mood brows */}
          {mood === 'angry' && (
            <>
              <path d="M34 42 L52 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M86 42 L68 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}
          {mood === 'scolding' && (
            <path d="M34 43 Q43 38 52 44" stroke="#F59E0B" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          )}

          {/* Animated teardrop for sad */}
          {mood === 'sad' && (
            <motion.path
              d="M83 62 C85.8 66.5 86.8 70.2 83 72.4 C79.2 70.2 80.2 66.5 83 62 Z"
              fill="#38BDF8"
              animate={prefersReduced ? undefined : { y: [0, 3.5, 0], opacity: [0.95, 0.55, 0.95] }}
              transition={prefersReduced ? undefined : { repeat: Infinity, duration: 2.1, ease: 'easeInOut' }}
            />
          )}

          {/* Glossy nose & mouth */}
          <ellipse cx="60" cy="66" rx="5.5" ry="3.8" fill="#18181B" />
          <ellipse cx="58.3" cy="64.8" rx="1.6" ry="0.9" fill="#FFFFFF" fillOpacity="0.65" />
          {mood === 'sad' || mood === 'angry' ? (
            <path d="M52 77 Q60 71 68 77" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          ) : mood === 'scolding' ? (
            <path d="M53 74 L67 73" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          ) : (
            <path d="M52 72 Q60 80 68 72" stroke="#18181B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          )}

          {/* Outfit / Accessory layer */}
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
            <path
              d="M34 92 L60 106 L86 92 L82 106 L38 106 Z"
              fill={theme.secondary}
              stroke="var(--panda-work-rim)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          )}

          {/* Glasses (Work always, or tilted reading glasses when scolding) */}
          {(profile === 'work' || mood === 'scolding') && (
            <g transform={glassesTilt}>
              <rect
                x="33"
                y="50"
                width="20"
                height="12"
                rx="3"
                fill={profile === 'work' ? theme.primary : '#F59E0B'}
                fillOpacity="0.16"
                stroke={profile === 'work' ? 'var(--panda-work-rim)' : '#F59E0B'}
                strokeWidth="2.2"
              />
              <rect
                x="67"
                y="50"
                width="20"
                height="12"
                rx="3"
                fill={profile === 'work' ? theme.primary : '#F59E0B'}
                fillOpacity="0.16"
                stroke={profile === 'work' ? 'var(--panda-work-rim)' : '#F59E0B'}
                strokeWidth="2.2"
              />
              <line
                x1="53"
                y1="56"
                x2="67"
                y2="56"
                stroke={profile === 'work' ? 'var(--panda-work-rim)' : '#F59E0B'}
                strokeWidth="2.2"
              />
            </g>
          )}
        </motion.g>

        {/* Floating sparkles for celebratory / happy */}
        {(mood === 'celebratory' || mood === 'happy') && (
          <>
            <g transform="translate(103 20)">
              <motion.path
                d={SPARKLE_PATH}
                fill="#38BDF8"
                animate={prefersReduced ? undefined : { scale: [0.85, 1.2, 0.85], opacity: [0.75, 1, 0.75] }}
                transition={prefersReduced ? undefined : { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
              />
            </g>
            {mood === 'celebratory' && (
              <g transform="translate(17 18)">
                <motion.path
                  d={SPARKLE_PATH}
                  fill="#34D399"
                  animate={prefersReduced ? undefined : { scale: [1.1, 0.8, 1.1], opacity: [1, 0.7, 1] }}
                  transition={prefersReduced ? undefined : { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                />
              </g>
            )}
          </>
        )}
      </svg>
    </motion.button>
  );
}
