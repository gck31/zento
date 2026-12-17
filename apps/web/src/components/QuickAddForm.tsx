// apps/web/src/components/QuickAddForm.tsx
import { useState } from 'react';
import { Calendar, Plus, Repeat, SlidersHorizontal } from 'lucide-react';
import {
  RECURRENCE_OPTIONS,
  fromDateInputValue,
  resolveDatePresetIso,
  toDateInputValue,
  type DuePreset,
} from '../db/recurrence';
import type { ProfileId, RecurrenceRule, TaskBucket } from '../types/todo';

interface Props {
  profile: ProfileId;
  accent: string;
  title: string;
  onTitle: (v: string) => void;
  notes: string;
  onNotes: (v: string) => void;
  bucket: TaskBucket;
  onBucket: (b: TaskBucket) => void;
  dueAt: string | undefined;
  onDueAt: (iso: string | undefined) => void;
  recurrence: RecurrenceRule;
  onRecurrence: (r: RecurrenceRule) => void;
  category: string;
  onCategory: (c: string) => void;
  lockBucket: boolean;
  activeCount: number;
  placeholder?: string;
  onSubmit: (e: React.FormEvent) => void;
  autoFocus?: boolean;
}

const DUE_CHIPS: { id: DuePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next_week', label: 'Next Week' },
];

export function QuickAddForm(p: Props) {
  const [showOptions, setShowOptions] = useState(false);
  const dateInputVal = toDateInputValue(p.dueAt);
  const categoryPresets = p.profile === 'work' ? ['Sprint', 'Meeting', 'Review'] : ['Life', 'Health', 'Errand'];
  const chipCls = (active: boolean) =>
    `min-h-[40px] min-w-[44px] rounded-xl px-2.5 text-xs font-medium transition motion-reduce:transition-none ${
      active ? 'text-white shadow-sm' : 'border border-current/15 opacity-80 hover:opacity-100'
    }`;

  return (
    <form onSubmit={p.onSubmit} className="zento-card space-y-2.5 p-3.5">
      <div className="flex gap-2">
        <input
          type="text"
          autoFocus={p.autoFocus}
          value={p.title}
          onChange={(e) => p.onTitle(e.target.value)}
          placeholder={p.placeholder ?? `Add a ${p.profile} item... (works offline)`}
          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShowOptions((v) => !v)}
          aria-expanded={showOptions}
          aria-label="Toggle notes, date, recurrence, and category options"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-current/15 opacity-80 hover:opacity-100"
          style={showOptions ? { borderColor: p.accent, color: 'var(--profile-accent-text)' } : undefined}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="submit"
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white"
          style={{ backgroundColor: p.accent }}
        >
          <Plus className="h-4 w-4" />
          Seal
        </button>
      </div>

      {/* Quick Due Date & Recurrence chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Calendar className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
        {DUE_CHIPS.map((c) => {
          const presetIso = resolveDatePresetIso(c.id);
          const isMatch = dateInputVal !== '' && dateInputVal === toDateInputValue(presetIso);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => p.onDueAt(isMatch ? undefined : presetIso)}
              className={chipCls(isMatch)}
              style={isMatch ? { backgroundColor: p.accent } : undefined}
            >
              {c.label}
            </button>
          );
        })}
        <input
          type="date"
          aria-label="Custom due date"
          value={dateInputVal}
          onChange={(e) => p.onDueAt(fromDateInputValue(e.target.value))}
          className="tabular-nums min-h-[40px] rounded-xl border border-current/15 bg-transparent px-2 text-xs [color-scheme:light] focus:outline-none dark:[color-scheme:dark]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Repeat className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
        {RECURRENCE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => p.onRecurrence(opt.value)}
            className={chipCls(p.recurrence === opt.value)}
            style={p.recurrence === opt.value ? { backgroundColor: p.accent } : undefined}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {showOptions && (
        <div className="space-y-2 border-t border-current/10 pt-2">
          <textarea
            rows={2}
            value={p.notes}
            onChange={(e) => p.onNotes(e.target.value)}
            placeholder="Scratchpad notes or details (optional)"
            aria-label="Notes"
            className="w-full rounded-xl border border-current/15 bg-transparent px-3 py-2 text-xs focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {categoryPresets.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => p.onCategory(cat)}
                className={chipCls(p.category === cat)}
                style={p.category === cat ? { backgroundColor: p.accent } : undefined}
              >
                {cat}
              </button>
            ))}
            <input
              type="text"
              value={p.category}
              onChange={(e) => p.onCategory(e.target.value)}
              placeholder="Custom tag"
              aria-label="Task category"
              className="min-h-[40px] min-w-[110px] flex-1 rounded-xl border border-current/15 bg-transparent px-3 text-xs focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs">
        {p.lockBucket ? (
          <span className="opacity-70">Routes to this view</span>
        ) : (
          <div className="flex gap-1.5">
            {(['today', 'inbox', 'goal'] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => p.onBucket(b)}
                className={chipCls(p.bucket === b)}
                style={p.bucket === b ? { backgroundColor: p.accent } : undefined}
              >
                {b === 'goal' ? 'Goal' : b === 'inbox' ? 'Ideas' : 'Today'}
              </button>
            ))}
          </div>
        )}
        <span className="tabular-nums opacity-70">{p.activeCount} active</span>
      </div>
    </form>
  );
}
