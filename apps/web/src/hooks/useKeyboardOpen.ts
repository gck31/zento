// apps/web/src/hooks/useKeyboardOpen.ts
import { useEffect, useRef, useState } from 'react';

const KEYBOARD_DELTA_PX = 120;
const ORIENTATION_WIDTH_DELTA_PX = 50;

/**
 * Rotation-safe soft keyboard detector backed by `window.visualViewport`.
 * Resets the baseline height whenever viewport width shifts by > 50px so
 * landscape/portrait rotation never locks the TabBar hidden.
 */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  const baseWRef = useRef(0);
  const baseHRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;

    baseWRef.current = window.innerWidth;
    baseHRef.current = Math.max(window.innerHeight, vv.height);

    let timer: number | undefined;
    const evaluate = () => {
      const w = window.innerWidth;
      if (Math.abs(w - baseWRef.current) > ORIENTATION_WIDTH_DELTA_PX) {
        baseWRef.current = w;
        baseHRef.current = Math.max(window.innerHeight, vv.height);
      } else if (vv.height > baseHRef.current) {
        baseHRef.current = vv.height;
      }
      setOpen(vv.height < baseHRef.current - KEYBOARD_DELTA_PX);
    };

    const scheduleEvaluate = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(evaluate, 120);
    };

    vv.addEventListener('resize', evaluate);
    window.addEventListener('resize', evaluate);
    document.addEventListener('focusin', scheduleEvaluate);
    document.addEventListener('focusout', scheduleEvaluate);

    return () => {
      window.clearTimeout(timer);
      vv.removeEventListener('resize', evaluate);
      window.removeEventListener('resize', evaluate);
      document.removeEventListener('focusin', scheduleEvaluate);
      document.removeEventListener('focusout', scheduleEvaluate);
    };
  }, []);

  return open;
}
