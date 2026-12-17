// apps/web/src/components/MascotHero.tsx
import type { MascotState } from '../mascot/mascotEngine';
import type { ProfileId } from '../types/todo';
import { PandaMascot } from './PandaMascot';

interface Props {
  mascot: MascotState;
  profile: ProfileId;
  accent: string;
  onPoke: () => void;
}

export function MascotHero({ mascot, profile, accent, onPoke }: Props) {
  return (
    <section className="zento-glass flex items-center gap-4 p-4">
      <PandaMascot state={mascot} profile={profile} onPoke={onPoke} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
            style={{ backgroundColor: accent }}
          >
            {mascot.mood.toUpperCase()}
          </span>
          <span className="text-xs opacity-75">{mascot.outfitLabel}</span>
        </div>
        <h1 className="tabular-nums text-base font-semibold leading-snug">{mascot.headline}</h1>
        <p className="tabular-nums text-xs leading-relaxed opacity-80">{mascot.subline}</p>
      </div>
    </section>
  );
}
