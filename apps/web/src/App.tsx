// apps/web/src/App.tsx
import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  createTodoItem,
  db,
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
import { HomeSummary } from './components/HomeSummary';
import type { ProfileId, TabId, TaskBucket } from './types/todo';

export function App() {
  const [profile, setProfile] = useState<ProfileId>('personal');
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [darkMode, setDarkMode] = useState<boolean>(true);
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
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-profile', profile);
  }, [profile]);

  useEffect(() => {
    if (!envelopePayload) return;
    const timer = window.setTimeout(() => setEnvelopePayload(null), 1200);
    return () => window.clearTimeout(timer);
  }, [envelopePayload]);

  const todos = useLiveQuery(
    () => db.todos.filter((item) => item.is_deleted === 0).toArray(),
    [],
    []
  );

  const metaRows = useLiveQuery(() => db.meta.toArray(), [], []);
  const lastInteractionAt = useMemo(
    () => metaRows.find((m) => m.key === 'last_interaction_at')?.value,
    [metaRows]
  );

  const dirtyCount = useMemo(
    () => todos.filter((t) => t._dirty === 1).length,
    [todos]
  );

  const mascot = useMemo(
    () =>
      evaluateMascotState({
        profile,
        items: todos,
        lastInteractionAt,
        justCompleted,
      }),
    [profile, todos, lastInteractionAt, justCompleted]
  );

  const visibleTodos = useMemo(() => {
    const byProfile = todos.filter((t) => t.profile === profile);
    if (activeTab === 'home') return byProfile;
    if (activeTab === 'inbox') return byProfile.filter((t) => t.bucket === 'inbox');
    if (activeTab === 'horizons') return byProfile.filter((t) => t.bucket === 'goal');
    return byProfile.filter((t) => t.bucket === 'today');
  }, [todos, profile, activeTab]);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;

    const bucket: TaskBucket =
      activeTab === 'inbox' ? 'inbox' : activeTab === 'horizons' ? 'goal' : activeTab === 'today' ? 'today' : quickBucket;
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
    await toggleTodoCompleted(id);
    setJustCompleted(true);
  }

  async function handleSnoozeTomorrow(id: string) {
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
        onProfile={setProfile}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((p) => !p)}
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
                  {mascot.mood.replace('_', ' ').toUpperCase()}
                </span>
                <span className="text-xs opacity-70">{mascot.outfitLabel}</span>
              </div>
              <h1 className="text-base font-semibold leading-snug">{mascot.headline}</h1>
              <p className="text-xs leading-relaxed opacity-75">{mascot.subline}</p>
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
          <section className="zento-card space-y-2 p-4">
            <h2 className="text-sm font-semibold">Local-First & LAN Sync Status</h2>
            <p className="text-xs leading-relaxed opacity-75">
              All writes are stored locally in IndexedDB (Dexie) with <code>updated_at</code>,{' '}
              <code>is_deleted</code>, and <code>_dirty</code> flags. Next phase adds Docker
              FastAPI + SQLite WAL sync over your local network.
            </p>
            <div className="tabular-nums pt-1 text-xs font-medium">Pending local changes: {dirtyCount}</div>
          </section>
        )}

        {isList && (
          <TaskList
            items={visibleTodos}
            accent={accentColor}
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
