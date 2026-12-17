import assert from "node:assert/strict";
import fixture from "./fixtures/nfl-total-context-r1.json";
import { applyNflLearnedTotalContext, NFL_LEARNED_TOTAL_CONTEXT_HEAD } from "../lib/services/football/nflLearnedTotalContext";
import { getNflV1WeekOneOutcomeForecast } from "../lib/services/football/nflV1WeekOneOutcome";
import { NFL_PAID_PROJECTION_SHADOW_RELEASE } from "../lib/services/football/balldontlieNflWeeklyProjectionShadow";
import type { NflForwardWeatherSnapshot } from "../lib/services/football/nflForwardEvidence";
import type { NflPreviewBookOdds } from "../lib/services/football/balldontlieNflPreviewSlate";
import { applyNflMarketInnovationRuntime } from "../lib/services/football/nflMarketInnovationRuntime";
import { buildNflV1ActionableGradeBundle } from "../lib/services/football/nflV1ActionableGradeCandidate";
import { buildNflMarketState } from "../lib/services/football/nflMarketState";
import { nflMarketQualificationMatches } from "../lib/services/football/nflMarketQualification";

const evaluatedAt = "2026-12-03T15:00:00Z", gameStartsAt = "2026-12-06T18:00:00Z";
const raw = getNflV1WeekOneOutcomeForecast({ providerGameId: "1392224", awayTeam: "CLE", homeTeam: "JAX" });
const initialMean = fixture.nativeTotal.values.reduce((s, v, i) => s + v * fixture.nativeTotal.probabilities[i]!, 0);
const initialMargin = raw.expectedHomeScore - raw.expectedAwayScore;
const forecast = { ...raw, totalDistribution: fixture.nativeTotal,
  expectedHomeScore: (initialMean + initialMargin) / 2, expectedAwayScore: (initialMean - initialMargin) / 2 };
const projection = { release: NFL_PAID_PROJECTION_SHADOW_RELEASE, source: "balldontlie_weekly_projections" as const,
  fetchedAt: evaluatedAt, providerCollectedAt: evaluatedAt, providerGameId: raw.providerGameId,
  homeTeam: "JAX", awayTeam: "CLE", expectedHomeScore: 24, expectedAwayScore: 22, projectedTotal: 46,
  projectedHomeMargin: 2, homeComponentScore: 24, awayComponentScore: 22,
  homeOpponentDstScore: 24, awayOpponentDstScore: 22, rowCount: 20, homeRowCount: 10, awayRowCount: 10, positions: ["QB", "RB", "WR", "K", "DST"] };
const weather: NflForwardWeatherSnapshot = { venueTeam: "JAX", venueName: "Synthetic fixed indoor fixture",
  roofType: "fixed", status: "controlled_indoor", capturedAt: evaluatedAt, forecast: null };
const book = (sportsbook: string): NflPreviewBookOdds => ({ sportsbook, providerGameId: raw.providerGameId,
  observedAt: evaluatedAt, availableAt: evaluatedAt, requestedAt: evaluatedAt,
  total: { line: 44.5, overPrice: -110, underPrice: -110 }, moneyline: null, spread: null });
const args = { forecast, projection, weather, books: [book("fanduel"), book("draftkings")],
  evaluatedAt, gameStartsAt, excludedFamilies: ["draftkings"] };
