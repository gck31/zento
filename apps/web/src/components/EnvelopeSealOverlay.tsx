// apps/web/src/components/EnvelopeSealOverlay.tsx
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MailCheck } from 'lucide-react';
import type { ProfileId, TaskBucket } from '../types/todo';

interface EnvelopeSealOverlayProps {
  payload: { title: string; profile: ProfileId; bucket: TaskBucket } | null;
  onDismiss: () => void;
}

export function EnvelopeSealOverlay({ payload, onDismiss }: EnvelopeSealOverlayProps) {
  const prefersReduced = useReducedMotion();
  const accent = payload?.profile === 'work' ? '#7C3AED' : '#2D6A4F';

  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94 }}
          animate={
            prefersReduced
              ? { opacity: 1 }
              : {
                  opacity: [0, 1, 1, 0],
                  y: [24, 0, -10, -38],
                  scale: [0.94, 1, 1, 0.88],
                }
          }
          exit={{ opacity: 0 }}
          transition={
            prefersReduced
              ? { duration: 0.12 }
              : { duration: 1.15, times: [0, 0.2, 0.72, 1], ease: 'easeInOut' }
          }
          className="pointer-events-none fixed inset-x-0 bottom-28 z-50 mx-auto flex max-w-sm justify-center px-4"
        >
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Dismiss sealed task notification: ${payload.title}`}
            className="zento-glass pointer-events-auto flex min-h-[44px] w-full items-center gap-3 px-4 py-3 text-left shadow-xl"
            style={{ borderColor: accent }}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: accent }}
            >
              <MailCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold tracking-wide uppercase opacity-75">
                Sealed → {payload.profile} · {payload.bucket === 'goal' ? 'horizon' : payload.bucket}
              </div>
              <div className="truncate text-sm font-medium">{payload.title}</div>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
