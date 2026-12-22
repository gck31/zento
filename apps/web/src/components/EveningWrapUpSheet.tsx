// apps/web/src/components/EveningWrapUpSheet.tsx
import { AlarmClock, Archive, Check, Flame, MoonStar, Sparkles } from 'lucide-react';
import type { ProfileId, TodoItem } from '../types/todo';
import { BottomSheet } from './BottomSheet';

interface Props {
  open: boolean;
  profile: ProfileId;
  accent: string;
  items: TodoItem[];
  streakCount: number;
  wrappedToday: boolean;
  onClose: () => void;
  onCompleteTask: (id: string) => void;
  onMoveTomorrow: (id: string) => void;
  onMoveToIdeas: (id: string) => void;
  onFinishWrapUp: () => void;
}

export function EveningWrapUpSheet({
  open,
  profile,
  accent,
  items,
  streakCount,
  wrappedToday,
  onClose,
  onCompleteTask,
  onMoveTomorrow,
  onMoveToIdeas,
  onFinishWrapUp,
}: Props) {
  const completedToday = items.filter((t) => t.completed);
  const openToday = items.filter((t) => t.bucket === 'today' && !t.completed);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      backId="sheet:wrapup"
      ariaLabel="2-Minute Evening Wrap-Up"
      title={
        <div className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: accent }}
          >
            <MoonStar className="h-4 w-4" />
          </span>
          <span className="truncate">Evening Wrap-Up</span>
        </div>
      }
      subtitle={<span className="capitalize">{profile} reflection ritual</span>}
      footer={
        <button
          type="button"
          onClick={onFinishWrapUp}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <MoonStar className="h-4 w-4" />
          {wrappedToday ? 'Update Evening Wrap-Up ✓' : 'Finish Wrap-Up'}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="zento-card flex items-center justify-between gap-3 p-3.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase opacity-75">
              <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--profile-accent-text)' }} />
              Today&apos;s Wins
            </div>
            <div className="tabular-nums text-lg font-bold">
              {completedToday.length} completed
            </div>
            <p className="text-xs opacity-75">
              {completedToday.length > 0
                ? 'Panda approves—close your loop and rest easy.'
                : 'Even one small win keeps momentum alive.'}
            </p>
          </div>
          <div className="tabular-nums flex shrink-0 items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Flame className="h-4 w-4" />
            {streakCount}d streak
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-xs font-semibold uppercase opacity-75">
            <span>Remaining Today</span>
            <span className="tabular-nums">{openToday.length}</span>
          </div>

          {openToday.length === 0 ? (
            <div className="zento-card p-4 text-center text-xs opacity-75">
              Zero unfinished Today tasks. Clean slate achieved!
            </div>
          ) : (
            openToday.map((item) => (
              <div key={item.id} className="zento-card space-y-2 p-3">
                <div className="truncate text-sm font-medium">{item.title}</div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCompleteTask(item.id)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <Check className="h-3.5 w-3.5" /> Done
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveTomorrow(item.id)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
                  >
                    <AlarmClock className="h-3.5 w-3.5" /> Tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveToIdeas(item.id)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-current/15 px-2.5 text-xs font-medium opacity-85 hover:opacity-100"
                  >
                    <Archive className="h-3.5 w-3.5" /> To Ideas
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
