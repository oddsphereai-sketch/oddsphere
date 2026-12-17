import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPublicallyTracked } from "../lib/config/officialTrackingStart";
import {
  NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  hashNflForwardEvidencePayload,
  type NflForwardEvidencePayload,
} from "../lib/services/football/nflForwardEvidence";
import {
  buildNflImmutableT60RecoveryRecords,
  buildNflOfficialTrackingRecords,
  NFL_OFFICIAL_TRACKING_RECORD_RELEASE,
} from "../lib/services/football/nflOfficialTrackingRecord";
import {
  buildNflPublishedMoneylineTrackingCorrection,
  nflOppositeMoneylineCorrectionResult,
  NFL_PUBLISHED_TRACKING_CORRECTION_MODEL_VERSION,
  NFL_PUBLISHED_TRACKING_CORRECTION_RELEASE,
} from "../lib/services/football/nflPublishedTrackingCorrection";
import { buildNflRegularEvaluatedBetDecision, buildNflRegularOutcomeConfidence } from "../lib/services/football/nflRegularDecisionEvidence";
import {
  NFL_R6_MONEYLINE_CALIBRATION_RELEASE,
  NFL_R6_MONEYLINE_MODEL_RELEASE,
} from "../lib/services/football/nflR6MoneylineShadow";
import { nflForwardT60TrackingEligibility } from "../lib/services/football/nflTrackingLifecycle";
import { buildMarketScopedFootballTrackingPlan, FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE } from "../lib/services/football/footballMarketScopedTracking";
import {
  NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
  NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
  NFL_V1_ACTIONABLE_GRADE_MODEL_RELEASE,
  NFL_V1_EVENT_CONTAINED_SPREAD_MODEL_RELEASE,
  NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
  NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
} from "../lib/services/football/nflV1ActionableGradeCandidate";
import { getNflV1WeekOneOutcomeForecast, nflV1WeekOneLineProbabilities } from "../lib/services/football/nflV1WeekOneOutcome";

const capturedAt = "2026-09-09T23:30:00.000Z";
const gameStartsAt = "2026-09-10T00:20:00.000Z";
const outcomeForecast = getNflV1WeekOneOutcomeForecast({
  providerGameId: "1392216",
  awayTeam: "NE",
  homeTeam: "SEA",
});
const exactMarketProbabilities = nflV1WeekOneLineProbabilities({ forecast: outcomeForecast, homeSpread: -2.5, totalLine: 44.5 });
const moneylineProbability = outcomeForecast.homeWinProbability;
const spreadProbability = exactMarketProbabilities.spread.awayCoverProbability;
const totalProbability = exactMarketProbabilities.total.overProbability;
const common = {
  providerGameId: "1392216",
  stage: "t60_locked" as const,
  evaluatedAt: capturedAt,
  gameStartsAt,
  decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
  lockedAt: capturedAt,
};
const decisions = [
  buildNflRegularEvaluatedBetDecision({
    ...common,
    market: "moneyline",
    modelRelease: NFL_V1_ACTIONABLE_GRADE_MODEL_RELEASE,
    calibrationRelease: NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
    side: "SEA",
    modelProbability: moneylineProbability,
    marketFairProbability: 0.52,
    evaluatedQuote: { sportsbook: "fanduel", line: null, price: -110, observedAt: capturedAt },
    grade: "Best Angle",
  }),
  buildNflRegularEvaluatedBetDecision({
    ...common,
    market: "spread",
    modelRelease: NFL_V1_EVENT_CONTAINED_SPREAD_MODEL_RELEASE,
    calibrationRelease: NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
    side: "NE",
    modelProbability: spreadProbability,
    pushProbability: exactMarketProbabilities.spread.pushProbability,
    marketFairProbability: 0.51,
    evaluatedQuote: { sportsbook: "draftkings", line: 2.5, price: -105, observedAt: capturedAt },
    grade: "Lean",
  }),
  buildNflRegularEvaluatedBetDecision({
    ...common,
    market: "total",
    modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
    calibrationRelease: NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
    side: "Over 44.5",
    modelProbability: totalProbability,
    pushProbability: exactMarketProbabilities.total.pushProbability,
    marketFairProbability: 0.52,
    evaluatedQuote: { sportsbook: "caesars", line: 44.5, price: -108, observedAt: capturedAt },
    grade: "Watchlist",
  }),
];
const outcomeConfidence = [
  buildNflRegularOutcomeConfidence({ market: "moneyline", likelySide: "SEA", probability: moneylineProbability, evaluatedAt: capturedAt, modelRelease: NFL_V1_ACTIONABLE_GRADE_MODEL_RELEASE }),
  buildNflRegularOutcomeConfidence({ market: "spread", likelySide: "NE", probability: spreadProbability, evaluatedAt: capturedAt, modelRelease: NFL_V1_EVENT_CONTAINED_SPREAD_MODEL_RELEASE }),
  buildNflRegularOutcomeConfidence({ market: "total", likelySide: "Over 44.5", probability: totalProbability, evaluatedAt: capturedAt, modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE }),
];

