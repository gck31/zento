// apps/web/src/sync/backup.ts
import { db } from '../db/zentoDb';
import { exportBackupJson, isNativeAndroid } from '../native/widgetBridge';
import type { TodoItem } from '../types/todo';

interface BackupFile {
  app: 'zento';
  version: 1;
  exported_at: string;
  todos: TodoItem[];
}

export async function exportBackup(): Promise<number> {
  const todos = await db.todos.toArray();
  const file: BackupFile = { app: 'zento', version: 1, exported_at: new Date().toISOString(), todos };
  const json = JSON.stringify(file, null, 2);
  const filename = `zento-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (isNativeAndroid()) {
    await exportBackupJson(filename, json);
    return todos.length;
  }
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return todos.length;
}

function isTodo(x: unknown): x is TodoItem {
  const t = x as Partial<TodoItem> | null;
  return (
    !!t &&
    typeof t.id === 'string' &&
    typeof t.title === 'string' &&
    typeof t.updated_at === 'string' &&
    (t.profile === 'personal' || t.profile === 'work') &&
    (t.bucket === 'today' || t.bucket === 'inbox' || t.bucket === 'goal')
  );
}

/** Merges by updated_at (newer wins); imported rows are marked dirty so they sync later. */
export async function importBackup(file: File): Promise<{ imported: number; skipped: number }> {
  const parsed = JSON.parse(await file.text()) as Partial<BackupFile>;
  if (parsed.app !== 'zento' || !Array.isArray(parsed.todos)) {
    throw new Error('Not a Zento backup file.');
  }
  let imported = 0;
  let skipped = 0;
  await db.transaction('rw', db.todos, async () => {
    for (const row of parsed.todos as unknown[]) {
      if (!isTodo(row)) {
        skipped += 1;
        continue;
      }
      const local = await db.todos.get(row.id);
      if (local && local.updated_at >= row.updated_at) {
        skipped += 1;
        continue;
      }
      await db.todos.put({ ...row, is_deleted: row.is_deleted ? 1 : 0, _dirty: 1 });
      imported += 1;
    }
  });
  return { imported, skipped };
}
