// apps/web/src/App.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  LAST_WRAPUP_DATE_KEY, createTodoItem, db, getEffectiveStreak, localDateKey,
  setMeta, shiftGoalPlanDates, snoozeTodoItem, toggleTodoCompleted, updateTodoItem,
} from './db/zentoDb';
import { filterDailyTodoItems, getNextActiveGoalSteps } from './db/learningPlan';
import { DEFAULT_DUE_WINDOW, partitionAndSortTasks } from './db/prioritySort';
import { resolveDatePresetIso, resolveSnoozePresetIso, type SnoozePreset } from './db/recurrence';
import { evaluateMascotState } from './mascot/mascotEngine';
import { BACK_PRIORITY } from './hooks/backStack';
import { useBackHandler } from './hooks/useBackUnwind';
import { useAutoClear } from './hooks/useAutoClear';
import { useQuoteSanctuary } from './hooks/useQuoteSanctuary';
import { MascotHero } from './components/MascotHero';
import { type EnvelopePayload } from './components/EnvelopeSealOverlay';
import { AtmosphericBackdrop } from './components/AtmosphericBackdrop';
import { type ShatterEvent } from './components/GlassShatterOverlay';
import { AppHeader } from './components/AppHeader';
import { AppOverlays } from './components/AppOverlays';
import { TodayFolderView } from './components/TodayFolderView';
import { QuickCaptureBar } from './components/QuickCaptureBar';
import { type ComposerDraft } from './components/TaskComposerSheet';
import { useWidgetSync } from './native/useWidgetSync';
import { readDynamicAppIconEnabled, writeDynamicAppIconEnabled } from './native/widgetBridge';
import { SyncPanel } from './components/SyncPanel';
import { HomeSummary } from './components/HomeSummary';
import { type BurstEvent } from './components/CelebrationBurst';
import { type UndoAction } from './components/UndoToast';
import { VaultView, type VaultTab } from './components/VaultView';
import { ScheduleView } from './components/ScheduleView';
import type { ProfileId, TabId, TaskBucket, TodoItem } from './types/todo';

