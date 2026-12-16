import assert from "node:assert/strict";
import {
  prepareNbaAttestedPriceFrames, readNbaAttestedPriceFrames, reconcileNbaMarketConsequence,
  type NbaMarketConsequenceContext,
} from "../lib/services/nba/nbaMarketConsequence";
import { selectNbaMarginCalibrationReference } from "../lib/services/nba/nbaMarginCalibrationReference";
import { selectNbaTotalCalibrationReference } from "../lib/services/nba/nbaTotalCalibrationReference";
import type { NbaReaderPriceRow } from "../lib/services/nba/nbaProfessionalMarketReader";

const start = "2026-12-16T12:00:00Z", now = "2026-12-16T13:00:00Z";
function pair(market: "moneyline" | "spread" | "total", book: string, at: string, threshold: number, fair = .5): NbaReaderPriceRow[] {
  return (market === "total" ? ["over", "under"] : ["home", "away"]).map((side, index) => {
    const p = index === 0 ? fair : 1 - fair;
    return { provider: "owls", providerEventId: "9", ingestionRunId: `run:${at}`, sportsbook: book,
      sharpBook: true, market, selectionKey: `9:${market}:${side}`, fetchedAt: at, providerTimestamp: at,
      americanPrice: p >= .5 ? -100 * p / (1 - p) : 100 * (1 - p) / p,
      line: market === "moneyline" ? null : market === "spread" && index === 0 ? -threshold : threshold };
  });
}
const rows = [
  ...pair("moneyline", "circa", start, 0), ...pair("moneyline", "circa", now, 0, .57),
  ...pair("spread", "pinnacle", start, 3), ...pair("spread", "pinnacle", now, 4),
  ...pair("total", "circa", start, 220), ...pair("total", "circa", now, 223),
  ...pair("spread", "circa", now, 3).slice(0, 1),
  ...pair("total", "bookmaker", now, 221).slice(0, 1),
  ...pair("total", "circa", "2026-12-16T14:00:00Z", 230),
  ...pair("total", "circa", now, 210).map(row => ({ ...row, selectionKey: row.selectionKey.replace("9:", "8:") })),
];
const original = JSON.stringify(rows);
const base: NbaMarketConsequenceContext = { eventId: "9", inputFingerprint: "same-inputs", evaluatedAt: now,
  priceRows: rows, splitRows: [], pricesTrusted: true, splitsTrusted: true };
const preparedPriceFrames = prepareNbaAttestedPriceFrames(base);
assert.equal(JSON.stringify(rows), original, "preparation cannot change any source value");
assert(Object.isFrozen(rows) && rows.every(Object.isFrozen), "request-owned source history is sealed without copying");
let comparisons = 0;
for (const excludedSportsbooksByMarket of [undefined, {}, { spread: ["CIR CA"] },
  { total: ["Book maker", "circa"], moneyline: ["circa"] }]) {
  for (const disabledMarkets of [undefined, ["spread"] as const, ["total"] as const]) {
    const context = { ...base, excludedSportsbooksByMarket, disabledMarkets };
    const prepared = { ...context, preparedPriceFrames };
    assert.deepEqual(readNbaAttestedPriceFrames(prepared), readNbaAttestedPriceFrames(context), "pairs and excluded diagnostics exact");
    for (const law of [{ marginSigma: 12, totalSigma: 18 }, { marginSigma: 20, totalSigma: 27 }]) {
      assert.deepEqual(selectNbaMarginCalibrationReference({ context: prepared, law }), selectNbaMarginCalibrationReference({ context, law }));
      assert.deepEqual(selectNbaTotalCalibrationReference({ context: prepared, law }), selectNbaTotalCalibrationReference({ context, law }));
      const args = { independentMargin: 1, independentTotal: 219, law, spreadHome: -4, totalLine: 222 };
      const direct = reconcileNbaMarketConsequence({ ...args, context });
      const cached = reconcileNbaMarketConsequence({ ...args, context: prepared });
      assert.deepEqual(cached, direct, "entire score, pressure, provenance and knowledge state exact");
      assert.deepEqual(reconcileNbaMarketConsequence({ ...args, context: { ...prepared, previousState: direct.state } }),
        reconcileNbaMarketConsequence({ ...args, context: { ...context, previousState: direct.state } }), "continuing state exact");
      comparisons++;
    }
  }
}
for (const changed of [
  { eventId: "8" }, { evaluatedAt: start }, { evaluatedAt: "invalid" },
  { priceRows: [...rows, ...pair("moneyline", "pinnacle", now, 0, .64)] },
  { priceRows: rows.map(row => ({ ...row, americanPrice: -140 })) },
]) {
  const context = { ...base, ...changed };
  assert.deepEqual(readNbaAttestedPriceFrames({ ...context, preparedPriceFrames }), readNbaAttestedPriceFrames(context),
    "a changed event, clock or source array cannot reuse stale evidence");
}
assert.deepEqual(readNbaAttestedPriceFrames({ ...base, preparedPriceFrames: { preparedForNbaRequest: true } }),
  readNbaAttestedPriceFrames(base), "an unattested token falls back to the original decoder");
const first = readNbaAttestedPriceFrames({ ...base, preparedPriceFrames });
const saved = JSON.stringify(first);
assert.throws(() => { first.frames[0]!.fair = .99; }, TypeError, "a caller cannot poison shared factual evidence");
first.frames.length = 0;
first.issues.push("caller-only");
assert.equal(JSON.stringify(readNbaAttestedPriceFrames({ ...base, preparedPriceFrames })), saved,
  "result-array mutation cannot change later evaluations");
assert.equal(JSON.stringify(rows), original);
console.log(`NBA prepared evidence: ${comparisons} exact full-reader comparisons; clock, source, exclusions and mutation guards passed`);
