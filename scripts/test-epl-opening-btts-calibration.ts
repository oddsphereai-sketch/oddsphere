import assert from "node:assert/strict";
import { bivariatePoissonScoreDistribution } from "../lib/services/soccer/dixonColes";
import { deriveSoccerMarketProbabilities } from "../lib/services/soccer/soccerMarketProbabilities";
import { deriveEplCoherentMarketOutcome } from "../lib/services/epl/eplCoherentMarketOutcome";
import { eplResultLeader } from "../lib/services/epl/eplResultLeader";
import { bindEplBttsSourceSide, conditionEplBttsJoint, eplOpeningBttsPrior } from "../lib/services/epl/eplOpeningBttsCalibration";
import type { BdlEplOdds } from "../lib/providers/real_api/BallDontLieEplProvider";

const kickoff = "2026-12-31T20:00:00Z", decisionAt = "2026-12-31T18:00:00Z";
const quote = (vendor: string, id: number): BdlEplOdds => ({ id, match_id: 123, vendor,
  opened_at: "2026-12-30T12:00:00Z", updated_at: "2026-12-31T17:59:00Z",
  moneyline_home_odds: 150, moneyline_draw_odds: 250, moneyline_away_odds: 200 });
const quotes = [quote("draftkings", 1), quote("fanduel", 2)];
const prior = (openingOdds = quotes) => eplOpeningBttsPrior({ matchId: 123, kickoff, decisionAt, openingOdds });
const good = prior(); assert(good && good.residual < 1e-8); assert.equal(good.books.length, 2);
assert.deepEqual(prior([...quotes].reverse()), good);
assert.deepEqual(prior([...quotes, { ...quotes[0]!, id: 3 }]), good);
assert.equal(prior([quotes[0]!]), null);
assert.equal(prior(quotes.map(q => ({ ...q, match_id: 124 }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, opened_at: null }))), null, "retrieval/update time cannot manufacture an opener");
assert.equal(prior(quotes.map(q => ({ ...q, opened_at: "2026-12-31T18:01:00Z" }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, opened_at: "2026-12-31T19:01:00Z" }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, moneyline_draw_odds: null }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, moneyline_draw_odds: NaN }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, moneyline_draw_odds: 50 }))), null);
assert.equal(prior(quotes.map(q => ({ ...q, moneyline_home_odds: -200, moneyline_draw_odds: -200, moneyline_away_odds: -200 }))), null);
assert.equal(prior([...quotes, { ...quotes[0]!, id: 5, moneyline_draw_odds: 260 }]), null, "same-clock contradiction quarantines the book");
assert.equal(eplOpeningBttsPrior({ matchId: 123, kickoff, decisionAt: kickoff, openingOdds: quotes }), null);

const input = { matchId: 123, kickoff, decisionAt, independentLambdaHome: 1.55, independentLambdaAway: 1.25,
  independentJoint: bivariatePoissonScoreDistribution(1.55, 1.25, -.15),
  totalVectors: [], evaluatedMatchResultCanonicalBook: null, evaluatedTotalCanonicalBook: null,
  evaluatedBttsCanonicalBook: null, providerEventId: null };
const original = deriveEplCoherentMarketOutcome(input);
const copy = structuredClone(input);
const calibrated = deriveEplCoherentMarketOutcome({ ...input, openingOdds: quotes });
assert.deepEqual(input, copy, "calibration cannot mutate the independent score law");
assert.equal(calibrated.audit.bttsCalibration?.status, "applied");
assert.equal(calibrated.audit.bttsCalibration?.role, "correlated_opening_forecast_covariate_not_independent_corroboration");
assert.deepEqual(calibrated.audit.goalsReader?.relativeMarketReader, original.audit.goalsReader?.relativeMarketReader,
  "opening opinions cannot fabricate source movement or independent book authority");
const axis = structuredClone(original.audit.goalsReader!.relativeMarketReader!.markets.btts);
axis.pickedSide = "no";
const beforeCapture = { observedAt: "2026-12-31T17:00:00Z", clockBasis: "stored_capture" as const,
  line: null, probabilities: { yes: .6, no: .4 }, nativeMean: null };
