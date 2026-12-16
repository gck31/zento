// apps/web/src/components/AppHeader.tsx
import { Briefcase, Moon, Sparkles, Sun } from 'lucide-react';
import type { ProfileId } from '../types/todo';

interface Props {
  profile: ProfileId;
  onProfile: (p: ProfileId) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  dirtyCount: number;
  accent: string;
}

export function AppHeader({ profile, onProfile, darkMode, onToggleTheme, dirtyCount, accent }: Props) {
  const opts: { id: ProfileId; label: string; color: string; Icon: typeof Sparkles }[] = [
    { id: 'personal', label: 'Personal', color: '#2D6A4F', Icon: Sparkles },
    { id: 'work', label: 'Work', color: '#7C3AED', Icon: Briefcase },
  ];
  return (
    <header className="sticky top-0 z-20 mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
        <span className="text-base font-bold tracking-tight sm:text-lg">Zento</span>
        <span className="tabular-nums whitespace-nowrap rounded-full border border-current/15 px-2 py-0.5 text-xs opacity-80">
          {dirtyCount}
          <span className="hidden sm:inline"> unsynced</span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="flex rounded-full border border-current/15 p-0.5">
          {opts.map(({ id, label, color, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onProfile(id)}
              aria-pressed={profile === id}
              className={`flex min-h-[40px] min-w-[44px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition motion-reduce:transition-none sm:px-3 ${
                profile === id ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
              }`}
              style={profile === id ? { backgroundColor: color } : undefined}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-current/15 transition hover:bg-current/5 motion-reduce:transition-none"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
