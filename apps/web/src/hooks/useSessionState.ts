// apps/web/src/hooks/useSessionState.ts
import { useCallback, useState } from 'react';

export function readSessionValue(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSessionValue(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or restricted WebView failures.
  }
}

export function useSessionState<T extends string>(
  key: string,
  fallback: T,
  isValid: (value: string | null) => value is T,
): [T, (next: T) => void] {
  const [entry, setEntry] = useState<{ key: string; value: T }>(() => {
    const stored = readSessionValue(key);
    return { key, value: isValid(stored) ? stored : fallback };
  });

  const value =
    entry.key === key
      ? entry.value
      : (() => {
          const stored = readSessionValue(key);
          return isValid(stored) ? stored : fallback;
        })();

  const update = useCallback(
    (next: T) => {
      setEntry({ key, value: next });
      writeSessionValue(key, next);
    },
    [key],
  );

  return [value, update];
}

export function useSessionBool(
  key: string,
  fallback = false,
): [boolean, (next: boolean | ((prev: boolean) => boolean)) => void] {
  const [value, setValue] = useState<boolean>(() => {
    const stored = readSessionValue(key);
    if (stored === '1') return true;
    if (stored === '0') return false;
    return fallback;
  });

  const update = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        writeSessionValue(key, resolved ? '1' : '0');
        return resolved;
      });
    },
    [key],
  );

  return [value, update];
}
