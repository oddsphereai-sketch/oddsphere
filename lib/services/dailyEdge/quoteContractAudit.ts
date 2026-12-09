/** Read-only checks of literal member receipts. Never repairs or swaps a quote. */
export const DAILY_EDGE_QUOTE_CONTRACT_AUDIT_RELEASE = "daily_edge_quote_contract_audit_2026_12_09_r1_exact_pairs" as const;
type Row = Record<string, unknown>;
type Pair = { book: string; at: bigint; first: number; second: number;
  line: number | null; oppositeLine: number | null; side: "home" | "away" | null };
export type QuoteContractFinding = { slot: string; reason: string; details: Row };
const row = (v: unknown): Row | null => v !== null && typeof v === "object" && !Array.isArray(v) ? v as Row : null;
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
const price = (v: unknown) => { const n = finite(v); return n !== null && Number.isInteger(n) && Math.abs(n) >= 100 ? n : null; };
const book = (v: unknown) => typeof v === "string" ? v.toLowerCase().replace(/[^a-z0-9]/g, "") : "";
const implied = (p: number) => p > 0 ? 100 / (100 + p) : -p / (100 - p);

/** Keep sub-millisecond native clocks distinct; invalid/ambiguous clocks cannot attest a pair. */
function instant(v: unknown): bigint | null {
  if (typeof v !== "string" || !/(Z|[+-]\d{2}:\d{2})$/i.test(v) || !Number.isFinite(Date.parse(v))) return null;
  const fraction = v.match(/\.(\d+)(?:Z|[+-]\d{2}:\d{2})$/i)?.[1] ?? "";
  if (fraction.length > 9 && /[1-9]/.test(fraction.slice(9))) return null;
  return BigInt(Date.parse(v)) * BigInt(1000000) + BigInt(fraction.slice(3, 9).padEnd(6, "0"));
}

function currentPair(market: Row): Pair | null {
  const own = price(market.priceAmerican), ownBook = book(market.currentPriceSportsbook), at = instant(market.currentPriceObservedAt);
  const opposite = row(market.opposingOddsTrail), stops = opposite?.stops;
  const ownStops = market.oddsTrail;
  if (own === null || !ownBook || at === null || !Array.isArray(stops) || !Array.isArray(ownStops)) return null;
  const terminal = row(stops.at(-1)), ownTerminal = row(ownStops.at(-1));
  if (!terminal || !ownTerminal || terminal.source !== "current_line" || ownTerminal.source !== "current_line" ||
      book(terminal.sportsbook) !== ownBook || book(ownTerminal.sportsbook) !== ownBook ||
      instant(terminal.observedAt) !== at || instant(ownTerminal.observedAt) !== at || price(ownTerminal.american) !== own) return null;
  if (finite(ownTerminal.line) !== finite(market.line)) return null;
  const other = price(terminal.american);
  if (other === null) return null;
  const oppositeSide = opposite?.side;
  return { book: ownBook, at, first: own, second: other, line: finite(market.line),
    oppositeLine: finite(terminal.line), side: oppositeSide === "home" ? "away" : oppositeSide === "away" ? "home" : null };
}

export function auditDailyEdgeQuoteContracts(sport: string, game: Row) {
  const findings: QuoteContractFinding[] = [], pairs = new Map<string, Pair>();
  const markets = row(game.markets) ?? {};
  const twoWayWinner = ["nba", "wnba", "cbb", "nfl", "cfb", "nhl", "mlb"].includes(sport);
  const hasSpread = ["nba", "wnba", "cbb", "nfl", "cfb", "nhl"].includes(sport);
  for (const [slot, value] of Object.entries(markets)) {
    if (slot === "moneyline" && !twoWayWinner || slot === "spread") continue;
    const market = row(value), pair = market ? currentPair(market) : null;
    if (!pair) continue;
    pairs.set(slot, pair);
    const hold = implied(pair.first) + implied(pair.second);
    if (hold < .98 || hold > 1.3) findings.push({ slot, reason: "incoherent_current_two_sided_prices",
      details: { sportsbook: pair.book, selectedPrice: pair.first, oppositePrice: pair.second, impliedSum: hold } });
    if ((slot === "first_inning" && hasSpread && pair.line !== null && pair.oppositeLine !== null && pair.line !== -pair.oppositeLine) ||
        (slot === "total" && pair.line !== null && pair.oppositeLine !== null && pair.line !== pair.oppositeLine)) {
      findings.push({ slot, reason: "incoherent_current_paired_contract_lines",
        details: { sportsbook: pair.book, selectedLine: pair.line, oppositeLine: pair.oppositeLine } });
    }
  }
  const ml = twoWayWinner ? pairs.get("moneyline") : null, spread = hasSpread ? pairs.get("first_inning") : null;
  const comparable = !!(ml && spread && ml.book === spread.book && ml.at === spread.at && ml.side && spread.side &&
    spread.line !== null && spread.line !== 0 && spread.oppositeLine === -spread.line);
  if (comparable && ml && spread) {
    const negativeHandicapSide = spread.line! < 0 ? spread.side : spread.side === "home" ? "away" : "home";
    const winnerPrice = ml.side === negativeHandicapSide ? ml.first : ml.second;
    const coverPrice = spread.line! < 0 ? spread.second : spread.first;
    const coverCost = implied(winnerPrice) + implied(coverPrice);
    // Winning outright OR the opponent covering the negative handicap covers
    // every final score, including a possible integer-handicap refund.
    if (coverCost < .98) findings.push({ slot: "moneyline", reason: "moneyline_spread_orientation_conflict",
      details: { sportsbook: ml.book, negativeHandicapSide, moneylinePrice: winnerPrice,
        oppositeSpreadPrice: coverPrice, selectedSpreadLine: spread.line, impliedCoverCost: coverCost } });
  }
  return { findings, pairedContractsChecked: pairs.size, crossMarketContractsChecked: comparable ? 1 : 0 };
}
