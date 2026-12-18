import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { syntheticCompleteNativeMember } from "./fixtures/nba/completeNativeMemberR50";
import {
  initialNbaTotalReliabilityState, NBA_TOTAL_RELIABILITY_AVAILABLE_BY,
  createNbaTotalReliabilityLaw, buildNbaTotalReliabilityReceipt,
  advanceNbaTotalReliabilityState, assertNbaTotalReliabilityState,
  type NbaTotalReliabilityAudit,
} from "../lib/automodel/nba/nbaTotalReliability";
import { authorNbaTotalReliability } from "../lib/services/nba/nbaTotalReliabilityAuthor";
import { assertNbaNativeMarginMember } from "../lib/services/nba/nbaNativeMarginMember";
import { assertNbaNativeTotalMember } from "../lib/services/nba/nbaNativeTotalMember";
import { buildNbaGameIntelligence, type NbaLineRow } from "../lib/services/nba/nbaMarketIntelligence";
import { computeNbaMarketProbabilities } from "../lib/automodel/nba/nbaDistribution";
import { resolveNbaNamedBookPosture } from "../lib/services/nba/nbaNamedBookPosture";
import type { NbaModelV1Output } from "../lib/automodel/nba/nbaAutoModelV2";
import type { NbaGameSnapshot } from "../lib/automodel/nba/types";
import type { NbaNativeTotalAudit } from "../lib/automodel/nba/nbaNativeTotal";
import type { NbaNativeLocationAudit } from "../lib/automodel/nba/nbaNativeMarginLocation";
import { assessNbaLockCoherence } from "../lib/services/nba/nbaLockCoherence";
import { NBA_PREDICTION_RECORD_RELEASE } from "../lib/automodel/nba/nbaChampionRuntime";
import { applyNbaLockedMemberSnapshotPrecedence, buildNbaLockedMemberCapture } from "../lib/services/nba/nbaLockedMemberSnapshot";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";

