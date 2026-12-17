// apps/web/src/App.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  LAST_WRAPUP_DATE_KEY,
  completeEveningWrapUp,
  createTodoItem,
  db,
  getEffectiveStreak,
  localDateKey,
  restoreTodoItem,
  setMeta,
  snoozeTodoItem,
  softDeleteTodoItem,
  toggleTodoCompleted,
  updateTodoItem,
} from './db/zentoDb';
import { resolveDatePresetIso, resolveSnoozePresetIso, type SnoozePreset } from './db/recurrence';
import { evaluateMascotState } from './mascot/mascotEngine';
import { useBackUnwind } from './hooks/useBackUnwind';
import { useAutoClear } from './hooks/useAutoClear';
import { MascotHero } from './components/MascotHero';
import { UndoToast } from './components/UndoToast';
import { EnvelopeSealOverlay } from './components/EnvelopeSealOverlay';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { AppHeader } from './components/AppHeader';
import { TabBar } from './components/TabBar';
import { TaskList } from './components/TaskList';
import { QuickAddForm } from './components/QuickAddForm';
import { AndroidNotesCard } from './components/AndroidNotesCard';
import { useWidgetSync } from './native/useWidgetSync';
import { SyncPanel } from './components/SyncPanel';
import { HomeSummary } from './components/HomeSummary';
import { TaskEditSheet } from './components/TaskEditSheet';
import { CelebrationBurst, type BurstEvent } from './components/CelebrationBurst';
import { VaultView, type VaultTab } from './components/VaultView';
import { ScheduleView } from './components/ScheduleView';
import { EveningWrapUpSheet } from './components/EveningWrapUpSheet';
import type { ProfileId, RecurrenceRule, TabId, TaskBucket, TodoItem } from './types/todo';

