// apps/web/src/hooks/usePondRipple.ts
import { useCallback, useEffect, useRef, useState } from 'react';

export interface RippleWave {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function usePondRipple() {
  const [waves, setWaves] = useState<RippleWave[]>([]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);

  const trigger = useCallback((e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const hasCoords = e.clientX !== 0 || e.clientY !== 0;
    const x = hasCoords ? e.clientX - rect.left : rect.width / 2;
    const y = hasCoords ? e.clientY - rect.top : rect.height / 2;
    const size = Math.max(rect.width, rect.height);
    const id = Date.now() + Math.random();

    setWaves((prev) => [...prev.slice(-2), { id, x, y, size }]);
    const timer = window.setTimeout(() => {
      setWaves((prev) => prev.filter((w) => w.id !== id));
    }, 540);
    timersRef.current.push(timer);
  }, []);

  return { waves, trigger };
}