const original = JSON.stringify(args), result = applyNflLearnedTotalContext(args);
assert.equal(result.receipt.status, "applied");
assert.equal(result.receipt.reference!.sportsbook, "fanduel");
assert.equal(result.receipt.headSha256, NFL_LEARNED_TOTAL_CONTEXT_HEAD);
assert.equal(result.receipt.informationOverlap, "not_attested");
assert.equal(JSON.stringify(args), original);
assert.deepEqual(result.forecast.marginDistribution, raw.marginDistribution);
assert.equal(result.forecast.homeWinProbability, raw.homeWinProbability);
assert.equal(result.forecast.awayWinProbability, raw.awayWinProbability);
fixture.expectedProbabilities.forEach((p, i) => assert.ok(Math.abs(p - result.forecast.totalDistribution.probabilities[i]!) < 1e-12));
assert.ok(Math.abs(result.forecast.expectedHomeScore + result.forecast.expectedAwayScore - fixture.expectedMean) < 1e-10);
assert.deepEqual(applyNflLearnedTotalContext(args), result, "same original sources never compound a calibration");
const future = "2026-12-07T00:00:00Z";
const fallbacks: Array<Partial<typeof args>> = [
  { projection: null as unknown as typeof projection },
  { projection: { ...projection, providerGameId: "wrong" } },
  { projection: { ...projection, homeTeam: "BUF" } },
  { projection: { ...projection, fetchedAt: future } },
  { projection: { ...projection, providerCollectedAt: future } },
  { projection: { ...projection, projectedTotal: 47 } },
  { weather: { ...weather, capturedAt: future } },
  { weather: { ...weather, venueTeam: "BUF" } },
  { weather: { ...weather, roofType: "retractable" } },
  { weather: { ...weather, roofType: "outdoor", status: "not_captured_for_unlocked" } },
  { evaluatedAt: gameStartsAt },
  { excludedFamilies: ["Fan Duel", "DRAFT-KINGS"] },
  { books: [{ ...book("fanduel"), availableAt: future }] },
  { books: [{ ...book("fanduel"), requestedAt: future }] },
  { books: [{ ...book("fanduel"), providerGameId: "wrong" }] },
  { books: [{ ...book("fanduel"), observedAt: "2026-12-03T00:00:00Z", requestedAt: "2026-12-03T00:00:00Z", availableAt: "2026-12-03T00:00:00Z" }] },
  { books: [book("pinnacle")] },
  { books: [book("fanduel"), { ...book("fanduel"), total: { line: 45.5, overPrice: -110, underPrice: -110 } }] },
];
for (const change of fallbacks) assert.strictEqual(applyNflLearnedTotalContext({ ...args, ...change }).forecast, forecast);
assert.strictEqual(applyNflLearnedTotalContext({ ...args, existingLockedRecord: true }).forecast, forecast);
const reconfirmed = applyNflLearnedTotalContext({ ...args, books: [{ ...book("fanduel"), observedAt: "2026-12-03T00:00:00Z" }] });
assert.equal(reconfirmed.receipt.status,"applied","A real current response can reconfirm an unchanged price without a new market move");
assert.deepEqual(reconfirmed.forecast.totalDistribution,result.forecast.totalDistribution,"Receipt qualification does not alter the frozen calibration coefficients or arithmetic");

const outdoor: NflForwardWeatherSnapshot = { ...weather, roofType: "outdoor", status: "forecast_available",
  forecast: { fetched_at: evaluatedAt, forecast_for: gameStartsAt, wind_speed_mph: 10,
    temperature_f: 45, precipitation_mm: 2 } as NonNullable<NflForwardWeatherSnapshot["forecast"]> };
const outdoors = applyNflLearnedTotalContext({ ...args, weather: outdoor });
assert.equal(outdoors.receipt.status, "applied");
assert.deepEqual(outdoors.receipt.features!.slice(3), [1, 1, Math.log(3)]);
for (const change of [{ fetched_at: future }, { forecast_for: future }, { wind_speed_mph: -1 },
  { precipitation_mm: -1 }, { temperature_f: NaN }]) {
  assert.strictEqual(applyNflLearnedTotalContext({ ...args, weather: { ...outdoor,
    forecast: { ...outdoor.forecast!, ...change } } }).forecast, forecast);
}
assert.ok(Buffer.byteLength(JSON.stringify(result.receipt)) < 2500, "compact receipt contains no expanded PMF");
// Exercise the actual runtime, including post-reader calibration, fresh law
// qualification, final quote/price/grade selection and explicit legacy bypass.
const books = ["fanduel", "draftkings", "caesars"].map(name => ({ ...book(name),
  moneyline: { homePrice: -160, awayPrice: 140 },
  spread: { homeLine: -3.5, awayLine: 3.5, homePrice: -110, awayPrice: -110 } }));
const shadowMoneyline = { health: { blockingReasons: [] }, decisionStage: "unlocked", lockedAt: null, evaluatedAt,
  evaluatedQuote: { sportsbook: "draftkings", line: null, price: -160, observedAt: evaluatedAt },
  team: "JAX", modelProbability: forecast.homeWinProbability, otherBooksConsensusFairProbability: .5,
} as unknown as Parameters<typeof buildNflV1ActionableGradeBundle>[0]["shadowMoneyline"];
const production = buildNflV1ActionableGradeBundle({ providerGameId: raw.providerGameId, awayTeam: "CLE", homeTeam: "JAX",
  gameStartsAt, current: books[0]!, comparableCurrentBooks: books, shadowMoneyline, outcomeForecast: forecast });
