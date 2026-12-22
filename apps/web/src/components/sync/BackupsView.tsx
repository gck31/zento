// apps/web/src/components/sync/BackupsView.tsx
import { useRef, useState } from 'react';
import { Download, ShieldCheck, Upload } from 'lucide-react';
import { previewBackupFile, type BackupPreview } from '../../sync/backupPreview';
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
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [previewError, setPreviewError] = useState('');

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setPreviewError('');
    try {
      const info = await previewBackupFile(file);
      setPendingFile(file);
      setPreview(info);
    } catch (e) {
      setPendingFile(null);
      setPreview(null);
      setPreviewError(e instanceof Error ? e.message : 'Could not read backup file.');
    }
  }

  function clearPending() {
    setPendingFile(null);
    setPreview(null);
    setPreviewError('');
  }

  function confirmImport() {
    if (!pendingFile) return;
    const file = pendingFile;
    clearPending();
    onImport(file);
  }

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
              void handleFileSelected(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </section>

      {preview && pendingFile && (
        <section
          role="region"
          aria-label="Confirm backup import"
          className="zento-card space-y-2.5 border border-current/20 p-4"
        >
          <p className="tabular-nums text-xs font-medium leading-relaxed">
            Import <span className="font-semibold">{preview.validCount} items</span> from{' '}
            <span className="break-all font-semibold">{preview.filename}</span>?
            {preview.skippedCount > 0 && (
              <span className="opacity-70"> ({preview.skippedCount} invalid skipped)</span>
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={clearPending}
              disabled={busy}
              className="flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-current/15 px-3 text-xs font-semibold opacity-85 hover:opacity-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmImport}
              disabled={busy}
              className="flex min-h-[40px] flex-1 items-center justify-center rounded-xl px-3 text-xs font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: accent }}
            >
              Confirm
            </button>
          </div>
        </section>
      )}

      {previewError && (
        <p
          role="alert"
          className="zento-card border border-rose-500/35 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400"
        >
          {previewError}
        </p>
      )}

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
