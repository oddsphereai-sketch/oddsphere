import { predictionMarketBookLineHistory, predictionMarketComparison, type PredictionMarketBookTrail } from "./predictionMarketDisplay";
import type { ReaderOutcome } from "@/lib/providers/owls/predictionMarketContracts";

export const UNIFIED_PREDICTION_MARKET_DISPLAY_RELEASE = "prediction_market_display_2026_12_27_r8_contract_curves";
export type RecordedMarketQuote = [at: number, american: number, line: number | null];

/** A rolling market path, NOT historical prices for today's new handicap.
 * Each point keeps its original threshold. Simultaneous conflicting quotes
 * are excluded; a new line cannot erase earlier same-book observations. */
export function recordedMarketQuoteHistory(book: PredictionMarketBookTrail, now: number): RecordedMarketQuote[] {
  const terminal = book.points.at(-1)?.[0];
  if (terminal === undefined || !Number.isFinite(now)) return [];
  const end = Math.min(now, terminal);
  const exact: RecordedMarketQuote[] = book.points.map(p => [p[0], p[2], book.line ?? null]);
  const candidates: RecordedMarketQuote[] = book.locked || book.ambiguousLineHistory ? exact : [
    ...(book.marketHistory ?? []),
    ...(book.opening ? [[book.opening.point[0], book.opening.point[2], book.opening.line] as RecordedMarketQuote] : []),
    ...exact,
  ];
  const ambiguous = new Set(book.ambiguousLineTimes ?? []), groups = new Map<number, Map<string, RecordedMarketQuote>>();
  for (const q of candidates) {
    const [at, american, line] = q;
    if (!Number.isFinite(at) || at > end || ambiguous.has(at) || !Number.isFinite(american) || Math.abs(american) < 100 || line !== null && !Number.isFinite(line)) continue;
    const group = groups.get(at) ?? new Map<string, RecordedMarketQuote>();
    group.set(`${line}:${american}`, q); groups.set(at, group);
  }
  return [...groups.values()].filter(group => group.size === 1).map(group => [...group.values()][0]).sort((a, b) => a[0] - b[0]);
}

/** Actual boundaries between different quoted wagers. The display must not
 * join a -14 price to a -15 price as movement in an unchanged contract. */
export function recordedMarketQuoteSegments(quotes: RecordedMarketQuote[]) {
  const segments: RecordedMarketQuote[][] = [];
  for (const quote of quotes) {
    const previous = segments.at(-1);
    if (previous && previous.at(-1)![2] === quote[2]) previous.push(quote);
    else segments.push([quote]);
  }
  return segments;
}

/** Repeated returns to the SAME handicap belong to one labeled price series.
 * Never connect prices for different wagers. Source observations, including
 * rapid reversals, remain exact; the lower track shows when the line changed. */
export function recordedMarketContractSeries(quotes: ReadonlyArray<RecordedMarketQuote>) {
  const series = new Map<number | null, RecordedMarketQuote[]>();
  for (const quote of quotes) {
    const points = series.get(quote[2]) ?? [];
    points.push(quote);
    series.set(quote[2], points);
  }
  return [...series].map(([line, quotes]) => ({line, quotes}));
}

/** Keep the original common time window, now using the entire recorded book
 * market path. Exact-contract book.points and the Kalshi contract are untouched.
 * Price segments retain their thresholds; number movement has its own axis. */
export function unifiedPredictionMarketHistory(row: ReaderOutcome | null, book: PredictionMarketBookTrail | null, now: number) {
  const quotes = book ? recordedMarketQuoteHistory(book, now) : [];
  const implied = (a: number) => a > 0 ? 100 / (100 + a) : -a / (100 - a);
  const recordedPrices: Array<[number, number, number]> = book?.locked ? book.points.filter(p => p[0] <= now) : quotes.map(([at, price]) => [at, implied(price), price]);
  const displayBook = book ? { ...book, points: recordedPrices } : null;
  const comparison = row ? predictionMarketComparison(row, displayBook, now) : null;
  const kalshi = comparison?.points ?? [];
  const lines = book ? predictionMarketBookLineHistory(book, Math.min(now, book.points.at(-1)?.[0] ?? now)) : [];
  const prices = comparison ? comparison.bookPoints : recordedPrices;
  const times = [...kalshi, ...prices].map(p => p[0]);
  const start = comparison?.cutoff !== null && comparison?.cutoff !== undefined ? comparison.start : times.length ? Math.min(...times) : now;
  const end = comparison?.cutoff ?? (times.length ? Math.max(...times) : now);
  return { kalshi, prices, quotes, segments: recordedMarketQuoteSegments(quotes), lines, start, end,
    lineStart: lines[0]?.[0] ?? start, lineEnd: lines.at(-1)?.[0] ?? end };
}
