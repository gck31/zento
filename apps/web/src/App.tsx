// apps/web/src/App.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  createTodoItem,
  db,
  setMeta,
  snoozeTodoItem,
  toggleTodoCompleted,
} from './db/zentoDb';
import { evaluateMascotState } from './mascot/mascotEngine';
import { PandaMascot } from './components/PandaMascot';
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
import type { ProfileId, TabId, TaskBucket } from './types/todo';

function readStoredProfile(): ProfileId {
  try {
    return localStorage.getItem('zento_profile') === 'work' ? 'work' : 'personal';
  } catch {
    return 'personal';
  }
}

function readStoredDarkMode(): boolean {
  try {
    const saved = localStorage.getItem('zento_theme');
    return saved ? saved === 'dark' : true;
  } catch {
    return true;
  }
}

export function App() {
  const [profile, setProfile] = useState<ProfileId>(readStoredProfile);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [darkMode, setDarkMode] = useState<boolean>(readStoredDarkMode);
  const [quickTitle, setQuickTitle] = useState<string>('');
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [quickBucket, setQuickBucket] = useState<TaskBucket>('today');
  const [justCompleted, setJustCompleted] = useState<boolean>(false);
  const [envelopePayload, setEnvelopePayload] = useState<{
    title: string;
    profile: ProfileId;
    bucket: TaskBucket;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('zento_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-profile', profile);
    try {
      localStorage.setItem('zento_profile', profile);
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }, [profile]);

  useEffect(() => {
    if (!envelopePayload) return;
    const timer = window.setTimeout(() => setEnvelopePayload(null), 1200);
    return () => window.clearTimeout(timer);
  }, [envelopePayload]);

  // Android hardware back + Escape unwinding: close overlays/sheets/tabs before exit.
  useEffect(() => {
    const handleBack = (e: Event) => {
      if (e.defaultPrevented) return;
      if (envelopePayload) {
        setEnvelopePayload(null);
        e.preventDefault();
        return;
      }
      if (activeTab === 'home' && composerOpen) {
        setComposerOpen(false);
        e.preventDefault();
        return;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const backEvent = new CustomEvent('zento:android-back', { cancelable: true });
      window.dispatchEvent(backEvent);
    };

    window.addEventListener('zento:android-back', handleBack);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('zento:android-back', handleBack);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [envelopePayload, activeTab, composerOpen]);

  const rawTodos = useLiveQuery(
    () => db.todos.filter((item) => item.is_deleted === 0).toArray(),
    [],
  );
  const rawMeta = useLiveQuery(() => db.meta.toArray(), []);

  const loaded = rawTodos !== undefined && rawMeta !== undefined;
  const todos = useMemo(() => rawTodos ?? [], [rawTodos]);
  const metaRows = useMemo(() => rawMeta ?? [], [rawMeta]);

  const lastInteractionAt = useMemo(
    () => metaRows.find((m) => m.key === 'last_interaction_at')?.value,
    [metaRows],
  );

  const dirtyCount = useMemo(
    () => todos.filter((t) => t._dirty === 1).length,
    [todos],
  );

  const adoptWidgetProfile = useCallback((next: ProfileId) => {
    setProfile(next);
    void setMeta('active_profile', next);
  }, []);

  useWidgetSync(todos, loaded, lastInteractionAt, profile, adoptWidgetProfile);

  const mascot = useMemo(
    () =>
      evaluateMascotState({
        profile,
        items: todos,
        lastInteractionAt,
        justCompleted,
      }),
    [profile, todos, lastInteractionAt, justCompleted],
  );

  const visibleTodos = useMemo(() => {
    const byProfile = todos.filter((t) => t.profile === profile);
    if (activeTab === 'home') return byProfile;
    if (activeTab === 'inbox') return byProfile.filter((t) => t.bucket === 'inbox');
    if (activeTab === 'horizons') return byProfile.filter((t) => t.bucket === 'goal');
    return byProfile.filter((t) => t.bucket === 'today');
  }, [todos, profile, activeTab]);

  function handleProfileSwitch(next: ProfileId) {
    if (next === profile) return;
    navigator.vibrate?.(10);
    setProfile(next);
    void setMeta('active_profile', next);
  }

  function handleToggleTheme() {
    setDarkMode((prev) => {
      const next = !prev;
      void setMeta('theme_mode', next ? 'dark' : 'light');
      return next;
    });
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;

    const bucket: TaskBucket =
      activeTab === 'inbox'
        ? 'inbox'
        : activeTab === 'horizons'
          ? 'goal'
          : activeTab === 'today'
            ? 'today'
            : quickBucket;
    await createTodoItem({
      profile,
      bucket,
      title: clean,
      dueAt: bucket === 'today' ? new Date(Date.now() + 3 * 3600 * 1000).toISOString() : undefined,
    });
    setQuickTitle('');
    setComposerOpen(false);
    setJustCompleted(false);
    setEnvelopePayload({ title: clean, profile, bucket });
  }

  async function handleToggle(id: string) {
    navigator.vibrate?.(10);
    await toggleTodoCompleted(id);
    setJustCompleted(true);
  }

  async function handleSnoozeTomorrow(id: string) {
    navigator.vibrate?.(10);
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    await snoozeTodoItem(id, tomorrow);
  }

  const accentColor = profile === 'work' ? '#7C3AED' : '#2D6A4F';
  const isList = activeTab === 'today' || activeTab === 'inbox' || activeTab === 'horizons';
  const showComposer = isList || (activeTab === 'home' && composerOpen);
  const activeCount = visibleTodos.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen pb-28">
      <AtmosphericBackdrop darkMode={darkMode} profile={profile} />
      <AppHeader
        profile={profile}
        onProfile={handleProfileSwitch}
        darkMode={darkMode}
        onToggleTheme={handleToggleTheme}
        dirtyCount={dirtyCount}
        accent={accentColor}
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-2">
        {activeTab === 'home' && (
          <section className="zento-glass flex items-center gap-4 p-4">
            <PandaMascot state={mascot} profile={profile} onPoke={() => setJustCompleted((v) => !v)} />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {mascot.mood.toUpperCase()}
                </span>
                <span className="text-xs opacity-75">{mascot.outfitLabel}</span>
              </div>
              <h1 className="tabular-nums text-base font-semibold leading-snug">{mascot.headline}</h1>
              <p className="tabular-nums text-xs leading-relaxed opacity-80">{mascot.subline}</p>
            </div>
          </section>
        )}

        {isList && (
          <h2 className="px-1 text-lg font-semibold capitalize">
            {activeTab === 'horizons' ? 'Horizons' : activeTab}
          </h2>
        )}

        {activeTab === 'home' && (
          <HomeSummary
            items={visibleTodos}
            accent={accentColor}
            onNavigate={setActiveTab}
            onNewTask={() => setComposerOpen((v) => !v)}
          />
        )}

        {showComposer && (
          <QuickAddForm
            profile={profile}
            accent={accentColor}
            title={quickTitle}
            onTitle={setQuickTitle}
            bucket={quickBucket}
            onBucket={setQuickBucket}
            lockBucket={isList}
            activeCount={activeCount}
            onSubmit={handleAddTask}
            autoFocus={activeTab === 'home'}
          />
        )}

        {activeTab === 'sync' && (
          <>
            <SyncPanel accent={accentColor} />
            <AndroidNotesCard />
          </>
        )}

        {isList && (
          <TaskList
            items={visibleTodos}
            emptyLabel={`No ${profile} items here yet. Seal one above to see the panda react.`}
            onToggle={handleToggle}
            onSnooze={handleSnoozeTomorrow}
          />
        )}
      </main>

      <EnvelopeSealOverlay payload={envelopePayload} onDismiss={() => setEnvelopePayload(null)} />
      <TabBar active={activeTab} onChange={setActiveTab} accent={accentColor} />
    </div>
  );
}

export default App;
