// apps/web/src/components/MascotHero.tsx
import type { MascotState } from '../mascot/mascotEngine';
import type { ProfileId } from '../types/todo';
import { PandaMascot } from './PandaMascot';

interface Props {
  mascot: MascotState;
  profile: ProfileId;
  accent: string;
  streakCount?: number;
  recentSnooze?: boolean;
  onPoke: () => void;
}

export function MascotHero({
  mascot,
  profile,
  accent,
  streakCount = 0,
  recentSnooze = false,
  onPoke,
}: Props) {
  return (
    <section className="zento-card flex items-center gap-4 p-4">
      <PandaMascot
        state={mascot}
        profile={profile}
        streakCount={streakCount}
        recentSnooze={recentSnooze}
        onPoke={onPoke}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase"
            style={{ backgroundColor: accent }}
          >
            {mascot.mood}
          </span>
          <span className="text-xs opacity-65">{mascot.outfitLabel}</span>
        </div>
        <h1 className="tabular-nums text-base font-semibold leading-snug tracking-tight">
          {mascot.headline}
        </h1>
        <p className="tabular-nums text-xs leading-relaxed opacity-75">{mascot.subline}</p>
      </div>
    </section>
  );
}
