// apps/web/src/components/TaskComposerSheet.tsx
import { useState } from 'react';
import { Calendar, FolderKanban, Plus, Repeat, Tag } from 'lucide-react';
import {
  RECURRENCE_OPTIONS, formatRecurrenceLabel, fromDateInputValue,
  resolveDatePresetIso, toDateInputValue, type DuePreset,
} from '../db/recurrence';
import { DEFAULT_DUE_WINDOW, DUE_WINDOW_OPTIONS, formatDueWindowLabel } from '../db/prioritySort';
import type { DueWindow, ProfileId, RecurrenceRule, TaskBucket } from '../types/todo';
import { BottomSheet } from './BottomSheet';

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

const WINDOW_CHIP_LABEL: Record<DueWindow, string> = {
  morning: 'Morning',
  afternoon: 'Midday',
  evening: 'Evening',
  night: 'Night',
};

export function TaskComposerSheet(props: Props) {
  if (!props.open) return null;
  return <TaskComposerSheetBody key={props.sessionKey} {...props} />;
}

function TaskComposerSheetBody({
  open,
  profile,
  accent,
  initialTitle,
  defaultBucket,
  lockBucket,
  placeholder,
  onClose,
  onSeal,
}: Props) {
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
    `tabular-nums min-h-[40px] min-w-[44px] rounded-xl px-2.5 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-85 hover:opacity-100'
    }`;

  const togglePicker = (tab: PickerTab) => setActivePicker((cur) => (cur === tab ? null : tab));

  const timeOfDayChips = (
    <div className="space-y-1">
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
            {WINDOW_CHIP_LABEL[opt.value]}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      backId="sheet:composer"
      ariaLabel="New task composer"
      title="New Task"
      subtitle={<span className="capitalize">{profile} · {bucketLabel}</span>}
      onSubmit={handleSubmit}
      footer={
        <div className="flex items-center justify-between gap-2">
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
      }
    >
      <div className="space-y-3">
        <input
          type="text"
          data-sheet-autofocus="true"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={placeholder ?? `What's on your ${profile} mind?`}
          aria-label="Task title"
          className="min-h-[44px] w-full bg-transparent text-base font-semibold placeholder:opacity-55 focus:outline-none"
        />

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add a 1-line note or context (optional)"
          aria-label="Task notes"
          className="min-h-[44px] w-full border-b border-current/10 bg-transparent text-xs placeholder:opacity-55 focus:outline-none"
        />

        {bucket === 'today' && timeOfDayChips}

        {/* Compact horizontal icon-pill bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => togglePicker('due')} aria-expanded={activePicker === 'due'} className={pillCls(activePicker === 'due' || Boolean(dueAt))} style={activePicker === 'due' || dueAt ? { backgroundColor: accent } : undefined}>
            <Calendar className="h-3.5 w-3.5" /><span>{dueLabel}</span>
          </button>
          <button type="button" onClick={() => togglePicker('repeat')} aria-expanded={activePicker === 'repeat'} className={pillCls(activePicker === 'repeat' || recurrence !== 'none')} style={activePicker === 'repeat' || recurrence !== 'none' ? { backgroundColor: accent } : undefined}>
            <Repeat className="h-3.5 w-3.5" /><span>{repeatLabel}</span>
          </button>
          <button type="button" disabled={lockBucket} onClick={() => togglePicker('bucket')} aria-expanded={activePicker === 'bucket'} className={`${pillCls(activePicker === 'bucket')} disabled:opacity-65`} style={activePicker === 'bucket' ? { backgroundColor: accent } : undefined}>
            <FolderKanban className="h-3.5 w-3.5" /><span>{bucketLabel}</span>
          </button>
          <button type="button" onClick={() => togglePicker('tag')} aria-expanded={activePicker === 'tag'} className={pillCls(activePicker === 'tag' || Boolean(category.trim()))} style={activePicker === 'tag' || category.trim() ? { backgroundColor: accent } : undefined}>
            <Tag className="h-3.5 w-3.5" /><span>{tagLabel}</span>
          </button>
        </div>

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
            {bucket !== 'today' && <div className="border-t border-current/10 pt-2">{timeOfDayChips}</div>}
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
      </div>
    </BottomSheet>
  );
}
