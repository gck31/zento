// apps/web/src/components/sync/VisualStepsDrawer.tsx
import { ChevronDown, ListChecks } from 'lucide-react';

export interface VisualStep {
  title: string;
  detail: string;
}

interface Props {
  open: boolean;
  onToggle: () => void;
  accent: string;
  label?: string;
  steps: VisualStep[];
}

export function VisualStepsDrawer({
  open,
  onToggle,
  accent,
  label = 'Visual Steps',
  steps,
}: Props) {
  return (
    <div className="zento-card overflow-hidden" data-no-tab-swipe="true">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold transition hover:bg-current/[0.03] motion-reduce:transition-none"
      >
        <span className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
          <span>{label}</span>
          <span className="tabular-nums rounded-full border border-current/15 px-2 py-0.5 text-[10px] font-medium opacity-70">
            {steps.length} steps
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 opacity-70 transition-transform motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ol className="space-y-2.5 border-t border-current/10 px-4 py-3">
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            return (
              <li key={step.title} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-xs"
                    style={{ backgroundColor: accent }}
                  >
                    {idx + 1}
                  </span>
                  {!isLast && <span aria-hidden="true" className="mt-1 h-full w-px bg-current/15" />}
                </div>
                <div className={`min-w-0 flex-1 ${isLast ? '' : 'pb-1.5'}`}>
                  <div className="text-xs font-semibold leading-snug">{step.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed opacity-75">{step.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