function readStored<T extends string>(key: string, fallback: T, valid: (v: string | null) => v is T): T {
  try {
    const val = localStorage.getItem(key);
    return valid(val) ? val : fallback;
  } catch { return fallback; }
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
  const [dynamicAppIcon, setDynamicAppIcon] = useState<boolean>(() => readDynamicAppIconEnabled());
  const [quickTitle, setQuickTitle] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerSession, setComposerSession] = useState(0);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [recentSnooze, setRecentSnooze] = useState(false);
  const [editingTask, setEditingTask] = useState<TodoItem | null>(null);
  const [uploadGoal, setUploadGoal] = useState<TodoItem | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [shatterEvent, setShatterEvent] = useState<ShatterEvent | null>(null);
  const [envelopePayload, setEnvelopePayload] = useState<EnvelopePayload | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const quoteSanctuary = useQuoteSanctuary();

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darkMode ? '#090B10' : '#F6F7F9');
    try { localStorage.setItem('zento_theme', darkMode ? 'dark' : 'light'); } catch {}
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-profile', profile);
    try { localStorage.setItem('zento_profile', profile); } catch {}
  }, [profile]);

  const clearUndo = useCallback(() => setUndoAction(null), []);
  const clearBurst = useCallback(() => setBurstEvent(null), []);
  const clearShatter = useCallback(() => setShatterEvent(null), []);
  useAutoClear(undoAction, 7000, clearUndo);
  useAutoClear(burstEvent, 900, clearBurst);

  useBackHandler({
    id: 'undo-toast', priority: BACK_PRIORITY.TOAST, active: Boolean(undoAction),
    onBack: () => { setUndoAction(null); return true; },
  });
  useBackHandler({
    id: `tab:${activeTab}`, priority: BACK_PRIORITY.TAB_UNWIND, active: activeTab !== 'home',
    onBack: () => { setActiveTab('home'); return true; },
  });

  const rawTodos = useLiveQuery(() => db.todos.filter((item) => item.is_deleted === 0).toArray(), []);
  const rawMeta = useLiveQuery(() => db.meta.toArray(), []);
  const loaded = rawTodos !== undefined && rawMeta !== undefined;
  const todos = useMemo(() => rawTodos ?? [], [rawTodos]);
  const metaRows = useMemo(() => rawMeta ?? [], [rawMeta]);

  const lastInteractionAt = useMemo(() => metaRows.find((m) => m.key === 'last_interaction_at')?.value, [metaRows]);
  const wrappedToday = useMemo(
    () => metaRows.find((m) => m.key === LAST_WRAPUP_DATE_KEY)?.value === localDateKey(), [metaRows],
  );
  const streakCount = useMemo(() => getEffectiveStreak(metaRows), [metaRows]);
  const dirtyCount = useMemo(() => todos.filter((t) => t._dirty === 1).length, [todos]);

  const adoptWidgetProfile = useCallback((next: ProfileId) => {
    setProfile(next); void setMeta('active_profile', next);
  }, []);
  useWidgetSync(todos, loaded, lastInteractionAt, streakCount, profile, adoptWidgetProfile, dynamicAppIcon);

  const mascot = useMemo(
    () => evaluateMascotState({ profile, items: todos, lastInteractionAt, justCompleted, nowMs }),
    [profile, todos, lastInteractionAt, justCompleted, nowMs],
  );

  const profileTodos = useMemo(() => todos.filter((t) => t.profile === profile), [todos, profile]);
  const todayPartition = useMemo(
    () => partitionAndSortTasks(filterDailyTodoItems(profileTodos), nowMs), [profileTodos, nowMs],
  );
  const goalFocus = useMemo(() => getNextActiveGoalSteps(profileTodos), [profileTodos]);
  const accentColor = profile === 'work' ? '#7C3AED' : '#2D6A4F';
  const defaultBucket: TaskBucket = activeTab === 'vault' ? (vaultSubTab === 'goals' ? 'goal' : 'inbox') : 'today';
  const openComposer = useCallback(() => { setComposerSession((n) => n + 1); setComposerOpen(true); }, []);

  async function sealDraft(draft: ComposerDraft) {
    const finalDueAt = draft.dueAt ?? (draft.bucket === 'today' ? resolveDatePresetIso('today') : undefined);
    const item = await createTodoItem({
      profile, bucket: draft.bucket, title: draft.title, notes: draft.notes || undefined,
      category: draft.category || undefined, dueAt: finalDueAt,
      dueWindow: finalDueAt ? draft.dueWindow : undefined, recurrence: draft.recurrence,
    });
    setQuickTitle(''); setJustCompleted(false);
    setEnvelopePayload({ id: Date.now(), title: item.title, profile, bucket: item.bucket, category: item.category });
  }

  async function handleQuickSeal() {
    const clean = quickTitle.trim();
    if (!clean) return;
    navigator.vibrate?.(10);
    await sealDraft({
      title: clean, notes: '', dueAt: defaultBucket === 'today' ? resolveDatePresetIso('today') : undefined,
      dueWindow: DEFAULT_DUE_WINDOW, recurrence: 'none', bucket: defaultBucket, category: '',
    });
  }

  async function handleToggle(id: string) {
    navigator.vibrate?.(10);
    const target = todos.find((t) => t.id === id);
    const res = await toggleTodoCompleted(id);
    setRecentSnooze(false); setJustCompleted(res.completed);
    if (res.completed) {
      if (target) setUndoAction({ type: 'complete', item: target });
      setBurstEvent({ id: Date.now(), intensity: res.clearedAll || res.streakUpdated ? 'milestone' : 'task', accent: accentColor });
    } else if (undoAction?.type === 'complete' && undoAction.item.id === id) {
      setUndoAction(null);
    }
  }

  async function handleSnooze(id: string, preset: SnoozePreset) {
    navigator.vibrate?.(10);
    setRecentSnooze(true); setJustCompleted(false);
    const nextDue = resolveSnoozePresetIso(preset);
    const target = todos.find((t) => t.id === id);
    if (target?.goalId && !target.completed) {
      const shifted = await shiftGoalPlanDates(id, nextDue, { incrementSnooze: true });
      if (shifted && shifted.patches.length > 0) {
        setUndoAction({ type: 'ripple', count: shifted.patches.length, patches: shifted.patches });
      }
      return;
    }
    await snoozeTodoItem(id, nextDue);
  }

  const quickPlaceholder =
    activeTab === 'vault'
      ? vaultSubTab === 'goals' ? `Add a ${profile} goal milestone...` : `Capture a ${profile} idea...`
      : `Quick capture ${profile} task...`;

  return (
    <div className="relative isolate min-h-screen pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
      <AtmosphericBackdrop darkMode={darkMode} profile={profile} />
      <AppHeader
        profile={profile}
        onProfile={(next) => {
          if (next === profile) return;
          navigator.vibrate?.(10); setProfile(next); void setMeta('active_profile', next);
        }}
        darkMode={darkMode}
        onToggleTheme={(origin) => {
          navigator.vibrate?.(8);
          setShatterEvent({ id: Date.now(), x: origin.x, y: origin.y, fromDark: darkMode, accent: accentColor });
          setDarkMode((p) => { void setMeta('theme_mode', !p ? 'dark' : 'light'); return !p; });
        }}
        dirtyCount={dirtyCount} streakCount={streakCount} accent={accentColor}
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-2">
        {activeTab === 'home' && (
          <>
            <MascotHero mascot={mascot} profile={profile} accent={accentColor} streakCount={streakCount} recentSnooze={recentSnooze} onPoke={() => {}} />
            <HomeSummary
              items={profileTodos} goalFocus={goalFocus} accent={accentColor} wrappedToday={wrappedToday}
              nowMs={nowMs} onNavigate={setActiveTab} onNewTask={openComposer}
              onOpenWrapUp={() => setWrapUpOpen(true)} onToggleGoalStep={handleToggle}
            />
          </>
        )}

        {(activeTab === 'today' || activeTab === 'vault' || activeTab === 'schedule') && (
          <h2 className="px-1 text-lg font-semibold capitalize">{activeTab}</h2>
        )}

        {(activeTab === 'today' || activeTab === 'vault') && (
          <QuickCaptureBar
            profile={profile} accent={accentColor} title={quickTitle} onTitle={setQuickTitle}
            placeholder={quickPlaceholder} onQuickSeal={() => void handleQuickSeal()} onOpenSheet={openComposer}
          />
        )}

        {activeTab === 'today' && (
          <TodayFolderView
            profile={profile} pending={todayPartition.pending} completed={todayPartition.completed}
            goalFocus={goalFocus} accent={accentColor} nowMs={nowMs}
            onToggle={handleToggle} onSnooze={handleSnooze} onEdit={setEditingTask}
          />
        )}

        {activeTab === 'vault' && (
          <VaultView
            profile={profile} items={profileTodos} subTab={vaultSubTab} onSubTab={setVaultSubTab}
            accent={accentColor} onToggleStep={handleToggle} onOpenPlanUpload={setUploadGoal}
            onPromoteToToday={async (item) => {
              navigator.vibrate?.(10);
              await updateTodoItem(item.id, { bucket: 'today', dueAt: item.dueAt ?? resolveDatePresetIso('today') });
              setEnvelopePayload({ id: Date.now(), title: item.title, profile, bucket: 'today', category: item.category });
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
          <ScheduleView profile={profile} items={profileTodos} accent={accentColor} nowMs={nowMs} onToggle={handleToggle} onSnooze={handleSnooze} onEdit={setEditingTask} />
        )}

        {activeTab === 'sync' && (
          <SyncPanel
            accent={accentColor} dynamicAppIcon={dynamicAppIcon}
            onToggleDynamicAppIcon={(enabled) => { setDynamicAppIcon(enabled); writeDynamicAppIconEnabled(enabled); }}
            quoteCadence={quoteSanctuary.cadence}
            onChangeQuoteCadence={quoteSanctuary.setCadence}
            onPreviewQuote={quoteSanctuary.openPreview}
          />
        )}
      </main>

      <AppOverlays
        activeTab={activeTab} onTabChange={setActiveTab} profile={profile} accentColor={accentColor}
        profileTodos={profileTodos} streakCount={streakCount} wrappedToday={wrappedToday}
        quickTitle={quickTitle} quickPlaceholder={quickPlaceholder} defaultBucket={defaultBucket}
        lockBucket={activeTab === 'today' || activeTab === 'vault'}
        composerOpen={composerOpen} composerSession={composerSession}
        onCloseComposer={() => setComposerOpen(false)} onSealDraft={sealDraft}
        wrapUpOpen={wrapUpOpen} onCloseWrapUp={() => setWrapUpOpen(false)}
        onToggleTask={handleToggle} onSnoozeTask={handleSnooze}
        onWrapUpComplete={() => { setWrapUpOpen(false); setBurstEvent({ id: Date.now(), intensity: 'milestone', accent: accentColor }); }}
        editingTask={editingTask} onCloseEdit={() => setEditingTask(null)}
        uploadGoal={uploadGoal} onCloseUploadGoal={() => setUploadGoal(null)}
        onRippleShift={(shifted) => setUndoAction({ type: 'ripple', count: shifted.patches.length, patches: shifted.patches })}
        undoAction={undoAction} onClearUndo={clearUndo}
        onUndoneComplete={() => setJustCompleted(false)}
        onDeletedItem={(item) => { setJustCompleted(false); setUndoAction({ type: 'delete', item }); }}
        burstEvent={burstEvent} shatterEvent={shatterEvent} onClearShatter={clearShatter}
        envelopePayload={envelopePayload} onClearEnvelope={() => setEnvelopePayload(null)}
        quoteOpen={quoteSanctuary.open} activeQuote={quoteSanctuary.quote} onDismissQuote={quoteSanctuary.dismiss}
      />
    </div>
  );
}

export default App;
