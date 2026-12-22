// apps/web/src/sync/backupPreview.ts
import type { TodoItem } from '../types/todo.ts';

export interface BackupFilePayload {
  app: 'zento';
  version: 1;
  exported_at: string;
  todos: TodoItem[];
}

export interface BackupPreview {
  filename: string;
  validCount: number;
  skippedCount: number;
}

export function isValidTodoRecord(x: unknown): x is TodoItem {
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

export function parseBackupText(text: string): {
  validRows: TodoItem[];
  validCount: number;
  skippedCount: number;
} {
  let parsed: Partial<BackupFilePayload>;
  try {
    parsed = JSON.parse(text) as Partial<BackupFilePayload>;
  } catch {
    throw new Error('Invalid JSON backup file.');
  }
  if (!parsed || parsed.app !== 'zento' || !Array.isArray(parsed.todos)) {
    throw new Error('Not a Zento backup file.');
  }
  const validRows: TodoItem[] = [];
  let skippedCount = 0;
  for (const row of parsed.todos as unknown[]) {
    if (isValidTodoRecord(row)) {
      validRows.push(row);
    } else {
      skippedCount += 1;
    }
  }
  return { validRows, validCount: validRows.length, skippedCount };
}

export async function previewBackupFile(file: File): Promise<BackupPreview> {
  const { validCount, skippedCount } = parseBackupText(await file.text());
  return {
    filename: file.name || 'backup.json',
    validCount,
    skippedCount,
  };
}
