import assert from "node:assert/strict";
import fs from "node:fs";
import { createCbbContextualScoreLaw } from "../lib/cbb/contextualScoreLawResearch";
import { buildCbbContextualMarketInterpretation } from "../lib/cbb/contextualMarketInterpretation";
import type { CbbContextualFeatureInput } from "../lib/cbb/contextualForecastFeatures";
import type { CbbQuote } from "../lib/cbb/types";
import { evaluateCbbConditionalMarginSpread } from "../lib/research/cbb/cbbConditionalMarginDecision";
import type { CbbConditionalMarginHead } from "../lib/research/cbb/cbbConditionalMarginLaw";

const frozen = JSON.parse(fs.readFileSync("docs/model-audits/evidence/2026-11-30-cbb-conditional-margin-frozen-head.json", "utf8")).head;
const head: CbbConditionalMarginHead = { release: frozen.release, fitHeadSha256: frozen.hash, coefficients: frozen.coefficients,
  covariance: frozen.covariance, trainingGames: frozen.trainingIds.length };
const asOf = "2026-11-30T15:00:00Z";
const quote = (book: string, firstPrice: number, secondPrice: number): CbbQuote & { orientationVerified: true } => ({
  gameId: 1, market: "spread", line: -3.5, sportsbook: book, firstPrice, secondPrice, phase: "current", provider: "owls",
  requestedAt: "2026-11-30T14:58:00Z", fetchedAt: "2026-11-30T14:58:01Z", providerObservedAt: "2026-11-30T14:57:59Z", orientationVerified: true });
const target = quote("fanduel", -110, -110), better = quote("draftkings", -105, -115);
function evaluate(margin: number, marginLocationSd = .4, totalLocationSd = .3) {
  const input: CbbContextualFeatureInput = { asOf, startsAt: "2026-11-30T22:00:00Z",
    independent: { gameId: 1, asOf, release: "synthetic-source", inputStatus: "complete", margin, total: 140 },
    currentQuotes: [quote("circa", -110, -110)], consumerCurrentQuotes: [target, better].map(q => ({ ...q,
      availableBy: q.fetchedAt, availabilityKind: "http_response" as const, orientationProof: "native_home_away_fields" as const })) };
  const interpretation = buildCbbContextualMarketInterpretation(input);
  const kernel = createCbbContextualScoreLaw({ marginMean: margin, totalMean: 140, marginSd: 12, totalSd: 17, correlation: .05 });
  const before = JSON.stringify(input), result = evaluateCbbConditionalMarginSpread({ input, interpretation, originalTarget: target,
    originalKernel: kernel, head, riskContext: { marginLocationSd, totalLocationSd, calibrationGames: 110 } });
  assert.equal(JSON.stringify(input), before); assert.equal(result.market, "spread"); assert.equal(result.stake, 0);
  assert.equal(result.target.line, target.line); assert.equal(result.finalScore.totalMean, kernel.summary().totalMean);
  assert.equal(result.finalScore.homeWinProbability, kernel.summary().homeWinProbability);
  return result;
}
const neutral = evaluate(3.5), strong = evaluate(15);
assert.ok(neutral.grade === "No Play" || neutral.grade === "Watchlist");
assert.equal(strong.grade, "Best Angle"); assert.equal(strong.target.sportsbook, "draftkings"); assert.equal(strong.price, -105);
assert.ok(strong.probability >= .62); assert.ok(strong.expectedValue > 0);
const supported = evaluate(5.5), fragile = evaluate(5.5, 30, 15);
assert.ok(supported.grade === "Lean" || supported.grade === "Best Angle");
assert.ok(fragile.grade === "Watchlist" || fragile.grade === "No Play");
assert.equal(fragile.recommendationRisk?.supported, false);
assert.equal(strong.executionSelection.sameContract, true);
assert.ok(strong.executionSelection.selectedPrice >= strong.executionSelection.originalSidePrice);
console.log("C18 full Spread adapter: same-contract new-side execution, native confidence/value promotion, uncertainty demotion, original input and Total/winner preservation passed.");