assert.equal(isPublicallyTracked("nfl", "2026-09-08"), false);
assert.equal(isPublicallyTracked("nfl", "2026-09-09"), true);
const eligible = nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions,
  publicationApproved: true,
  officialRegistryLaunched: true,
});
assert.deepEqual(eligible, { eligible: true, reason: "eligible_regular_t60" });
const legacyR60=decisions.map(d=>({...d,modelRelease:d.market==='moneyline'?"nfl_v1_daily_edge_model_2026_12_03_r60_complete_total_context":d.modelRelease,calibrationRelease:"nfl_v1_daily_edge_calibration_2026_12_03_r59_complete_total_context",decisionRelease:"nfl_v1_daily_edge_decision_2026_12_03_r69_complete_total_context"}));
const legacyBytes=JSON.stringify(legacyR60);
const legacyEligibility=(legacyDecisions:typeof decisions)=>nflForwardT60TrackingEligibility({stage:"t60",captureTiming:"on_time",t60LagMinutes:10,capturedAt,providerGameId:"1392216",gameStartsAt,decisions:legacyDecisions,publicationApproved:true,officialRegistryLaunched:true});
assert.equal(legacyEligibility(legacyR60).eligible,true,"Original R60 market identities remain trackable without relabeling");
assert.equal(legacyEligibility([{...legacyR60[0]!,modelRelease:NFL_R6_MONEYLINE_MODEL_RELEASE,calibrationRelease:NFL_R6_MONEYLINE_CALIBRATION_RELEASE},...legacyR60.slice(1)]).eligible,true);
assert.equal(JSON.stringify(legacyR60),legacyBytes);
assert.equal(legacyEligibility(legacyR60.map(d=>({...d,calibrationRelease:NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE}))).eligible,false,"Legacy model cannot acquire new calibration semantics");

assert.equal(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: [{ ...decisions[1]!, modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE }],
  publicationApproved: true,
  officialRegistryLaunched: true,
}).reason, "incoherent_decision_tuple", "a valid market cannot carry a sibling market's model head");
assert.deepEqual(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: decisions.slice(1),
  publicationApproved: true,
  officialRegistryLaunched: true,
}), { eligible: true, reason: "eligible_regular_t60" }, "a Held Moneyline cannot suppress coherent Spread and Total tuples");
assert.equal(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: [],
  publicationApproved: true,
  officialRegistryLaunched: true,
}).reason, "incomplete_decision_set");
assert.equal(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: [],
  outcomeConfidence,
  publicationApproved: true,
  officialRegistryLaunched: true,
}).eligible, true, "a complete locked forecast remains trackable when every exact-price market is unavailable");
assert.equal(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: [decisions[1]!, decisions[1]!],
  publicationApproved: true,
  officialRegistryLaunched: true,
}).reason, "incoherent_decision_tuple");
assert.equal(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 21,
  capturedAt: "2026-09-09T23:41:00.000Z",
  providerGameId: "1392216",
  gameStartsAt,
  decisions,
  publicationApproved: true,
  officialRegistryLaunched: true,
}).reason, "late_or_invalid_t60_capture");
assert.equal(nflForwardT60TrackingEligibility({
  stage: "unlocked",
  captureTiming: "on_time",
  t60LagMinutes: null,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions,
  publicationApproved: true,
  officialRegistryLaunched: true,
}).eligible, false);
const r6MoneylineDecision = {
  ...decisions[0]!,
  modelRelease: NFL_R6_MONEYLINE_MODEL_RELEASE,
  calibrationRelease: NFL_R6_MONEYLINE_CALIBRATION_RELEASE,
};
assert.deepEqual(nflForwardT60TrackingEligibility({
  stage: "t60",
  captureTiming: "on_time",
  t60LagMinutes: 10,
  capturedAt,
  providerGameId: "1392216",
  gameStartsAt,
  decisions: [r6MoneylineDecision, decisions[1]!, decisions[2]!],
  publicationApproved: true,
  officialRegistryLaunched: true,
}), { eligible: true, reason: "eligible_regular_t60" },
"tracking must admit the active release's documented r6 moneyline model/calibration pair");

