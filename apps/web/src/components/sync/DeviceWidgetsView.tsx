// apps/web/src/components/sync/DeviceWidgetsView.tsx
import { Quote, Smartphone, Sparkles } from 'lucide-react';
import type { QuoteCadence } from '../../db/quoteSanctuary';
import { VisualStepsDrawer, type VisualStep } from './VisualStepsDrawer';

interface Props {
  accent: string;
  version: string;
  dynamicAppIcon: boolean;
  onToggleDynamicAppIcon: (enabled: boolean) => void;
  quoteCadence: QuoteCadence;
  onChangeQuoteCadence: (cadence: QuoteCadence) => void;
  onPreviewQuote: () => void;
  stepsOpen: boolean;
  onToggleSteps: () => void;
}

const CADENCE_OPTIONS: { id: QuoteCadence; label: string }[] = [
  { id: 'idle_30m', label: '30m Idle' },
  { id: 'every_open', label: 'Every Open' },
  { id: 'off', label: 'Off' },
];

const SETUP_ITEMS = [
  {
    badge: 'Widgets',
    title: 'Add Streak Panda + Task Board widgets',
    detail:
      'Long-press your home screen -> Widgets -> Zento. Tap the profile pill on Task Board to toggle Personal / Work.',
  },
  {
    badge: 'Battery',
    title: 'Allow high background activity & Auto-start',
    detail:
      'OriginOS 7 / iQOO: Settings -> Battery -> Background power consumption -> Zento -> Allow high background activity, and enable Auto-start.',
  },
  {
    badge: 'Recents',
    title: 'Lock Zento in Recents',
    detail:
      'Swipe up to Recents, tap the card menu on Zento, and lock it so background widget updates are not killed.',
  },
];

const DEVICE_STEPS: VisualStep[] = [
  {
    title: 'Place both home widgets',
    detail:
      'Use Streak Panda (2x2) for live mood & flame count, and Task Board (4x2) for quick 1-tap complete & +1d snooze.',
  },
  {
    title: 'Whitelist OriginOS 7 background power',
    detail:
      'Enable High background activity + Auto-start and lock Zento in Recents so periodic widget refreshes run reliably.',
  },
  {
    title: 'Keep LAN sync permissions intact',
    detail:
      'Stay on the same Wi-Fi (AP/client isolation off) and allow TCP port 8765 on your Windows or Mac firewall.',
  },
];

export function DeviceWidgetsView({
  accent,
  version,
  dynamicAppIcon,
  onToggleDynamicAppIcon,
  quoteCadence,
  onChangeQuoteCadence,
  onPreviewQuote,
  stepsOpen,
  onToggleSteps,
}: Props) {
  return (
    <div className="space-y-3">
      {/* Quote Sanctuary */}
      <section className="zento-card space-y-3 p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <Quote className="h-4 w-4 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
            <span>Quote Sanctuary</span>
          </div>
          <p className="text-xs leading-relaxed opacity-75">
            Calm full-screen quote canvas on app open. Swipe horizontally to glide into Home.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Quote Sanctuary cadence"
          className="flex gap-1 rounded-xl border border-[var(--border-hairline)] bg-current/[0.03] p-1"
        >
          {CADENCE_OPTIONS.map((opt) => {
            const active = quoteCadence === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  if (active) return;
                  navigator.vibrate?.(6);
                  onChangeQuoteCadence(opt.id);
                }}
                className={`min-h-[40px] min-w-0 flex-1 rounded-lg px-2 text-[11px] font-semibold leading-tight transition motion-reduce:transition-none ${
                  active ? 'text-white shadow-sm' : 'opacity-75 hover:opacity-100'
                }`}
                style={active ? { backgroundColor: accent } : undefined}
              >
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.vibrate?.(8);
            onPreviewQuote();
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-current/[0.03] px-4 text-xs font-semibold transition hover:bg-current/[0.07] motion-reduce:transition-none"
        >
          <Quote className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
          <span>Preview Quote</span>
        </button>
      </section>

      {/* Dynamic Mood App Icon */}
      <section className="zento-card flex items-center justify-between gap-3 p-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
            <span>Dynamic Mood App Icon</span>
          </div>
          <p className="text-xs leading-relaxed opacity-75">
            Matches the Android launcher icon to Panda&apos;s live mood (opt-in; may briefly refresh your home launcher).
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={dynamicAppIcon}
          aria-label="Dynamic Mood App Icon"
          onClick={() => {
            navigator.vibrate?.(8);
            onToggleDynamicAppIcon(!dynamicAppIcon);
          }}
          className="flex min-h-[44px] min-w-[52px] shrink-0 items-center justify-center"
        >
          <span
            className={`relative inline-flex h-7 w-12 items-center rounded-full border border-current/15 p-0.5 transition-colors motion-reduce:transition-none ${
              dynamicAppIcon ? '' : 'bg-current/15'
            }`}
            style={dynamicAppIcon ? { backgroundColor: accent } : undefined}
          >
            <span
              className={`h-5 w-5 rounded-full shadow-sm transition-transform motion-reduce:transition-none ${
                dynamicAppIcon ? 'translate-x-5 bg-white' : 'translate-x-0 bg-current opacity-60'
              }`}
            />
          </span>
        </button>
      </section>

      {/* Widget & OriginOS 7 Setup */}
      <section className="zento-card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Smartphone className="h-4 w-4 shrink-0" style={{ color: 'var(--profile-accent-text)' }} />
            <span>Widget &amp; OriginOS 7 Setup</span>
          </h3>
          <span className="tabular-nums shrink-0 rounded-full border border-current/15 px-2.5 py-0.5 text-[11px] font-semibold opacity-80">
            v{version}
          </span>
        </div>

        <ul className="space-y-2.5">
          {SETUP_ITEMS.map((item, idx) => (
            <li
              key={item.title}
              className="flex items-start gap-3 rounded-xl border border-current/10 bg-current/[0.02] p-3"
            >
              <span
                className="tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                style={{ backgroundColor: accent }}
              >
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold">{item.title}</span>
                  <span className="rounded-full border border-current/15 px-1.5 py-0.2 text-[10px] font-medium opacity-70">
                    {item.badge}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed opacity-75">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <VisualStepsDrawer
        open={stepsOpen}
        onToggle={onToggleSteps}
        accent={accent}
        steps={DEVICE_STEPS}
      />
    </div>
  );
}