const afterCapture = { ...beforeCapture, observedAt: decisionAt, probabilities: { yes: .5, no: .5 } };
axis.selected = { identity: "synthetic-pinnacle-btts", book: "pinnacle", sourceClass: "named_originator",
  provider: "owls", providerEventId: "123", identityBasis: "native_event", independentOfExecutionBook: true,
  factor: 2 / 3, latestInformativeFactor: 2 / 3, direction: "no", latestLegDirection: "no",
  latestInformativeDirection: "no", latestInformativeAt: decisionAt, latestInformativeStartAt: beforeCapture.observedAt,
  baseline: beforeCapture, current: afterCapture, captures: [beforeCapture, afterCapture],
  retraced: false, roundTrip: false, conflicted: false, baselineRule: "first_observed_complete_pregame",
  captureCount: 2, captureHash: "synthetic", incompleteCaptureCount: 0, conflictingCaptureCount: 0,
  unknownCaptureClocks: [], latestLegFullyObserved: true, reason: "synthetic complete paired path" };
axis.candidates = [axis.selected!];
const savedAxis = structuredClone(axis), rebound = bindEplBttsSourceSide(axis, "yes");
assert.deepEqual(axis, savedAxis);
assert.equal(rebound.pickedSide, "yes");
assert.equal(rebound.currentSupportsPick, false);
assert.equal(rebound.latestLegSupportsPick, false);
assert.equal(rebound.opposingCandidates, true, "market resistance must remain resistance to the new side");
assert.equal(bindEplBttsSourceSide(axis, "no").currentSupportsPick, true);
assert(Math.abs(calibrated.markets.btts.yes - original.markets.btts.yes) > 1e-4);
assert.equal(eplResultLeader(calibrated.markets.match_result), eplResultLeader(original.markets.match_result));
assert(Math.abs(calibrated.markets.total.over - original.markets.total.over) < 1e-10);
for (const side of ["home", "draw", "away"] as const) assert(Math.abs(calibrated.markets.match_result[side] - original.markets.match_result[side]) < 1e-14);
assert.deepEqual(deriveEplCoherentMarketOutcome({ ...input, openingOdds: [quotes[0]!] }).joint, original.joint);
assert.deepEqual(deriveEplCoherentMarketOutcome({ ...input, independentJoint: undefined, openingOdds: quotes }).joint,
  deriveEplCoherentMarketOutcome({ ...input, independentJoint: undefined }).joint, "compatibility law is not silently replaced");
const otherLaw = { ...input, independentJoint: bivariatePoissonScoreDistribution(1.55, 1.25, -.1) };
assert.deepEqual(deriveEplCoherentMarketOutcome({ ...otherLaw, openingOdds: quotes }).joint,
  deriveEplCoherentMarketOutcome(otherLaw).joint, "a future or alternate law cannot borrow this calibration");

let checked = 0;
for (const [home, away] of [[.3, .4], [.8, 1.1], [1.5, 1.5], [3, .6], [3.5, 3]]) {
  const base = bivariatePoissonScoreDistribution(home!, away!, -.15);
  const saved = JSON.stringify(base), before = deriveSoccerMarketProbabilities({ joint: base, totalLine: 2.5 });
  assert.equal(conditionEplBttsJoint(base, before.btts.yes).joint, base);
  for (const target of [.15, .35, .55, .75, .95]) {
    const value = conditionEplBttsJoint(base, target);
    assert.equal(JSON.stringify(base), saved);
    if (!value.applied) { assert.equal(value.joint, base); continue; }
    const p = deriveSoccerMarketProbabilities({ joint: value.joint, totalLine: 2.5 });
    assert(Math.abs(value.joint.flat().reduce((s, v) => s + v, 0) - 1) < 1e-12);
    assert(value.joint.flat().every(v => Number.isFinite(v) && v >= 0));
    assert(Math.abs(p.btts.yes - target) < 1e-10);
    assert(Math.abs(p.total.over - before.total.over) < 1e-10);
    for (const side of ["home", "draw", "away"] as const) assert(Math.abs(p.match_result[side] - before.match_result[side]) < 1e-14);
    const reflected = base[0]!.map((_, a) => base.map(row => row[a]!));
    const mirror = conditionEplBttsJoint(reflected, target);
    assert.equal(mirror.applied, true);
    for (let h = 0; h < base.length; h++) for (let a = 0; a < base[h]!.length; a++) assert(Math.abs(value.joint[h]![a]! - mirror.joint[a]![h]!) < 1e-12);
    checked++;
  }
}
const point = [[0, 0], [1, 0]];
assert.equal(conditionEplBttsJoint(point, .5).joint, point, "an impossible joint target cannot force a pick");
assert.equal(conditionEplBttsJoint(input.independentJoint, NaN).joint, input.independentJoint);
console.log(`EPL opening clocks, native identity, joint preservation, reflection and fail-safe controls passed (${checked} nonidentity laws).`);
