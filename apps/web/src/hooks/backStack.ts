// apps/web/src/hooks/backStack.ts

export interface BackHandlerEntry {
  id: string;
  priority: number;
  onBack: () => boolean;
}

interface RegisteredEntry extends BackHandlerEntry {
  seq: number;
}

export interface BackStackController {
  register: (entry: BackHandlerEntry) => () => void;
  dispatch: (event?: { preventDefault?: () => void; defaultPrevented?: boolean }) => boolean;
  size: () => number;
  clear: () => void;
}

export const BACK_PRIORITY = {
  TAB_UNWIND: 10,
  INLINE_SUBMODE: 15,
  TOAST: 20,
  SHEET: 30,
} as const;

export function createBackStack(): BackStackController {
  let entries: RegisteredEntry[] = [];
  let nextSeq = 1;

  function register(entry: BackHandlerEntry): () => void {
    const record: RegisteredEntry = { ...entry, seq: nextSeq++ };
    // Remove any existing entry with the same id so re-registration stays unambiguous.
    entries = entries.filter((item) => item.id !== entry.id);
    entries.push(record);
    return () => {
      entries = entries.filter((item) => item !== record);
    };
  }

  function dispatch(event?: { preventDefault?: () => void; defaultPrevented?: boolean }): boolean {
    if (event?.defaultPrevented) return false;
    const ordered = [...entries].sort((a, b) => b.priority - a.priority || b.seq - a.seq);

    for (const candidate of ordered) {
      if (!entries.includes(candidate)) continue;
      // Remove before invoking so rapid repeated presses cannot double-fire.
      entries = entries.filter((item) => item !== candidate);
      let handled = false;
      try {
        handled = candidate.onBack();
      } catch (err) {
        entries.push(candidate);
        throw err;
      }
      if (handled) {
        event?.preventDefault?.();
        return true;
      }
      // Restore handler at its original seq when it declined to consume the press.
      entries.push(candidate);
    }
    return false;
  }

  return {
    register,
    dispatch,
    size: () => entries.length,
    clear: () => {
      entries = [];
    },
  };
}

const globalStack = createBackStack();
let listenersAttached = false;

function ensureGlobalListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;

  window.addEventListener('zento:android-back', (e: Event) => {
    globalStack.dispatch(e);
  });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (globalStack.dispatch(e)) {
      // e.preventDefault() already invoked by dispatch() when handled.
      return;
    }
  });
}

export function registerBackHandler(entry: BackHandlerEntry): () => void {
  ensureGlobalListeners();
  return globalStack.register(entry);
}

export function dispatchBack(event?: { preventDefault?: () => void; defaultPrevented?: boolean }): boolean {
  return globalStack.dispatch(event);
}
