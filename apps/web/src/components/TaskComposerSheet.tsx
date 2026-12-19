// apps/web/src/components/TaskComposerSheet.tsx
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { Calendar, FolderKanban, Plus, Repeat, Tag, X } from 'lucide-react';
import {
  RECURRENCE_OPTIONS,
  formatRecurrenceLabel,
  fromDateInputValue,
  resolveDatePresetIso,
  toDateInputValue,
  type DuePreset,
} from '../db/recurrence';
import { DEFAULT_DUE_WINDOW, DUE_WINDOW_OPTIONS, formatDueWindowLabel } from '../db/prioritySort';
import type { DueWindow, ProfileId, RecurrenceRule, TaskBucket } from '../types/todo';

export interface ComposerDraft {
  title: string;
  notes: string;
  dueAt: string | undefined;
  dueWindow: DueWindow;
  recurrence: RecurrenceRule;
  bucket: TaskBucket;
  category: string;
}

interface Props {
  open: boolean;
  sessionKey: number;
  profile: ProfileId;
  accent: string;
  initialTitle: string;
  defaultBucket: TaskBucket;
  lockBucket: boolean;
  placeholder?: string;
  onClose: () => void;
  onSeal: (draft: ComposerDraft) => Promise<void>;
}

type PickerTab = 'due' | 'repeat' | 'bucket' | 'tag';

