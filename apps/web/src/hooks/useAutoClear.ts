// apps/web/src/hooks/useAutoClear.ts
import { useEffect } from 'react';

export function useAutoClear<T>(value: T | null, delayMs: number, clear: () => void): void {
  useEffect(() => {
    if (!value) return;
    const t = window.setTimeout(clear, delayMs);
    return () => window.clearTimeout(t);
  }, [value, delayMs, clear]);
}
