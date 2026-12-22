// apps/web/src/hooks/useBackUnwind.ts
import { useEffect, useRef } from 'react';
import { registerBackHandler } from './backStack';

interface UseBackHandlerOptions {
  id: string;
  priority: number;
  active?: boolean;
  onBack: () => boolean;
}

/**
 * Registers a priority-aware LIFO back handler. Keeps `onBack` fresh via ref
 * so re-renders never reorder the stack. Include sub-stage state in `id` when
 * popping one sub-stage should immediately re-arm the next.
 */
export function useBackHandler({ id, priority, active = true, onBack }: UseBackHandlerOptions): void {
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    if (!active) return;
    return registerBackHandler({
      id,
      priority,
      onBack: () => onBackRef.current(),
    });
  }, [id, priority, active]);
}
