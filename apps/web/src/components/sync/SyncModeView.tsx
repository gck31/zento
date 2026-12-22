// apps/web/src/components/sync/SyncModeView.tsx
import { useState } from 'react';
import { ChevronDown, Eye, EyeOff, Lock, Radar, RefreshCw, Server, Wifi } from 'lucide-react';
import { usePondRipple } from '../../hooks/usePondRipple';
import { PondRippleOverlay } from '../PondRipple';
import { VisualStepsDrawer, type VisualStep } from './VisualStepsDrawer';

interface Props {
  accent: string;
  pending: number;
  lastSync: string;
  savedUrl: string;
  savedToken: string;
  urlValue: string;
  tokenValue: string;
  normalized: string;
  busy: boolean;
  scanning: boolean;
  scanProgress: { checked: number; total: number } | null;
  message: string;
  serverOpen: boolean;
  confirmClearServer: boolean;
  stepsOpen: boolean;
  onToggleServer: () => void;
  onToggleSteps: () => void;
  onUrlChange: (v: string) => void;
  onTokenChange: (v: string) => void;
  onSave: () => void;
  onTest: () => void;
  onScan: () => void;
  onSync: () => void;
}

const SYNC_STEPS: VisualStep[] = [
  {
    title: 'Run host script or Docker',
    detail:
      'Start scripts/start-sync-server.ps1 (Windows), scripts/start-sync-server.sh (Mac), or Docker Compose on port 8765.',
  },
  {
    title: 'Tap Scan Wi-Fi Server',
    detail:
      'Zento scans your local subnet automatically, or open Server & Auth to paste the printed LAN IP.',
  },
  {
    title: 'Tap Sync Now',
    detail:
      'Pending offline edits merge both ways in one tap. Zento continues working 100% offline anytime.',
  },
];

