// apps/web/src/types/todo.ts
export type ProfileId = 'personal' | 'work';
export type TabId = 'today' | 'vault' | 'home' | 'schedule' | 'sync';
export type TaskBucket = 'today' | 'inbox' | 'goal';
export type RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';
export type DueWindow = 'morning' | 'afternoon' | 'evening' | 'night';
export type MascotMood =
  | 'celebratory'
  | 'happy'
  | 'idle'
  | 'supportive'
  | 'observative'
  | 'sad'
  | 'scolding'
  | 'angry'
  | 'devastated';

export interface TodoItem {
  id: string;
  profile: ProfileId;
  bucket: TaskBucket;
  title: string;
  notes?: string;
  progress?: number;
  category: string;
  dueAt?: string;
  dueWindow?: DueWindow;
  recurrence?: RecurrenceRule;
  goalId?: string;
  planStepKey?: string;
  planOrder?: number;
  planContentHash?: string;
  planUpdated?: boolean;
  completed: boolean;
  completedAt?: string;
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