const payload = {
  schemaRelease: NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  collectorRelease: NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  runId: "test-t60-run",
  season: 2026,
  week: 1,
  slateGameCount: 16,
  stage: "t60",
  captureTiming: "on_time",
  capturedAt,
  cutoffAt: "2026-09-09T23:20:00.000Z",
  t60LagMinutes: 10,
  game: {
    providerGameId: "1392216",
    providerWeek: 1,
    season: 2026,
    scheduledStart: gameStartsAt,
    status: "scheduled",
    away: { id: 1, abbreviation: "NE", name: "New England Patriots" },
    home: { id: 2, abbreviation: "SEA", name: "Seattle Seahawks" },
  },
  market: {
    current: { spread: { homeLine: -2.5, awayLine: 2.5 }, total: { line: 44.5 } }, currentBooks: [], comparableCurrentBooks: [], providerOpening: null,
    providerOpeningBooks: [], comparableProviderOpeningBooks: [],
    operationalOpening: { provenance: "first_observed", capturedAt, quote: {} },
    playbookLine: null, playbookSplits: null, sharpApiSplits: null,
  },
  startersAndDepth: {
    away: { starterStatus: "confirmed" },
    home: { starterStatus: "confirmed" },
  },
  injuries: null,
  weather: {},
  outcomeForecast,
  decisions: {
    evaluatedBets: decisions,
    outcomeConfidence,
    modelPromotionStatus: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
    publicationEnabled: true,
    trackingEnabled: true,
  },
  coverage: { healthHolds: [] },
  requestBudget: {},
} as unknown as NflForwardEvidencePayload;
const records = buildNflOfficialTrackingRecords({ payload, gameId: 5001 });
assert.equal(records.length, 3);
assert.deepEqual(records.map((record) => record.market), ["moneyline", "spread", "total"]);
assert.deepEqual(records.map((record) => record.side), ["home", "away", "over"]);
assert.deepEqual(records.map((record) => record.line_value), [null, 2.5, 44.5]);
assert.deepEqual(records.map((record) => record.play_grade), ["best_angle", "lean", "watchlist"]);
assert.deepEqual(records.map((record) => record.no_bet), [false, false, true]);
assert.equal(records.every((record) => record.locked_at === capturedAt), true);
assert.equal(records.every((record) => record.model_version === common.decisionRelease), true);
assert.equal(records.every((record) => record.slate_date === "2026-09-09"), true);
assert.equal(records.every((record) => record.snapshot_json?.football_market_scoped_tracking_release === FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE), true);
assert.equal(records.every((record) => record.snapshot_json?.nfl_tracking_record_release === NFL_OFFICIAL_TRACKING_RECORD_RELEASE), true);
const legacyFalseFlagPayload = {
  ...payload,
  decisions: { ...payload.decisions, trackingEnabled: false },
} as NflForwardEvidencePayload;
assert.throws(
  () => buildNflOfficialTrackingRecords({ payload: legacyFalseFlagPayload, gameId: 5002 }),
  /eligible T-60 evidence payload/,
  "the record builder must not bypass a false stored flag without an explicit revalidated boundary",
);
const recoveredLegacyFlagRecords = buildNflOfficialTrackingRecords({
  payload: legacyFalseFlagPayload,
  gameId: 5002,
  trackingBoundaryRevalidated: true,
});
assert.equal(recoveredLegacyFlagRecords.length, 3,
  "the sole writer may serialize an immutable payload after recomputing the complete T-60 boundary");
assert.equal(
  recoveredLegacyFlagRecords[0]?.snapshot_json?.evidence_payload_sha256,
  hashNflForwardEvidencePayload(legacyFalseFlagPayload),
  "recovery must retain the original immutable payload hash",
);

