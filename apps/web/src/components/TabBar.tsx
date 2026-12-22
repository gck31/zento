// apps/web/src/components/TabBar.tsx
import { Archive, CalendarDays, CheckCircle2, Home, RefreshCw } from 'lucide-react';
import { useKeyboardOpen } from '../hooks/useKeyboardOpen';
import type { TabId } from '../types/todo';

interface Props {
  active: TabId;
  onChange: (t: TabId) => void;
  accent: string;
}

const SIDE: { id: TabId; label: string; Icon: typeof CheckCircle2 }[] = [
  { id: 'today', label: 'Today', Icon: CheckCircle2 },
  { id: 'vault', label: 'Vault', Icon: Archive },
  { id: 'schedule', label: 'Schedule', Icon: CalendarDays },
  { id: 'sync', label: 'Sync', Icon: RefreshCw },
];

export function TabBar({ active, onChange, accent }: Props) {
  const keyboardOpen = useKeyboardOpen();
  if (keyboardOpen) return null;

  const btn = (t: (typeof SIDE)[number]) => {
    const isActive = active === t.id;
    return (
      <button
        key={t.id}
        type="button"
        onClick={() => onChange(t.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] transition-opacity motion-reduce:transition-none ${
          isActive ? 'font-semibold opacity-100' : 'opacity-70 hover:opacity-100'
        }`}
        style={isActive ? { color: 'var(--profile-accent-text)' } : undefined}
      >
        <t.Icon className="h-4 w-4" />
        <span>{t.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="zento-glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center justify-around px-2 py-1.5 shadow-2xl"
    >
      {SIDE.slice(0, 2).map(btn)}
      <button
        type="button"
        onClick={() => onChange('home')}
        aria-label="Home"
        aria-current={active === 'home' ? 'page' : undefined}
        className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:transform-none"
        style={{
          backgroundColor: accent,
          boxShadow: '0 10px 24px var(--profile-glow)',
          outline: active === 'home' ? '3px solid var(--profile-glow)' : undefined,
        }}
      >
        <Home className="h-6 w-6" />
      </button>
      {SIDE.slice(2).map(btn)}
    </nav>
  );
}
