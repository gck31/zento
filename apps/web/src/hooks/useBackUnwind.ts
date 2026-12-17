// apps/web/src/hooks/useBackUnwind.ts
import { useEffect } from 'react';

export function useBackUnwind(handlers: (() => boolean)[]): void {
  useEffect(() => {
    const handleBack = (e: Event) => {
      if (e.defaultPrevented) return;
      for (const tryUnwind of handlers) {
        if (tryUnwind()) {
          e.preventDefault();
          return;
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      window.dispatchEvent(new CustomEvent('zento:android-back', { cancelable: true }));
    };

    window.addEventListener('zento:android-back', handleBack);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('zento:android-back', handleBack);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlers]);
}