const trackingBoundaryTotal = buildNflRegularEvaluatedBetDecision({
  ...common,
  market: "total",
  modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
  calibrationRelease: NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
  side: "Under 45.5",
  modelProbability: 0.6,
  marketFairProbability: 0.55,
  evaluatedQuote: { sportsbook: "caesars", line: 45.5, price: -110, observedAt: capturedAt },
  grade: "No Play",
});
const expectedMargin = outcomeForecast.expectedHomeScore - outcomeForecast.expectedAwayScore;
const trackingBoundaryExpectedTotal = 45.914;
const trackingBoundaryPayload = {
  ...payload,
  market: {
    ...payload.market,
    current: { ...payload.market.current, total: { line: 45.5 } },
  },
  outcomeForecast: {
    ...outcomeForecast,
    expectedAwayScore: (trackingBoundaryExpectedTotal - expectedMargin) / 2,
    expectedHomeScore: (trackingBoundaryExpectedTotal + expectedMargin) / 2,
    totalDistribution: {
      values: [44, 48.785],
      probabilities: [0.6, 0.4],
    },
  },
  decisions: {
    ...payload.decisions,
    evaluatedBets: [decisions[0]!, decisions[1]!, trackingBoundaryTotal],
    outcomeConfidence: [
      outcomeConfidence[0]!,
      outcomeConfidence[1]!,
      buildNflRegularOutcomeConfidence({
        market: "total",
        likelySide: "Under 45.5",
        probability: 0.6,
        evaluatedAt: capturedAt,
        modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
      }),
    ],
  },
} as NflForwardEvidencePayload;
const trackingBoundaryRecords = buildNflOfficialTrackingRecords({
  payload: trackingBoundaryPayload,
  gameId: 5002,
});
assert.equal(trackingBoundaryRecords.length, 3,
  "tracking must accept the same sub-one-point NFL PMF/mean boundary already accepted by the writer");
assert.equal(trackingBoundaryRecords.find((record) => record.market === "total")?.side, "under");
const contradictoryTotal = buildNflRegularEvaluatedBetDecision({
  ...common,
  market: "total",
  modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
  calibrationRelease: NFL_V1_ACTIONABLE_GRADE_CALIBRATION_RELEASE,
  side: "Under 44.5",
  modelProbability: 0.52,
  marketFairProbability: 0.51,
  evaluatedQuote: { sportsbook: "caesars", line: 44.5, price: -110, observedAt: capturedAt },
  grade: "No Play",
});
const contradictoryPayload = {
  ...payload,
  decisions: {
    ...payload.decisions,
    modelPromotionStatus: "nfl_v1_member_release_2026_11_04_r56_unchanged_ml_confirmation",
    evaluatedBets: [decisions[0]!, decisions[1]!, contradictoryTotal],
    outcomeConfidence: [
      outcomeConfidence[0]!,
      outcomeConfidence[1]!,
      buildNflRegularOutcomeConfidence({
        market: "total",
        likelySide: "Under 44.5",
        probability: 0.52,
        evaluatedAt: capturedAt,
        modelRelease: NFL_V1_MARKET_EVIDENCE_TOTAL_MODEL_RELEASE,
      }),
    ],
  },
} as NflForwardEvidencePayload;
assert.throws(
  () => buildNflOfficialTrackingRecords({ payload: contradictoryPayload, gameId: 5003 }),
  /decision_forecast_side_disagreement/,
  "the normal tracking path must continue rejecting a directionally contradictory tuple",
);
const legacyContradictionBytes = JSON.stringify(contradictoryPayload);
const recoveredContradiction = buildNflImmutableT60RecoveryRecords({
  payload: contradictoryPayload,
  gameId: 5003,
});
const recoveredTotal = recoveredContradiction.find((record) => record.market === "total");
assert.equal(recoveredTotal?.pick, contradictoryTotal.side,
  "recovery must preserve the exact immutable pregame pick rather than recomputing it");
assert.equal(recoveredTotal?.locked_at, contradictoryTotal.lockedAt);
assert.equal(recoveredTotal?.snapshot_json?.evidence_payload_sha256, hashNflForwardEvidencePayload(contradictoryPayload));
assert.equal(
  (recoveredTotal?.snapshot_json?.immutable_t60_tracking_recovery as { applied?: boolean } | undefined)?.applied,
  true,
  "recovery provenance must remain internal to tracking metadata",
);
assert.equal(JSON.stringify(contradictoryPayload), legacyContradictionBytes, "the current tracking rollout does not mutate a legacy locked payload");
assert.equal(recoveredTotal?.snapshot_json?.decision_tuple &&
  (recoveredTotal.snapshot_json.decision_tuple as { modelProbability: number }).modelProbability, 0.52,
  "legacy recovery retains its literal stored probability rather than deriving a replacement from the PMF");

