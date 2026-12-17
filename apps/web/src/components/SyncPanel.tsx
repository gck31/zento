// apps/web/src/components/SyncPanel.tsx
import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Radar, RefreshCw, Sparkles, Upload, Wifi } from 'lucide-react';
import { db } from '../db/zentoDb';
import {
  LAST_SYNC_KEY,
  SYNC_TOKEN_KEY,
  SYNC_URL_KEY,
  normalizeServerUrl,
  saveServerUrl,
  saveSyncToken,
} from '../sync/syncConfig';
import { checkHealth, syncNow } from '../sync/syncService';
import { discoverLanServerUrl } from '../sync/lanDiscovery';
import { exportBackup, importBackup } from '../sync/backup';

interface Props {
  accent: string;
  dynamicAppIcon: boolean;
  onToggleDynamicAppIcon: (enabled: boolean) => void;
}

const btn =
  'flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-sm font-medium';

export function SyncPanel({ accent, dynamicAppIcon, onToggleDynamicAppIcon }: Props) {
  const pending = useLiveQuery(() => db.todos.where('_dirty').equals(1).count(), [], 0);
  const savedUrl = useLiveQuery(async () => (await db.meta.get(SYNC_URL_KEY))?.value ?? '', [], '');
  const savedToken = useLiveQuery(async () => (await db.meta.get(SYNC_TOKEN_KEY))?.value ?? '', [], '');
  const lastSync = useLiveQuery(async () => (await db.meta.get(LAST_SYNC_KEY))?.value ?? '', [], '');
  const [draft, setDraft] = useState<string | null>(null);
  const [tokenDraft, setTokenDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanProgress, setScanProgress] = useState<{ checked: number; total: number } | null>(null);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const scanCtrlRef = useRef<AbortController | null>(null);

  const urlValue = draft ?? savedUrl;
  const tokenValue = tokenDraft ?? savedToken;
  const normalized = normalizeServerUrl(urlValue);
  const scanning = scanProgress !== null;

  useEffect(() => {
    const onBack = (e: Event) => {
      if (e.defaultPrevented || !scanCtrlRef.current) return;
      scanCtrlRef.current.abort();
      scanCtrlRef.current = null;
      e.preventDefault();
    };
    window.addEventListener('zento:android-back', onBack);
    return () => {
      window.removeEventListener('zento:android-back', onBack);
      scanCtrlRef.current?.abort();
    };
  }, []);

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

  const save = () =>
    run(async () => {
      const saved = await saveServerUrl(urlValue);
      await saveSyncToken(tokenValue);
      setDraft(null);
      setTokenDraft(null);
      return saved ? `Saved ${saved}` : 'Server URL cleared';
    });

  const test = () =>
    run(async () =>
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
    run(async () => {
      if (draft !== null) await saveServerUrl(draft);
      if (tokenDraft !== null) await saveSyncToken(tokenDraft);
      setDraft(null);
      setTokenDraft(null);
      const r = await syncNow();
      return r.ok
        ? `Synced: pushed ${r.pushed}, pulled ${r.pulled}, server total ${r.stats.total}`
        : r.error;
    });

  const doImport = (file: File | undefined) =>
    file &&
    run(async () => {
      const r = await importBackup(file);
      return `Imported ${r.imported}, skipped ${r.skipped} (marked pending for sync)`;
    });

  return (
    <section className="zento-card space-y-4 p-4">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Wifi className="h-4 w-4" /> LAN Sync
        </h2>
        <p className="text-xs leading-relaxed opacity-75">
          Run <code>scripts/start-sync-server.ps1</code> (Windows),{' '}
          <code>scripts/start-sync-server.sh</code> (Mac), or Docker Compose, then enter one of the
          printed addresses. Everything keeps working offline; sync only merges when you tap Sync
          Now.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <div className="rounded-xl border border-current/10 py-2">
          <div className="tabular-nums text-xl font-semibold">{pending}</div>
          <div className="opacity-65">Pending changes</div>
        </div>
        <div className="rounded-xl border border-current/10 py-2">
          <div className="tabular-nums text-sm font-semibold leading-7">
            {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}
          </div>
          <div className="opacity-65">Last synced</div>
        </div>
      </div>

      <label className="block space-y-1.5 text-xs">
        <span className="opacity-70">Host server address</span>
        <input
          type="text"
          inputMode="url"
          value={urlValue}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="192.168.1.20 or http://192.168.1.20:8765"
          className="tabular-nums min-h-[44px] w-full rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:outline-none"
        />
        {normalized && <span className="tabular-nums opacity-60">Will use {normalized}</span>}
      </label>

      <label className="block space-y-1.5 text-xs">
        <span className="opacity-70">Sync key (optional, matches ZENTO_SYNC_TOKEN)</span>
        <input
          type="password"
          value={tokenValue}
          onChange={(e) => setTokenDraft(e.target.value)}
          placeholder="Leave blank if server auth is off"
          className="min-h-[44px] w-full rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:outline-none"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={save} disabled={busy} className={btn}>
          Save address
        </button>
        <button type="button" onClick={test} disabled={busy || !normalized} className={btn}>
          Test connection
        </button>
      </div>

      <button
        type="button"
        onClick={scanLan}
        disabled={busy && !scanning}
        className={`${btn} w-full`}
      >
        <Radar className={`h-4 w-4 ${scanning ? 'animate-pulse motion-reduce:animate-none' : ''}`} />
        <span className="tabular-nums">
          {scanning
            ? `Scanning ${scanProgress.checked}/${scanProgress.total} (tap to cancel)`
            : 'Scan Wi-Fi Server'}
        </span>
      </button>

      <button
        type="button"
        onClick={sync}
        disabled={busy}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
        style={{ backgroundColor: accent }}
      >
        <RefreshCw className={`h-4 w-4 ${busy && !scanning ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        Sync Now
      </button>

      {message && (
        <p role="status" className="tabular-nums text-xs opacity-80">
          {message}
        </p>
      )}

      <div className="space-y-2 border-t border-current/10 pt-3">
        <div className="text-xs opacity-70">Backup fallback (no server needed)</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={btn}
            onClick={() => run(async () => `Exported ${await exportBackup()} items`)}
          >
            <Download className="h-4 w-4" /> Export JSON
          </button>
          <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              void doImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-current/10 pt-3">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
            <span>Dynamic Mood App Icon</span>
          </div>
          <p className="text-[11px] leading-relaxed opacity-70">
            Matches the Android launcher icon to Panda&apos;s mood (opt-in; may briefly refresh your home launcher).
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={dynamicAppIcon}
          aria-label="Dynamic Mood App Icon"
          onClick={() => onToggleDynamicAppIcon(!dynamicAppIcon)}
          className="flex min-h-[44px] min-w-[48px] shrink-0 items-center justify-center"
        >
          <span
            className="relative inline-flex h-7 w-12 items-center rounded-full border border-current/15 p-0.5 transition-colors motion-reduce:transition-none"
            style={dynamicAppIcon ? { backgroundColor: accent } : undefined}
          >
            <span
              className={`h-5 w-5 rounded-full shadow-sm transition-transform motion-reduce:transition-none ${
                dynamicAppIcon ? 'translate-x-5 bg-white' : 'translate-x-0 bg-current opacity-60'
              }`}
            />
          </span>
        </button>
      </div>
    </section>
  );
}
