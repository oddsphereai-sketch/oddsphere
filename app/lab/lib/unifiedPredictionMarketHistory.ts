import { predictionMarketBookLineHistory, predictionMarketComparison, type PredictionMarketBookTrail } from "./predictionMarketDisplay";
import type { ReaderOutcome } from "@/lib/providers/owls/predictionMarketContracts";

export const UNIFIED_PREDICTION_MARKET_DISPLAY_RELEASE = "prediction_market_display_2026_12_18_r5_single_canvas";

/** The existing common comparison window is authoritative. A one-point book is a dot,
 * not a made-up historical curve. Prices remain at the book's exact threshold;
 * the full changing handicap is a separate numeric lane on the SAME canvas.
 * Its original opening remains available outside the common price window. */
export function unifiedPredictionMarketHistory(row: ReaderOutcome | null, book: PredictionMarketBookTrail | null, now: number) {
  const comparison = row ? predictionMarketComparison(row, book, now) : null;
  const kalshi = comparison?.points ?? [];
  const recordedPrices = (book?.points ?? []).filter(p => Number.isFinite(p[0]) && p[0] <= now && Number.isFinite(p[1]) && p[1] >= 0 && p[1] <= 1 && Number.isFinite(p[2]));
  const lines = book ? predictionMarketBookLineHistory(book, Math.min(now, recordedPrices.at(-1)?.[0] ?? now)) : [];
  const prices = comparison ? comparison.bookPoints : recordedPrices;
  const times = [...kalshi, ...prices].map(p => p[0]);
  const start = comparison?.cutoff !== null && comparison?.cutoff !== undefined ? comparison.start : times.length ? Math.min(...times) : now;
  const end = comparison?.cutoff ?? (times.length ? Math.max(...times) : now);
  return { kalshi, prices, lines, start, end, lineStart: lines[0]?.[0] ?? start, lineEnd: lines.at(-1)?.[0] ?? end };
}
