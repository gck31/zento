// apps/web/src/sync/syncService.ts
import { db, setMeta } from '../db/zentoDb';
import { LAST_SYNC_KEY, LAST_SYNC_STATS_KEY, getServerUrl, getSyncToken } from './syncConfig';
import { fromServer, toServer, type ServerTodo, type SyncStats } from './syncMapper';

export type SyncResult =
  | { ok: true; stats: SyncStats; pushed: number; pulled: number; at: string }
  | { ok: false; error: string };

async function fetchJson<T>(url: string, init?: RequestInit, timeoutMs = 8000): Promise<T> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkHealth(baseUrl: string): Promise<boolean> {
  try {
    const r = await fetchJson<{ status: string }>(`${baseUrl}/api/health`, undefined, 4000);
    return r.status === 'ok';
  } catch {
    return false;
  }
}

/** Push dirty rows, merge server rows by updated_at (LWW), clear _dirty. Never throws. */
export async function syncNow(): Promise<SyncResult> {
  const baseUrl = await getServerUrl();
  if (!baseUrl) return { ok: false, error: 'Set the host server URL first.' };

  try {
    const token = await getSyncToken();
    const dirty = await db.todos.where('_dirty').equals(1).toArray();
    const pushedStamp = new Map(dirty.map((t) => [t.id, t.updated_at]));

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['X-Zento-Sync-Key'] = token;

    const data = await fetchJson<{ items: ServerTodo[]; stats: SyncStats }>(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ items: dirty.map(toServer) }),
    });

    let pulled = 0;
    await db.transaction('rw', db.todos, async () => {
      for (const remoteRaw of data.items) {
        const remote = fromServer(remoteRaw);
        const local = await db.todos.get(remote.id);
        if (!local || remote.updated_at > local.updated_at) {
          await db.todos.put(remote); // soft-deleted rows are stored too (is_deleted honored)
          pulled += 1;
        } else if (remote.updated_at === local.updated_at && local._dirty === 1) {
          await db.todos.update(local.id, { _dirty: 0 });
        }
      }
      // Pushed rows the server skipped (server already newer) were handled above;
      // clear any pushed row that is unchanged locally since the push.
      for (const [id, stamp] of pushedStamp) {
        const local = await db.todos.get(id);
        if (local && local._dirty === 1 && local.updated_at === stamp) {
          await db.todos.update(id, { _dirty: 0 });
        }
      }
    });

    const at = new Date().toISOString();
    await setMeta(LAST_SYNC_KEY, at);
    await setMeta(LAST_SYNC_STATS_KEY, JSON.stringify(data.stats));
    return { ok: true, stats: data.stats, pushed: dirty.length, pulled, at };
  } catch (err) {
    const msg =
      err instanceof DOMException && err.name === 'AbortError'
        ? 'Timed out. Is the host server running on the same Wi-Fi?'
        : err instanceof Error
          ? err.message
          : 'Sync failed';
    return { ok: false, error: msg };
  }
}
