// apps/web/src/db/quoteSanctuary.ts
import type { QuoteEntry } from '../data/quotesBank';

export type QuoteCadence = 'idle_30m' | 'every_open' | 'off';

export const QUOTE_CADENCE_KEY = 'zento_quote_cadence';
export const LAST_ACTIVE_AT_KEY = 'zento_last_active_at';
export const QUOTE_SEEN_IDS_KEY = 'zento_quote_seen_ids';
export const IDLE_THRESHOLD_MS = 30 * 60 * 1000;

export function isQuoteCadence(value: string | null): value is QuoteCadence {
  return value === 'idle_30m' || value === 'every_open' || value === 'off';
}

export interface ShouldShowInput {
  cadence: QuoteCadence;
  isColdStart: boolean;
  lastActiveAtMs: number | null | undefined;
  nowMs: number;
}

export function shouldShowQuoteSanctuary({
  cadence,
  isColdStart,
  lastActiveAtMs,
  nowMs,
}: ShouldShowInput): boolean {
  if (cadence === 'off') return false;
  if (cadence === 'every_open') return isColdStart;
  if (!lastActiveAtMs || !Number.isFinite(lastActiveAtMs)) return true;
  return nowMs - lastActiveAtMs >= IDLE_THRESHOLD_MS;
}

export interface PickQuoteResult {
  quote: QuoteEntry;
  nextSeenIds: string[];
}

export function pickNextQuote(
  quotes: readonly QuoteEntry[],
  seenIds: readonly string[],
  randomFn: () => number = Math.random,
): PickQuoteResult {
  if (quotes.length === 0) {
    throw new Error('Quotes bank must not be empty');
  }
  const seenSet = new Set(seenIds);
  const unseen = quotes.filter((q) => !seenSet.has(q.id));

  if (unseen.length > 0) {
    const idx = Math.min(unseen.length - 1, Math.max(0, Math.floor(randomFn() * unseen.length)));
    const quote = unseen[idx];
    return { quote, nextSeenIds: [...seenIds, quote.id] };
  }

  // Bank exhausted: reset cleanly while avoiding an immediate back-to-back repeat.
  const lastId = seenIds.length > 0 ? seenIds[seenIds.length - 1] : null;
  const pool = lastId && quotes.length > 1 ? quotes.filter((q) => q.id !== lastId) : quotes;
  const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(randomFn() * pool.length)));
  const quote = pool[idx];
  return { quote, nextSeenIds: [quote.id] };
}

export function readQuoteCadence(): QuoteCadence {
  try {
    const raw = localStorage.getItem(QUOTE_CADENCE_KEY);
    return isQuoteCadence(raw) ? raw : 'idle_30m';
  } catch {
    return 'idle_30m';
  }
}

export function writeQuoteCadence(cadence: QuoteCadence): void {
  try {
    localStorage.setItem(QUOTE_CADENCE_KEY, cadence);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function readLastActiveAtMs(): number | null {
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_AT_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLastActiveAtMs(ms: number): void {
  try {
    localStorage.setItem(LAST_ACTIVE_AT_KEY, String(Math.floor(ms)));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function readSeenQuoteIds(): string[] {
  try {
    const raw = localStorage.getItem(QUOTE_SEEN_IDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string' && v.length > 0);
  } catch {
    return [];
  }
}

export function writeSeenQuoteIds(ids: readonly string[]): void {
  try {
    localStorage.setItem(QUOTE_SEEN_IDS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}
