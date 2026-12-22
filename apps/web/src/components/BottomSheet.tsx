// apps/web/src/components/BottomSheet.tsx
import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, useDragControls, useReducedMotion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { BACK_PRIORITY } from '../hooks/backStack';
import { useBackHandler } from '../hooks/useBackUnwind';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  backId: string;
  ariaLabel: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function BottomSheet(props: BottomSheetProps) {
  useBackHandler({
    id: props.backId,
    priority: BACK_PRIORITY.SHEET,
    active: props.open,
    onBack: () => {
      props.onClose();
      return true;
    },
  });

  if (!props.open || typeof document === 'undefined') return null;
  return createPortal(<BottomSheetContent {...props} />, document.body);
}

function BottomSheetContent({
  onClose,
  ariaLabel,
  title,
  subtitle,
  headerRight,
  footer,
  onSubmit,
  children,
}: BottomSheetProps) {
  const prefersReduced = useReducedMotion();
  const dragControls = useDragControls();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    const root = dialogRef.current;
    if (root) {
      const target = root.querySelector<HTMLElement>('[data-sheet-autofocus], [autofocus]') ?? root;
      target.focus({ preventScroll: true });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab') return;
    const root = dialogRef.current;
    if (!root) return;
    const focusables = [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      (el) => el.offsetParent !== null,
    );
    if (focusables.length === 0) {
      e.preventDefault();
      root.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === root)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.y > 80 || info.velocity.y > 450) {
      onClose();
    }
  }

  const body = (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
      {children}
    </div>
  );

  const footerSlot = footer ? (
    <div className="shrink-0 border-t border-[var(--border-hairline)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {footer}
    </div>
  ) : (
    <div className="shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]" aria-hidden="true" />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden overscroll-contain bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        drag={prefersReduced ? false : 'y'}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        onDragEnd={handleDragEnd}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 40 }}
        animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: prefersReduced ? 0.1 : 0.22 }}
        className="zento-glass flex max-h-[calc(85dvh-env(safe-area-inset-top))] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl focus:outline-none sm:rounded-3xl"
      >
        <div
          onPointerDown={(e) => {
            if (!prefersReduced) dragControls.start(e);
          }}
          className="shrink-0 touch-none border-b border-[var(--border-hairline)] px-4 pt-2.5 pb-3"
        >
          <div
            className="mx-auto mb-2.5 h-1.5 w-10 cursor-grab rounded-full bg-current/20 active:cursor-grabbing sm:hidden"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {title && <div className="truncate text-base font-semibold">{title}</div>}
              {subtitle && <div className="text-xs opacity-70">{subtitle}</div>}
            </div>
            <div
              className="flex shrink-0 items-center gap-1.5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {headerRight}
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${ariaLabel}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-current/15 opacity-85 transition hover:opacity-100 motion-reduce:transition-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            {body}
            {footerSlot}
          </form>
        ) : (
          <>
            {body}
            {footerSlot}
          </>
        )}
      </motion.div>
    </div>
  );
}
