// apps/web/src/components/SwipeTaskRow.tsx
import { useRef } from 'react';
import { motion, useAnimationControls, type PanInfo } from 'framer-motion';
import { AlarmClock, Check, CheckCircle2, Circle, Repeat } from 'lucide-react';
import { formatRecurrenceLabel, type SnoozePreset } from '../db/recurrence';
import type { TodoItem } from '../types/todo';
import { SNOOZE_PRESETS, formatTaskDueText, isEdgeBackStart } from './swipeRowHelpers';

interface Props {
  item: TodoItem;
  rankIdx: number | null;
  nowMs: number;
  prefersReduced: boolean;
  snoozeExpanded: boolean;
  variant: 'ledger' | 'card';
  recessed?: boolean;
  showCategory?: boolean;
  showSnoozeLabel?: boolean;
  metaBadge?: string;
  onToggle: (id: string) => void;
  onToggleSnoozePicker: (id: string) => void;
  onCloseSnoozePicker: () => void;
  onSnooze: (id: string, preset: SnoozePreset) => void;
  onEdit: (task: TodoItem) => void;
}

export function SwipeTaskRow({
  item,
  rankIdx,
  nowMs,
  prefersReduced,
  snoozeExpanded,
  variant,
  recessed = false,
  showCategory = true,
  showSnoozeLabel = false,
  metaBadge,
  onToggle,
  onToggleSnoozePicker,
  onCloseSnoozePicker,
  onSnooze,
  onEdit,
}: Props) {
  const edgeBlockedRef = useRef(false);
  const animControls = useAnimationControls();

  const isLedger = variant === 'ledger';
  const due = formatTaskDueText(item, nowMs, isLedger);
  const recLabel = formatRecurrenceLabel(item.recurrence);
  const showPresets = !item.completed && snoozeExpanded;
  const rank = rankIdx !== null ? String(rankIdx + 1).padStart(2, '0') : null;

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    edgeBlockedRef.current = isEdgeBackStart(e.clientX, window.innerWidth);
  }

  function handlePointerCancel() {
    edgeBlockedRef.current = false;
    void animControls.start({ x: 0, transition: { duration: prefersReduced ? 0 : 0.16 } });
  }

  function handleSwipeEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (edgeBlockedRef.current) {
      edgeBlockedRef.current = false;
      return;
    }
    if (info.offset.x > 72) {
      onCloseSnoozePicker();
      onToggle(item.id);
      return;
    }
    if (!item.completed && info.offset.x < -72) {
      navigator.vibrate?.(6);
      onToggleSnoozePicker(item.id);
    }
  }

  const surfaceCls = isLedger
    ? `relative z-10 px-3 py-1.5 touch-pan-y ${
        recessed ? 'bg-[var(--surface-folder-recessed)]' : 'bg-[var(--surface-card)]'
      }`
    : 'zento-card relative z-10 px-3 py-2 touch-pan-y';

  return (
    <div
      className={isLedger ? 'relative overflow-hidden' : 'relative overflow-hidden rounded-2xl'}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-xs font-semibold"
      >
        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
          <Check className="h-4 w-4" /> Complete
        </span>
        {!item.completed && (
          <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
            Snooze <AlarmClock className="h-4 w-4" />
          </span>
        )}
      </div>

      <motion.div
        animate={animControls}
        drag={prefersReduced ? false : 'x'}
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={isLedger ? 0.2 : 0.22}
        dragConstraints={{ left: item.completed ? 0 : -110, right: 110 }}
        onPointerDown={handlePointerDown}
        onPointerCancel={handlePointerCancel}
        onDragEnd={handleSwipeEnd}
        className={surfaceCls}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onCloseSnoozePicker();
              onToggle(item.id);
            }}
            aria-label={item.completed ? `Mark ${item.title} active` : `Complete ${item.title}`}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition hover:bg-current/5 motion-reduce:transition-none"
          >
            {item.completed ? (
              <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--profile-accent-text)' }} />
            ) : (
              <Circle className="h-5 w-5 opacity-65" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onEdit(item)}
            className="min-h-[44px] min-w-0 flex-1 py-1 text-left"
          >
            <div className="flex items-center gap-2">
              {rank && (
                <span
                  aria-label={`Focus rank ${rankIdx! + 1}`}
                  className={
                    isLedger
                      ? 'tabular-nums shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider'
                      : 'tabular-nums shrink-0 rounded-md border border-current/15 bg-current/5 px-1.5 py-0.5 text-[10px] font-bold tracking-wider'
                  }
                  style={
                    isLedger
                      ? { color: 'var(--profile-accent-text)', backgroundColor: 'var(--profile-glow)' }
                      : { color: 'var(--profile-accent-text)' }
                  }
                >
                  {rank}
                </span>
              )}
              <span className={`truncate text-sm font-medium ${item.completed ? 'line-through opacity-65' : ''}`}>
                {item.title}
              </span>
            </div>
            <div className="tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] opacity-70">
              {metaBadge && (
                <span
                  className="max-w-[180px] truncate rounded px-1.5 py-px text-[10px] font-semibold"
                  style={{ color: 'var(--profile-accent-text)', backgroundColor: 'var(--profile-glow)' }}
                >
                  {metaBadge}
                </span>
              )}
              {showCategory && <span>{item.category}</span>}
              {item.planUpdated && !item.completed && (
                <span className="rounded bg-amber-500/15 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  Updated
                </span>
              )}
              {recLabel && (
                <span className="inline-flex items-center gap-0.5 rounded border border-current/15 px-1 py-px text-[10px] font-medium">
                  <Repeat className="h-2.5 w-2.5" />
                  {recLabel}
                </span>
              )}
              {item.snoozeCount > 0 && (
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  Snoozed {item.snoozeCount}x
                </span>
              )}
              {due && (
                <span className={due.overdue ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
                  {due.text}
                </span>
              )}
            </div>
          </button>

          {!item.completed && (
            <button
              type="button"
              onClick={() => onToggleSnoozePicker(item.id)}
              aria-expanded={showPresets}
              aria-label={`Snooze options for ${item.title}`}
              className={
                showSnoozeLabel
                  ? 'flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-current/15 px-2.5 text-xs font-medium opacity-85 hover:opacity-100'
                  : 'flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl opacity-65 transition hover:bg-current/5 hover:opacity-100 motion-reduce:transition-none'
              }
            >
              <AlarmClock className={showSnoozeLabel ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              {showSnoozeLabel && <span className="tabular-nums">Snooze</span>}
            </button>
          )}
        </div>

        {showPresets && (
          <div className="mb-1 mt-1.5 flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-2">
            {SNOOZE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onCloseSnoozePicker();
                  onSnooze(item.id, preset.id);
                }}
                className="tabular-nums min-h-[40px] flex-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 text-xs font-semibold text-amber-700 dark:text-amber-300"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
