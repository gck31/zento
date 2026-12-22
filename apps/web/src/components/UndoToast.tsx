// apps/web/src/components/UndoToast.tsx
import { RotateCcw } from 'lucide-react';
import type { TodoItem } from '../types/todo';

interface Props {
  item: TodoItem | null;
  accent: string;
  onUndo: (item: TodoItem) => void;
}

export function UndoToast({ item, accent, onUndo }: Props) {
  if (!item) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm justify-center px-4">
      <div className="zento-glass flex w-full items-center justify-between gap-3 px-4 py-2.5 shadow-xl">
        <span className="truncate text-xs font-medium">Deleted “{item.title}”</span>
        <button
          type="button"
          onClick={() => onUndo(item)}
          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> Undo
        </button>
      </div>
    </div>
  );
}
