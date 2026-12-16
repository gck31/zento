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
    <header className="sticky top-0 z-20 mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3 backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: accent }} />
        <span className="text-lg font-bold tracking-tight">Zento</span>
        <span className="tabular-nums rounded-full border border-current/15 px-2 py-0.5 text-xs opacity-75">
          {dirtyCount} unsynced
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-full border border-current/15 p-0.5">
          {opts.map(({ id, label, color, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onProfile(id)}
              aria-pressed={profile === id}
              className={`flex min-h-[40px] items-center gap-1 rounded-full px-3 text-xs font-semibold transition ${
                profile === id ? 'text-white' : 'opacity-70'
              }`}
              style={profile === id ? { backgroundColor: color } : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-current/15"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