function formatHostLabel(url: string): string {
  return url.replace(/^https?:\/\//i, '');
}

export function SyncModeView(p: Props) {
  const { waves, trigger } = usePondRipple();
  const [showToken, setShowToken] = useState(false);

  const hasSavedUrl = p.savedUrl.length > 0;
  const dotColor = !hasSavedUrl ? '#F59E0B' : p.lastSync ? '#10B981' : '#38BDF8';
  const statusLabel = !hasSavedUrl
    ? 'Offline-only · No server linked'
    : formatHostLabel(p.savedUrl);

  const secondaryBtn =
    'flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold transition hover:border-current/30 disabled:opacity-50 motion-reduce:transition-none';

  return (
    <div className="space-y-3" data-no-tab-swipe="true">
      {/* Top Status Card */}
      <section className="zento-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: dotColor, boxShadow: `0 0 0 3px ${dotColor}26` }}
            />
            <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold">
              <Wifi className="h-3.5 w-3.5 shrink-0 opacity-70" />
              <span className="tabular-nums truncate">{statusLabel}</span>
            </span>
          </div>
          {p.savedToken && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-current/15 px-2 py-0.5 text-[10px] font-medium opacity-75">
              <Lock className="h-3 w-3" /> Token
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 divide-x divide-current/10 rounded-xl border border-current/10 py-2.5 text-center">
          <div className="px-2">
            <div
              className="tabular-nums text-2xl font-semibold leading-tight"
              style={p.pending > 0 ? { color: 'var(--profile-accent-text)' } : undefined}
            >
              {p.pending}
            </div>
            <div className="mt-0.5 text-[11px] opacity-65">Pending Changes</div>
          </div>
          <div className="px-2">
            <div className="tabular-nums text-sm font-semibold leading-7">
              {p.lastSync ? new Date(p.lastSync).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Never'}
            </div>
            <div className="text-[11px] opacity-65">Last Synced</div>
          </div>
        </div>

        {/* Upfront Primary Actions */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={p.busy}
            onPointerDown={trigger}
            onClick={() => {
              navigator.vibrate?.(10);
              p.onSync();
            }}
            className="relative flex min-h-[48px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none"
            style={{ backgroundColor: p.accent }}
          >
            <PondRippleOverlay waves={waves} color="rgba(255,255,255,0.45)" />
            <RefreshCw
              className={`relative z-10 h-4 w-4 ${
                p.busy && !p.scanning ? 'animate-spin motion-reduce:animate-none' : ''
              }`}
            />
            <span className="relative z-10">Sync Now</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigator.vibrate?.(8);
              p.onScan();
            }}
            disabled={p.busy && !p.scanning}
            className={`${secondaryBtn} w-full`}
          >
            <Radar
              className={`h-4 w-4 shrink-0 ${
                p.scanning ? 'animate-pulse motion-reduce:animate-none' : ''
              }`}
            />
            <span className="tabular-nums">
              {p.scanning && p.scanProgress
                ? `Scanning ${p.scanProgress.checked}/${p.scanProgress.total} (tap to cancel)`
                : 'Scan Wi-Fi Server'}
            </span>
          </button>
        </div>

        {p.message && (
          <p
            role="status"
            className="tabular-nums rounded-xl border border-current/10 bg-current/[0.03] px-3 py-2 text-xs leading-relaxed opacity-85"
          >
            {p.message}
          </p>
        )}
      </section>

      {/* Collapsible Server & Auth Drawer */}
      <section className="zento-card overflow-hidden">
        <button
          type="button"
          onClick={p.onToggleServer}
          aria-expanded={p.serverOpen}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold transition hover:bg-current/[0.03] motion-reduce:transition-none"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Server className="h-4 w-4 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
            <span>Server &amp; Auth</span>
            <span className="tabular-nums truncate rounded-full border border-current/15 px-2 py-0.5 text-[10px] font-medium opacity-70">
              {hasSavedUrl ? 'Configured' : 'Not set'}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 opacity-70 transition-transform motion-reduce:transition-none ${
              p.serverOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {p.serverOpen && (
          <div className="space-y-3 border-t border-current/10 p-4">
            <label className="block space-y-1.5 text-xs">
              <span className="font-medium opacity-75">Host server address</span>
              <input
                type="text"
                inputMode="url"
                value={p.urlValue}
                onChange={(e) => p.onUrlChange(e.target.value)}
                placeholder="192.168.1.20 or http://192.168.1.20:8765"
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-current/15 bg-transparent px-3.5 text-sm focus:border-current/40 focus:outline-none"
              />
              {p.normalized && (
                <span className="tabular-nums block text-[11px] opacity-60">
                  Will use {p.normalized}
                </span>
              )}
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-medium opacity-75">
                Sync key (optional, matches ZENTO_SYNC_TOKEN)
              </span>
              <div className="relative flex items-center">
                <input
                  type={showToken ? 'text' : 'password'}
                  value={p.tokenValue}
                  onChange={(e) => p.onTokenChange(e.target.value)}
                  placeholder="Leave blank if server auth is off"
                  className="min-h-[44px] w-full rounded-xl border border-current/15 bg-transparent pl-3.5 pr-11 text-sm focus:border-current/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  aria-label={showToken ? 'Hide sync key' : 'Show sync key'}
                  className="absolute right-0.5 flex h-10 w-10 items-center justify-center rounded-lg opacity-65 hover:opacity-100"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={p.onSave}
                disabled={p.busy}
                className={
                  p.confirmClearServer
                    ? 'flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-600 bg-rose-600 px-3 text-xs font-semibold text-white transition disabled:opacity-50 motion-reduce:transition-none'
                    : secondaryBtn
                }
              >
                {p.confirmClearServer ? 'Clear saved server?' : 'Save'}
              </button>
              <button
                type="button"
                onClick={p.onTest}
                disabled={p.busy || !p.normalized}
                className={secondaryBtn}
              >
                Test Connection
              </button>
            </div>
          </div>
        )}
      </section>

      <VisualStepsDrawer
        open={p.stepsOpen}
        onToggle={p.onToggleSteps}
        accent={p.accent}
        steps={SYNC_STEPS}
      />
    </div>
  );
}
