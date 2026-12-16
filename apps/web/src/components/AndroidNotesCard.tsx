// apps/web/src/components/AndroidNotesCard.tsx
import { useState } from 'react';
import { ChevronDown, Smartphone } from 'lucide-react';

const NOTES = [
  'Same Wi-Fi: phone and host (Windows/Mac) must be on the same network (turn off AP/client isolation).',
  'Server: run scripts/start-sync-server.ps1 (Windows) or scripts/start-sync-server.sh (Mac), or tap Scan Wi-Fi Server above.',
  'Host firewall: allow incoming TCP connections on port 8765 (or your custom BACKEND_PORT) for Python/Docker.',
  'OriginOS / iQOO: Settings > Battery > Background power consumption > Zento > Allow high background activity.',
  'Also lock Zento in Recents and enable Auto-start so the widget keeps updating.',
  'Widget: long-press the home screen > Widgets > Zento. Tap the pill to switch Personal / Work; no swipes needed.',
];

export function AndroidNotesCard() {
  const [open, setOpen] = useState(false);
  return (
    <section className="zento-card p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-sm font-semibold"
      >
        <span className="flex items-center gap-2">
          <Smartphone className="h-4 w-4" /> Android / OriginOS notes
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed opacity-80">
          {NOTES.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
