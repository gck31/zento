// apps/web/src/components/UndoToast.tsx
import { RotateCcw } from 'lucide-react';
import type { TodoItem } from '../types/todo';

export interface UndoAction {
  type: 'delete' | 'complete';
  item: TodoItem;
}

interface Props {
  action: UndoAction | null;
  accent: string;
  onUndo: (action: UndoAction) => void;
}

export function UndoToast({ action, accent, onUndo }: Props) {
  if (!action) return null;
  const label =
    action.type === 'complete'
      ? `Completed “${action.item.title}”`
      : `Deleted “${action.item.title}”`;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm justify-center px-4"
    >
      <div className="zento-glass flex w-full items-center justify-between gap-3 px-4 py-2.5 shadow-xl">
        <span className="truncate text-xs font-medium">{label}</span>
        <button
          type="button"
          onClick={() => onUndo(action)}
          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Undo
        </button>
      </div>
    </div>
  );
}
