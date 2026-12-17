// apps/web/src/components/EveningWrapUpSheet.tsx
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { AlarmClock, Archive, Check, Flame, MoonStar, Sparkles, X } from 'lucide-react';
import type { ProfileId, TodoItem } from '../types/todo';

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

export function EveningWrapUpSheet(props: Props) {
  if (!props.open || typeof document === 'undefined') return null;
  return createPortal(<EveningWrapUpBody key={props.profile} {...props} />, document.body);
}

function EveningWrapUpBody({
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
  const prefersReduced = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onBack = (e: Event) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener('zento:android-back', onBack);
    return () => window.removeEventListener('zento:android-back', onBack);
  }, [onClose]);

  const completedToday = items.filter((t) => t.completed);
  const openToday = items.filter((t) => t.bucket === 'today' && !t.completed);

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    const atTop = (scrollRef.current?.scrollTop ?? 0) <= 2;
    if (atTop && (info.offset.y > 80 || info.velocity.y > 450)) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="2-Minute Evening Wrap-Up"
    >
      <motion.div
        ref={scrollRef}
        drag={prefersReduced ? false : 'y'}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        onDragEnd={handleDragEnd}
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 40 }}
        animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: prefersReduced ? 0.1 : 0.22 }}
        onClick={(e) => e.stopPropagation()}
        className="zento-glass max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-4 pb-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-current/20 sm:hidden" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: accent }}
            >
              <MoonStar className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold">Evening Wrap-Up</h2>
              <p className="text-xs capitalize opacity-75">{profile} reflection ritual</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evening wrap-up"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-current/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="zento-card mb-4 flex items-center justify-between gap-3 p-3.5">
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
          <div className="tabular-nums flex shrink-0 items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
            <Flame className="h-4 w-4" />
            {streakCount}d streak
          </div>
        </div>

        <div className="mb-4 space-y-2">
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
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300"
                  >
                    <Check className="h-3.5 w-3.5" /> Done
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveTomorrow(item.id)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-600 dark:text-amber-300"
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

        <button
          type="button"
          onClick={onFinishWrapUp}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <MoonStar className="h-4 w-4" />
          {wrappedToday ? 'Update Evening Wrap-Up ✓' : 'Finish Wrap-Up'}
        </button>
      </motion.div>
    </div>
  );
}
