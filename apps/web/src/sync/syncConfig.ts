// apps/web/src/sync/syncConfig.ts
import { db, setMeta } from '../db/zentoDb';

export const SYNC_URL_KEY = 'sync_server_url';
export const SYNC_TOKEN_KEY = 'sync_server_token';
export const LAST_SYNC_KEY = 'last_sync_at';
export const LAST_SYNC_STATS_KEY = 'last_sync_stats';
export const DEFAULT_PORT = 8765;

/** Accepts "192.168.1.20", "192.168.1.20:8765", or a full URL. Returns '' if empty/invalid. */
export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (!url.port) url.port = String(DEFAULT_PORT);
    return `${url.protocol}//${url.host}`;
  } catch {
    return '';
  }
}

export async function getServerUrl(): Promise<string> {
  return (await db.meta.get(SYNC_URL_KEY))?.value ?? '';
}

export async function saveServerUrl(raw: string): Promise<string> {
  const normalized = normalizeServerUrl(raw);
  await setMeta(SYNC_URL_KEY, normalized);
  return normalized;
}

export async function getSyncToken(): Promise<string> {
  return (await db.meta.get(SYNC_TOKEN_KEY))?.value ?? '';
}

export async function saveSyncToken(raw: string): Promise<string> {
  const trimmed = raw.trim();
  await setMeta(SYNC_TOKEN_KEY, trimmed);
  return trimmed;
}
