// apps/web/src/sync/backup.ts
import { db } from '../db/zentoDb';
import { exportBackupJson, isNativeAndroid } from '../native/widgetBridge';
import { parseBackupText, previewBackupFile, type BackupFilePayload, type BackupPreview } from './backupPreview';

export { parseBackupText, previewBackupFile, type BackupPreview };

export async function exportBackup(): Promise<number> {
  const todos = await db.todos.toArray();
  const file: BackupFilePayload = { app: 'zento', version: 1, exported_at: new Date().toISOString(), todos };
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

/** Merges by updated_at (newer wins); imported rows are marked dirty so they sync later. */
export async function importBackup(file: File): Promise<{ imported: number; skipped: number }> {
  const { validRows, skippedCount } = parseBackupText(await file.text());
  let imported = 0;
  let skipped = skippedCount;
  await db.transaction('rw', db.todos, async () => {
    for (const row of validRows) {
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
