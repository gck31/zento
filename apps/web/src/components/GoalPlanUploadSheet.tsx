// apps/web/src/components/GoalPlanUploadSheet.tsx
import { useMemo, useRef, useState } from 'react';
import { Check, Copy, FileUp, Sparkles, Upload } from 'lucide-react';
import {
  AI_PLAN_PROMPT_TEMPLATE,
  diffLearningPlan,
  parseLearningPlan,
  type ParsedPlanStep,
} from '../db/learningPlan';
import type { TodoItem } from '../types/todo';
import { BottomSheet } from './BottomSheet';

interface Props {
  goal: TodoItem | null;
  existingSteps: TodoItem[];
  accent: string;
  onClose: () => void;
  onApply: (goalId: string, steps: ParsedPlanStep[]) => Promise<void>;
}

export function GoalPlanUploadSheet({ goal, existingSteps, accent, onClose, onApply }: Props) {
  if (!goal) return null;
  return (
    <GoalPlanUploadSheetBody
      key={`${goal.id}-${existingSteps.length}`}
      goal={goal}
      existingSteps={existingSteps}
      accent={accent}
      onClose={onClose}
      onApply={onApply}
    />
  );
}

function GoalPlanUploadSheetBody({
  goal,
  existingSteps,
  accent,
  onClose,
  onApply,
}: Omit<Props, 'goal'> & { goal: TodoItem }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const preview = useMemo(() => {
    const trimmed = rawText.trim();
    if (!trimmed) return { steps: null, diff: null, error: null };
    try {
      const steps = parseLearningPlan(trimmed);
      const diff = diffLearningPlan(existingSteps, steps);
      return { steps, diff, error: null };
    } catch (err) {
      return {
        steps: null,
        diff: null,
        error: err instanceof Error ? err.message : 'Unable to parse plan.',
      };
    }
  }, [rawText, existingSteps]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setFileName(file.name);
      setRawText(text);
      setApplyError(null);
    } catch {
      setApplyError('Could not read the selected file.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(AI_PLAN_PROMPT_TEMPLATE);
      setCopied(true);
      navigator.vibrate?.(8);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setApplyError('Clipboard blocked. Copy the prompt manually if needed.');
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!preview.steps || applying) return;
    setApplying(true);
    setApplyError(null);
    try {
      navigator.vibrate?.(10);
      await onApply(goal.id, preview.steps);
      onClose();
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Failed to apply plan.');
    } finally {
      setApplying(false);
    }
  }

  const isUpdate = existingSteps.some((s) => s.is_deleted === 0);

  return (
    <BottomSheet
      open
      onClose={onClose}
      backId={`sheet:goal-plan:${goal.id}`}
      ariaLabel={isUpdate ? 'Update learning plan' : 'Import learning plan'}
      title={isUpdate ? 'Update Learning Plan' : 'Import Learning Plan'}
      subtitle={<span className="truncate">{goal.title}</span>}
      onSubmit={handleSubmit}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-current/15 px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!preview.steps || applying}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            <Upload className="h-4 w-4" />
            {applying ? 'Applying...' : isUpdate ? 'Apply Plan Update' : 'Import Plan'}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold"
          >
            <FileUp className="h-4 w-4" />
            <span className="truncate">{fileName ? fileName : 'Upload .json / .md'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />
                <span className="text-emerald-700 dark:text-emerald-300">Prompt Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy AI Prompt</span>
              </>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.md,.markdown,.txt,application/json,text/markdown,text/plain"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
        </div>

        <label className="block space-y-1 text-xs">
          <span className="opacity-75">Paste JSON or Markdown checklist</span>
          <textarea
            data-sheet-autofocus
            rows={7}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setApplyError(null);
            }}
            placeholder={`- [ ] Read chapter 1 | 2026-12-28 | Focus on core concepts\n- [ ] Build mini demo | 2026-12-30 | Apply lessons\n\nor paste { "steps": [{ "key": "ch-1", "title": "..." }] }`}
            className="w-full rounded-xl border border-current/15 bg-transparent px-3 py-2.5 font-mono text-xs leading-relaxed focus:outline-none"
          />
        </label>

        {(preview.error || applyError) && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            {applyError ?? preview.error}
          </div>
        )}

        {preview.diff && preview.steps && (
          <div className="zento-card space-y-2 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--profile-accent-text)' }} />
              <span>Diff Preview</span>
            </div>
            <p className="tabular-nums text-xs leading-relaxed">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                +{preview.diff.counts.added} new
              </span>
              {' · '}
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                {preview.diff.counts.modified} updated
                {preview.diff.counts.modified > 0 ? ' (reverts to todo)' : ''}
              </span>
              {' · '}
              <span className="opacity-80">{preview.diff.counts.unchanged} unchanged</span>
              {' · '}
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                {preview.diff.counts.removed} removed
              </span>
            </p>
            <ul className="max-h-36 space-y-1 overflow-y-auto border-t border-[var(--border-hairline)] pt-2 text-xs">
              {preview.steps.map((step) => {
                const isMod = preview.diff!.modified.some((m) => m.incoming.planStepKey === step.planStepKey);
                const isAdd = preview.diff!.added.some((a) => a.planStepKey === step.planStepKey);
                return (
                  <li key={step.planStepKey} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate">
                      <span className="tabular-nums mr-1.5 opacity-65">{step.planOrder}.</span>
                      {step.title}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        isAdd
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : isMod
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-current/10 opacity-75'
                      }`}
                    >
                      {isAdd ? 'New' : isMod ? 'Updated' : 'Keep'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
