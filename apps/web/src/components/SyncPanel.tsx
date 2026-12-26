// apps/web/src/components/SyncPanel.tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { HardDrive, RefreshCw, Smartphone } from 'lucide-react';
import { db } from '../db/zentoDb';
import { exportBackup, importBackup } from '../sync/backup';
import { discoverLanServerUrl } from '../sync/lanDiscovery';
import {
  LAST_SYNC_KEY,
  SYNC_TOKEN_KEY,
  SYNC_URL_KEY,
  normalizeServerUrl,
  saveServerUrl,
  saveSyncToken,
} from '../sync/syncConfig';
import { checkHealth, syncNow } from '../sync/syncService';
import { BACK_PRIORITY } from '../hooks/backStack';
import { useBackHandler } from '../hooks/useBackUnwind';
import { useSessionState } from '../hooks/useSessionState';
import type { QuoteCadence } from '../db/quoteSanctuary';
import { BackupsView } from './sync/BackupsView';
import { DeviceWidgetsView } from './sync/DeviceWidgetsView';
import { SyncModeView } from './sync/SyncModeView';

export type SyncHubMode = 'sync' | 'device' | 'backups';

const APP_VERSION = '0.3.0';

interface Props {
  accent: string;
  dynamicAppIcon: boolean;
  onToggleDynamicAppIcon: (enabled: boolean) => void;
  quoteCadence: QuoteCadence;
  onChangeQuoteCadence: (cadence: QuoteCadence) => void;
  onPreviewQuote: () => void;
}

const MODES: { id: SyncHubMode; label: string; Icon: typeof RefreshCw }[] = [
  { id: 'sync', label: 'Sync', Icon: RefreshCw },
  { id: 'device', label: 'Device', Icon: Smartphone },
  { id: 'backups', label: 'Backups', Icon: HardDrive },
];

