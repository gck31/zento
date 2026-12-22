// apps/web/src/components/AppOverlays.tsx
import type { SnoozePreset } from '../db/recurrence';
import { completeEveningWrapUp, restoreTodoItem, softDeleteTodoItem, updateTodoItem } from '../db/zentoDb';
import type { ProfileId, TabId, TaskBucket, TodoItem } from '../types/todo';
import { CelebrationBurst, type BurstEvent } from './CelebrationBurst';
import { EnvelopeSealOverlay, type EnvelopePayload } from './EnvelopeSealOverlay';
import { EveningWrapUpSheet } from './EveningWrapUpSheet';
import { GlassShatterOverlay, type ShatterEvent } from './GlassShatterOverlay';
import { TabBar } from './TabBar';
import { TaskComposerSheet, type ComposerDraft } from './TaskComposerSheet';
import { TaskEditSheet } from './TaskEditSheet';
import { UndoToast, type UndoAction } from './UndoToast';

interface Props {
  activeTab: TabId;
  onTabChange: (t: TabId) => void;
  profile: ProfileId;
  accentColor: string;
  profileTodos: TodoItem[];
  streakCount: number;
  wrappedToday: boolean;
  quickTitle: string;
  quickPlaceholder: string;
  defaultBucket: TaskBucket;
  lockBucket: boolean;
  composerOpen: boolean;
  composerSession: number;
  onCloseComposer: () => void;
  onSealDraft: (draft: ComposerDraft) => Promise<void>;
  wrapUpOpen: boolean;
  onCloseWrapUp: () => void;
  onToggleTask: (id: string) => Promise<void>;
  onSnoozeTask: (id: string, preset: SnoozePreset) => Promise<void>;
  onWrapUpComplete: () => void;
  editingTask: TodoItem | null;
  onCloseEdit: () => void;
  undoAction: UndoAction | null;
  onClearUndo: () => void;
  onUndoneComplete: () => void;
  onDeletedItem: (item: TodoItem) => void;
  burstEvent: BurstEvent | null;
  shatterEvent: ShatterEvent | null;
  onClearShatter: () => void;
  envelopePayload: EnvelopePayload | null;
  onClearEnvelope: () => void;
}

export function AppOverlays(p: Props) {
  return (
    <>
      <UndoToast
        action={p.undoAction}
        accent={p.accentColor}
        onUndo={(action) => {
          navigator.vibrate?.(10);
          p.onClearUndo();
          if (action.type === 'complete') {
            p.onUndoneComplete();
            void updateTodoItem(action.item.id, { completed: false });
          } else {
            void restoreTodoItem(action.item.id);
          }
        }}
      />

      <TaskComposerSheet
        open={p.composerOpen}
        sessionKey={p.composerSession}
        profile={p.profile}
        accent={p.accentColor}
        initialTitle={p.quickTitle}
        defaultBucket={p.defaultBucket}
        lockBucket={p.lockBucket}
        placeholder={p.quickPlaceholder}
        onClose={p.onCloseComposer}
        onSeal={p.onSealDraft}
      />

      <EveningWrapUpSheet
        open={p.wrapUpOpen}
        profile={p.profile}
        accent={p.accentColor}
        items={p.profileTodos}
        streakCount={p.streakCount}
        wrappedToday={p.wrappedToday}
        onClose={p.onCloseWrapUp}
        onCompleteTask={p.onToggleTask}
        onMoveTomorrow={(id) => void p.onSnoozeTask(id, 'tomorrow')}
        onMoveToIdeas={async (id) => {
          navigator.vibrate?.(10);
          await updateTodoItem(id, { bucket: 'inbox', dueAt: undefined });
        }}
        onFinishWrapUp={async () => {
          navigator.vibrate?.(10);
          await completeEveningWrapUp();
          p.onWrapUpComplete();
        }}
      />

      <TaskEditSheet
        task={p.editingTask}
        accent={p.accentColor}
        onClose={p.onCloseEdit}
        onSave={async (id, patch) => {
          await updateTodoItem(id, patch);
        }}
        onDelete={async (id) => {
          navigator.vibrate?.(10);
          const d = await softDeleteTodoItem(id);
          if (d) p.onDeletedItem(d);
        }}
      />

      <CelebrationBurst event={p.burstEvent} />
      <GlassShatterOverlay event={p.shatterEvent} onDone={p.onClearShatter} />
      <EnvelopeSealOverlay payload={p.envelopePayload} onDismiss={p.onClearEnvelope} />
      <TabBar active={p.activeTab} onChange={p.onTabChange} accent={p.accentColor} />
    </>
  );
}
