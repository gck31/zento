// apps/web/src/components/QuoteSanctuary.tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useAnimationControls, useReducedMotion, type PanInfo } from 'framer-motion';
import { ArrowRight, BookmarkPlus, Check } from 'lucide-react';
import type { QuoteEntry } from '../data/quotesBank';
import { createTodoItem } from '../db/zentoDb';
import { BACK_PRIORITY } from '../hooks/backStack';
import { useBackHandler } from '../hooks/useBackUnwind';
import type { ProfileId } from '../types/todo';

interface Props {
  open: boolean;
  quote: QuoteEntry | null;
  profile: ProfileId;
  accent: string;
  onDismiss: () => void;
}

export function QuoteSanctuary(props: Props) {
  const { open, quote, onDismiss } = props;

  useBackHandler({
    id: 'quote-sanctuary',
    priority: BACK_PRIORITY.SHEET,
    active: open && quote !== null,
    onBack: () => {
      onDismiss();
      return true;
    },
  });

  if (!open || !quote || typeof document === 'undefined') return null;
  return createPortal(<QuoteSanctuaryCanvas key={quote.id} {...props} quote={quote} />, document.body);
}

function QuoteSanctuaryCanvas({
  quote,
  profile,
  accent,
  onDismiss,
}: Props & { quote: QuoteEntry }) {
  const prefersReduced = useReducedMotion();
  const controls = useAnimationControls();
  const exitingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus({ preventScroll: true });

    if (prefersReduced) {
      void controls.start({ opacity: 1, transition: { duration: 0.16 } });
    } else {
      void controls.start({ opacity: 1, x: 0, transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, [controls, prefersReduced]);

  const dismissWithMotion = useCallback(
    async (direction: 1 | -1) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      navigator.vibrate?.(10);
      if (prefersReduced) {
        await controls.start({ opacity: 0, transition: { duration: 0.12 } });
      } else {
        const travel = (typeof window !== 'undefined' ? window.innerWidth : 420) * 1.1;
        await controls.start({
          x: direction * travel,
          opacity: 0,
          transition: { type: 'spring', stiffness: 260, damping: 28, mass: 0.9 },
        });
      }
      onDismiss();
    },
    [controls, onDismiss, prefersReduced],
  );

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    const shouldExit = Math.abs(info.offset.x) > 72 || Math.abs(info.velocity.x) > 350;
    if (shouldExit) {
      const dir: 1 | -1 = info.offset.x > 0 || (info.offset.x === 0 && info.velocity.x > 0) ? 1 : -1;
      void dismissWithMotion(dir);
    } else {
      void controls.start({ x: 0, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 32 } });
    }
  }

  async function handleSaveToIdeas() {
    if (saved || saving) return;
    setSaving(true);
    try {
      await createTodoItem({
        profile,
        bucket: 'inbox',
        title: `"${quote.text}"`,
        notes: quote.author,
        category: 'Quotes',
      });
      navigator.vibrate?.(10);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Quote Sanctuary"
      tabIndex={-1}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 0 }}
      animate={controls}
      drag={prefersReduced ? false : 'x'}
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      className="fixed inset-0 z-50 flex touch-pan-y select-none flex-col justify-between overflow-hidden bg-[#F6F7F9] px-6 text-[#0F172A] focus:outline-none dark:bg-[#090B10] dark:text-[#F8FAFC] pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))]"
    >
      {/* Subtle profile-tinted radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(ellipse 85% 55% at 50% 38%, var(--profile-glow), transparent 68%)',
        }}
      />

      {/* Top minimal eyebrow */}
      <header className="flex items-center justify-between gap-3">
        <span
          className="text-[11px] font-semibold tracking-[0.22em] uppercase"
          style={{ color: 'var(--profile-accent-text)' }}
        >
          {quote.topic}
        </span>
        <span className="text-[11px] font-medium tracking-[0.16em] uppercase opacity-65">
          Zento
        </span>
      </header>

      {/* Editorial Quote Canvas */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center px-1 text-center">
        <div
          aria-hidden="true"
          className="mb-8 h-px w-10"
          style={{ backgroundColor: accent, opacity: 0.7 }}
        />
        <blockquote className="font-serif text-[clamp(1.65rem,6.2vw,2.4rem)] leading-[1.34] font-normal tracking-[-0.01em] text-balance">
          &ldquo;{quote.text}&rdquo;
        </blockquote>
        <div
          aria-hidden="true"
          className="my-7 h-px w-8 bg-current opacity-25"
        />
        <cite className="not-italic text-xs font-semibold tracking-[0.2em] uppercase opacity-75">
          {quote.author}
        </cite>
      </div>

      {/* Bottom controls (>= 44px hit targets) */}
      <footer className="mx-auto flex w-full max-w-md flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => void dismissWithMotion(1)}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--border-hairline)] bg-current/[0.04] px-5 text-sm font-semibold tracking-wide transition hover:bg-current/[0.08] active:scale-[0.99] motion-reduce:transition-none"
        >
          <span>Swipe to enter</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => void handleSaveToIdeas()}
          disabled={saving || saved}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium tracking-wide opacity-75 transition hover:opacity-100 disabled:opacity-90 motion-reduce:transition-none"
          style={saved ? { color: 'var(--profile-accent-text)' } : undefined}
        >
          {saved ? (
            <>
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <BookmarkPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Save to Ideas</span>
            </>
          )}
        </button>
      </footer>
    </motion.div>
  );
}
