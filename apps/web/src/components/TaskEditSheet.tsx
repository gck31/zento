// apps/web/src/components/TaskEditSheet.tsx
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  RECURRENCE_OPTIONS, fromDateInputValue, resolveDatePresetIso, toDateInputValue, type DuePreset,
} from '../db/recurrence';
import { DEFAULT_DUE_WINDOW, DUE_WINDOW_OPTIONS } from '../db/prioritySort';
import type { DueWindow, ProfileId, RecurrenceRule, TaskBucket, TodoItem } from '../types/todo';
import type { TodoPatch } from '../db/zentoDb';
import { BottomSheet } from './BottomSheet';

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

const WINDOW_CHIP_LABEL: Record<DueWindow, string> = {
  morning: 'Morning',
  afternoon: 'Midday',
  evening: 'Evening',
  night: 'Night',
};

export function TaskEditSheet({ task, accent, onClose, onSave, onDelete }: Props) {
  if (!task) return null;
  return (
    <TaskEditSheetBody
      key={`${task.id}-${task.updated_at}`}
      task={task}
      accent={accent}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}

function TaskEditSheetBody({
  task,
  accent,
  onClose,
  onSave,
  onDelete,
}: Omit<Props, 'task'> & { task: TodoItem }) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [progress, setProgress] = useState(task.progress ?? 0);
  const [profile, setProfile] = useState<ProfileId>(task.profile);
  const [bucket, setBucket] = useState<TaskBucket>(task.bucket);
  const [category, setCategory] = useState(task.category);
  const [dueAt, setDueAt] = useState<string | undefined>(task.dueAt);
  const [dueWindow, setDueWindow] = useState<DueWindow>(task.dueWindow ?? DEFAULT_DUE_WINDOW);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(task.recurrence ?? 'none');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = window.setTimeout(() => setConfirmDelete(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmDelete]);

  const dateVal = toDateInputValue(dueAt);
  const pillCls = (active: boolean) =>
    `min-h-[40px] min-w-[44px] rounded-xl px-3 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-80 hover:opacity-100'
    }`;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
    if (task.bucket === 'goal' && !confirmDelete) {
      setConfirmDelete(true);
      navigator.vibrate?.(8);
      return;
    }
    setSaving(true);
    try {
      await onDelete(task.id);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      backId={`sheet:edit:${task.id}`}
      ariaLabel="Edit task"
      title="Edit Item"
      subtitle={task.snoozeCount > 0 ? <span className="tabular-nums">Snoozed {task.snoozeCount}x</span> : undefined}
      onSubmit={handleSubmit}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={saving}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition motion-reduce:transition-none ${
              confirmDelete
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-rose-500/40 text-rose-600 dark:text-rose-400'
            }`}
          >
            <Trash2 className="h-4 w-4" />
            {confirmDelete ? 'Tap to confirm' : 'Delete'}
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
      }
    >
      <div className="space-y-3">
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
              style={{ accentColor: accent }}
              className="min-h-[44px] w-full py-2"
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
                  {WINDOW_CHIP_LABEL[opt.value]}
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
      </div>
    </BottomSheet>
  );
}
