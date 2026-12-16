// apps/web/src/components/QuickAddForm.tsx
import { Plus } from 'lucide-react';
import type { ProfileId, TaskBucket } from '../types/todo';

interface Props {
  profile: ProfileId;
  accent: string;
  title: string;
  onTitle: (v: string) => void;
  bucket: TaskBucket;
  onBucket: (b: TaskBucket) => void;
  lockBucket: boolean;
  activeCount: number;
  onSubmit: (e: React.FormEvent) => void;
  autoFocus?: boolean;
}

export function QuickAddForm(p: Props) {
  return (
    <form onSubmit={p.onSubmit} className="zento-card space-y-2.5 p-3.5">
      <div className="flex gap-2">
        <input
          type="text"
          autoFocus={p.autoFocus}
          value={p.title}
          onChange={(e) => p.onTitle(e.target.value)}
          placeholder={`Add a ${p.profile} item... (works offline)`}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:outline-none"
        />
        <button
          type="submit"
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white"
          style={{ backgroundColor: p.accent }}
        >
          <Plus className="h-4 w-4" />
          Seal
        </button>
      </div>
      <div className="flex items-center justify-between text-xs">
        {p.lockBucket ? (
          <span className="opacity-70">Routes to this list</span>
        ) : (
          <div className="flex gap-1.5">
            {(['today', 'inbox', 'goal'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => p.onBucket(b)}
                className={`min-h-[40px] min-w-[44px] rounded-lg px-2.5 font-medium capitalize transition motion-reduce:transition-none ${
                  p.bucket === b ? 'text-white' : 'border border-current/15 opacity-75'
                }`}
                style={p.bucket === b ? { backgroundColor: p.accent } : undefined}
              >
                {b === 'goal' ? 'Horizon' : b}
              </button>
            ))}
          </div>
        )}
        <span className="tabular-nums opacity-65">{p.activeCount} active</span>
      </div>
    </form>
  );
}
