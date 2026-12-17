// apps/web/src/components/sync/BackupsView.tsx
import { useRef } from 'react';
import { Download, ShieldCheck, Upload } from 'lucide-react';
import { VisualStepsDrawer, type VisualStep } from './VisualStepsDrawer';

interface Props {
  accent: string;
  activeCount: number;
  totalCount: number;
  pending: number;
  busy: boolean;
  message: string;
  stepsOpen: boolean;
  onToggleSteps: () => void;
  onExport: () => void;
  onImport: (file: File | undefined) => void;
}

const BACKUP_STEPS: VisualStep[] = [
  {
    title: 'Export JSON Snapshot',
    detail:
      'Saves every local task, goal, idea, and sync timestamp into a portable zento-backup-YYYY-MM-DD.json file.',
  },
  {
    title: 'Keep or move the file anywhere',
    detail:
      'Works with zero server running—airdrop, email, or store your snapshot on Drive or desktop anytime.',
  },
  {
    title: 'Import JSON Backup safely',
    detail:
      'Imports merge non-destructively by updated_at (newer wins) and mark restored items pending for your next LAN sync.',
  },
];

export function BackupsView({
  accent,
  activeCount,
  totalCount,
  pending,
  busy,
  message,
  stepsOpen,
  onToggleSteps,
  onExport,
  onImport,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3" data-no-tab-swipe="true">
      {/* Local Item Telemetry */}
      <section className="zento-card grid grid-cols-3 divide-x divide-current/10 py-3 text-center">
        <div className="px-2">
          <div className="tabular-nums text-xl font-semibold">{activeCount}</div>
          <div className="text-[11px] opacity-65">Active Items</div>
        </div>
        <div className="px-2">
          <div className="tabular-nums text-xl font-semibold">{totalCount}</div>
          <div className="text-[11px] opacity-65">Snapshot Rows</div>
        </div>
        <div className="px-2">
          <div
            className="tabular-nums text-xl font-semibold"
            style={pending > 0 ? { color: 'var(--profile-accent-text)' } : undefined}
          >
            {pending}
          </div>
          <div className="text-[11px] opacity-65">Pending Sync</div>
        </div>
      </section>

      {/* Export & Import Cards */}
      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="zento-card flex flex-col justify-between gap-3 p-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Export JSON Snapshot</h3>
            <p className="tabular-nums text-xs leading-relaxed opacity-75">
              Download all {totalCount} local records as a portable JSON file.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              navigator.vibrate?.(8);
              onExport();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-white transition active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none"
            style={{ backgroundColor: accent }}
          >
            <Download className="h-4 w-4" />
            <span>Export JSON</span>
          </button>
        </div>

        <div className="zento-card flex flex-col justify-between gap-3 p-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Import JSON Backup</h3>
            <p className="text-xs leading-relaxed opacity-75">
              Merge tasks from another device without overwriting newer edits.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              navigator.vibrate?.(8);
              fileRef.current?.click();
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-current/15 text-xs font-semibold transition hover:border-current/30 disabled:opacity-60 motion-reduce:transition-none"
          >
            <Upload className="h-4 w-4" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              onImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </section>

      {message && (
        <p
          role="status"
          className="zento-card tabular-nums px-4 py-2.5 text-xs leading-relaxed opacity-85"
        >
          {message}
        </p>
      )}

      {/* Offline Safety Note */}
      <section className="zento-card flex items-start gap-2.5 p-3.5">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0"
          style={{ color: 'var(--profile-accent-text)' }}
        />
        <p className="text-xs leading-relaxed opacity-80">
          Your device&apos;s local database is always the primary source of truth. Backups work completely offline with no sync server needed—restored items keep the newest{' '}
          <code className="text-[11px]">updated_at</code> timestamp and queue automatically for your next sync.
        </p>
      </section>

      <VisualStepsDrawer
        open={stepsOpen}
        onToggle={onToggleSteps}
        accent={accent}
        steps={BACKUP_STEPS}
      />
    </div>
  );
}
