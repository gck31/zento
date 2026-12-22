// apps/web/src/components/GlassShatterOverlay.tsx
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';

export interface ShatterEvent {
  id: number;
  x: number;
  y: number;
  fromDark: boolean;
  accent: string;
}

interface ShardSpec {
  id: number;
  clip: string;
  dx: number;
  dy: number;
  rot: number;
  delay: number;
}

const SHARDS: ShardSpec[] = [
  { id: 0, clip: 'polygon(50% 50%, 0% 0%, 66% 0%)', dx: -90, dy: -135, rot: -22, delay: 0 },
  { id: 1, clip: 'polygon(50% 50%, 66% 0%, 100% 0%, 100% 48%)', dx: 135, dy: -105, rot: 24, delay: 0.015 },
  { id: 2, clip: 'polygon(50% 50%, 100% 48%, 100% 100%)', dx: 145, dy: 95, rot: 28, delay: 0.03 },
  { id: 3, clip: 'polygon(50% 50%, 100% 100%, 34% 100%)', dx: 70, dy: 150, rot: -16, delay: 0.015 },
  { id: 4, clip: 'polygon(50% 50%, 34% 100%, 0% 100%, 0% 52%)', dx: -130, dy: 110, rot: -24, delay: 0.025 },
  { id: 5, clip: 'polygon(50% 50%, 0% 52%, 0% 0%)', dx: -145, dy: -70, rot: -18, delay: 0 },
];

function isLowMemoryDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory;
  return typeof mem === 'number' && mem <= 4;
}

export function GlassShatterOverlay({
  event,
  onDone,
}: {
  event: ShatterEvent | null;
  onDone: () => void;
}) {
  const prefersReduced = useReducedMotion();
  const skipShatter = Boolean(prefersReduced) || isLowMemoryDevice();

  useEffect(() => {
    if (!event) return;
    if (skipShatter) {
      onDone();
      return;
    }
    const timer = window.setTimeout(onDone, 760);
    return () => window.clearTimeout(timer);
  }, [event, skipShatter, onDone]);

  if (!event || skipShatter || typeof document === 'undefined') return null;

  const vw = window.innerWidth || 400;
  const vh = window.innerHeight || 800;
  const ox = (event.x / vw) * 100;
  const oy = (event.y / vh) * 100;
  const shardBg = event.fromDark
    ? 'linear-gradient(135deg, rgba(15,17,26,0.72), rgba(255,255,255,0.14))'
    : 'linear-gradient(135deg, rgba(255,255,255,0.76), rgba(17,24,39,0.08))';

  return createPortal(
    <div
      key={event.id}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {/* Radial shockwave ring from toggle coordinates */}
      <motion.div
        initial={{ opacity: 0.65, scale: 0.1 }}
        animate={{ opacity: 0, scale: 2.6 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="absolute h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
        style={{
          left: event.x,
          top: event.y,
          borderColor: event.accent,
          willChange: 'transform, opacity',
        }}
      />

      {SHARDS.map((s) => (
        <motion.div
          key={s.id}
          initial={{ opacity: 0.85, x: 0, y: 0, rotate: 0, scale: 1 }}
          animate={{ opacity: 0, x: s.dx, y: s.dy, rotate: s.rot, scale: 0.92 }}
          transition={{ duration: 0.72, delay: s.delay, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
          style={{
            clipPath: s.clip.replaceAll('50% 50%', `${ox.toFixed(1)}% ${oy.toFixed(1)}%`),
            background: shardBg,
            transformOrigin: `${event.x}px ${event.y}px`,
            willChange: 'transform, opacity',
          }}
        />
      ))}
    </div>,
    document.body,
  );
}