const replaceCurrentTotal = (decision: typeof trackingBoundaryTotal) => ({
  ...trackingBoundaryPayload,
  decisions: { ...trackingBoundaryPayload.decisions,
    evaluatedBets: trackingBoundaryPayload.decisions.evaluatedBets.map(row => row.market === "total" ? decision : row) },
});
const wrongCurrentProbability = { ...trackingBoundaryTotal, modelProbability: 0.7,
  expectedValue: 0.7 * (100 / 110) - 0.3 };
assert.throws(() => buildNflOfficialTrackingRecords({ payload: replaceCurrentTotal(wrongCurrentProbability), gameId: 5004 }),
  /decision_pmf_probability_mismatch/, "current R57 tracking rejects a same-side false probability even when its EV is self-consistent");
const wrongCurrentPush = { ...trackingBoundaryTotal, pushProbability: 0.1,
  expectedValue: 0.9 * trackingBoundaryTotal.expectedValue };
assert.throws(() => buildNflOfficialTrackingRecords({ payload: replaceCurrentTotal(wrongCurrentPush), gameId: 5004 }),
  /decision_pmf_push_mismatch/, "current R57 tracking rejects a false refund mass even when its EV is self-consistent");
const skewExpectedTotal = 48;
const skewCurrentPayload = {
  ...trackingBoundaryPayload,
  outcomeForecast: { ...trackingBoundaryPayload.outcomeForecast,
    expectedAwayScore: (skewExpectedTotal - expectedMargin) / 2,
    expectedHomeScore: (skewExpectedTotal + expectedMargin) / 2,
    totalDistribution: { values: [44, 54], probabilities: [0.6, 0.4] } },
};
assert.equal(buildNflOfficialTrackingRecords({ payload: skewCurrentPayload, gameId: 5005 })
  .find(record => record.market === "total")?.side, "under",
  "current tracking preserves the PMF-preferred Under when a skewed mean is more than one point above its line");
const skewR57Payload = { ...skewCurrentPayload,
  decisions: { ...skewCurrentPayload.decisions,
    modelPromotionStatus: "nfl_v1_member_release_2026_11_04_r57_pmf_mean_direction_diagnostic" } } as NflForwardEvidencePayload;
const skewR57Bytes = JSON.stringify(skewR57Payload);
assert.equal(buildNflOfficialTrackingRecords({ payload: skewR57Payload, gameId: 5005 })
  .find(record => record.market === "total")?.side, "under",
  "an exact R57 PMF-policy payload retains its original policy after the current input release advances");
assert.equal(JSON.stringify(skewR57Payload), skewR57Bytes, "prior PMF payload bytes remain unchanged");
const skewLegacyPayload = { ...skewCurrentPayload,
  decisions: { ...skewCurrentPayload.decisions,
    modelPromotionStatus: "nfl_v1_member_release_2026_11_04_r56_unchanged_ml_confirmation" } } as NflForwardEvidencePayload;
assert.throws(() => buildNflOfficialTrackingRecords({ payload: skewLegacyPayload, gameId: 5005 }),
  /decision_forecast_side_disagreement/, "the exact preceding member release retains its original mean-direction validation");
const correctionPayload = {
  ...payload,
  market: {
    ...payload.market,
    comparableCurrentBooks: [
      { providerGameId: "1392216", sportsbook: "fanatics", observedAt: capturedAt, moneyline: { awayPrice: 170, homePrice: -200 } },
      { providerGameId: "1392216", sportsbook: "draftkings", observedAt: capturedAt, moneyline: { awayPrice: 165, homePrice: -195 } },
      { providerGameId: "1392216", sportsbook: "betmgm", observedAt: capturedAt, moneyline: { awayPrice: 160, homePrice: -190 } },
    ],
  },
} as NflForwardEvidencePayload;
const wrongSource = {
  ...records[0]!,
  id: 9001,
  pick: "NE",
  side: "away",
  model_probability: correctionPayload.outcomeForecast.awayWinProbability,
  snapshot_json: {
    ...records[0]!.snapshot_json,
    evidence_payload_sha256: hashNflForwardEvidencePayload(correctionPayload),
  },
};
const correction = buildNflPublishedMoneylineTrackingCorrection({ source: wrongSource, payload: correctionPayload });
assert.equal(correction.pick, "SEA");
assert.equal(correction.side, "home");
assert.equal(correction.model_probability, correctionPayload.outcomeForecast.homeWinProbability);
assert.equal(correction.model_version, NFL_PUBLISHED_TRACKING_CORRECTION_MODEL_VERSION);
assert.equal(correction.snapshot_json?.tracking_correction_release, NFL_PUBLISHED_TRACKING_CORRECTION_RELEASE);
assert.equal(correction.snapshot_json?.supersedes_prediction_record_id, 9001);
assert.equal(correction.held, false);
assert.equal(wrongSource.pick, "NE", "building an append-only correction cannot mutate the original record");
assert.equal(nflOppositeMoneylineCorrectionResult("win"), "loss");
assert.equal(nflOppositeMoneylineCorrectionResult("loss"), "win");
assert.equal(nflOppositeMoneylineCorrectionResult("push"), "push");
assert.equal(nflOppositeMoneylineCorrectionResult("void"), "void");
assert.throws(() => nflOppositeMoneylineCorrectionResult("pending"));

