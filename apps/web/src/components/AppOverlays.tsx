// apps/web/src/components/AppOverlays.tsx
import type { QuoteEntry } from '../data/quotesBank';
import type { ParsedPlanStep } from '../db/learningPlan';
import type { SnoozePreset } from '../db/recurrence';
import {
  applyLearningPlanUpload,
  completeEveningWrapUp,
  restoreTodoItem,
  revertRipplePatches,
  shiftGoalPlanDates,
  softDeleteTodoItem,
  updateTodoItem,
  type RippleShiftResult,
} from '../db/zentoDb';
import type { ProfileId, TabId, TaskBucket, TodoItem } from '../types/todo';
import { CelebrationBurst, type BurstEvent } from './CelebrationBurst';
import { EnvelopeSealOverlay, type EnvelopePayload } from './EnvelopeSealOverlay';
import { EveningWrapUpSheet } from './EveningWrapUpSheet';
import { GlassShatterOverlay, type ShatterEvent } from './GlassShatterOverlay';
import { GoalPlanUploadSheet } from './GoalPlanUploadSheet';
import { QuoteSanctuary } from './QuoteSanctuary';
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
  uploadGoal: TodoItem | null;
  onCloseUploadGoal: () => void;
  onRippleShift: (shift: RippleShiftResult) => void;
  undoAction: UndoAction | null;
  onClearUndo: () => void;
  onUndoneComplete: () => void;
  onDeletedItem: (item: TodoItem) => void;
  burstEvent: BurstEvent | null;
  shatterEvent: ShatterEvent | null;
  onClearShatter: () => void;
  envelopePayload: EnvelopePayload | null;
  onClearEnvelope: () => void;
  quoteOpen: boolean;
  activeQuote: QuoteEntry | null;
  onDismissQuote: () => void;
}

export function AppOverlays(p: Props) {
  const uploadGoalSteps = p.uploadGoal
    ? p.profileTodos.filter((t) => t.goalId === p.uploadGoal!.id && t.is_deleted === 0)
    : [];

  return (
    <>
      <UndoToast
        action={p.undoAction}
        accent={p.accentColor}
        onUndo={(action) => {
          navigator.vibrate?.(10);
          p.onClearUndo();
          if (action.type === 'ripple') {
            void revertRipplePatches(action.patches);
          } else if (action.type === 'complete') {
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

      <GoalPlanUploadSheet
        goal={p.uploadGoal}
        existingSteps={uploadGoalSteps}
        accent={p.accentColor}
        onClose={p.onCloseUploadGoal}
        onApply={async (goalId: string, steps: ParsedPlanStep[]) => {
          await applyLearningPlanUpload(goalId, steps);
        }}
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
          const prev = p.profileTodos.find((t) => t.id === id);
          await updateTodoItem(id, patch);
          if (prev?.goalId && !prev.completed && prev.dueAt && patch.dueAt && prev.dueAt !== patch.dueAt) {
            const shifted = await shiftGoalPlanDates(id, patch.dueAt, { explicitOldDueAt: prev.dueAt });
            if (shifted && shifted.patches.length > 0) p.onRippleShift(shifted);
          }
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
      <QuoteSanctuary
        open={p.quoteOpen}
        quote={p.activeQuote}
        profile={p.profile}
        accent={p.accentColor}
        onDismiss={p.onDismissQuote}
      />
      <TabBar active={p.activeTab} onChange={p.onTabChange} accent={p.accentColor} />
    </>
  );
}