export function SyncPanel({
  accent,
  dynamicAppIcon,
  onToggleDynamicAppIcon,
  quoteCadence,
  onChangeQuoteCadence,
  onPreviewQuote,
}: Props) {
  const isSyncMode = useCallback(
    (v: string | null): v is SyncHubMode => v === 'sync' || v === 'device' || v === 'backups',
    [],
  );
  const [mode, setMode] = useSessionState<SyncHubMode>('zento_sync_mode', 'sync', isSyncMode);
  const [serverOpen, setServerOpen] = useState(false);
  const [confirmClearServer, setConfirmClearServer] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [tokenDraft, setTokenDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ checked: number; total: number } | null>(null);
  const [message, setMessage] = useState('');

  const scanCtrlRef = useRef<AbortController | null>(null);
  const serverOpenRef = useRef(serverOpen);
  const stepsOpenRef = useRef(stepsOpen);

  useEffect(() => {
    serverOpenRef.current = serverOpen;
    stepsOpenRef.current = stepsOpen;
  }, [serverOpen, stepsOpen]);

  const pending = useLiveQuery(() => db.todos.where('_dirty').equals(1).count(), [], 0);
  const activeCount = useLiveQuery(() => db.todos.filter((t) => t.is_deleted === 0).count(), [], 0);
  const totalCount = useLiveQuery(() => db.todos.count(), [], 0);
  const savedUrl = useLiveQuery(async () => (await db.meta.get(SYNC_URL_KEY))?.value ?? '', [], '');
  const savedToken = useLiveQuery(async () => (await db.meta.get(SYNC_TOKEN_KEY))?.value ?? '', [], '');
  const lastSync = useLiveQuery(async () => (await db.meta.get(LAST_SYNC_KEY))?.value ?? '', [], '');

  const urlValue = draft ?? savedUrl;
  const tokenValue = tokenDraft ?? savedToken;
  const normalized = normalizeServerUrl(urlValue);
  const scanning = scanProgress !== null;

  useEffect(() => {
    return () => {
      scanCtrlRef.current?.abort();
    };
  }, []);

  const syncBackStage = scanning
    ? 'scan'
    : serverOpen
      ? 'server'
      : stepsOpen
        ? 'steps'
        : mode !== 'sync'
          ? `mode:${mode}`
          : 'idle';

  useBackHandler({
    id: `sync:${syncBackStage}`,
    priority: BACK_PRIORITY.INLINE_SUBMODE,
    active: syncBackStage !== 'idle',
    onBack: () => {
      if (scanCtrlRef.current) {
        scanCtrlRef.current.abort();
        scanCtrlRef.current = null;
        setScanProgress(null);
        return true;
      }
      if (serverOpenRef.current) {
        setServerOpen(false);
        return true;
      }
      if (stepsOpenRef.current) {
        setStepsOpen(false);
        return true;
      }
      if (mode !== 'sync') {
        setMode('sync');
        setStepsOpen(false);
        setMessage('');
        return true;
      }
      return false;
    },
  });

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    try {
      setMessage(await fn());
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!confirmClearServer) return;
    const t = window.setTimeout(() => setConfirmClearServer(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmClearServer]);

  const save = () => {
    if (savedUrl && !urlValue.trim() && !confirmClearServer) {
      setConfirmClearServer(true);
      navigator.vibrate?.(8);
      setMessage('Tap again to clear the saved sync server URL.');
      return;
    }
    setConfirmClearServer(false);
    void run(async () => {
      const saved = await saveServerUrl(urlValue);
      await saveSyncToken(tokenValue);
      setDraft(null);
      setTokenDraft(null);
      return saved ? `Saved ${saved}` : 'Server URL cleared';
    });
  };

  const test = () =>
    void run(async () =>
      normalized && (await checkHealth(normalized))
        ? `Reachable: ${normalized}`
        : 'Cannot reach server. Check the IP and that the sync server is running.',
    );

  const scanLan = () => {
    if (scanCtrlRef.current) {
      scanCtrlRef.current.abort();
      scanCtrlRef.current = null;
      return;
    }
    const ctrl = new AbortController();
    scanCtrlRef.current = ctrl;
    void run(async () => {
      setScanProgress({ checked: 0, total: 506 });
      setMessage('Scanning Wi-Fi for Zento sync server...');
      try {
        const found = await discoverLanServerUrl({
          savedUrl: normalized || savedUrl,
          signal: ctrl.signal,
          onProgress: (checked, total) => setScanProgress({ checked, total }),
        });
        if (ctrl.signal.aborted) return 'Wi-Fi scan cancelled.';
        if (!found) {
          return 'No sync server found on 192.168.0.x / 192.168.1.x. Check same Wi-Fi & firewall.';
        }
        await saveServerUrl(found);
        setDraft(null);
        return `Found & saved ${found}`;
      } finally {
        scanCtrlRef.current = null;
        setScanProgress(null);
      }
    });
  };

  const sync = () =>
    void run(async () => {
      if (draft !== null) await saveServerUrl(draft);
      if (tokenDraft !== null) await saveSyncToken(tokenDraft);
      setDraft(null);
      setTokenDraft(null);
      if (!normalized && !savedUrl) {
        setServerOpen(true);
        return 'Enter your host server address below or tap Scan Wi-Fi Server.';
      }
      const r = await syncNow();
      return r.ok
        ? `Synced: pushed ${r.pushed}, pulled ${r.pulled}, server total ${r.stats.total}`
        : r.error;
    });

  const doExport = () => void run(async () => `Exported ${await exportBackup()} items`);

  const doImport = (file: File | undefined) => {
    if (!file) return;
    void run(async () => {
      const r = await importBackup(file);
      return `Imported ${r.imported}, skipped ${r.skipped} (marked pending for sync)`;
    });
  };

  return (
    <div className="space-y-3">
      {/* 3-Mode Segmented Switcher */}
      <div
        role="tablist"
        aria-label="Sync Hub sections"
        className="zento-card flex gap-1.5 p-1.5"
      >
        {MODES.map(({ id, label, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (mode === id) return;
                navigator.vibrate?.(6);
                setMode(id);
                setStepsOpen(false);
                setMessage('');
              }}
              className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-center text-[11px] font-semibold leading-tight transition sm:px-3 sm:text-xs motion-reduce:transition-none ${
                active ? 'text-white shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
              style={active ? { backgroundColor: accent } : undefined}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {mode === 'sync' && (
        <SyncModeView
          accent={accent}
          pending={pending}
          lastSync={lastSync}
          savedUrl={savedUrl}
          savedToken={savedToken}
          urlValue={urlValue}
          tokenValue={tokenValue}
          normalized={normalized}
          busy={busy}
          scanning={scanning}
          scanProgress={scanProgress}
          message={message}
          serverOpen={serverOpen}
          confirmClearServer={confirmClearServer}
          stepsOpen={stepsOpen}
          onToggleServer={() => setServerOpen((v) => !v)}
          onToggleSteps={() => setStepsOpen((v) => !v)}
          onUrlChange={(v) => {
            setConfirmClearServer(false);
            setDraft(v);
          }}
          onTokenChange={setTokenDraft}
          onSave={save}
          onTest={test}
          onScan={scanLan}
          onSync={sync}
        />
      )}

      {mode === 'device' && (
        <DeviceWidgetsView
          accent={accent}
          version={APP_VERSION}
          dynamicAppIcon={dynamicAppIcon}
          onToggleDynamicAppIcon={onToggleDynamicAppIcon}
          quoteCadence={quoteCadence}
          onChangeQuoteCadence={onChangeQuoteCadence}
          onPreviewQuote={onPreviewQuote}
          stepsOpen={stepsOpen}
          onToggleSteps={() => setStepsOpen((v) => !v)}
        />
      )}

      {mode === 'backups' && (
        <BackupsView
          accent={accent}
          activeCount={activeCount}
          totalCount={totalCount}
          pending={pending}
          busy={busy}
          message={message}
          stepsOpen={stepsOpen}
          onToggleSteps={() => setStepsOpen((v) => !v)}
          onExport={doExport}
          onImport={doImport}
        />
      )}
    </div>
  );
}