const marketScopedPayload = {
  ...payload,
  decisions: { ...payload.decisions, evaluatedBets: decisions.slice(1), trackingEnabled: true },
} as NflForwardEvidencePayload;
const marketScopedRecords = buildNflOfficialTrackingRecords({ payload: marketScopedPayload, gameId: 5001 });
assert.deepEqual(marketScopedRecords.map((record) => record.market), ["moneyline", "spread", "total"]);
assert.deepEqual(marketScopedRecords.map((record) => record.odds_american), [null, -105, -108]);
assert.deepEqual(marketScopedRecords.map((record) => record.held), [false, false, false]);
assert.equal(marketScopedRecords[0]?.side, "home", "a missing exact ML price retains the immutable winner forecast for accuracy");
assert.equal(marketScopedRecords[0]?.no_bet, true, "a price-missing forecast is never actionable or ROI-eligible");
assert.equal(marketScopedRecords.every((record) => record.locked_at === capturedAt), true);
const oneMarketRecords = buildNflOfficialTrackingRecords({
  payload: {
    ...marketScopedPayload,
    decisions: { ...marketScopedPayload.decisions, evaluatedBets: [decisions[2]!] },
  },
  gameId: 5001,
});
assert.deepEqual(oneMarketRecords.map((record) => record.market), ["moneyline", "spread", "total"]);
assert.deepEqual(oneMarketRecords.map((record) => record.held), [false, false, false]);
const forecastOnlyRecords = buildNflOfficialTrackingRecords({
  payload: { ...marketScopedPayload, decisions: { ...marketScopedPayload.decisions, evaluatedBets: [] } },
  gameId: 5001,
});
assert.deepEqual(forecastOnlyRecords.map((record) => record.market), ["moneyline", "spread", "total"]);
assert.equal(forecastOnlyRecords.every((record) => record.no_bet && !record.held && record.side !== null), true,
  "all three forecast-only markets are tracked as side-bearing No Plays, never Held");
const retryPlan = buildMarketScopedFootballTrackingPlan(
  [{ externalId: 1392216, decisions: decisions.slice(1) }],
  [
    { external_id: 1392216, market: "moneyline" },
    { external_id: 1392216, market: "spread" },
  ],
);
assert.equal(retryPlan.proposed, 2);
assert.deepEqual([...retryPlan.desiredKeys].sort(), ["1392216:spread", "1392216:total"]);
assert.deepEqual([...retryPlan.existingKeys], ["1392216:spread"], "a stored Held sibling cannot inflate desired-key idempotency");

const writerSource = readFileSync("lib/services/football/nflForwardEvidenceWriter.ts", "utf8");
assert.match(writerSource, /writeOfficialTrackingFromPayloads/);
assert.match(writerSource, /currentT60Payloads/);
assert.match(writerSource, /\.from\("prediction_records"\)/);
assert.match(writerSource, /\.insert\(records/);
assert.match(writerSource, /buildMarketScopedFootballTrackingPlan/);
assert.match(writerSource, /if \(boundary\.eligible\)/,
  "recovery must recompute eligibility from the immutable tuple instead of trusting an old stored boolean");
assert.match(writerSource, /trackingBoundaryRevalidated: true/,
  "the sole writer must explicitly hand the recomputed boundary to the record serializer");
const trackingSource = readFileSync("lib/services/trackingRefreshService.ts", "utf8");
assert.match(trackingSource, /sport === "nfl"/);
assert.match(trackingSource, /ingestNflFinalScores/);
const cronSource = readFileSync("app/api/cron/tracking-refresh/route.ts", "utf8");
assert.match(cronSource, /"soccer", "nfl"/);

console.log("NFL official tracking: Week 1 boundary, strict T-60 tuple, immutable records, and score-settlement wiring passed");