const markets = ["moneyline", "spread", "total"] as const;
const states = Object.fromEntries(markets.map(market => [market, buildNflMarketState({ market, evaluatedAt,
  snapshots: [], current: { spread: { homeLine: -3.5 }, total: { line: 44.5 } },
  playbookLine: null, playbookSplits: null, sharpSplits: null,
})])) as Parameters<typeof applyNflMarketInnovationRuntime>[0]["states"];
const runtimeArgs: Parameters<typeof applyNflMarketInnovationRuntime>[0] = {
  providerGameId: raw.providerGameId, awayTeam: "CLE", homeTeam: "JAX", gameStartsAt, evaluatedAt,
  releasedForecast: forecast, baselineProduction: production, current: books[0]!, comparableCurrentBooks: books,
  shadowMoneyline, targetExcludedMarket: null, states,
  excludedFamiliesByMarket: { moneyline: ["draftkings"], spread: ["draftkings"], total: ["draftkings"] },
  playbookSplits: null, sharpSplits: null, forecastCandidates: [{ source: "independent_statistical", forecast }],
  availability: { injuriesAvailable: true, injuryReportUpdatedAt: evaluatedAt, injuryPlayerCount: 0,
    expectedQuarterbacksAvailable: true, playerAwareForecastAvailable: true, weatherAvailable: true },
  history: [], independentInputPolicy: "market_inputs_prohibited", executionAvailableAt: evaluatedAt,
  totalContext: { projection, weather, books },
};
const runtime = applyNflMarketInnovationRuntime(runtimeArgs);
assert.equal(runtime.innovation.totalCalibration!.status, "applied");
assert.deepEqual(runtime.outcome.totalDistribution, result.forecast.totalDistribution);
assert.equal(runtime.outcome.expectedHomeScore, result.forecast.expectedHomeScore);
assert.equal(runtime.outcome.expectedAwayScore, result.forecast.expectedAwayScore);
assert.deepEqual(runtime.outcome.marginDistribution, forecast.marginDistribution);
assert.ok(nflMarketQualificationMatches({ receipt: runtime.innovation.qualification!.total, market: "total",
  providerGameId: raw.providerGameId, evaluatedAt, gameStartsAt, forecast: runtime.outcome }));
assert.equal(runtime.innovation.qualification!.total!.basis, "source_bound_joint_innovation");
assert.deepEqual(runtime.innovation.constraints, [], "upstream Total constraints cannot certify another calibrated law");
assert.ok(runtime.innovation.upstreamTotalRead);
const upstream = applyNflMarketInnovationRuntime({ ...runtimeArgs, totalContext: undefined });
for (const market of ["moneyline", "spread"] as const) assert.deepEqual(
  runtime.production.evaluatedBets.find(b => b.market === market),
  upstream.production.evaluatedBets.find(b => b.market === market), "a Total calibration leaves other market tuples exact");
const history = ["circa", "pinnacle"].flatMap(sportsbook => [
  { ...book(sportsbook), provider: "owls" as const, providerEventId: "synthetic-exact-event", targetEligible: false,
    observedAt: "2026-12-03T13:30:00Z", total: { line: 44.5, overPrice: -110, underPrice: -110 } },
  { ...book(sportsbook), provider: "owls" as const, providerEventId: "synthetic-exact-event", targetEligible: false,
    observedAt: "2026-12-03T14:30:00Z", total: { line: 46.5, overPrice: -110, underPrice: -110 } },
]);
const episodeUpstream = applyNflMarketInnovationRuntime({ ...runtimeArgs, history, totalContext: undefined });
const episodeFinal = applyNflMarketInnovationRuntime({ ...runtimeArgs, history });
assert.ok(episodeUpstream.innovation.constraints.some(c => c.market === "total"));
assert.ok(episodeFinal.innovation.upstreamTotalRead!.constraints.some(c => c.market === "total"));
assert.ok(!episodeFinal.innovation.constraints.some(c => c.market === "total"));
assert.equal(episodeFinal.innovation.finalTotal, episodeFinal.outcome.expectedHomeScore + episodeFinal.outcome.expectedAwayScore);
assert.deepEqual(episodeFinal.outcome.marginDistribution, episodeUpstream.outcome.marginDistribution);
for (const market of ["moneyline", "spread"] as const) assert.deepEqual(
  episodeFinal.production.evaluatedBets.find(b => b.market === market),
  episodeUpstream.production.evaluatedBets.find(b => b.market === market));

assert.deepEqual(applyNflMarketInnovationRuntime({ ...runtimeArgs, existingLockedRecord: true }).outcome, forecast);
assert.deepEqual(applyNflMarketInnovationRuntime({ ...runtimeArgs, existingLockedRecord: true }).production, production);
console.log("NFL learned Total: independent numerical oracle, posterior uncertainty, exact Margin/winner, source domain/clocks/identity/exclusions, bounded receipt and locked fallback passed.");
