// apps/web/src/types/todo.ts
export type ProfileId = 'personal' | 'work';
export type TabId = 'today' | 'inbox' | 'home' | 'horizons' | 'sync';
export type TaskBucket = 'today' | 'inbox' | 'goal';
export type MascotMood =
  | 'celebratory'
  | 'happy'
  | 'idle'
  | 'sad'
  | 'scolding'
  | 'angry';

export interface TodoItem {
  id: string;
  profile: ProfileId;
  bucket: TaskBucket;
  title: string;
  category: string;
  dueAt?: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  snoozeCount: number;
  createdAt: string;
  updated_at: string;
  is_deleted: number;
  _dirty: number;
}

export interface AppMeta {
  key: string;
  value: string;
  updated_at: string;
  _dirty: number;
}