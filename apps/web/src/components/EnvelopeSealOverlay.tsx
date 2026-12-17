// apps/web/src/components/EnvelopeSealOverlay.tsx
import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Stamp } from 'lucide-react';
import type { ProfileId, TaskBucket } from '../types/todo';

export interface EnvelopePayload {
  id: number;
  title: string;
  profile: ProfileId;
  bucket: TaskBucket;
  category?: string;
}

interface EnvelopeSealOverlayProps {
  payload: EnvelopePayload | null;
  onDismiss: () => void;
}

export function EnvelopeSealOverlay({ payload, onDismiss }: EnvelopeSealOverlayProps) {
  const prefersReduced = useReducedMotion();
  const isWork = payload?.profile === 'work';
  const accent = isWork ? '#7C3AED' : '#2D6A4F';
  const secondary = isWork ? '#090B10' : '#38BDF8';

  useEffect(() => {
    if (!payload) return;
    const timer = window.setTimeout(onDismiss, prefersReduced ? 500 : 780);
    return () => window.clearTimeout(timer);
  }, [payload, prefersReduced, onDismiss]);

  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          key={payload.id}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.9 }}
          animate={
            prefersReduced
              ? { opacity: 1 }
              : {
                  opacity: [0, 1, 1, 0],
                  y: [20, 0, -6, -90],
                  scale: [0.9, 1, 0.96, 0.72],
                }
          }
          exit={{ opacity: 0, scale: 0.85 }}
          transition={
            prefersReduced
              ? { duration: 0.12 }
              : { duration: 0.75, times: [0, 0.22, 0.68, 1], ease: [0.22, 1, 0.36, 1] }
          }
          className="pointer-events-none fixed inset-x-0 top-1/2 z-50 mx-auto flex max-w-xs -translate-y-1/2 justify-center px-4"
        >
          <button
            type="button"
            onClick={onDismiss}
            aria-label={`Dismiss sealed task animation: ${payload.title}`}
            className="zento-glass pointer-events-auto relative w-full overflow-hidden rounded-2xl p-4 text-left shadow-2xl"
            style={{
              borderColor: accent,
              boxShadow: `0 18px 40px -12px ${accent}66`,
            }}
          >
            {/* Folding top envelope flap */}
            {!prefersReduced && (
              <motion.div
                initial={{ rotateX: -140, opacity: 0.3 }}
                animate={{ rotateX: 0, opacity: 0.95 }}
                transition={{ duration: 0.32, delay: 0.1, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-x-0 top-0 h-8 origin-top"
                style={{
                  background: `linear-gradient(135deg, ${accent}33, ${secondary}33)`,
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                }}
              />
            )}

            <div className="relative flex items-center gap-3 pt-1">
              {/* Wax / Stamp seal */}
              <motion.div
                initial={prefersReduced ? undefined : { scale: 1.4, rotate: -18 }}
                animate={prefersReduced ? undefined : { scale: 1, rotate: 0 }}
                transition={{ duration: 0.26, delay: 0.18, ease: 'backOut' }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-md"
                style={{ backgroundColor: accent }}
              >
                <Stamp className="h-5 w-5" />
              </motion.div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase opacity-80">
                  <span>{payload.profile}</span>
                  <span>·</span>
                  <span>{payload.bucket === 'goal' ? 'goal' : payload.bucket}</span>
                  {payload.category && (
                    <span
                      className="rounded-full px-1.5 py-0.25 text-[9px] text-white"
                      style={{ backgroundColor: accent }}
                    >
                      {payload.category}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-sm font-semibold">{payload.title}</div>
              </div>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