function readStored<T extends string>(key: string, fallback: T, valid: (v: string | null) => v is T): T {
  try {
    const val = localStorage.getItem(key);
    return valid(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [profile, setProfile] = useState<ProfileId>(() =>
    readStored('zento_profile', 'personal', (v): v is ProfileId => v === 'work' || v === 'personal'),
  );
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [vaultSubTab, setVaultSubTab] = useState<VaultTab>('ideas');
  const [darkMode, setDarkMode] = useState<boolean>(
    () => readStored('zento_theme', 'dark', (v): v is 'dark' | 'light' => v === 'dark' || v === 'light') === 'dark',
  );
  const [quickTitle, setQuickTitle] = useState('');
  const [quickNotes, setQuickNotes] = useState('');
  const [quickDueAt, setQuickDueAt] = useState<string | undefined>(undefined);
  const [quickRecurrence, setQuickRecurrence] = useState<RecurrenceRule>('none');
  const [quickCategory, setQuickCategory] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [quickBucket, setQuickBucket] = useState<TaskBucket>('today');
  const [justCompleted, setJustCompleted] = useState(false);
  const [editingTask, setEditingTask] = useState<TodoItem | null>(null);
  const [undoItem, setUndoItem] = useState<TodoItem | null>(null);
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [envelopePayload, setEnvelopePayload] = useState<{
    title: string;
    profile: ProfileId;
    bucket: TaskBucket;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try { localStorage.setItem('zento_theme', darkMode ? 'dark' : 'light'); } catch {}
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-profile', profile);
    try { localStorage.setItem('zento_profile', profile); } catch {}
  }, [profile]);

  const clearEnvelope = useCallback(() => setEnvelopePayload(null), []);
  const clearUndo = useCallback(() => setUndoItem(null), []);
  const clearBurst = useCallback(() => setBurstEvent(null), []);
  useAutoClear(envelopePayload, 1200, clearEnvelope);
  useAutoClear(undoItem, 5000, clearUndo);
  useAutoClear(burstEvent, 900, clearBurst);

  const backHandlers = useMemo(
    () => [
      () => (envelopePayload ? (setEnvelopePayload(null), true) : false),
      () => (undoItem ? (setUndoItem(null), true) : false),
      () => (activeTab === 'home' && composerOpen ? (setComposerOpen(false), true) : false),
      () => (activeTab !== 'home' ? (setActiveTab('home'), true) : false),
    ],
    [envelopePayload, undoItem, activeTab, composerOpen],
  );
  useBackUnwind(backHandlers);

  const rawTodos = useLiveQuery(() => db.todos.filter((item) => item.is_deleted === 0).toArray(), []);
  const rawMeta = useLiveQuery(() => db.meta.toArray(), []);
  const loaded = rawTodos !== undefined && rawMeta !== undefined;
  const todos = useMemo(() => rawTodos ?? [], [rawTodos]);
  const metaRows = useMemo(() => rawMeta ?? [], [rawMeta]);

  const lastInteractionAt = useMemo(() => metaRows.find((m) => m.key === 'last_interaction_at')?.value, [metaRows]);
  const wrappedToday = useMemo(
    () => metaRows.find((m) => m.key === LAST_WRAPUP_DATE_KEY)?.value === localDateKey(),
    [metaRows],
  );
  const streakCount = useMemo(() => getEffectiveStreak(metaRows), [metaRows]);
  const dirtyCount = useMemo(() => todos.filter((t) => t._dirty === 1).length, [todos]);

  const adoptWidgetProfile = useCallback((next: ProfileId) => {
    setProfile(next);
    void setMeta('active_profile', next);
  }, []);
  useWidgetSync(todos, loaded, lastInteractionAt, streakCount, profile, adoptWidgetProfile);

  const mascot = useMemo(
    () => evaluateMascotState({ profile, items: todos, lastInteractionAt, justCompleted }),
    [profile, todos, lastInteractionAt, justCompleted],
  );

  const profileTodos = useMemo(() => todos.filter((t) => t.profile === profile), [todos, profile]);
  const todayTodos = useMemo(() => profileTodos.filter((t) => t.bucket === 'today'), [profileTodos]);

  const accentColor = profile === 'work' ? '#7C3AED' : '#2D6A4F';
  const showComposer = activeTab === 'today' || activeTab === 'vault' || (activeTab === 'home' && composerOpen);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;
    const bucket: TaskBucket =
      activeTab === 'today'
        ? 'today'
        : activeTab === 'vault'
          ? (vaultSubTab === 'goals' ? 'goal' : 'inbox')
          : quickBucket;
    const defaultDue = bucket === 'today' ? resolveDatePresetIso('today') : undefined;
    await createTodoItem({
      profile,
      bucket,
      title: clean,
      notes: quickNotes || undefined,
      category: quickCategory || undefined,
      dueAt: quickDueAt ?? defaultDue,
      recurrence: quickRecurrence,
    });
    setQuickTitle('');
    setQuickNotes('');
    setQuickDueAt(undefined);
    setQuickRecurrence('none');
    setQuickCategory('');
    setComposerOpen(false);
    setJustCompleted(false);
    setEnvelopePayload({ title: clean, profile, bucket });
  }

  async function handleToggle(id: string) {
    navigator.vibrate?.(10);
    const res = await toggleTodoCompleted(id);
    setJustCompleted(res.completed);
    if (res.completed) {
      setBurstEvent({ id: Date.now(), intensity: res.clearedAll || res.streakUpdated ? 'milestone' : 'task', accent: accentColor });
    }
  }

  async function handleSnooze(id: string, preset: SnoozePreset) {
    navigator.vibrate?.(10);
    await snoozeTodoItem(id, resolveSnoozePresetIso(preset));
  }

  return (
    <div className="min-h-screen pb-28">
      <AtmosphericBackdrop darkMode={darkMode} profile={profile} />
      <AppHeader
        profile={profile}
        onProfile={(next) => {
          if (next === profile) return;
          navigator.vibrate?.(10);
          setProfile(next);
          void setMeta('active_profile', next);
        }}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((p) => { void setMeta('theme_mode', !p ? 'dark' : 'light'); return !p; })}
        dirtyCount={dirtyCount}
        streakCount={streakCount}
        accent={accentColor}
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-2">
        {activeTab === 'home' && (
          <>
            <MascotHero
              mascot={mascot}
              profile={profile}
              accent={accentColor}
              onPoke={() => setJustCompleted((v) => !v)}
            />
            <HomeSummary
              items={profileTodos}
              accent={accentColor}
              wrappedToday={wrappedToday}
              onNavigate={setActiveTab}
              onNewTask={() => setComposerOpen((v) => !v)}
              onOpenWrapUp={() => setWrapUpOpen(true)}
            />
          </>
        )}

        {(activeTab === 'today' || activeTab === 'vault' || activeTab === 'schedule') && (
          <h2 className="px-1 text-lg font-semibold capitalize">{activeTab}</h2>
        )}

        {showComposer && (
          <QuickAddForm
            profile={profile}
            accent={accentColor}
            title={quickTitle}
            onTitle={setQuickTitle}
            notes={quickNotes}
            onNotes={setQuickNotes}
            bucket={quickBucket}
            onBucket={setQuickBucket}
            dueAt={quickDueAt}
            onDueAt={setQuickDueAt}
            recurrence={quickRecurrence}
            onRecurrence={setQuickRecurrence}
            category={quickCategory}
            onCategory={setQuickCategory}
            lockBucket={activeTab !== 'home'}
            placeholder={
              activeTab === 'vault'
                ? vaultSubTab === 'goals'
                  ? `Add a ${profile} goal milestone...`
                  : `Capture a ${profile} idea or scratchpad note...`
                : undefined
            }
            activeCount={(activeTab === 'today' ? todayTodos : profileTodos).filter((t) => !t.completed).length}
            onSubmit={handleAddTask}
            autoFocus={activeTab === 'home'}
          />
        )}

        {activeTab === 'today' && (
          <TaskList
            items={todayTodos}
            emptyLabel={`No ${profile} items for today yet. Seal one above or promote from Vault.`}
            onToggle={handleToggle}
            onSnooze={handleSnooze}
            onEdit={setEditingTask}
          />
        )}

        {activeTab === 'vault' && (
          <VaultView
            profile={profile}
            items={profileTodos}
            subTab={vaultSubTab}
            onSubTab={setVaultSubTab}
            accent={accentColor}
            onPromoteToToday={async (item) => {
              navigator.vibrate?.(10);
              await updateTodoItem(item.id, { bucket: 'today', dueAt: item.dueAt ?? resolveDatePresetIso('today') });
              setEnvelopePayload({ title: item.title, profile, bucket: 'today' });
            }}
            onStepProgress={async (goal, delta) => {
              navigator.vibrate?.(10);
              const next = Math.max(0, Math.min(100, Math.round((goal.progress ?? 0) + delta)));
              await updateTodoItem(goal.id, { progress: next, completed: next >= 100 });
              if (next >= 100) setBurstEvent({ id: Date.now(), intensity: 'milestone', accent: accentColor });
            }}
            onEdit={setEditingTask}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            profile={profile}
            items={profileTodos}
            accent={accentColor}
            onToggle={handleToggle}
            onSnooze={handleSnooze}
            onEdit={setEditingTask}
          />
        )}

        {activeTab === 'sync' && (
          <>
            <SyncPanel accent={accentColor} />
            <AndroidNotesCard />
          </>
        )}
      </main>

      <UndoToast
        item={undoItem}
        accent={accentColor}
        onUndo={(t) => {
          navigator.vibrate?.(10);
          setUndoItem(null);
          void restoreTodoItem(t.id);
        }}
      />

      <EveningWrapUpSheet
        open={wrapUpOpen}
        profile={profile}
        accent={accentColor}
        items={profileTodos}
        streakCount={streakCount}
        wrappedToday={wrappedToday}
        onClose={() => setWrapUpOpen(false)}
        onCompleteTask={handleToggle}
        onMoveTomorrow={(id) => void handleSnooze(id, 'tomorrow')}
        onMoveToIdeas={async (id) => { navigator.vibrate?.(10); await updateTodoItem(id, { bucket: 'inbox', dueAt: undefined }); }}
        onFinishWrapUp={async () => {
          navigator.vibrate?.(10);
          await completeEveningWrapUp();
          setWrapUpOpen(false);
          setBurstEvent({ id: Date.now(), intensity: 'milestone', accent: accentColor });
        }}
      />
      <TaskEditSheet
        task={editingTask}
        accent={accentColor}
        onClose={() => setEditingTask(null)}
        onSave={async (id, patch) => { await updateTodoItem(id, patch); }}
        onDelete={async (id) => { navigator.vibrate?.(10); const d = await softDeleteTodoItem(id); if (d) setUndoItem(d); }}
      />
      <CelebrationBurst event={burstEvent} />
      <EnvelopeSealOverlay payload={envelopePayload} onDismiss={() => setEnvelopePayload(null)} />
      <TabBar active={activeTab} onChange={setActiveTab} accent={accentColor} />
    </div>
  );
}

export default App;
