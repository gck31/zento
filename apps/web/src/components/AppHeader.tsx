// apps/web/src/components/AppHeader.tsx
import { Briefcase, Flame, Moon, Sparkles, Sun } from 'lucide-react';
import type { ProfileId } from '../types/todo';

interface Props {
  profile: ProfileId;
  onProfile: (p: ProfileId) => void;
  darkMode: boolean;
  onToggleTheme: (origin: { x: number; y: number }) => void;
  dirtyCount: number;
  streakCount: number;
  accent: string;
}

export function AppHeader({
  profile,
  onProfile,
  darkMode,
  onToggleTheme,
  dirtyCount,
  streakCount,
  accent,
}: Props) {
  const opts: { id: ProfileId; label: string; color: string; Icon: typeof Sparkles }[] = [
    { id: 'personal', label: 'Personal', color: '#2D6A4F', Icon: Sparkles },
    { id: 'work', label: 'Work', color: '#7C3AED', Icon: Briefcase },
  ];
  return (
    <header className="sticky top-0 z-30 mx-auto flex max-w-2xl items-center justify-between gap-1 px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-md sm:gap-2 sm:px-4 sm:pb-3">
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full sm:h-3 sm:w-3" style={{ backgroundColor: accent }} />
        <span className="text-base font-bold tracking-tight sm:text-lg">Zento</span>
        <span
          title={`${streakCount}-day completion streak`}
          className="tabular-nums inline-flex shrink-0 items-center gap-0.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
        >
          <Flame className="h-3.5 w-3.5" />
          {streakCount}
        </span>
        <span className="tabular-nums hidden whitespace-nowrap rounded-full border border-current/15 px-1.5 py-0.5 text-xs opacity-80 min-[380px]:inline-flex sm:px-2">
          {dirtyCount}
          <span className="hidden sm:inline"> unsynced</span>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="flex rounded-full border border-current/15 p-0.5">
          {opts.map(({ id, label, color, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onProfile(id)}
              aria-pressed={profile === id}
              className={`flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold transition motion-reduce:transition-none sm:min-w-[44px] sm:px-3 ${
                profile === id ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
              }`}
              style={profile === id ? { backgroundColor: color } : undefined}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const hasCoords = e.clientX !== 0 || e.clientY !== 0;
            onToggleTheme({
              x: hasCoords ? e.clientX : rect.left + rect.width / 2,
              y: hasCoords ? e.clientY : rect.top + rect.height / 2,
            });
          }}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/15 transition hover:bg-current/5 motion-reduce:transition-none sm:h-11 sm:w-11"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
