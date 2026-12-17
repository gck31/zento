// apps/web/src/components/QuickCaptureBar.tsx
import { Plus, SlidersHorizontal } from 'lucide-react';
import type { ProfileId } from '../types/todo';

interface Props {
  profile: ProfileId;
  accent: string;
  title: string;
  onTitle: (v: string) => void;
  placeholder?: string;
  onQuickSeal: () => void;
  onOpenSheet: () => void;
}

export function QuickCaptureBar({
  profile,
  accent,
  title,
  onTitle,
  placeholder,
  onQuickSeal,
  onOpenSheet,
}: Props) {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim()) {
      onQuickSeal();
    } else {
      onOpenSheet();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="zento-glass flex min-h-[48px] items-center gap-1.5 rounded-full px-2 py-1"
    >
      <button
        type="button"
        onClick={onOpenSheet}
        aria-label="Open full task composer"
        className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full opacity-75 transition hover:bg-current/5 hover:opacity-100 motion-reduce:transition-none"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </button>

      <input
        type="text"
        value={title}
        onChange={(e) => onTitle(e.target.value)}
        placeholder={placeholder ?? `Quick capture ${profile} task...`}
        aria-label="Quick capture task title"
        className="min-h-[40px] min-w-0 flex-1 bg-transparent px-1 text-sm focus:outline-none"
      />

      <button
        type="submit"
        className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold text-white shadow-sm transition active:scale-95 motion-reduce:transition-none"
        style={{ backgroundColor: accent }}
      >
        <Plus className="h-3.5 w-3.5" />
        <span>{title.trim() ? 'Seal' : 'New'}</span>
      </button>
    </form>
  );
}
