// apps/web/src/sync/lanDiscovery.ts
import { DEFAULT_PORT, getServerUrl, normalizeServerUrl } from './syncConfig';

const PROBE_TIMEOUT_MS = 1200;
const BATCH_SIZE = 30;
const SUBNETS = ['192.168.1', '192.168.0'] as const;

export interface DiscoverOptions {
  savedUrl?: string;
  port?: number;
  onProgress?: (checked: number, total: number) => void;
  signal?: AbortSignal;
}

function resolvePort(savedUrl: string, explicitPort?: number): number {
  if (explicitPort && Number.isInteger(explicitPort) && explicitPort > 0 && explicitPort <= 65535) {
    return explicitPort;
  }
  if (savedUrl) {
    try {
      const parsed = new URL(savedUrl);
      if (parsed.port) return Number(parsed.port);
    } catch {
      // Fall back to default port.
    }
  }
  return DEFAULT_PORT;
}

function buildCandidates(port: number, excludeUrl: string): string[] {
  const priority: string[] = [];
  const rest: string[] = [];

  for (let host = 2; host <= 254; host += 1) {
    const bucket = host >= 100 && host <= 120 ? priority : rest;
    for (const subnet of SUBNETS) {
      const candidate = `http://${subnet}.${host}:${port}`;
      if (candidate !== excludeUrl) bucket.push(candidate);
    }
  }

  return [...priority, ...rest];
}

export async function probeHealth(
  baseUrl: string,
  timeoutMs = PROBE_TIMEOUT_MS,
  outerSignal?: AbortSignal,
): Promise<boolean> {
  if (outerSignal?.aborted) return false;
  const ctrl = new AbortController();
  const onOuterAbort = () => ctrl.abort();
  outerSignal?.addEventListener('abort', onOuterAbort, { once: true });
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/health`, { signal: ctrl.signal });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string };
    return data.status === 'ok';
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
    outerSignal?.removeEventListener('abort', onOuterAbort);
  }
}

/**
 * Probes saved URL first (1200ms), then .100-.120, then .2-.254 in batches of 30
 * on 192.168.0.x / 192.168.1.x so changing LAN IPs needs zero manual typing.
 */
export async function discoverLanServerUrl(options?: DiscoverOptions): Promise<string | null> {
  const outerSignal = options?.signal;
  if (outerSignal?.aborted) return null;

  const rawSaved = options?.savedUrl !== undefined ? options.savedUrl : await getServerUrl();
  const savedNormalized = normalizeServerUrl(rawSaved);
  const port = resolvePort(savedNormalized, options?.port);
  const candidates = buildCandidates(port, savedNormalized);
  const total = (savedNormalized ? 1 : 0) + candidates.length;
  let checked = 0;

  if (savedNormalized) {
    const ok = await probeHealth(savedNormalized, PROBE_TIMEOUT_MS, outerSignal);
    checked += 1;
    options?.onProgress?.(checked, total);
    if (ok) return savedNormalized;
  }

  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    if (outerSignal?.aborted) return null;
    const batch = candidates.slice(i, i + BATCH_SIZE);
    const batchCtrl = new AbortController();
    const onOuterAbort = () => batchCtrl.abort();
    outerSignal?.addEventListener('abort', onOuterAbort, { once: true });

    const winner = await new Promise<string | null>((resolve) => {
      let remaining = batch.length;
      let settled = false;

      for (const url of batch) {
        void probeHealth(url, PROBE_TIMEOUT_MS, batchCtrl.signal).then((ok) => {
          if (settled) return;
          checked += 1;
          options?.onProgress?.(checked, total);
          if (ok) {
            settled = true;
            batchCtrl.abort();
            resolve(url);
            return;
          }
          remaining -= 1;
          if (remaining === 0) {
            settled = true;
            resolve(null);
          }
        });
      }
    });

    outerSignal?.removeEventListener('abort', onOuterAbort);
    if (winner) return winner;
  }

  return null;
}