const DUE_CHIPS: { id: DuePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

export function TaskComposerSheet(props: Props) {
  if (!props.open || typeof document === 'undefined') return null;
  return createPortal(
    <TaskComposerSheetBody key={props.sessionKey} {...props} />,
    document.body,
  );
}

function TaskComposerSheetBody({
  profile,
  accent,
  initialTitle,
  defaultBucket,
  lockBucket,
  placeholder,
  onClose,
  onSeal,
}: Props) {
  const prefersReduced = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(initialTitle);
  const [notes, setNotes] = useState('');
  const [dueAt, setDueAt] = useState<string | undefined>(
    defaultBucket === 'today' ? resolveDatePresetIso('today') : undefined,
  );
  const [dueWindow, setDueWindow] = useState<DueWindow>(DEFAULT_DUE_WINDOW);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>('none');
  const [bucket, setBucket] = useState<TaskBucket>(defaultBucket);
  const [category, setCategory] = useState('');
  const [activePicker, setActivePicker] = useState<PickerTab | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onBack = (e: Event) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('zento:android-back', onBack);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('zento:android-back', onBack);
    };
  }, [onClose]);

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    const atTop = (scrollRef.current?.scrollTop ?? 0) <= 2;
    if (atTop && (info.offset.y > 80 || info.velocity.y > 450)) {
      onClose();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean || saving) return;
    setSaving(true);
    try {
      await onSeal({ title: clean, notes, dueAt, dueWindow, recurrence, bucket, category });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  const dateVal = toDateInputValue(dueAt);
  const categoryPresets = profile === 'work' ? ['Sprint', 'Meeting', 'Review'] : ['Life', 'Health', 'Errand'];
  const bucketLabel = bucket === 'goal' ? 'Goal' : bucket === 'inbox' ? 'Ideas' : 'Today';
  const dueLabel = dueAt
    ? `${new Date(dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${formatDueWindowLabel(dueWindow)}`
    : 'Due';
  const repeatLabel = formatRecurrenceLabel(recurrence) || 'Repeat';
  const tagLabel = category.trim() || 'Tag';

  const pillCls = (active: boolean) =>
    `tabular-nums flex min-h-[40px] min-w-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-85 hover:opacity-100'
    }`;

  const chipCls = (active: boolean) =>
    `tabular-nums min-h-[40px] min-w-[44px] rounded-xl px-3 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-85 hover:opacity-100'
    }`;

  const togglePicker = (tab: PickerTab) => setActivePicker((cur) => (cur === tab ? null : tab));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="New task composer"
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
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <input
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={placeholder ?? `What's on your ${profile} mind?`}
              aria-label="Task title"
              className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base font-semibold placeholder:opacity-50 focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task composer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/15 opacity-80 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add a 1-line note or context (optional)"
            aria-label="Task notes"
            className="min-h-[38px] w-full border-b border-current/10 bg-transparent pb-2 text-xs placeholder:opacity-55 focus:outline-none"
          />

          {/* Compact horizontal icon-pill bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => togglePicker('due')}
              aria-expanded={activePicker === 'due'}
              className={pillCls(activePicker === 'due' || Boolean(dueAt))}
              style={activePicker === 'due' || dueAt ? { backgroundColor: accent } : undefined}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>{dueLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => togglePicker('repeat')}
              aria-expanded={activePicker === 'repeat'}
              className={pillCls(activePicker === 'repeat' || recurrence !== 'none')}
              style={activePicker === 'repeat' || recurrence !== 'none' ? { backgroundColor: accent } : undefined}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>{repeatLabel}</span>
            </button>

            <button
              type="button"
              disabled={lockBucket}
              onClick={() => togglePicker('bucket')}
              aria-expanded={activePicker === 'bucket'}
              className={`${pillCls(activePicker === 'bucket')} disabled:opacity-65`}
              style={activePicker === 'bucket' ? { backgroundColor: accent } : undefined}
            >
              <FolderKanban className="h-3.5 w-3.5" />
              <span>{bucketLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => togglePicker('tag')}
              aria-expanded={activePicker === 'tag'}
              className={pillCls(activePicker === 'tag' || Boolean(category.trim()))}
              style={activePicker === 'tag' || category.trim() ? { backgroundColor: accent } : undefined}
            >
              <Tag className="h-3.5 w-3.5" />
              <span>{tagLabel}</span>
            </button>
          </div>

          {/* Single active compact picker */}
          {activePicker === 'due' && (
            <div className="space-y-2 rounded-2xl border border-current/10 p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {DUE_CHIPS.map((c) => {
                  const presetIso = resolveDatePresetIso(c.id);
                  const match = dateVal !== '' && dateVal === toDateInputValue(presetIso);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setDueAt(match ? undefined : presetIso)}
                      className={chipCls(match)}
                      style={match ? { backgroundColor: accent } : undefined}
                    >
                      {c.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setDueAt(undefined)}
                  className={chipCls(!dueAt)}
                  style={!dueAt ? { backgroundColor: accent } : undefined}
                >
                  None
                </button>
                <input
                  type="date"
                  aria-label="Custom due date"
                  value={dateVal}
                  onChange={(e) => setDueAt(fromDateInputValue(e.target.value))}
                  className="tabular-nums min-h-[40px] rounded-xl border border-current/15 bg-transparent px-2 text-xs [color-scheme:light] focus:outline-none dark:[color-scheme:dark]"
                />
              </div>
              <div className="space-y-1 border-t border-current/10 pt-2">
                <span className="text-[11px] font-medium opacity-70">Time of Day</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {DUE_WINDOW_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={dueWindow === opt.value}
                      onClick={() => {
                        setDueWindow(opt.value);
                        if (!dueAt) setDueAt(resolveDatePresetIso('today'));
                      }}
                      className={`${chipCls(dueWindow === opt.value)} px-1 text-center`}
                      style={dueWindow === opt.value ? { backgroundColor: accent } : undefined}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activePicker === 'repeat' && (
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-current/10 p-2.5">
              {RECURRENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRecurrence(opt.value)}
                  className={chipCls(recurrence === opt.value)}
                  style={recurrence === opt.value ? { backgroundColor: accent } : undefined}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {activePicker === 'bucket' && !lockBucket && (
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-current/10 p-2.5">
              {(['today', 'inbox', 'goal'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBucket(b)}
                  className={chipCls(bucket === b)}
                  style={bucket === b ? { backgroundColor: accent } : undefined}
                >
                  {b === 'goal' ? 'Goal' : b === 'inbox' ? 'Ideas' : 'Today'}
                </button>
              ))}
            </div>
          )}

          {activePicker === 'tag' && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-current/10 p-2.5">
              {categoryPresets.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(category === cat ? '' : cat)}
                  className={chipCls(category === cat)}
                  style={category === cat ? { backgroundColor: accent } : undefined}
                >
                  {cat}
                </button>
              ))}
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Custom tag"
                aria-label="Custom tag"
                className="min-h-[40px] min-w-[110px] flex-1 rounded-xl border border-current/15 bg-transparent px-3 text-xs focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs capitalize opacity-65">
              {profile} · {bucketLabel}
            </span>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-white shadow-md disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              <Plus className="h-4 w-4" />
              <span>Seal Task</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