const at = new Date(Date.parse(NBA_TOTAL_RELIABILITY_AVAILABLE_BY) + 60000).toISOString();
let checked = 0;
for (let index = 0; index < 3; index++) {
  const game = syntheticCompleteNativeMember(index, at), original = JSON.stringify(game);
  const total = game.grounding_audit!.total_calibration as NbaNativeTotalAudit;
  const margin = game.grounding_audit!.native_margin_ensemble as NbaNativeLocationAudit;
  assert(assertNbaNativeMarginMember(game));
  assert(assertNbaNativeTotalMember(game));
  const state = initialNbaTotalReliabilityState();
  const line = total.receipt.evaluatedLine;
  const lines: NbaLineRow[] = [];
  for (const book of ["draftkings", "betmgm"]) for (const [market, side, value, price] of [
    ["moneyline", "home", null, -150], ["moneyline", "away", null, 130],
    ["spread", "home", -3.5, -110], ["spread", "away", 3.5, -110],
    ["total", "over", line, book === "draftkings" ? -110 : -108],
    ["total", "under", line, book === "draftkings" ? -110 : -112],
  ] as const) lines.push({ sportsbook: book, market_type: market, side, line_value: value,
    odds_american: price, fetched_at: at } as NbaLineRow);
  const sourceProbability = computeNbaMarketProbabilities({ native_margin: margin.receipt,
    native_total: total.receipt, projected_home_margin: game.projection.spread_home,
    projected_total: game.projection.total, market_spread_home: -3.5, market_total: line,
    margin_sd_base: 12, total_sd_base: 18 });
  const posture = (market: "moneyline" | "spread" | "total", side: "home" | "away" | "over" | "under") =>
    resolveNbaNamedBookPosture({ reader: null, market, pickedSide: side, priceLaw: { marginSigma: 12, totalSigma: 18 } });
  const prediction = { game_external_id: game.game_external_id,
    predicted_home_score: game.projection.home_score, predicted_away_score: game.projection.away_score,
    predicted_total: game.projection.total, predicted_spread_home: game.projection.spread_home,
    predicted_ml_winner: game.intelligence.ml.pick_side, ml_confidence: 55,
    predicted_spread_side: game.intelligence.spread.pick_side, spread_confidence: 55,
    predicted_total_side: game.intelligence.total.pick_side, total_confidence: 55,
    v1_probabilities: sourceProbability, v1_breakdown: { applied_caps: [] },
    audit: { data_quality_tier: "high", independent_home_score: (total.receipt.independent.total + total.receipt.independent.margin) / 2,
      independent_away_score: (total.receipt.independent.total - total.receipt.independent.margin) / 2,
      professional_grade_context: { continuousMarketDecision: true,
        namedBookPostures: { moneyline: posture("moneyline", "home"), spread: posture("spread", "home"), total: posture("total", "over") },
        moneyline: { directReadQualified: false, directReadSide: null, spreadReadQualified: false, spreadReadSide: null, spreadCorrectionApplied: false, spreadSideFlipped: false },
        spread: { readQualified: false, correctionApplied: false, magnitudePoints: null }, total: { readQualified: false, correctionApplied: false, magnitudePoints: null },
      },
    },
  } as unknown as NbaModelV1Output;
  const snapshot = { game_external_id: game.game_external_id, home_team: { abbreviation: game.home_abbr },
    away_team: { abbreviation: game.away_abbr }, data_quality: { home_injuries_known: true, away_injuries_known: true } } as NbaGameSnapshot;
  const compose = (pred: NbaModelV1Output) => buildNbaGameIntelligence({ snapshot, prediction: pred, lines,
    splitsRow: null, opportunities: [], injuriesSource: "verified_game_report" });
  const before = compose(prediction);
  const corrected = authorNbaTotalReliability({ prediction, parent: total.receipt, state, lines,
    acceptedBooks: ["draftkings", "betmgm"], initialSportsbook: "draftkings", resolvePosture: side => posture("total", side) });
  const after = compose(corrected.prediction);
  assert.deepEqual(after.ml, before.ml);
  assert.deepEqual(after.spread, before.spread);
  assert.equal(corrected.prediction.predicted_spread_home, prediction.predicted_spread_home);
  const next = structuredClone(game);
  next.projection = { home_score: corrected.prediction.predicted_home_score,
    away_score: corrected.prediction.predicted_away_score, total: corrected.prediction.predicted_total,
    spread_home: corrected.prediction.predicted_spread_home };
  next.intelligence = after;
  next.grounding_audit!.total_reliability = corrected.audit;
  assert(assertNbaNativeMarginMember(next));
  assert(assertNbaNativeTotalMember(next));
  assert.equal(JSON.stringify(game), original, "Original parent DTO changed");
  assert.throws(() => authorNbaTotalReliability({ prediction, parent: total.receipt, state,
    lines: lines.filter(row => row.market_type !== "total" || row.side !== "under"),
    acceptedBooks: ["draftkings", "betmgm"], initialSportsbook: "draftkings", resolvePosture: side => posture("total", side) }), /paired_offer_unavailable/);
  if (index === 0) {
    const parent = structuredClone(total.receipt);
    parent.evaluatedLine = Math.round(parent.evaluatedLine);
    const pushReceipt = buildNbaTotalReliabilityReceipt({ parent, state, sportsbook: "draftkings",
      parentExecutionSportsbook: "draftkings", sourceMargin: prediction.predicted_spread_home,
      quoteCapturedAt: at, overPrice: -110, underPrice: -110 });
    const pushed = advanceNbaTotalReliabilityState({ state, receipt: pushReceipt,
      actualTotal: parent.evaluatedLine, availableAt: new Date(Date.parse(parent.tip) + 5 * 3600000).toISOString() });
    assert.equal(pushed.point.updates, 86);
    assert.equal(pushed.noise.count, 16);
    assert.deepEqual(pushed.calibration, state.calibration, "A push invented a binary outcome");
    assertNbaTotalReliabilityState(pushed);
    const extreme = structuredClone(state);
    extreme.point.mean[0] = -1000;
    const held = buildNbaTotalReliabilityReceipt({ parent: total.receipt, state: extreme, sportsbook: "draftkings",
      parentExecutionSportsbook: "draftkings", sourceMargin: prediction.predicted_spread_home,
      quoteCapturedAt: at, overPrice: -110, underPrice: -110 });
    assert(held.pointFallback);
    assert.equal(held.input.pointDelta, 0);
    assert.equal(held.input.pointVariance, 0);
  }
  const receipt = corrected.audit.receipt, law = createNbaTotalReliabilityLaw(receipt);
  assert(Object.isFrozen(law.receipt.input.calibration.covariance));
  const frozen = JSON.stringify(receipt);
  const actual = Math.round(line + (index % 2 ? -10 : 10));
  const available = new Date(Date.parse(game.tip_iso_utc!) + 5 * 3600000).toISOString();
  const updated = advanceNbaTotalReliabilityState({ state, receipt, actualTotal: actual, availableAt: available });
  assertNbaTotalReliabilityState(updated);
  assert.equal(updated.point.updates, 86);
  assert.equal(updated.noise.count, 16);
  assert.equal(JSON.stringify(receipt), frozen);
  assert.equal(state.point.updates, 85);
  assert.throws(() => advanceNbaTotalReliabilityState({ state, receipt, actualTotal: actual,
    availableAt: new Date(Date.parse(game.tip_iso_utc!) + 4 * 3600000).toISOString() }));
  assert.throws(() => createNbaTotalReliabilityLaw({ ...receipt, mean: receipt.mean + 1 }));
  assert.throws(() => createNbaTotalReliabilityLaw({ ...receipt, sportsbook: "pinnacle" }));
  const bad = structuredClone(next);
  bad.intelligence.total.current_price.odds_american = -999;
  assert.throws(() => assertNbaNativeTotalMember(bad));
  const wrong = structuredClone(next);
  (wrong.grounding_audit!.total_reliability as NbaTotalReliabilityAudit).parentProjection.total++;
  assert.throws(() => assertNbaNativeMarginMember(wrong));
  // New wrapper stores both the literal original source and final Total. It
  // cannot alter reader precedence for a real existing legacy locked payload.
  const payload = { predicted_home_score: next.projection.home_score, predicted_away_score: next.projection.away_score,
    predicted_total: next.projection.total, predicted_spread_home: next.projection.spread_home,
    nba_game_dto_at_capture: next, nba_grounding_audit: next.grounding_audit };
  const rows = ["moneyline", "spread", "total"].map(m => {
    const row = next.intelligence[m === "moneyline" ? "ml" : m as "spread" | "total"];
    return { game_id: 200 + index, market: m, pick: row.pick_side!, line_value: m === "moneyline" ? null : row.consensus_line,
      model_version: NBA_PREDICTION_RECORD_RELEASE, locked_at: null, snapshot_json: payload };
  });
  const lock = assessNbaLockCoherence({ gameIds: [200 + index], rows });
  assert.deepEqual(lock.blockedGameIds, [], JSON.stringify(lock));
  for (const source of [game, next]) {
    const opaque = structuredClone(source);
    if (opaque.grounding_audit?.total_reliability) {
      (opaque.grounding_audit.total_reliability as NbaTotalReliabilityAudit).receipt.headHash = "opaque-historical-wrapper";
    } else {
      (opaque.grounding_audit!.total_calibration as NbaNativeTotalAudit).receipt.headHash = "opaque-historical-parent";
    }
    const literal = { id: "nba-" + game.game_external_id, external_id: game.game_external_id,
      predictions: { moneyline: "STORED" }, markets: { total: { modelProb: .6123456789012345,
        currentPriceAmerican: -117, grade: "lean" } }, projected: { home: 111.125, away: 109.75 } } as unknown as DailyEdgeGameDto;
    const capture = buildNbaLockedMemberCapture({ gameDto: opaque, memberGame: literal });
    const lockedAt = new Date(Date.parse(game.tip_iso_utc!) - 3600000).toISOString();
    const locked = ["moneyline", "spread", "total"].map(market => ({ game_id: 200 + index,
      market, locked_at: lockedAt, snapshot_json: structuredClone(capture) }));
    const bytes = JSON.stringify(locked);
    const restored = applyNbaLockedMemberSnapshotPrecedence({ games: [next],
      dbIdByExternalId: new Map([[game.game_external_id, 200 + index]]), rows: locked });
    assert.deepEqual(restored.games[0], { ...opaque, locked_at: lockedAt });
    assert.deepEqual(restored.memberGamesByExternalId.get(game.game_external_id)!.markets, literal.markets);
    assert.equal(JSON.stringify(locked), bytes);
  }
  checked++;
}
const proof = { syntheticFamilies: checked, realOutcomesRead: false, mlSpreadFullIntelligenceExact: true,
  originalSourcesImmutable: true, originalMarginReceiptsUnchanged: true, newTotalPriceProbabilityBound: true,
  futureOnlyLearningAndStateImmutability: true, newWrapperLockCoherence: true, productionWrites: 0 };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(proof, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(proof));
