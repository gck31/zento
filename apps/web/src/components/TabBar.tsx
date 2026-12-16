// apps/web/src/components/TabBar.tsx
import { CheckCircle2, Compass, Home, Inbox, RefreshCw } from 'lucide-react';
import type { TabId } from '../types/todo';

interface Props {
  active: TabId;
  onChange: (t: TabId) => void;
  accent: string;
}

const SIDE: { id: TabId; label: string; Icon: typeof Inbox }[] = [
  { id: 'today', label: 'Today', Icon: CheckCircle2 },
  { id: 'inbox', label: 'Inbox', Icon: Inbox },
  { id: 'horizons', label: 'Horizons', Icon: Compass },
  { id: 'sync', label: 'Sync', Icon: RefreshCw },
];

export function TabBar({ active, onChange, accent }: Props) {
  const btn = (t: (typeof SIDE)[number]) => (
    <button
      key={t.id}
      type="button"
      onClick={() => onChange(t.id)}
      aria-current={active === t.id ? 'page' : undefined}
      className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl text-[11px] ${
        active === t.id ? 'font-semibold opacity-100' : 'opacity-65'
      }`}
    >
      <t.Icon className="h-4 w-4" />
      {t.label}
    </button>
  );
  return (
    <nav
      aria-label="Primary navigation"
      className="zento-glass fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-md items-center justify-around px-2 py-1.5 shadow-2xl"
    >
      {SIDE.slice(0, 2).map(btn)}
      <button
        type="button"
        onClick={() => onChange('home')}
        aria-label="Home"
        aria-current={active === 'home' ? 'page' : undefined}
        className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform active:scale-95"
        style={{
          backgroundColor: accent,
          boxShadow: `0 10px 24px var(--profile-glow)`,
          outline: active === 'home' ? '3px solid var(--profile-glow)' : undefined,
        }}
      >
        <Home className="h-6 w-6" />
      </button>
      {SIDE.slice(2).map(btn)}
    </nav>
  );
}
