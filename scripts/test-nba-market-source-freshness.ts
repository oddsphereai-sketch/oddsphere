import assert from "node:assert/strict";
import {
  isNbaMarketKnowledgeState,
  NBA_LEGACY_MARKET_CONSEQUENCE_RELEASE,
  NBA_PREVIOUS_MARKET_CONSEQUENCE_RELEASE,
  reconcileNbaMarketConsequence,
} from "../lib/services/nba/nbaMarketConsequence";
import { resolveNbaConsequencePosture } from "../lib/services/nba/nbaNamedBookPosture";
import { gradeNbaMarket } from "../lib/services/nba/nbaMarketReview";
import type { NbaReaderPriceRow, NbaReaderSplitRow } from "../lib/services/nba/nbaProfessionalMarketReader";

type Market = "moneyline" | "spread" | "total";
const first = "2026-12-10T10:00:00.000Z";
const current = "2026-12-10T13:00:00.000Z";
const fresh = "2026-12-10T12:30:00.000Z";
function quote(market: Market, captured: string): NbaReaderPriceRow[] {
  return (market === "total" ? ["over", "under"] : ["home", "away"]).map((side, i) => ({
    provider: "owls", providerEventId: "42", ingestionRunId: `quote:${captured}`,
    sportsbook: "circa", sharpBook: true, market, selectionKey: `42:${market}:${side}`,
    line: market === "moneyline" ? null : market === "total" ? 220 : i === 0 ? -5.5 : 5.5,
    // Neutral paired prices isolate pressure from independent static opposition.
    americanPrice: -110,
    // The freshly observed unchanged quote legitimately retains its old last-change time.
    providerTimestamp: first, fetchedAt: captured,
  }));
}
function flow(market: Market, observed: string | null, received: string, firstMoney = .8): NbaReaderSplitRow[] {
  return (market === "total" ? ["over", "under"] : ["home", "away"]).map((side, i) => ({
    provider: "owls", sourceBook: "circa", sourceType: "sharp_adjacent_book", market,
    selectionKey: `42:${market}:${side}`, marketLine: market === "moneyline" ? null : market === "total" ? 220 : i === 0 ? -5.5 : 5.5,
    betsPct: .5, moneyPct: i === 0 ? firstMoney : 1 - firstMoney,
    sourceObservedAt: observed, fetchedAt: received,
  }));
}
function read(market: Market, splits: NbaReaderSplitRow[]) {
  return reconcileNbaMarketConsequence({
    independentMargin: 10, independentTotal: 240, law: { marginSigma: 12, totalSigma: 18 },
    spreadHome: -5.5, totalLine: 220,
    context: { eventId: "42", inputFingerprint: "same-independent", evaluatedAt: current,
      priceRows: [...quote(market, first), ...quote(market, current)], splitRows: splits,
      pricesTrusted: true, splitsTrusted: true },
  });
}
for (const market of ["moneyline", "spread", "total"] as const) {
  const pick = market === "total" ? "over" : "home";
  const base = { market, pick, confidence: 75, modelProbabilityOnPick: .75,
    currentPriceAmerican: -150, band: "support" as const, edge: .12,
    dataQualityTier: "high" as const, injuriesKnown: true };
  const absent = read(market, []);
  const genuine = read(market, flow(market, fresh, fresh));
  assert.equal(genuine.pressure.length, 1);
  assert.equal(genuine.pressure[0]!.reaction, "held", "old price last-change time cannot erase a freshly observed held quote");
  const staleRows = flow(market, "2026-12-10T10:30:00Z", fresh, .2);
  const bytes = JSON.stringify(staleRows);
  const stale = read(market, staleRows);
  assert.equal(stale.pressure.length, 0, "new HTTP capture cannot refresh the old report");
  assert(stale.reasons.some(r => r.endsWith(":stale_native_split")));
  assert.equal(JSON.stringify(staleRows), bytes, "source evidence must never be rewritten");
  assert.equal(stale.total, absent.total);
  assert.equal(stale.margin, absent.margin);
  assert.equal(stale.marginScale, absent.marginScale);
  assert.equal(gradeNbaMarket({ ...base, namedBookPosture: resolveNbaConsequencePosture({ consequence: stale, market, pickedSide: pick }) }).grade, "best_angle",
    "unsupported stale pressure cannot suppress a qualified promotion");
  assert.equal(gradeNbaMarket({ ...base, namedBookPosture: resolveNbaConsequencePosture({ consequence: genuine, market, pickedSide: pick }) }).grade, "lean",
    "genuine held pressure still applies the existing tested demotion");
  const secondPick = market === "total" ? "under" : "away";
  const secondBase = { ...base, pick: secondPick };
  const secondFresh = read(market, flow(market, fresh, fresh, .2));
  const secondStale = read(market, flow(market, "2026-12-10T10:30:00Z", fresh, .8));
  assert.equal(gradeNbaMarket({ ...secondBase, namedBookPosture: resolveNbaConsequencePosture({ consequence: secondFresh, market, pickedSide: secondPick }) }).grade, "lean");
  assert.equal(gradeNbaMarket({ ...secondBase, namedBookPosture: resolveNbaConsequencePosture({ consequence: secondStale, market, pickedSide: secondPick }) }).grade, "best_angle",
    "fresh demotion and removal of stale suppression remain side symmetric");
  assert(read(market, flow(market, "2026-12-10T11:00:00.000Z", fresh)).pressure.length > 0, "exact existing120minute native boundary remains eligible");
  assert.equal(read(market, flow(market, "2026-12-10T10:59:59.999Z", fresh)).pressure.length, 0);
  assert.equal(read(market, flow(market, "2026-12-10T13:01:00Z", fresh)).pressure.length, 0, "future source evidence is refused");
  assert.equal(read(market, flow(market, fresh, "2026-12-10T13:01:00Z")).pressure.length, 0, "future captures are refused");
  const rounded = flow(market, fresh, fresh, .22);
  rounded[0]!.betsPct = .63; rounded[1]!.betsPct = .38;
  // A different reported contract intentionally leaves own-book pressure unmatched.
  if (market !== "moneyline") for (const r of rounded) r.marketLine = (r.marketLine ?? 0) + .5;
  for (const rows of [rounded, [...rounded].reverse()]) {
    const r = read(market, rows);
    assert(r.pressure.some(p => p.side === (market === "total" ? "under" : "away")), "rounded63/38 reports retain their genuine pressure direction in either row order");
    assert(!r.reasons.some(s => s.includes("conflicting_split_pair")));
    const invalid = structuredClone(rows);
    invalid[0]!.betsPct = .64; invalid[1]!.betsPct = .38;
    assert(read(market, invalid).reasons.some(s => s.includes("conflicting_split_pair")), "more than one-point inconsistency remains invalid");
  }
  const roundedBelow = flow(market, fresh, fresh, .22);
  roundedBelow[0]!.betsPct = .61; roundedBelow[1]!.betsPct = .38;
  assert(read(market, roundedBelow).pressure.length > 0, "99percent rounded pair also remains eligible");
  for (const release of [NBA_PREVIOUS_MARKET_CONSEQUENCE_RELEASE, NBA_LEGACY_MARKET_CONSEQUENCE_RELEASE]) {
    const legacy = { ...genuine.state, release };
    assert(isNbaMarketKnowledgeState(legacy), "R7 and R6 source epochs retain compatibility");
    const continued = reconcileNbaMarketConsequence({ independentMargin: 10, independentTotal: 240,
      law: { marginSigma: 12, totalSigma: 18 }, context: { eventId: "42", inputFingerprint: "same-independent",
        evaluatedAt: current, previousState: legacy, priceRows: [], splitRows: [], pricesTrusted: true, splitsTrusted: true } });
    assert.deepEqual(continued.state.anchors, legacy.anchors);
    assert.equal(continued.state.knowledgeAt, legacy.knowledgeAt);
  }
}
console.log("NBA source integrity: native versus capture age, valid held prices, rounded pairs, paired grades and literal prior epochs passed");
