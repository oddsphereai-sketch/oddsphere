import type { MarketEdgeDto, OddsTrailStopDto } from "./labTypes";
import { publicMarketBookKey } from "./publicMarketDisplayTrail";

export const PUBLIC_POINT_LINE_SUMMARY_RELEASE = "public_point_line_summary_2026_12_18_r1_distinct_number";

/** Presentation only. A price update at the current handicap must not hide
 * the previous handicap. Existing locked readers retain their original path. */
export function publicPointLineSummary(market: MarketEdgeDto) {
  if (market.lockedLineAt != null || market.line == null || [...(market.oddsTrail ?? []), ...(market.lineTrail ?? [])].some(stop => stop.label === "locked" || stop.source === "locked_snapshot")) return null;
  const book = publicMarketBookKey(market.currentPriceSportsbook);
  const terminal = [...(market.lineTrail ?? []), ...(market.oddsTrail ?? [])]
    .filter(stop => publicMarketBookKey(stop.sportsbook) === book && stop.label === "current")
    .sort((a, b) => Date.parse(b.observedAt ?? "") - Date.parse(a.observedAt ?? ""))[0];
  if (!book || !terminal || terminal.line !== market.line || terminal.american !== market.currentPriceAmerican) return null;
  const end = Date.parse(terminal.observedAt ?? "");
  if (!Number.isFinite(end)) return null;
  const byTime = new Map<number, OddsTrailStopDto>();
  for (const stop of [...(market.oddsTrail ?? []), ...(market.lineTrail ?? [])]) {
    const at = Date.parse(stop.observedAt ?? "");
    if (publicMarketBookKey(stop.sportsbook) !== book || !Number.isFinite(at) || at > end ||
      stop.line == null || !Number.isFinite(stop.line) || !Number.isFinite(stop.american)) continue;
    const existing = byTime.get(at);
    if (existing && (existing.line !== stop.line || existing.american !== stop.american)) return null;
    byTime.set(at, stop);
  }
  const stops = [...byTime.values()].sort((a, b) => Date.parse(a.observedAt!) - Date.parse(b.observedAt!));
  if (stops.length < 2) return null;
  const first = stops[0];
  const previous = [...stops.slice(0, -1)].reverse().find(stop => stop.line !== terminal.line) ??
    [...stops.slice(0, -1)].reverse().find(stop => stop.american !== terminal.american) ?? stops.at(-2)!;
  return {
    open: first.american, previous: previous.american, current: terminal.american,
    openLine: first.line, previousLine: previous.line, currentLine: terminal.line,
    sportsbook: terminal.sportsbook, coherentTrail: true,
    openingLabel: first.source === "provider_opening" ? "Opening" as const : "First recorded" as const,
    hasIntermediateObservation: stops.length >= 3,
    returnedToOpening: first.line === terminal.line && stops.some(stop => stop.line !== terminal.line),
  };
}
