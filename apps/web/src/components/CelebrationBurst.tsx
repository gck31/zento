// apps/web/src/components/CelebrationBurst.tsx
import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface BurstEvent {
  id: number;
  intensity: 'task' | 'milestone';
  accent: string;
}

interface Particle {
  id: number;
  dx: number;
  dy: number;
  rotate: number;
  size: number;
  color: string;
}

const PALETTE = ['#34D399', '#38BDF8', '#A78BFA', '#FBBF24', '#FB7185'];

function buildParticles(intensity: 'task' | 'milestone', accent: string): Particle[] {
  const count = intensity === 'milestone' ? 22 : 12;
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + (i % 2 === 0 ? 0.12 : -0.12);
    const radius = intensity === 'milestone' ? 95 + (i % 4) * 32 : 64 + (i % 3) * 22;
    return {
      id: i,
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius - (intensity === 'milestone' ? 35 : 20),
      rotate: (i % 2 === 0 ? 1 : -1) * (120 + i * 24),
      size: i % 3 === 0 ? 9 : 7,
      color: i % 3 === 0 ? accent : PALETTE[i % PALETTE.length],
    };
  });
}

export function CelebrationBurst({ event }: { event: BurstEvent | null }) {
  const prefersReduced = useReducedMotion();
  const particles = useMemo(
    () => (event && !prefersReduced ? buildParticles(event.intensity, event.accent) : null),
    [event, prefersReduced],
  );

  if (!event || !particles || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div className="relative h-2 w-2">
        {particles.map((p) => (
          <motion.span
            key={`${event.id}-${p.id}`}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.5, rotate: 0 }}
            animate={{
              opacity: [1, 1, 0],
              x: p.dx,
              y: p.dy,
              scale: [0.6, 1.15, 0.7],
              rotate: p.rotate,
            }}
            transition={{ duration: 0.78, ease: 'easeOut' }}
            className="absolute block rounded-sm will-change-transform"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
            }}
          />
        ))}
      </div>
    </div>
  );
}
