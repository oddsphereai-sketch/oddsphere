import { predictionMarketBookLineHistory, predictionMarketComparison, type PredictionMarketBookTrail } from "./predictionMarketDisplay";
import type { ReaderOutcome } from "@/lib/providers/owls/predictionMarketContracts";

export const UNIFIED_PREDICTION_MARKET_DISPLAY_RELEASE = "prediction_market_display_2026_12_18_r5_single_canvas";

/** Each source keeps its own observation window. A one-point book is a dot,
 * not a made-up historical curve. Prices remain at the book's exact threshold;
 * the full changing handicap is a separate numeric lane on the SAME canvas. */
export function unifiedPredictionMarketHistory(row: ReaderOutcome | null, book: PredictionMarketBookTrail | null, now: number) {
  const kalshi = row ? predictionMarketComparison(row, null).points.filter(p => p[0] <= now) : [];
  const prices = (book?.points ?? []).filter(p => Number.isFinite(p[0]) && p[0] <= now && Number.isFinite(p[1]) && p[1] >= 0 && p[1] <= 1 && Number.isFinite(p[2]));
  const lines = book ? predictionMarketBookLineHistory(book, Math.min(now, prices.at(-1)?.[0] ?? now)) : [];
  const times = [...kalshi, ...prices, ...lines].map(p => p[0]);
  return { kalshi, prices, lines, start: times.length ? Math.min(...times) : now, end: times.length ? Math.max(...times) : now };
}
