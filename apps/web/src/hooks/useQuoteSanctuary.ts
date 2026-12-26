// apps/web/src/hooks/useQuoteSanctuary.ts
import { useCallback, useEffect, useState } from 'react';
import { QUOTES_BANK, type QuoteEntry } from '../data/quotesBank';
import {
  pickNextQuote,
  readLastActiveAtMs,
  readQuoteCadence,
  readSeenQuoteIds,
  shouldShowQuoteSanctuary,
  writeLastActiveAtMs,
  writeQuoteCadence,
  writeSeenQuoteIds,
  type QuoteCadence,
} from '../db/quoteSanctuary';

function selectAndPersistQuote(): QuoteEntry {
  const seen = readSeenQuoteIds();
  const { quote, nextSeenIds } = pickNextQuote(QUOTES_BANK, seen);
  writeSeenQuoteIds(nextSeenIds);
  return quote;
}

export interface QuoteSanctuaryState {
  open: boolean;
  quote: QuoteEntry | null;
  cadence: QuoteCadence;
  setCadence: (next: QuoteCadence) => void;
  openPreview: () => void;
  dismiss: () => void;
}

export function useQuoteSanctuary(): QuoteSanctuaryState {
  const [cadence, setCadenceState] = useState<QuoteCadence>(() => readQuoteCadence());
  const [initialState] = useState<{ open: boolean; quote: QuoteEntry | null }>(() => {
    const initialCadence = readQuoteCadence();
    const shouldOpen = shouldShowQuoteSanctuary({
      cadence: initialCadence,
      isColdStart: true,
      lastActiveAtMs: readLastActiveAtMs(),
      nowMs: Date.now(),
    });
    if (!shouldOpen) return { open: false, quote: null };
    return { open: true, quote: selectAndPersistQuote() };
  });

  const [open, setOpen] = useState(initialState.open);
  const [quote, setQuote] = useState<QuoteEntry | null>(initialState.quote);

  const setCadence = useCallback((next: QuoteCadence) => {
    setCadenceState(next);
    writeQuoteCadence(next);
  }, []);

  const openPreview = useCallback(() => {
    setQuote(selectAndPersistQuote());
    setOpen(true);
  }, []);

  const dismiss = useCallback(() => {
    setOpen(false);
    writeLastActiveAtMs(Date.now());
  }, []);

  useEffect(() => {
    const recordHidden = () => {
      writeLastActiveAtMs(Date.now());
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordHidden();
        return;
      }
      if (document.visibilityState === 'visible') {
        const currentCadence = readQuoteCadence();
        const shouldOpen = shouldShowQuoteSanctuary({
          cadence: currentCadence,
          isColdStart: false,
          lastActiveAtMs: readLastActiveAtMs(),
          nowMs: Date.now(),
        });
        if (shouldOpen) {
          setQuote(selectAndPersistQuote());
          setOpen(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', recordHidden);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', recordHidden);
    };
  }, []);

  return { open, quote, cadence, setCadence, openPreview, dismiss };
}
