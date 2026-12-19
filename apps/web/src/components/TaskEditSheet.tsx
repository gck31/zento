// apps/web/src/components/TaskEditSheet.tsx
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { Trash2, X } from 'lucide-react';
import {
  RECURRENCE_OPTIONS,
  fromDateInputValue,
  resolveDatePresetIso,
  toDateInputValue,
  type DuePreset,
} from '../db/recurrence';
import { DEFAULT_DUE_WINDOW, DUE_WINDOW_OPTIONS } from '../db/prioritySort';
import type { DueWindow, ProfileId, RecurrenceRule, TaskBucket, TodoItem } from '../types/todo';
import type { TodoPatch } from '../db/zentoDb';

interface Props {
  task: TodoItem | null;
  accent: string;
  onClose: () => void;
  onSave: (id: string, patch: TodoPatch) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const DUE_PRESETS: { id: DuePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

export function TaskEditSheet({ task, accent, onClose, onSave, onDelete }: Props) {
  if (!task || typeof document === 'undefined') return null;
  return createPortal(
    <TaskEditSheetBody
      key={`${task.id}-${task.updated_at}`}
      task={task}
      accent={accent}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />,
    document.body,
  );
}

function TaskEditSheetBody({
  task,
  accent,
  onClose,
  onSave,
  onDelete,
}: Omit<Props, 'task'> & { task: TodoItem }) {
  const prefersReduced = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [progress, setProgress] = useState(task.progress ?? 0);
  const [profile, setProfile] = useState<ProfileId>(task.profile);
  const [bucket, setBucket] = useState<TaskBucket>(task.bucket);
  const [category, setCategory] = useState(task.category);
  const [dueAt, setDueAt] = useState<string | undefined>(task.dueAt);
  const [dueWindow, setDueWindow] = useState<DueWindow>(task.dueWindow ?? DEFAULT_DUE_WINDOW);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(task.recurrence ?? 'none');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onBack = (e: Event) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener('zento:android-back', onBack);
    return () => window.removeEventListener('zento:android-back', onBack);
  }, [onClose]);

  const dateVal = toDateInputValue(dueAt);
  const pillCls = (active: boolean) =>
    `min-h-[40px] min-w-[44px] rounded-xl px-3 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-80 hover:opacity-100'
    }`;

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    const atTop = (scrollRef.current?.scrollTop ?? 0) <= 2;
    if (atTop && (info.offset.y > 80 || info.velocity.y > 450)) {
      onClose();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave(task.id, {
        title,
        notes,
        progress: bucket === 'goal' ? progress : task.progress,
        profile,
        bucket,
        category,
        dueAt,
        dueWindow: dueAt ? dueWindow : undefined,
        recurrence,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (saving) return;
    setSaving(true);
    try {
      await onDelete(task.id);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit task"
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
          <div>
            <h2 className="text-base font-semibold">Edit Item</h2>
            {task.snoozeCount > 0 && (
              <p className="tabular-nums text-[11px] opacity-70">Snoozed {task.snoozeCount}x</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit sheet"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-current/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block space-y-1 text-xs">
            <span className="opacity-70">Title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:outline-none"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="opacity-70">Notes / Scratchpad</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional context, checklist, or links"
              className="w-full rounded-xl border border-current/15 bg-transparent px-3.5 py-2 text-xs focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-xs opacity-70">Profile</span>
              <div className="flex gap-1.5">
                {(['personal', 'work'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProfile(p)}
                    className={`${pillCls(profile === p)} flex-1 capitalize`}
                    style={
                      profile === p
                        ? { backgroundColor: p === 'work' ? '#7C3AED' : '#2D6A4F' }
                        : undefined
                    }
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="space-y-1 text-xs">
              <span className="opacity-70">Category</span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-current/15 bg-transparent px-3 text-xs focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-1">
            <span className="text-xs opacity-70">Bucket</span>
            <div className="flex flex-wrap gap-1.5">
              {(['today', 'inbox', 'goal'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBucket(b)}
                  className={pillCls(bucket === b)}
                  style={bucket === b ? { backgroundColor: accent } : undefined}
                >
                  {b === 'goal' ? 'Goal' : b === 'inbox' ? 'Ideas' : 'Today'}
                </button>
              ))}
            </div>
          </div>

          {bucket === 'goal' && (
            <div className="space-y-1.5 rounded-xl border border-current/10 p-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="opacity-70">Goal Progress</span>
                <span className="tabular-nums font-semibold">{progress}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                aria-label="Goal progress percentage"
                className="h-6 w-full accent-current"
              />
            </div>
          )}

          <div className="space-y-1">
            <span className="text-xs opacity-70">Due Date</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {DUE_PRESETS.map((c) => {
                const presetIso = resolveDatePresetIso(c.id);
                const match = dateVal !== '' && dateVal === toDateInputValue(presetIso);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDueAt(presetIso)}
                    className={pillCls(match)}
                    style={match ? { backgroundColor: accent } : undefined}
                  >
                    {c.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setDueAt(undefined)}
                className={pillCls(!dueAt)}
                style={!dueAt ? { backgroundColor: accent } : undefined}
              >
                None
              </button>
              <input
                type="date"
                aria-label="Edit due date"
                value={dateVal}
                onChange={(e) => setDueAt(fromDateInputValue(e.target.value))}
                className="tabular-nums min-h-[40px] rounded-xl border border-current/15 bg-transparent px-2 text-xs [color-scheme:light] focus:outline-none dark:[color-scheme:dark]"
              />
            </div>
            <div className="pt-1">
              <span className="text-[11px] opacity-70">Time of Day</span>
              <div className="mt-1 grid grid-cols-4 gap-1.5">
                {DUE_WINDOW_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={dueWindow === opt.value}
                    onClick={() => {
                      setDueWindow(opt.value);
                      if (!dueAt) setDueAt(resolveDatePresetIso('today'));
                    }}
                    className={`${pillCls(dueWindow === opt.value)} px-1 text-center`}
                    style={dueWindow === opt.value ? { backgroundColor: accent } : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-xs opacity-70">Recurrence</span>
            <div className="flex flex-wrap gap-1.5">
              {RECURRENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRecurrence(opt.value)}
                  className={pillCls(recurrence === opt.value)}
                  style={recurrence === opt.value ? { backgroundColor: accent } : undefined}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={saving}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 px-4 text-sm font-semibold text-rose-500 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-60"
              style={{ backgroundColor: accent }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
