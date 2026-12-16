// apps/web/src/components/AtmosphericBackdrop.tsx
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { ProfileId } from '../types/todo';

type Phase = 'dawn' | 'day' | 'twilight' | 'night';

function phaseForHour(hour: number): Phase {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'twilight';
  return 'night';
}

const LIGHT: Record<Phase, string> = {
  dawn: 'linear-gradient(180deg,#FDE7D6 0%,#F6F0F5 45%,#E8F1F8 100%)',
  day: 'linear-gradient(180deg,#DCEEFB 0%,#F0F6FB 50%,#F6F7F9 100%)',
  twilight: 'linear-gradient(180deg,#F8D9C8 0%,#EBDDF0 50%,#E3E9F6 100%)',
  night: 'linear-gradient(180deg,#D5DCEE 0%,#E4E8F3 55%,#EEF0F7 100%)',
};

const DARK_PERSONAL: Record<Phase, string> = {
  dawn: 'linear-gradient(180deg,#1B2B27 0%,#10191C 50%,#0D0D0F 100%)',
  day: 'linear-gradient(180deg,#122638 0%,#0E1922 50%,#0D0D0F 100%)',
  twilight: 'linear-gradient(180deg,#1B2235 0%,#121822 50%,#0D0D0F 100%)',
  night: 'linear-gradient(180deg,#0B1A26 0%,#0A1118 55%,#080A0D 100%)',
};

const DARK_WORK: Record<Phase, string> = {
  dawn: 'linear-gradient(180deg,#241538 0%,#12111D 50%,#090B10 100%)',
  day: 'linear-gradient(180deg,#1B1433 0%,#0F111A 50%,#090B10 100%)',
  twilight: 'linear-gradient(180deg,#281740 0%,#131221 50%,#090B10 100%)',
  night: 'linear-gradient(180deg,#171029 0%,#0C0E16 55%,#090B10 100%)',
};

interface Props {
  darkMode: boolean;
  profile: ProfileId;
}

export function AtmosphericBackdrop({ darkMode, profile }: Props) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(() => phaseForHour(new Date().getHours()));

  useEffect(() => {
    const id = window.setInterval(
      () => setPhase(phaseForHour(new Date().getHours())),
      60_000,
    );
    return () => window.clearInterval(id);
  }, []);

  const bg = darkMode ? (profile === 'work' ? DARK_WORK[phase] : DARK_PERSONAL[phase]) : LIGHT[phase];
  const glowA = profile === 'work' ? 'rgba(124,58,237,0.32)' : 'rgba(56,189,248,0.28)';
  const glowB =
    profile === 'work'
      ? darkMode
        ? 'rgba(9,11,16,0.72)'
        : 'rgba(124,58,237,0.14)'
      : 'rgba(45,106,79,0.26)';
  const drift = (x: number[], y: number[], d: number) =>
    reduced ? undefined : { x, y, transition: { duration: d, repeat: Infinity, ease: 'easeInOut' as const } };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-[background] duration-700 motion-reduce:transition-none"
      style={{ background: bg }}
    >
      <motion.div
        className="absolute -left-24 -top-24 h-[22rem] w-[22rem] rounded-full blur-3xl"
        style={{ background: glowA, opacity: darkMode ? 0.7 : 0.55 }}
        animate={drift([0, 40, -10, 0], [0, 24, 10, 0], 26)}
      />
      <motion.div
        className="absolute -right-28 top-1/3 h-[26rem] w-[26rem] rounded-full blur-3xl"
        style={{ background: glowB, opacity: darkMode ? 0.7 : 0.5 }}
        animate={drift([0, -36, 12, 0], [0, -20, 18, 0], 32)}
      />
      {darkMode && phase !== 'day' && (
        <div
          className="absolute inset-x-0 top-0 h-1/2 opacity-60"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 65% 18%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 82% 44%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 40% 62%,#fff 50%,transparent 51%)',
          }}
        />
      )}
    </div>
  );
}
