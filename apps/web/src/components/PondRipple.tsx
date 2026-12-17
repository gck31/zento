// apps/web/src/components/PondRipple.tsx
import type { RippleWave } from '../hooks/usePondRipple';

export function PondRippleOverlay({
  waves,
  color,
}: {
  waves: RippleWave[];
  color: string;
}) {
  if (waves.length === 0) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {waves.map((w) => (
        <span
          key={w.id}
          className="pond-ripple-wave absolute rounded-full"
          style={{
            left: w.x,
            top: w.y,
            width: w.size,
            height: w.size,
            backgroundColor: color,
          }}
        />
      ))}
    </span>
  );
}
