import { bindCfbConditionalTotalContract, CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE } from "../lib/services/football/cfbConditionalTotal";
import { buildCfbTotalLearningContext } from "../lib/services/football/cfbTotalSequentialLearning";
import { buildCfbConditionalTotalDecision } from "../lib/services/football/cfbConditionalTotalDecision";
import { CFB_V1_BASE_SCORE_ARTIFACT_RELEASE, CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "../lib/services/football/cfbV1Decision";
import { readCfbExistingTrackingRecords } from "../lib/services/football/cfbTrackingRecordStore";
import assert from "node:assert/strict";
import type { PredictionRecordRow } from "../lib/types/domain/Tracking";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { isPublicallyTracked } from "../lib/config/officialTrackingStart";
import {
  buildCfbMemberFixture as buildCfbMemberFixtureAtTime,
  CFB_MEMBER_FIXTURE_RELEASE,
  retainCfbMemberLockedGamesForBoardDate,
  selectLatestCfbMemberEvidenceRows,
} from "../lib/services/football/cfbMemberFixture";
import { cfbTeamIdentity } from "../lib/services/football/cfbTeamIdentity";
import { CURRENT_SPLIT_EVIDENCE_READER_RELEASE } from "../lib/services/recommendationDecision";
import { finalizeDailyEdgeResponseCoherence } from "../app/lab/lib/dailyEdgeResponseCoherence";
import { dailyEdgeOutcomeForecastLabel } from "../app/lab/lib/dailyEdgeOutcomeForecast";
import {
  CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_HISTORY_BASE_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_INITIAL_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_LEGACY_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRIOR_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_TRANSITION_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MEMBER_RELEASE,
  CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE,
  buildCfbForwardMarketOutlooks,
  determineCfbForwardCollectionNeed,
  hashCfbForwardEvidencePayload,
  isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload,
  isCfbPreT60PublishedPayloadRecovery,
  isCfbPublishedLateT60RecoveryPayload,
  isCfbPublishedT60AccuracyLockPayload,
  matchesCfbForwardEvidencePayloadHash,
  planCfbForwardEvidenceCaptures,
  type CfbForwardEvidencePayload,
  type CfbForwardStoredEvidence,
} from "../lib/services/football/cfbForwardEvidence";
import {
  CFB_FORWARD_EVIDENCE_MAX_ROWS,
  CFB_FORWARD_EVIDENCE_PAGE_SIZE,
  CFB_FORWARD_MARKET_HISTORY_MAX_ROWS,
  CFB_FORWARD_MARKET_HISTORY_PAGE_SIZE,
  CFB_FORWARD_MARKET_HISTORY_COMPATIBLE_RELEASES,
  CFB_FORWARD_MARKET_HISTORY_CONTINUITY_HOURS,
  CFB_FORWARD_WRITER_LIFECYCLE_MAX_ROWS,
  CFB_FORWARD_WRITER_RECENT_UNLOCKED_MAX_ROWS,
  CFB_FORWARD_WRITER_UNLOCKED_CONTINUITY_HOURS,
  readCfbForwardEvidence,
  readCfbForwardMarketHistory,
  readCfbForwardWriterEvidence,
} from "../lib/services/football/cfbForwardEvidenceStore";
import { normalizeCfbPlaybookLine, normalizeCfbPlaybookSplits } from "../lib/services/football/cfbPlaybookEvidence";
import {
  buildCfbForwardPayloadsWithIsolation,
  candidateTrackingMarkets,
  cfbForwardReleaseRefreshNeed,
  cfbTheOddsApiProviderSeedNeeded,
  cfbReferenceCompletionNeeded,
  cfbMarketAnchorHealthHolds,
  currentCfbMovementContextBook,
  cfbLockPlanningEvidence,
  cfbTrackingCandidatesForRun,
  fetchCfbPlaybookRowsAttempt,
  fetchCfbSharpOddsFallbackAttempt,
  filterCfbForwardCapturePlansForNeed,
  planCfbPriorResultReads,
  planCfbTrackingRecordInsert,
  preferredCfbContextBook,
  publishCfbForwardDecisionBundle,
  resolveCfbGameUpsertStatus,
  resolveCfbForwardCollectionNeed,
  retainLatestCfbPlaybookObservation,
  runCfbOfficialTrackingSafely,
  writeCfbOfficialTracking,
  runCfbForwardEvidenceWriter,
  selectQuarterbackTeams,
  selectCfbSharpFallbackGames,
  selectCfbEspnReferenceGames,
  trustedCfbSharpEventIdsByGame,
} from "../lib/services/football/cfbForwardEvidenceWriter";
import { resolveCfbCanonicalMarketAnchor } from "../lib/services/football/cfbMarketInformedOutcome";
import {
  CFB_MARKET_SHADOW_WEIGHT,
  CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
  CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  applyCfbMarketSharpAwareGrades,
  applyCfbBalancedPositiveValueRule,
  applyCfbSelectiveParlayLeanProfile,
  CFB_SELECTIVE_PARLAY_LEAN_PROFILE_RELEASE,
  buildCfbMarketSharpAwareForecast,
} from "../lib/services/football/cfbMarketSharpAwareShadow";
import { CFB_SHARP_API_SPLITS_RELEASE } from "../lib/services/football/cfbSharpApiSplits";
import { retainLatestCfbNamedBookMarkets } from "../lib/services/football/cfbSharpApiOdds";
import { fetchBalldontlieNcaafQuarterbacks } from "../lib/services/football/balldontlieNcaafQuarterbacks";
import { ingestCfbFinalScores } from "../lib/services/football/cfbScoreIngestService";
import {
  buildCfbOfficialTrackingRecords,
  isEligibleCfbOfficialTrackingPayload,
  buildCfbDisplayedBookLineRecoveryRecords,
  buildCfbEspnOpeningRecoveryRecords,
  buildCfbNamedBookLineRecoveryRecords,
  buildCfbPublishedPregameRecoveryRecords,
} from "../lib/services/football/cfbOfficialTrackingRecord";
import { buildCfbForwardContextCapture } from "../lib/services/football/cfbForwardEvidenceCapture";
import { CFB_ESPN_REFERENCE_LINE_RELEASE } from "../lib/services/football/cfbEspnReferenceLine";
import { CFB_V1_WEEKLY_RUNTIME_RELEASE } from "../lib/services/football/cfbV1WeeklyForecast";
import { FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE } from "../lib/services/football/footballMarketScopedTracking";
import { SharpApiClientError } from "../lib/providers/real_api/_sharpApiClient";
import {
  CFB_T60_MAX_CAPTURE_LAG_MINUTES,
  CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DISTRIBUTION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_MODEL_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_PROBABILITY_RELEASE,
  CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
  CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
  buildCfbV1DecisionBundle,
  cfbV1LineProbabilities,
  getCfbV1Forecast,
  getCfbV1Forecasts,
} from "../lib/services/football/cfbV1Decision";
import { __BALLDONTLIE_NCAAF_SLATE_TEST__, type NcaafBookOdds, type NcaafGame } from "../lib/services/football/balldontlieNcaafSlate";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildCfbForwardMemberSnapshot,
  CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
  CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
  CFB_PREVIOUS_EVIDENCE_RELEASE,
  CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE,
  CFB_PREVIOUS_MEMBER_RELEASE,
  decodeCfbForwardMemberSnapshotPayload,
  encodeCfbForwardMemberSnapshotPayload,
  readCfbForwardMemberSnapshot,
} from "../lib/services/football/cfbForwardMemberSnapshotStore";
import {
  applyCfbVerifiedAvailabilityGradeCap,
  applyVerifiedCfbQuarterbackAvailability,
  playbookCfbQuarterbackAvailability,
  verifiedCfbQuarterbackAvailability,
} from "../lib/services/football/cfbVerifiedAvailability";

const buildCfbMemberFixture = (
  rows: Parameters<typeof buildCfbMemberFixtureAtTime>[0],
  now = "2026-08-29T15:10:00.000Z",
) => buildCfbMemberFixtureAtTime(rows, now);

async function main(): Promise<void> {
const observedAt = "2026-08-25T15:50:05.583Z";
const lockedAt = "2026-08-29T15:10:00.000Z";
const gameStartAt = "2026-08-29T16:00:00.000Z";
const game: NcaafGame = {
  providerGameId: "457157",
  providerWeek: 1,
  season: 2026,
  scheduledStart: gameStartAt,
  status: "scheduled",
  awayScore: null,
  homeScore: null,
  away: { id: 10, conferenceId: 1, abbreviation: "UNC", name: "North Carolina Tar Heels", fbs: true },
  home: { id: 43, conferenceId: 3, abbreviation: "TCU", name: "TCU Horned Frogs", fbs: true },
};

const delawareAvailabilityGame: NcaafGame = {
  ...game,
  providerGameId: "457727",
  away: { ...game.away, id: 99, abbreviation: "LIB", name: "Liberty Flames" },
  home: { ...game.home, id: 66, abbreviation: "DEL", name: "Delaware Fightin Blue Hens" },
};
const quarterbackTemplate = {
  provider: "balldontlie" as const,
  capturedAt: observedAt,
  starterStatus: "projected" as const,
  projectionMethod: "active_roster_previous_season_attempts" as const,
};
const verifiedAvailability = applyVerifiedCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: {
    ...quarterbackTemplate,
    teamId: 99,
    team: "LIB",
    expectedStartingQuarterback: null,
    activeQuarterbacks: [],
  },
  home: {
    ...quarterbackTemplate,
    teamId: 66,
    team: "DEL",
    expectedStartingQuarterback: { playerId: "59644", name: "Nick Minicucci", position: "QB", jerseyNumber: "4", previousSeasonPassingAttempts: 310, previousSeasonPassingYards: 2700 },
    activeQuarterbacks: [
      { playerId: "59644", name: "Nick Minicucci", position: "QB", jerseyNumber: "4", previousSeasonPassingAttempts: 310, previousSeasonPassingYards: 2700 },
      { playerId: "78900", name: "Braden Streeter", position: "QB", jerseyNumber: "12", previousSeasonPassingAttempts: 21, previousSeasonPassingYards: 140 },
    ],
  },
});
assert.equal(verifiedAvailability.availability?.designation, "likely_out");
assert.equal(verifiedAvailability.home.expectedStartingQuarterback?.name, "Braden Streeter", "verified likely-out evidence must replace the projected unavailable quarterback with the active backup");
assert.equal(verifiedAvailability.away.team, "LIB", "the unaffected opponent quarterback context must remain unchanged");
assert.equal(verifiedCfbQuarterbackAvailability(game.providerGameId), null, "the verified override must remain exact-game scoped");
const playbookAvailability = playbookCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: {
    ...verifiedAvailability.home,
    expectedStartingQuarterback: verifiedAvailability.home.activeQuarterbacks[0]!,
  },
  injuryRows: [{ teamAbbr: "DEL", updatedAt: "2026-10-02T18:00:00.000Z", players: [{ name: "Nick Minicucci", status: "Out", reason: "Knee" }] }],
  capturedAt: "2026-10-02T18:01:00.000Z",
});
assert.equal(playbookAvailability?.designation, "out");
assert.equal(playbookAvailability?.sourceAuthority, "official_provider");
assert.equal(playbookCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: { ...verifiedAvailability.home, expectedStartingQuarterback: verifiedAvailability.home.activeQuarterbacks[0]! },
  injuryRows: [{ teamAbbr: "DEL", updatedAt: "2026-10-02T18:00:00.000Z", modelAuthorityEligible: false, players: [{ name: "Nick Minicucci", status: "Out", reason: "Knee" }] }],
  capturedAt: "2026-10-02T18:01:00.000Z",
}), null, "a newly normalized provider contract must remain display-only until its live board impact is validated");
assert.equal(verifiedCfbQuarterbackAvailability("457727", playbookAvailability)?.designation, "out", "fresh provider status must supersede the credentialed likely-out report");
const availablePlaybookAvailability = playbookCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: verifiedAvailability.home,
  injuryRows: [{ teamAbbr: "DEL", updatedAt: "2026-10-02T18:30:00.000Z", players: [{ name: "Nick Minicucci", status: "Active" }] }],
  capturedAt: "2026-10-02T18:31:00.000Z",
  previousEvidence: playbookAvailability,
});
assert.equal(availablePlaybookAvailability?.designation, "available", "an explicit active designation must clear rather than retain a prior absence");
assert.equal(applyVerifiedCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: verifiedAvailability.home,
  providerEvidence: availablePlaybookAvailability,
}).home.expectedStartingQuarterback?.name, "Nick Minicucci", "explicit active evidence must restore the named starter from the retained active roster");
const questionablePlaybookAvailability = playbookCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: verifiedAvailability.home,
  injuryRows: [{ teamAbbr: "DEL", updatedAt: "2026-10-02T18:40:00.000Z", players: [{ name: "Nick Minicucci", status: "Questionable" }] }],
  capturedAt: "2026-10-02T18:41:00.000Z",
  previousEvidence: playbookAvailability,
});
assert.equal(questionablePlaybookAvailability?.designation, "questionable");
assert.equal(applyVerifiedCfbQuarterbackAvailability({
  game: delawareAvailabilityGame,
  away: verifiedAvailability.away,
  home: verifiedAvailability.home,
  providerEvidence: questionablePlaybookAvailability,
}).home.expectedStartingQuarterback?.name, "Nick Minicucci", "questionable evidence must not be treated as a confirmed backup start");
const priorQuarterbacks = new Map([
  [66, verifiedAvailability.home],
  [99, { ...verifiedAvailability.away, expectedStartingQuarterback: verifiedAvailability.home.activeQuarterbacks[0]!, activeQuarterbacks: [verifiedAvailability.home.activeQuarterbacks[0]!] }],
]);
assert.equal(selectQuarterbackTeams({ plans: [{ game: delawareAvailabilityGame, stage: "unlocked" }], teams: [delawareAvailabilityGame.away, delawareAvailabilityGame.home], priorQuarterbacks, maximum: 2, now: "2026-08-25T16:10:00.000Z" }).length, 0, "recent unlocked roster evidence must remain inside the 24-hour refresh boundary");
assert.equal(selectQuarterbackTeams({ plans: [{ game: delawareAvailabilityGame, stage: "t60" }], teams: [delawareAvailabilityGame.away, delawareAvailabilityGame.home], priorQuarterbacks, maximum: 2, now: lockedAt }).length, 2, "T-60 must refresh both teams when retained roster context predates the final availability window");

const correctedPriorReads = planCfbPriorResultReads({
  before: "2026-09-08",
  rows: [
    { providerGameId: "458875", gameStartAt: "2026-09-05T23:00:00.000Z", capturedAt: "2026-09-04T12:00:00.000Z" },
    { providerGameId: "458875", gameStartAt: "2026-09-06T00:00:00.000Z", capturedAt: "2026-09-05T16:52:26.884Z" },
    { providerGameId: "458876", gameStartAt: "2026-09-05T20:00:00.000Z", capturedAt: "2026-09-05T12:00:00.000Z" },
  ],
});
assert.deepEqual(correctedPriorReads, [{ gameIds: ["458875", "458876"], dates: ["2026-09-05", "2026-09-06"] }]);
assert.deepEqual(
  planCfbPriorResultReads({ before: "2026-09-08", rows: [...[
    { providerGameId: "458875", gameStartAt: "2026-09-05T23:00:00.000Z", capturedAt: "2026-09-04T12:00:00.000Z" },
    { providerGameId: "458875", gameStartAt: "2026-09-06T00:00:00.000Z", capturedAt: "2026-09-05T16:52:26.884Z" },
  ]].reverse() }),
  [{ gameIds: ["458875"], dates: ["2026-09-06"] }],
  "the newest immutable provider schedule date must win independently of database row order",
);
assert.throws(
  () => planCfbPriorResultReads({ before: "2026-09-08", rows: [
    { providerGameId: "same-capture", gameStartAt: "2026-09-05T23:00:00.000Z", capturedAt: "2026-09-05T12:00:00.000Z" },
    { providerGameId: "same-capture", gameStartAt: "2026-09-06T00:00:00.000Z", capturedAt: "2026-09-05T12:00:00.000Z" },
  ] }),
  /conflicting dates at the same capture timestamp/,
);

const isolatedPlanGame: NcaafGame = { ...game, providerGameId: "isolated-good" };
const failedPlanGame: NcaafGame = { ...game, providerGameId: "isolated-bad" };
const isolatedPayloadBuild = buildCfbForwardPayloadsWithIsolation([
  { game: failedPlanGame, stage: "t60", captureTiming: "on_time", cutoffAt: "2026-08-29T15:00:00.000Z", t60LagMinutes: 10 },
  { game: isolatedPlanGame, stage: "t60", captureTiming: "on_time", cutoffAt: "2026-08-29T15:00:00.000Z", t60LagMinutes: 10 },
], (plan) => {
  if (plan.game.providerGameId === "isolated-bad") throw new Error("fixture-specific coherence failure");
  return plan.game.providerGameId;
});
assert.deepEqual(isolatedPayloadBuild.payloads, ["isolated-good"], "one game-specific failure must not suppress a sibling T-60 capture");
assert.deepEqual(isolatedPayloadBuild.captureFailures, [{
  providerGameId: "isolated-bad",
  stage: "t60",
  error: "fixture-specific coherence failure",
}]);

const currentBooks: NcaafBookOdds[] = [
  book("fanduel", -330, 260, -7.5, -112, -108, 47.5, -105, -115),
  book("draftkings", -310, 250, -7.5, -112, -108, 47.5, -110, -110),
  book("caesars", -325, 255, -7.5, -114, -106, 47.5, -108, -112),
  book("betmgm", -325, 260, -7.5, -115, -105, 47.5, -110, -110),
];

const providerOpening = __BALLDONTLIE_NCAAF_SLATE_TEST__.normalizeOdds({
  game_id: game.providerGameId,
  vendor: "DraftKings",
  opened_at: "2026-08-20T12:00:00.000Z",
  moneyline_home_odds: -300,
  moneyline_away_odds: 240,
  spread_home_value: -7,
  spread_home_odds: -110,
  spread_away_value: 7,
  spread_away_odds: -110,
  total_value: 47,
  total_over_odds: -110,
  total_under_odds: -110,
});
assert.equal(providerOpening?.observedAt, "2026-08-20T12:00:00.000Z", "BALLDONTLIE opening rows use opened_at when updated_at is absent");
const fanduelMovementContext = currentCfbMovementContextBook(currentBooks, {
  provenance: "provider_opening",
  capturedAt: currentBooks[0]!.observedAt,
  quote: { ...currentBooks[0]!, observedAt: "2026-08-20T12:00:00.000Z" },
});
assert.equal(fanduelMovementContext?.sportsbook, "fanduel", "movement context must match the opening sportsbook instead of the price-shopping target");
assert.equal(currentCfbMovementContextBook(currentBooks, {
  provenance: "provider_opening",
  capturedAt: currentBooks[0]!.observedAt,
  quote: { ...currentBooks[0]!, sportsbook: "unavailable-book" },
}), null, "movement must remain unavailable when no current quote exists for the opening sportsbook");

const forecasts = getCfbV1Forecasts();
assert.equal(forecasts.length, 8, "launch artifact must contain the exact eight-game opening slate");
for (const forecast of forecasts) {
  const mass = forecast.pmf.reduce((sum, cell) => sum + cell.probability, 0);
  const expectedAway = forecast.pmf.reduce((sum, cell) => sum + cell.away * cell.probability, 0);
  const expectedHome = forecast.pmf.reduce((sum, cell) => sum + cell.home * cell.probability, 0);
  assert.ok(Math.abs(mass - 1) < 1e-9, `${forecast.providerGameId} PMF must sum to one`);
  assert.ok(Math.abs(expectedAway - forecast.expectedAwayPoints) < 1e-9, `${forecast.providerGameId} away mean must come from the PMF`);
  assert.ok(Math.abs(expectedHome - forecast.expectedHomePoints) < 1e-9, `${forecast.providerGameId} home mean must come from the PMF`);
  assert.ok(Math.abs(forecast.representativeScore.away - forecast.expectedAwayPoints) <= 2, `${forecast.providerGameId} representative away score is not central`);
  assert.ok(Math.abs(forecast.representativeScore.home - forecast.expectedHomePoints) <= 2, `${forecast.providerGameId} representative home score is not central`);
  if (Math.abs(forecast.homeWinProbability - 0.5) > 0.005) {
    assert.notEqual(forecast.representativeScore.away, forecast.representativeScore.home, `${forecast.providerGameId} representative score cannot contradict a non-tie winner`);
    assert.equal(forecast.representativeScore.home > forecast.representativeScore.away, forecast.homeWinProbability > 0.5, `${forecast.providerGameId} representative winner must match the PMF winner`);
  }
}

const forecast = getCfbV1Forecast(game.providerGameId);
const probabilities = cfbV1LineProbabilities({ forecast, homeSpread: -7.5, totalLine: 47.5 });
const independentlySummedHomeWin = forecast.pmf.reduce((sum, cell) => sum + (cell.home > cell.away ? cell.probability : cell.home === cell.away ? 0.5 * cell.probability : 0), 0);
assert.ok(Math.abs(probabilities.moneyline.home - independentlySummedHomeWin) < 1e-12);
assert.ok(Math.abs(probabilities.moneyline.home + probabilities.moneyline.away - 1) < 1e-9);
assert.ok(Math.abs(probabilities.spread.home + probabilities.spread.away - 1) < 1e-9);
assert.ok(Math.abs(probabilities.total.over + probabilities.total.under - 1) < 1e-9);

const fullBundle = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: currentBooks,
  stage: "t60_locked",
  evaluatedAt: lockedAt,
  lockedAt,
});
assert.equal(fullBundle.evaluatedBets.length, 3);
assert.equal(fullBundle.heldMarkets.length, 0);
assert.equal(fullBundle.trackingEnabled, true);
assert.equal(fullBundle.evaluatedBets.every((decision) => decision.decisionRelease === CFB_V1_DECISION_RELEASE), true);
assert.equal(new Set(fullBundle.evaluatedBets.map((decision) => decision.market)).size, 3);
assert.equal(fullBundle.evaluatedBets.every((decision) => decision.consensus.books.every((bookName) => bookName !== decision.evaluatedQuote.sportsbook)), true, "consensus must exclude the evaluated sportsbook");
const availabilityCappedBundle = applyCfbVerifiedAvailabilityGradeCap({
  bundle: {
    ...fullBundle,
    evaluatedBets: fullBundle.evaluatedBets.map((decision, index) => ({
      ...decision,
      grade: index === 0 ? "Best Angle" : index === 1 ? "Lean" : "No Play",
    })),
  },
  availability: verifiedAvailability.availability,
});
assert.deepEqual(availabilityCappedBundle.evaluatedBets.map((decision) => decision.grade), ["Watchlist", "Watchlist", "No Play"], "unmodeled verified quarterback replacement risk must not remain actionable");
assert.equal(availabilityCappedBundle.evaluatedBets.every((decision) => decision.gradeAdjustment?.reasonCodes.includes("verified_qb_availability_projection_uncalibrated")), true);
const totalDecision = fullBundle.evaluatedBets.find((decision) => decision.market === "total");
assert.ok(totalDecision);
const nearTossupTotal = {
  ...totalDecision,
  side: "Under 57.5",
  grade: "No Play" as const,
  forecastProbability: 0.5020019998108759,
  modelProbability: 0.5010009999054379,
  expectedValue: -0.0435,
  evaluatedQuote: { ...totalDecision.evaluatedQuote, line: 57.5 },
};
const publishedNearTossupBundle = publishCfbForwardDecisionBundle(
  {
    ...fullBundle,
    evaluatedBets: fullBundle.evaluatedBets.map((decision) => decision.market === "total" ? nearTossupTotal : decision),
  },
  { provider: "playbook", capturedAt: observedAt, sourceTier: "tier1", homeMoneyline: -330, awayMoneyline: 260, homeSpread: -7.5, awaySpread: 7.5, total: 57.5 },
);
assert.deepEqual(
  publishedNearTossupBundle.evaluatedBets.find((decision) => decision.market === "total"),
  nearTossupTotal,
  "publication must preserve the authoritative near-tossup Total tuple, including its PMF side, probability, exact quote, negative EV, and No Play grade",
);
assert.equal(
  publishedNearTossupBundle.heldMarkets.some((held) => held.market === "total"),
  false,
  "a complete two-sided near-tossup Total cannot be converted into missing evidence",
);
const namedBookOutlookBundle = publishCfbForwardDecisionBundle(
  buildCfbV1DecisionBundle({
    providerGameId: game.providerGameId,
    awayTeam: game.away.abbreviation,
    homeTeam: game.home.abbreviation,
    gameStartsAt: game.scheduledStart,
    comparableCurrentBooks: [],
    forecast: fullBundle.forecast,
  }),
  null,
  null,
  { spread: currentBooks[0]!, total: currentBooks[0]! },
);
assert.equal(namedBookOutlookBundle.marketOutlooks?.spread?.source, "authoritative_pmf_at_named_book_line", "a verified named-book line must keep a covered Spread prediction available");
assert.equal(namedBookOutlookBundle.marketOutlooks?.total?.source, "authoritative_pmf_at_named_book_line", "a verified named-book line must keep a covered Total prediction available");

const retainedNamedBooks = retainLatestCfbNamedBookMarkets(
  [{ ...currentBooks[0]!, observedAt: "2026-10-03T10:00:00.000Z", moneyline: currentBooks[0]!.moneyline, spread: null, total: null }],
  [{ ...currentBooks[0]!, observedAt: "2026-10-03T08:00:00.000Z" }],
);
assert.equal(retainedNamedBooks.length, 1, "quote retention must not duplicate one sportsbook");
assert.deepEqual(retainedNamedBooks[0]?.spread, currentBooks[0]!.spread, "a later omission must retain the last verified paired Spread quote");
assert.deepEqual(retainedNamedBooks[0]?.total, currentBooks[0]!.total, "a later omission must retain the last verified paired Total quote");
assert.deepEqual(retainedNamedBooks[0]?.moneyline, currentBooks[0]!.moneyline, "a fresh verified Moneyline must supersede history");

const noMoneylineBooks = currentBooks.map((currentBook) => ({ ...currentBook, moneyline: null }));
const marketScopedBundle = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: noMoneylineBooks,
  stage: "t60_locked",
  evaluatedAt: lockedAt,
  lockedAt,
});
assert.deepEqual(marketScopedBundle.evaluatedBets.map((decision) => decision.market), ["spread", "total"]);
assert.deepEqual(marketScopedBundle.heldMarkets.map((market) => market.market), ["moneyline"]);
assert.equal(marketScopedBundle.trackingEnabled, true, "one Held market cannot suppress coherent sibling T-60 tuples");
const globalHealthHold = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: currentBooks,
  stage: "t60_locked",
  evaluatedAt: lockedAt,
  lockedAt,
  healthHolds: ["t60_capture_late"],
});
assert.equal(globalHealthHold.evaluatedBets.length, 0);
assert.equal(globalHealthHold.trackingEnabled, false, "global health failures must remain fail-closed");

const { pmf: _pmf, ...publishedForecast } = fullBundle.forecast;
void _pmf;
const outcomeAnchor = resolveCfbCanonicalMarketAnchor({ books: currentBooks });
assert.ok(outcomeAnchor);
const authoritativeForecast = buildCfbMarketSharpAwareForecast({
  independentForecast: fullBundle.forecast,
  anchor: outcomeAnchor,
  sharpSplits: [],
  playbookLine: { provider: "playbook", capturedAt: observedAt, sourceTier: "tier1", homeMoneyline: -330, awayMoneyline: 260, homeSpread: -7.5, awaySpread: 7.5, total: 47.5 },
  publicSplits: splitSet(),
  evaluatedAt: lockedAt,
});
const perMarketReferenceOutlooks = buildCfbForwardMarketOutlooks({
  forecast: authoritativeForecast,
  playbookLine: {
    provider: "playbook",
    capturedAt: observedAt,
    sourceTier: "tier1",
    homeMoneyline: -330,
    awayMoneyline: 260,
    homeSpread: null,
    awaySpread: null,
    total: 47.5,
  },
  espnReferenceLine: {
    release: CFB_ESPN_REFERENCE_LINE_RELEASE,
    provider: "espn",
    sportsbook: "DraftKings",
    providerEventId: "401000001",
    capturedAt: "2026-08-28T12:00:00.000Z",
    lineType: "opening",
    homeSpread: -6.5,
    awaySpread: 6.5,
    total: 46.5,
  },
});
assert.equal(perMarketReferenceOutlooks.spread?.source, "authoritative_pmf_at_espn_opening_line", "the strict opening fallback must fill only a missing primary Spread");
assert.equal(Math.abs(perMarketReferenceOutlooks.spread?.line ?? 0), 6.5);
assert.equal(perMarketReferenceOutlooks.total?.source, "authoritative_pmf_at_playbook_line", "a primary Total must retain precedence over the fallback");
assert.equal(perMarketReferenceOutlooks.total?.line, 47.5);
const oneSidedContextBook = {
  ...currentBooks[0]!,
  spread: null,
  total: null,
  marketQuotes: [
    { market: "spread" as const, side: "home" as const, line: -7.5, price: -110, observedAt, marketSelection: "main_line" as const },
    { market: "total" as const, side: "over" as const, line: 47.5, price: -108, observedAt, marketSelection: "main_line" as const },
  ],
};
const oneSidedContextOutlooks = buildCfbForwardMarketOutlooks({
  forecast: authoritativeForecast,
  playbookLine: null,
  namedBookLines: { spread: oneSidedContextBook, total: oneSidedContextBook },
});
assert.equal(oneSidedContextOutlooks.spread?.source, "authoritative_pmf_at_named_book_line", "a verified one-sided main-line Spread quote must support a line-specific PMF outlook without becoming a grade input");
assert.equal(Math.abs(oneSidedContextOutlooks.spread?.line ?? 0), 7.5);
assert.equal(oneSidedContextOutlooks.total?.source, "authoritative_pmf_at_named_book_line", "a verified one-sided main-line Total quote must support a line-specific PMF outlook without becoming a grade input");
assert.equal(oneSidedContextOutlooks.total?.line, 47.5);
const displayOnlyContextBook = { ...oneSidedContextBook, targetEligible: false };
assert.equal(
  preferredCfbContextBook([displayOnlyContextBook], "spread"),
  displayOnlyContextBook,
  "a verified display-only book may supply PMF line context without becoming an exact-price grading target",
);
assert.equal(
  preferredCfbContextBook([displayOnlyContextBook], "total"),
  displayOnlyContextBook,
  "display-only Total context must remain available when exact-price target eligibility is false",
);
const nearlyNormalizedForecast = {
  ...fullBundle.forecast,
  pmf: [
    { away: 20, home: 20, probability: 0.499999999999 },
    { away: 21, home: 20, probability: 0.499999999999 },
  ],
  homeWinProbability: 0.499999999999,
};
const nearlyNormalizedOutlooks = buildCfbForwardMarketOutlooks({
  forecast: nearlyNormalizedForecast,
  playbookLine: {
    provider: "playbook",
    capturedAt: observedAt,
    sourceTier: "tier1",
    homeMoneyline: 100,
    awayMoneyline: -100,
    homeSpread: 0,
    awaySpread: 0,
    total: 40.5,
  },
});
assert.ok((nearlyNormalizedOutlooks.total?.independentProbability ?? 0) >= 0.5, "rounding drift in a valid binary PMF must not abort a game's Total outlook");
assert.ok((nearlyNormalizedOutlooks.spread?.independentProbability ?? 0) >= 0.5, "rounding drift in a valid binary PMF must not abort a game's Spread outlook");
const productionBundle = applyCfbMarketSharpAwareGrades({
  homeTeam: game.home.abbreviation,
  bundle: buildCfbV1DecisionBundle({
    providerGameId: game.providerGameId,
    awayTeam: game.away.abbreviation,
    homeTeam: game.home.abbreviation,
    gameStartsAt: game.scheduledStart,
    comparableCurrentBooks: currentBooks,
    stage: "t60_locked",
    evaluatedAt: lockedAt,
    lockedAt,
    forecast: authoritativeForecast,
  }),
  sharpSplits: [],
  playbookLine: { provider: "playbook", capturedAt: observedAt, sourceTier: "tier1", homeMoneyline: -330, awayMoneyline: 260, homeSpread: -7.5, awaySpread: 7.5, total: 47.5 },
  publicSplits: splitSet(),
  operationalOpening: { quote: currentBooks[0]! },
});
const guardedDemotion = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Best Angle", probabilityGrade: "Best Angle", executionStatus: "bet",
  expectedValue: 0.02, modelProbability: 0.51, marketFairProbability: 0.52, evaluatedPrice: 120,
  evaluatedLine: null, sharpDirection: "neutral", publicDirection: "neutral", movementDirection: "neutral", reasonCodes: [],
});
assert.equal(guardedDemotion.finalGrade, "Watchlist", "negative target-excluded value must never erase the game or remain actionable");
const balancedPromotion = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Lean", executionStatus: "bet",
  expectedValue: 0.03, modelProbability: 0.56, marketFairProbability: 0.53, evaluatedPrice: 120,
  evaluatedLine: null, sharpDirection: "neutral", publicDirection: "neutral", movementDirection: "neutral", reasonCodes: [],
});
assert.equal(balancedPromotion.finalGrade, "Lean", "a strictly positive-value, resistance-free probability Lean must retain a tested promotion path");
const resistedPromotion = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Lean", executionStatus: "bet",
  expectedValue: 0.03, modelProbability: 0.56, marketFairProbability: 0.53, evaluatedPrice: 120,
  evaluatedLine: null, sharpDirection: "resistance", publicDirection: "neutral", movementDirection: "neutral", reasonCodes: [],
});
assert.equal(resistedPromotion.finalGrade, "Watchlist", "the paired promotion cannot bypass resistance evidence");
const unconfirmedMoneylineDisagreement = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Best Angle", probabilityGrade: "Best Angle", executionStatus: "bet",
  expectedValue: 0.12, modelProbability: 0.70, marketFairProbability: 0.60, evaluatedPrice: 120,
  evaluatedLine: null, sharpDirection: "unknown", publicDirection: "neutral", movementDirection: "support", reasonCodes: [],
});
assert.equal(unconfirmedMoneylineDisagreement.finalGrade, "Watchlist", "a large Moneyline disagreement cannot remain actionable on one supporting channel");
assert.equal(unconfirmedMoneylineDisagreement.reasonCodes.includes("moneyline_unconfirmed_model_market_disagreement"), true);
const confirmedMoneylineDisagreement = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Best Angle", probabilityGrade: "Best Angle", executionStatus: "bet",
  expectedValue: 0.12, modelProbability: 0.70, marketFairProbability: 0.60, evaluatedPrice: 120,
  evaluatedLine: null, sharpDirection: "support", publicDirection: "neutral", movementDirection: "support", reasonCodes: [],
});
assert.equal(confirmedMoneylineDisagreement.finalGrade, "Best Angle", "independent market channels may confirm a real Moneyline disagreement");
const marketConfirmedFavoriteLean = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Best Angle", executionStatus: "shop",
  expectedValue: -0.08, modelProbability: 0.72, marketFairProbability: 0.68, evaluatedPrice: -550,
  evaluatedLine: null, sharpDirection: "unknown", publicDirection: "neutral", movementDirection: "resistance", reasonCodes: [],
});
assert.equal(marketConfirmedFavoriteLean.finalGrade, "Watchlist", "a negative-value quote cannot be presented as an actionable parlay Lean");
assert.equal(marketConfirmedFavoriteLean.executionStatus, "shop", "confidence promotion must not fabricate exact-price value");
assert.equal(marketConfirmedFavoriteLean.reasonCodes.includes("moneyline_market_confirmed_favorite_lean"), false);
const positiveMarketConfirmedFavoriteLean = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Best Angle", executionStatus: "bet",
  expectedValue: 0.03, modelProbability: 0.72, marketFairProbability: 0.68, evaluatedPrice: -250,
  evaluatedLine: null, sharpDirection: "unknown", publicDirection: "neutral", movementDirection: "resistance", reasonCodes: [],
});
assert.equal(positiveMarketConfirmedFavoriteLean.finalGrade, "Watchlist", "positive value cannot bypass observed movement resistance in the expensive-favorite lane");
assert.equal(positiveMarketConfirmedFavoriteLean.reasonCodes.includes("moneyline_market_confirmed_favorite_lean"), false);
const cleanMarketConfirmedFavoriteLean = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Best Angle", executionStatus: "bet",
  expectedValue: 0.03, modelProbability: 0.72, marketFairProbability: 0.68, evaluatedPrice: -250,
  evaluatedLine: null, sharpDirection: "support", publicDirection: "neutral", movementDirection: "support", reasonCodes: [],
});
assert.equal(cleanMarketConfirmedFavoriteLean.finalGrade, "Lean", "the clean corresponding expensive-favorite promotion remains reachable");
const prohibitiveFavorite = applyCfbBalancedPositiveValueRule({
  market: "moneyline", finalGrade: "Watchlist", probabilityGrade: "Best Angle", executionStatus: "shop",
  expectedValue: -0.08, modelProbability: 0.82, marketFairProbability: 0.78, evaluatedPrice: -800,
  evaluatedLine: null, sharpDirection: "support", publicDirection: "support", movementDirection: "support", reasonCodes: [],
});
assert.equal(prohibitiveFavorite.finalGrade, "Watchlist", "a prohibitive favorite cannot be promoted into the actionable Lean surface");
const profileCandidateBundle = {
  ...productionBundle,
  evaluatedBets: productionBundle.evaluatedBets.map((decision) => decision.market === "moneyline" ? {
    ...decision,
    grade: "Watchlist" as const,
    probabilityGrade: "Best Angle" as const,
    modelProbability: 0.815,
    evaluatedQuote: { ...decision.evaluatedQuote, price: -360 },
    gradeAdjustment: {
      ...(decision.gradeAdjustment!),
      movementDirection: "support" as const,
      sharpDirection: "neutral" as const,
      publicDirection: "support" as const,
    },
  } : decision),
};
const selectiveParlayProfile = applyCfbSelectiveParlayLeanProfile({
  bundle: profileCandidateBundle,
  verifiedInjuryReport: true,
  healthHolds: [],
});
const selectiveParlayMoneyline = selectiveParlayProfile.evaluatedBets.find((decision) => decision.market === "moneyline")!;
assert.equal(selectiveParlayMoneyline.grade, "Watchlist", "Parlay Lean must not rewrite the exact-price Bet grade");
assert.equal(selectiveParlayMoneyline.parlayProfile?.release, CFB_SELECTIVE_PARLAY_LEAN_PROFILE_RELEASE);
assert.equal(selectiveParlayProfile.evaluatedBets.filter((decision) => decision.parlayProfile).length, 1, "only the qualified Moneyline may receive the secondary profile");
assert.equal(applyCfbSelectiveParlayLeanProfile({ bundle: profileCandidateBundle, verifiedInjuryReport: false, healthHolds: [] }).evaluatedBets.some((decision) => decision.parlayProfile), false, "unverified injuries must fail closed");
const resistedParlayCandidate = {
  ...profileCandidateBundle,
  evaluatedBets: profileCandidateBundle.evaluatedBets.map((decision) => decision.market === "moneyline" ? {
    ...decision,
    gradeAdjustment: { ...decision.gradeAdjustment!, sharpDirection: "resistance" as const },
  } : decision),
};
assert.equal(applyCfbSelectiveParlayLeanProfile({ bundle: resistedParlayCandidate, verifiedInjuryReport: true, healthHolds: [] }).evaluatedBets.some((decision) => decision.parlayProfile), false, "verified market resistance must block Parlay Lean");
const prohibitiveParlayCandidate = {
  ...profileCandidateBundle,
  evaluatedBets: profileCandidateBundle.evaluatedBets.map((decision) => decision.market === "moneyline" ? {
    ...decision,
    evaluatedQuote: { ...decision.evaluatedQuote, price: -1000 },
  } : decision),
};
assert.equal(applyCfbSelectiveParlayLeanProfile({ bundle: prohibitiveParlayCandidate, verifiedInjuryReport: true, healthHolds: [] }).evaluatedBets.some((decision) => decision.parlayProfile), false, "prohibitive favorites must remain outside the parlay-utility lane");
const lowConfidenceParlayCandidate = {
  ...profileCandidateBundle,
  evaluatedBets: profileCandidateBundle.evaluatedBets.map((decision) => decision.market === "moneyline" ? {
    ...decision,
    modelProbability: 0.749,
  } : decision),
};
assert.equal(applyCfbSelectiveParlayLeanProfile({ bundle: lowConfidenceParlayCandidate, verifiedInjuryReport: true, healthHolds: [] }).evaluatedBets.some((decision) => decision.parlayProfile), false, "a practical price cannot bypass the high-confidence winner floor");
const counterSignalPromotion = applyCfbBalancedPositiveValueRule({
  market: "spread", finalGrade: "Watchlist", probabilityGrade: "Watchlist", executionStatus: "bet",
  expectedValue: 0.04, modelProbability: 0.542, marketFairProbability: 0.502, evaluatedPrice: -108,
  evaluatedLine: -15.5, sharpDirection: "unknown", publicDirection: "neutral", movementDirection: "unknown",
  reasonCodes: ["bounded_market_evidence_support"],
  calibrationFamily: "authoritative_market_sharp_spread_counter_signal",
});
assert.equal(counterSignalPromotion.finalGrade, "Lean", "a validated counter-signal must retain the tested positive-value large-spread promotion path");
const counterSignalResistance = applyCfbBalancedPositiveValueRule({
  market: "spread", finalGrade: "Watchlist", probabilityGrade: "Watchlist", executionStatus: "bet",
  expectedValue: 0.04, modelProbability: 0.542, marketFairProbability: 0.502, evaluatedPrice: -108,
  evaluatedLine: -15.5, sharpDirection: "resistance", publicDirection: "neutral", movementDirection: "unknown",
  reasonCodes: ["bounded_market_evidence_support"],
  calibrationFamily: "authoritative_market_sharp_spread_counter_signal",
});
assert.equal(counterSignalResistance.finalGrade, "Watchlist", "counter-signal actionability cannot bypass resistance evidence");
const { pmf: _authoritativePmf, ...publishedAuthoritativeForecast } = authoritativeForecast;
void _authoritativePmf;
const payload: CfbForwardEvidencePayload = {
  schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  collectorRelease: CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  memberRelease: CFB_FORWARD_MEMBER_RELEASE,
  runId: "00000000-0000-4000-8000-000000000001",
  season: 2026,
  week: 1,
  slateGameCount: 1,
  stage: "t60",
  captureTiming: "on_time",
  capturedAt: lockedAt,
  cutoffAt: "2026-08-29T15:00:00.000Z",
  t60LagMinutes: 10,
  game,
  market: {
    current: currentBooks[0]!,
    currentBooks,
    providerOpening: null,
    operationalOpening: { provenance: "first_observed", capturedAt: observedAt, quote: currentBooks[0]! },
    playbookLine: { provider: "playbook", capturedAt: observedAt, sourceTier: "tier1", homeMoneyline: -330, awayMoneyline: 260, homeSpread: -7.5, awaySpread: 7.5, total: 47.5 },
    playbookSplits: splitSet(),
    sharpApiOddsRelease: null,
    sharpApiSplits: null,
  },
  quarterbacks: {
    away: quarterback(10, "UNC", "Projected UNC QB"),
    home: quarterback(43, "TCU", "Projected TCU QB"),
  },
  availability: { injuryStatus: "provider_unavailable", weatherStatus: "venue_weather_unavailable", note: "Unavailable and not fabricated." },
  decisions: {
    ...productionBundle,
    forecast: publishedAuthoritativeForecast,
    marketOutlooks: buildCfbForwardMarketOutlooks({
      forecast: authoritativeForecast,
      playbookLine: { provider: "playbook", capturedAt: observedAt, sourceTier: "tier1", homeMoneyline: -330, awayMoneyline: 260, homeSpread: -7.5, awaySpread: 7.5, total: 47.5 },
    }),
  },
  independentForecast: publishedForecast,
  authoritativeForecast: {
    status: "market_sharp_applied",
    release: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
    candidateRelease: CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
    marketWeight: CFB_MARKET_SHADOW_WEIGHT,
  },
  coverage: { currentOdds: true, comparableCurrentBookCount: 4, currentOddsProviders: ["balldontlie"], sharpApiOddsFallback: false, targetExcludedConsensusReady: true, operationalOpening: true, playbookLine: true, playbookSplits: true, sharpApiSplits: false, activeQuarterbacks: true, injuries: false, weather: false, healthHolds: [], availabilityWarnings: ["quarterback_starter_projected_not_confirmed", "injury_feed_unavailable", "venue_weather_unavailable", "sharpapi_splits_unavailable"] },
  requestBudget: { balldontlieSlate: 3, balldontlieQuarterbacks: 2, playbook: 2, sharpApiOdds: 0, totalMaximum: 7 },
};

assert.equal("pmf" in payload.decisions.forecast, false, "recurring evidence rows must not duplicate the large PMF artifact");
assert.equal(hashCfbForwardEvidencePayload(payload).length, 64);
const optionalFieldPayload = { ...payload, outcomeMarketOutlooks: undefined };
const jsonRoundTrippedPayload = JSON.parse(JSON.stringify(optionalFieldPayload)) as CfbForwardEvidencePayload;
const optionalFieldHash = hashCfbForwardEvidencePayload(optionalFieldPayload);
assert.equal(hashCfbForwardEvidencePayload(jsonRoundTrippedPayload), optionalFieldHash, "the evidence hash must match the exact JSON-serializable payload shape");
assert.equal(matchesCfbForwardEvidencePayloadHash(jsonRoundTrippedPayload, optionalFieldHash), true);
assert.equal(CFB_T60_MAX_CAPTURE_LAG_MINUTES, 20);
assert.equal(isPublicallyTracked("cfb", "2026-08-28"), false);
assert.equal(isPublicallyTracked("cfb", "2026-08-29"), true);

const evidence: CfbForwardStoredEvidence = {
  id: "test-row",
  providerGameId: game.providerGameId,
  stage: "t60",
  capturedAt: lockedAt,
  gameStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(payload),
  payload,
};
const previousDecisionPayload = structuredClone(payload) as CfbForwardEvidencePayload;
previousDecisionPayload.decisions.decisionRelease = CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE as unknown as typeof previousDecisionPayload.decisions.decisionRelease;
previousDecisionPayload.decisions.policyRelease = CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE as typeof previousDecisionPayload.decisions.policyRelease;
previousDecisionPayload.decisions.modelRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_MODEL_RELEASE as unknown as typeof previousDecisionPayload.decisions.modelRelease;
previousDecisionPayload.authoritativeForecast!.release = CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE as unknown as NonNullable<typeof previousDecisionPayload.authoritativeForecast>["release"];
previousDecisionPayload.decisions.evaluatedBets = previousDecisionPayload.decisions.evaluatedBets.map((decision) => {
  const legacy = { ...decision };
  legacy.decisionRelease = CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE as unknown as typeof legacy.decisionRelease;
  legacy.modelRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_MODEL_RELEASE as unknown as typeof legacy.modelRelease;
  legacy.distributionRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_DISTRIBUTION_RELEASE as unknown as typeof legacy.distributionRelease;
  legacy.probabilityRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_PROBABILITY_RELEASE as unknown as typeof legacy.probabilityRelease;
  legacy.calibrationRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE as unknown as typeof legacy.calibrationRelease;
  legacy.policyRelease = CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE as typeof legacy.policyRelease;
  if (legacy.gradeAdjustment) {
    legacy.gradeAdjustment.release = CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof legacy.gradeAdjustment.release;
  }
  delete legacy.parlayProfile;
  return legacy;
});
const previousDecisionEvidence: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r52-immutable-lock",
  payload: previousDecisionPayload,
  payloadSha256: hashCfbForwardEvidencePayload(previousDecisionPayload),
};
assert.equal(
  selectLatestCfbMemberEvidenceRows([previousDecisionEvidence], "2026-08-29T18:00:00.000Z")[0]?.id,
  "r52-immutable-lock",
  "the r53 rollout must retain exact r52 locked payload precedence without synthesizing Parlay Lean",
);

const sameSchemaPreviousRows = ["same-schema-locked", "same-schema-unlocked"].map((providerGameId, index) => {
  const previous = structuredClone(previousDecisionPayload) as CfbForwardEvidencePayload;
  previous.slateGameCount = 2;
  previous.game.providerGameId = providerGameId;
  previous.game.scheduledStart = "2026-10-24T19:00:00.000Z";
  previous.stage = index === 0 ? "t60" : "unlocked";
  previous.capturedAt = index === 0 ? "2026-10-24T18:10:00.000Z" : "2026-10-24T16:00:00.000Z";
  previous.captureTiming = "on_time";
  previous.t60LagMinutes = index === 0 ? 10 : null;
  previous.decisions.trackingEnabled = index === 0;
  previous.decisions.evaluatedBets = previous.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    providerGameId,
    gameStartsAt: previous.game.scheduledStart,
    stage: index === 0 ? "t60_locked" as const : "unlocked" as const,
    evaluatedAt: previous.capturedAt,
    lockedAt: index === 0 ? previous.capturedAt : null,
    evaluatedQuote: { ...decision.evaluatedQuote, providerGameId, observedAt: previous.capturedAt },
  }));
  return {
    ...evidence,
    id: `r52-${providerGameId}`,
    providerGameId,
    stage: previous.stage,
    capturedAt: previous.capturedAt,
    gameStartAt: previous.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(previous),
    payload: previous,
  } satisfies CfbForwardStoredEvidence;
});
const sameSchemaCurrentPayload = structuredClone(payload) as CfbForwardEvidencePayload;
sameSchemaCurrentPayload.slateGameCount = 2;
sameSchemaCurrentPayload.game.providerGameId = "same-schema-unlocked";
sameSchemaCurrentPayload.game.scheduledStart = "2026-10-24T19:00:00.000Z";
sameSchemaCurrentPayload.stage = "unlocked";
sameSchemaCurrentPayload.capturedAt = "2026-10-24T17:00:00.000Z";
sameSchemaCurrentPayload.decisions.trackingEnabled = false;
sameSchemaCurrentPayload.decisions.evaluatedBets = sameSchemaCurrentPayload.decisions.evaluatedBets.map((decision) => ({
  ...decision,
  providerGameId: "same-schema-unlocked",
  gameStartsAt: sameSchemaCurrentPayload.game.scheduledStart,
  stage: "unlocked" as const,
  evaluatedAt: sameSchemaCurrentPayload.capturedAt,
  lockedAt: null,
  evaluatedQuote: { ...decision.evaluatedQuote, providerGameId: "same-schema-unlocked", observedAt: sameSchemaCurrentPayload.capturedAt },
}));
const sameSchemaTransitionSelection = selectLatestCfbMemberEvidenceRows([
  ...sameSchemaPreviousRows,
  {
    ...evidence,
    id: "r53-same-schema-unlocked",
    providerGameId: "same-schema-unlocked",
    stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt,
    gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload),
    payload: sameSchemaCurrentPayload,
  },
], "2026-10-24T17:05:00.000Z");
assert.equal(sameSchemaTransitionSelection.length, 2);
assert.equal(
  sameSchemaTransitionSelection.find((row) => row.providerGameId === "same-schema-locked")?.id,
  "r52-same-schema-locked",
  "a decision-only rollout must preserve the exact locked r52 row",
);
assert.equal(
  sameSchemaTransitionSelection.find((row) => row.providerGameId === "same-schema-unlocked")?.id,
  "r53-same-schema-unlocked",
  "a decision-only rollout must publish the refreshed unlocked r53 row",
);

const pmfPreviousRows = sameSchemaPreviousRows.map((row) => {
  const previous = structuredClone(row.payload) as CfbForwardEvidencePayload;
  previous.decisions.decisionRelease = CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE as unknown as typeof previous.decisions.decisionRelease;
  previous.decisions.evaluatedBets = previous.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    decisionRelease: CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE as unknown as typeof decision.decisionRelease,
  }));
  return {
    ...row,
    id: `r53-${row.providerGameId}`,
    payload: previous,
    payloadSha256: hashCfbForwardEvidencePayload(previous),
  } satisfies CfbForwardStoredEvidence;
});
const pmfCoherenceTransitionSelection = selectLatestCfbMemberEvidenceRows([
  ...pmfPreviousRows,
  {
    ...evidence,
    id: "r54-same-schema-unlocked",
    providerGameId: "same-schema-unlocked",
    stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt,
    gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload),
    payload: sameSchemaCurrentPayload,
  },
], "2026-10-24T17:05:00.000Z");
assert.equal(pmfCoherenceTransitionSelection.length, 2);
assert.equal(
  pmfCoherenceTransitionSelection.find((row) => row.providerGameId === "same-schema-locked")?.id,
  "r53-same-schema-locked",
  "the PMF-coherence rollout must preserve the exact locked r53 payload",
);
assert.equal(
  pmfCoherenceTransitionSelection.find((row) => row.providerGameId === "same-schema-unlocked")?.id,
  "r54-same-schema-unlocked",
  "the PMF-coherence rollout must publish the refreshed unlocked r54 row",
);

function releaseTransitionPayload(args: {
  providerGameId: string;
  gameStartsAt: string;
  capturedAt: string;
  stage: "unlocked" | "t60";
  schemaRelease: string;
  memberRelease: string;
  decisionRelease: string;
  forecastRelease: string;
}): CfbForwardEvidencePayload {
  const next = structuredClone(payload) as CfbForwardEvidencePayload;
  next.schemaRelease = args.schemaRelease as typeof next.schemaRelease;
  next.memberRelease = args.memberRelease as typeof next.memberRelease;
  next.slateGameCount = 2;
  next.stage = args.stage;
  next.captureTiming = "on_time";
  next.capturedAt = args.capturedAt;
  next.cutoffAt = args.stage === "t60" ? new Date(Date.parse(args.gameStartsAt) - 60 * 60_000).toISOString() : null;
  next.t60LagMinutes = args.stage === "t60" ? 10 : null;
  next.game.providerGameId = args.providerGameId;
  next.game.scheduledStart = args.gameStartsAt;
  next.market.currentBooks = next.market.currentBooks.map((book) => ({ ...book, providerGameId: args.providerGameId }));
  next.market.current = next.market.currentBooks[0] ?? null;
  if (next.market.providerOpening) next.market.providerOpening.providerGameId = args.providerGameId;
  if (next.market.operationalOpening) next.market.operationalOpening.quote.providerGameId = args.providerGameId;
  next.decisions.decisionRelease = args.decisionRelease as typeof next.decisions.decisionRelease;
  next.decisions.trackingEnabled = args.stage === "t60";
  next.decisions.forecast.providerGameId = args.providerGameId;
  next.decisions.forecast.gameStartsAt = args.gameStartsAt;
  next.decisions.evaluatedBets = next.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    providerGameId: args.providerGameId,
    gameStartsAt: args.gameStartsAt,
    decisionRelease: args.decisionRelease,
    stage: args.stage === "t60" ? "t60_locked" : "unlocked",
    evaluatedAt: args.capturedAt,
    lockedAt: args.stage === "t60" ? args.capturedAt : null,
    evaluatedQuote: { ...decision.evaluatedQuote, providerGameId: args.providerGameId, observedAt: args.capturedAt },
  })) as unknown as typeof next.decisions.evaluatedBets;
  if (next.independentForecast) {
    next.independentForecast.providerGameId = args.providerGameId;
    next.independentForecast.gameStartsAt = args.gameStartsAt;
  }
  if (next.authoritativeForecast) next.authoritativeForecast.release = args.forecastRelease;
  if (args.decisionRelease !== CFB_V1_DECISION_RELEASE) {
    next.decisions.modelRelease = "cfb_v1_professional_score_model_2026_11_05_r28_professional_pressure_reaction" as typeof next.decisions.modelRelease;
    if (next.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE) next.authoritativeForecast.release = "cfb_market_sharp_aware_production_2026_11_06_r44_moneyline_wager_price_boundaries";
    for (const decision of next.decisions.evaluatedBets) {
      decision.modelRelease = next.decisions.modelRelease;
      decision.distributionRelease = "cfb_v1_professional_joint_distribution_2026_11_05_r26_professional_pressure_reaction" as typeof decision.distributionRelease;
      decision.probabilityRelease = "cfb_v1_professional_joint_probability_2026_11_05_r30_professional_pressure_reaction" as typeof decision.probabilityRelease;
      if (decision.gradeAdjustment && decision.gradeAdjustment.release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE) decision.gradeAdjustment.release = next.authoritativeForecast!.release;
    }
    const policy = args.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE || args.decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_RESISTANCE_PREVIOUS_GRADE_POLICY_RELEASE : CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE;
    next.decisions.policyRelease = policy as typeof next.decisions.policyRelease;
    next.decisions.evaluatedBets = next.decisions.evaluatedBets.map(decision => ({
      ...decision,
      policyRelease: policy as typeof decision.policyRelease,
      calibrationRelease: (args.decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE ? CFB_V1_RESISTANCE_PREVIOUS_CALIBRATION_RELEASE
        : args.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE
        ? CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE
        : args.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE
          ? CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE
        : args.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE
          ? CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE
          : CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE) as typeof decision.calibrationRelease,
    }));
  }
  return next;
}

// Pin the immediately preceding production release, rather than rebuilding its
// locks with current policy/calibration identifiers after the version bump.
const owlsGradePreviousRows = sameSchemaPreviousRows.map(row => {
  const old = releaseTransitionPayload({
    providerGameId: row.providerGameId, gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt, stage: row.stage === "t60" ? "t60" : "unlocked",
    schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    decisionRelease: CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
    forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  });
  old.decisions.evaluatedBets = old.decisions.evaluatedBets.map(decision => ({
    ...decision, schemaRelease: "cfb_v1_exact_price_decision_tuple_2026_10_27_r41_near_tie_pmf_winner_coherence" as typeof decision.schemaRelease,
  }));
  return { ...row, id: `r54-${row.providerGameId}`, payload: old, payloadSha256: hashCfbForwardEvidencePayload(old) };
});
const oldLock = owlsGradePreviousRows.find(row => row.stage === "t60")!;
const oldLockBytes = JSON.stringify(oldLock);
const owlsGradeTransition = selectLatestCfbMemberEvidenceRows([
  ...owlsGradePreviousRows,
  { ...evidence, id: "r55-same-schema-unlocked", providerGameId: "same-schema-unlocked", stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt, gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload), payload: sameSchemaCurrentPayload },
], "2026-10-24T17:05:00Z");
assert.deepEqual(owlsGradeTransition.find(row => row.providerGameId === oldLock.providerGameId), oldLock, "r55 reader retains exact r54 lock precedence");
assert.equal(JSON.stringify(oldLock), oldLockBytes, "release transition cannot mutate a stored r54 record");
assert.deepEqual(cfbLockPlanningEvidence([oldLock]), [oldLock], "writer lock planning keeps the exact r54 lock and prevents a replacement capture");
assert.equal(owlsGradeTransition.find(row => row.providerGameId === "same-schema-unlocked")?.id, "r55-same-schema-unlocked");
assert.equal(cfbForwardReleaseRefreshNeed([oldLock], new Date(Date.parse(oldLock.gameStartAt) + 60_000).toISOString()), null, "release refresh must not schedule a completed old locked row for rewriting");

const normalizedPreviousRows = sameSchemaPreviousRows.map(row => {
  const previous = releaseTransitionPayload({ providerGameId: row.providerGameId, gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt, stage: row.stage === "t60" ? "t60" : "unlocked",
    schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    decisionRelease: CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE, forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE });
  previous.decisions.evaluatedBets = previous.decisions.evaluatedBets.map(decision => ({ ...decision,
    schemaRelease: "cfb_v1_exact_price_decision_tuple_2026_10_29_r42_owls_grade_price_ingestion" as typeof decision.schemaRelease }));
  return { ...row, id: `r55-${row.providerGameId}`, payload: previous, payloadSha256: hashCfbForwardEvidencePayload(previous) };
});
const normalizedOldLock = normalizedPreviousRows.find(row => row.stage === "t60")!;
const normalizedOldBytes = JSON.stringify(normalizedOldLock);
const normalizedTransition = selectLatestCfbMemberEvidenceRows([...normalizedPreviousRows,
  { ...evidence, id: "r56-same-schema-unlocked", providerGameId: "same-schema-unlocked", stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt, gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload), payload: sameSchemaCurrentPayload },
], "2026-10-24T17:05:00Z");
assert.deepEqual(normalizedTransition.find(row => row.providerGameId === normalizedOldLock.providerGameId), normalizedOldLock);
assert.deepEqual(cfbLockPlanningEvidence([normalizedOldLock]), [normalizedOldLock]);
assert.equal(JSON.stringify(normalizedOldLock), normalizedOldBytes);
assert.equal(normalizedTransition.find(row => row.providerGameId === "same-schema-unlocked")?.id, "r56-same-schema-unlocked");

const priceContextPreviousRows = sameSchemaPreviousRows.map((row) => {
  const previous = releaseTransitionPayload({
    providerGameId: row.providerGameId,
    gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt,
    stage: row.stage === "t60" ? "t60" : "unlocked",
    schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    decisionRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE,
    forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  });
  previous.decisions.evaluatedBets = previous.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    schemaRelease: "cfb_v1_exact_price_decision_tuple_2026_10_29_r43_normalized_pmf_coherence" as typeof decision.schemaRelease,
  }));
  return { ...row, id: `r56-${row.providerGameId}`, payload: previous, payloadSha256: hashCfbForwardEvidencePayload(previous) };
});
const priceContextOldLock = priceContextPreviousRows.find((row) => row.stage === "t60")!;
const priceContextOldLockBytes = JSON.stringify(priceContextOldLock);
const priceContextTransition = selectLatestCfbMemberEvidenceRows([
  ...priceContextPreviousRows,
  {
    ...evidence,
    id: "r57-same-schema-unlocked",
    providerGameId: "same-schema-unlocked",
    stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt,
    gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload),
    payload: sameSchemaCurrentPayload,
  },
], "2026-10-24T17:05:00Z");
assert.deepEqual(priceContextTransition.find((row) => row.providerGameId === priceContextOldLock.providerGameId), priceContextOldLock,
  "r57 reader retains exact r56 locked payload precedence");
assert.equal(JSON.stringify(priceContextOldLock), priceContextOldLockBytes, "r57 rollout cannot mutate a stored r56 locked payload");
assert.deepEqual(cfbLockPlanningEvidence([priceContextOldLock]), [priceContextOldLock], "writer lock planning preserves the exact r56 lock");
assert.equal(priceContextTransition.find((row) => row.providerGameId === "same-schema-unlocked")?.id, "r57-same-schema-unlocked");
assert.equal(cfbForwardReleaseRefreshNeed([priceContextOldLock], new Date(Date.parse(priceContextOldLock.gameStartAt) + 60_000).toISOString()), null,
  "release refresh must not schedule a completed r56 locked row for rewriting");

const marketEvidencePreviousRows = sameSchemaPreviousRows.map((row) => {
  const previous = releaseTransitionPayload({
    providerGameId: row.providerGameId,
    gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt,
    stage: row.stage === "t60" ? "t60" : "unlocked",
    schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    decisionRelease: CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE,
    forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  });
  previous.decisions.evaluatedBets = previous.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    schemaRelease: "cfb_v1_exact_price_decision_tuple_2026_10_30_r44_paired_price_context" as typeof decision.schemaRelease,
  }));
  return { ...row, id: `r57-${row.providerGameId}`, payload: previous, payloadSha256: hashCfbForwardEvidencePayload(previous) };
});
const marketEvidenceOldLock = marketEvidencePreviousRows.find((row) => row.stage === "t60")!;
const marketEvidenceOldBytes = JSON.stringify(marketEvidenceOldLock);
const marketEvidenceTransition = selectLatestCfbMemberEvidenceRows([
  ...marketEvidencePreviousRows,
  {
    ...evidence,
    id: "r58-same-schema-unlocked",
    providerGameId: "same-schema-unlocked",
    stage: "unlocked",
    capturedAt: sameSchemaCurrentPayload.capturedAt,
    gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload),
    payload: sameSchemaCurrentPayload,
  },
], "2026-10-24T17:05:00Z");
assert.deepEqual(marketEvidenceTransition.find((row) => row.providerGameId === marketEvidenceOldLock.providerGameId), marketEvidenceOldLock,
  "r58 reader must preserve the exact r57 lock despite a new reader semantic");
assert.equal(JSON.stringify(marketEvidenceOldLock), marketEvidenceOldBytes,
  "r58 release transition cannot rewrite an existing r57 lock");
assert.deepEqual(cfbLockPlanningEvidence([marketEvidenceOldLock]), [marketEvidenceOldLock],
  "r58 writer must not plan a replacement for an r57 T-60 lock");
assert.equal(marketEvidenceTransition.find((row) => row.providerGameId === "same-schema-unlocked")?.id,
  "r58-same-schema-unlocked");

const resistancePreviousRows = sameSchemaPreviousRows.map(row => {
  const previous = releaseTransitionPayload({ providerGameId: row.providerGameId, gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt, stage: row.stage === "t60" ? "t60" : "unlocked",
    schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    decisionRelease: CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE, forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE });
  return { ...row, id: `r58-${row.providerGameId}`, payload: previous, payloadSha256: hashCfbForwardEvidencePayload(previous) };
});
const resistancePreviousLock = resistancePreviousRows.find(row => row.stage === "t60")!;
const resistancePreviousBytes = JSON.stringify(resistancePreviousLock);
const resistanceTransition = selectLatestCfbMemberEvidenceRows([...resistancePreviousRows, {
  ...evidence, id: "resistance-current-unlocked", providerGameId: "same-schema-unlocked", stage: "unlocked",
  capturedAt: sameSchemaCurrentPayload.capturedAt, gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
  payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload), payload: sameSchemaCurrentPayload,
}], "2026-10-24T17:05:00Z");
assert.deepEqual(resistanceTransition.find(row => row.providerGameId === resistancePreviousLock.providerGameId), resistancePreviousLock,
  "reader preserves the prior locked probabilities, prices, evidence and grades before resistance semantics change");
assert.equal(JSON.stringify(resistancePreviousLock), resistancePreviousBytes);
assert.deepEqual(cfbLockPlanningEvidence([resistancePreviousLock]), [resistancePreviousLock], "writer retains the existing lock and cannot replace it");

// Production rollout: the intermediate r55 wave failed one unlocked game but
// created a valid lock. That exact lock must bridge to current r56 without
// forcing every healthy game back onto the old complete availability board.
const completeBeforeIntermediate = owlsGradePreviousRows.map(row => {
  const previous = releaseTransitionPayload({ providerGameId: row.providerGameId, gameStartsAt: row.gameStartAt,
    capturedAt: row.capturedAt, stage: "unlocked", schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE, decisionRelease: CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
    forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE });
  return { ...row, stage: "unlocked" as const, payload: previous, payloadSha256: hashCfbForwardEvidencePayload(previous) };
});
const currentOnlyUnlocked = { ...evidence, id: "current-after-partial-r55", providerGameId: "same-schema-unlocked", stage: "unlocked" as const,
  capturedAt: sameSchemaCurrentPayload.capturedAt, gameStartAt: sameSchemaCurrentPayload.game.scheduledStart,
  payloadSha256: hashCfbForwardEvidencePayload(sameSchemaCurrentPayload), payload: sameSchemaCurrentPayload };
const bridged = selectLatestCfbMemberEvidenceRows([...completeBeforeIntermediate, normalizedOldLock, currentOnlyUnlocked], "2026-10-24T17:05:00Z");
assert.equal(bridged.length, 2);
assert.deepEqual(bridged.find(row => row.providerGameId === normalizedOldLock.providerGameId), normalizedOldLock,
  "an incomplete intermediate release's exact immutable lock must bridge the new current wave");
assert.equal(bridged.find(row => row.providerGameId === "same-schema-unlocked")?.id, currentOnlyUnlocked.id);
assert.deepEqual(cfbLockPlanningEvidence([normalizedOldLock]), [normalizedOldLock]);
assert.equal(JSON.stringify(normalizedOldLock), normalizedOldBytes);
const stillIncomplete = selectLatestCfbMemberEvidenceRows([...completeBeforeIntermediate, normalizedOldLock], "2026-10-24T17:05:00Z");
assert.equal(stillIncomplete.find(row => row.providerGameId === "same-schema-unlocked")?.payload.decisions.decisionRelease,
  CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE, "missing unlocked current evidence remains a labeled previous-release availability fallback");

const transitionLockedGameId = "release-transition-locked";
const transitionUnlockedGameId = "release-transition-unlocked";
const transitionGameStart = "2026-10-10T19:00:00.000Z";
const priorLockedPayload = releaseTransitionPayload({
  providerGameId: transitionLockedGameId,
  gameStartsAt: transitionGameStart,
  capturedAt: "2026-10-10T18:10:00.000Z",
  stage: "t60",
  schemaRelease: CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  decisionRelease: CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  forecastRelease: CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
});
const priorUnlockedPayload = releaseTransitionPayload({
  providerGameId: transitionUnlockedGameId,
  gameStartsAt: transitionGameStart,
  capturedAt: "2026-10-10T16:00:00.000Z",
  stage: "unlocked",
  schemaRelease: CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  decisionRelease: CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  forecastRelease: CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
});
const currentUnlockedPayload = releaseTransitionPayload({
  providerGameId: transitionUnlockedGameId,
  gameStartsAt: transitionGameStart,
  capturedAt: "2026-10-10T17:00:00.000Z",
  stage: "unlocked",
  schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_MEMBER_RELEASE,
  decisionRelease: CFB_V1_DECISION_RELEASE,
  forecastRelease: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
});
const lockPreservingReleaseSelection = selectLatestCfbMemberEvidenceRows([
  {
    ...evidence,
    id: "release-transition-prior-lock",
    providerGameId: transitionLockedGameId,
    stage: "t60",
    capturedAt: priorLockedPayload.capturedAt,
    gameStartAt: transitionGameStart,
    payloadSha256: hashCfbForwardEvidencePayload(priorLockedPayload),
    payload: priorLockedPayload,
  },
  {
    ...evidence,
    id: "release-transition-prior-unlocked",
    providerGameId: transitionUnlockedGameId,
    stage: "unlocked",
    capturedAt: priorUnlockedPayload.capturedAt,
    gameStartAt: transitionGameStart,
    payloadSha256: hashCfbForwardEvidencePayload(priorUnlockedPayload),
    payload: priorUnlockedPayload,
  },
  {
    ...evidence,
    id: "release-transition-current-unlocked",
    providerGameId: transitionUnlockedGameId,
    stage: "unlocked",
    capturedAt: currentUnlockedPayload.capturedAt,
    gameStartAt: transitionGameStart,
    payloadSha256: hashCfbForwardEvidencePayload(currentUnlockedPayload),
    payload: currentUnlockedPayload,
  },
], "2026-10-10T17:05:00.000Z");
assert.equal(lockPreservingReleaseSelection.length, 2);
assert.equal(
  lockPreservingReleaseSelection.find((row) => row.providerGameId === transitionLockedGameId)?.id,
  "release-transition-prior-lock",
  "a completed prior-release lock must remain immutable while unlocked games advance to the odds-gap release",
);
assert.equal(
  lockPreservingReleaseSelection.find((row) => row.providerGameId === transitionUnlockedGameId)?.id,
  "release-transition-current-unlocked",
  "the odds-gap release must take over current unlocked games without waiting for settled locks to be rewritten",
);

const releaseWaveCompatibilityPayloads = [transitionLockedGameId, transitionUnlockedGameId].map((providerGameId, index) => releaseTransitionPayload({
  providerGameId,
  gameStartsAt: transitionGameStart,
  capturedAt: new Date(Date.parse("2026-10-10T16:00:00.000Z") + index * 1_000).toISOString(),
  stage: "unlocked",
  schemaRelease: CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
  decisionRelease: CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  forecastRelease: CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
}));
const releaseWaveCompatibilitySelection = selectLatestCfbMemberEvidenceRows(releaseWaveCompatibilityPayloads.map((releasePayload, index) => ({
  ...evidence,
  id: `release-wave-compatibility-${index}`,
  providerGameId: releasePayload.game.providerGameId,
  stage: "unlocked" as const,
  capturedAt: releasePayload.capturedAt,
  gameStartAt: transitionGameStart,
  payloadSha256: hashCfbForwardEvidencePayload(releasePayload),
  payload: releasePayload,
})), "2026-10-10T17:05:00.000Z");
assert.deepEqual(
  releaseWaveCompatibilitySelection.map((row) => row.id).sort(),
  ["release-wave-compatibility-0", "release-wave-compatibility-1"],
  "the immediately preceding complete wave must remain readable with its actual r41 decision tuple",
);
const trustedSharpEventId = "ncaaf_northcarolinatarheels_tcuhornedfrogs_2026-08-29_b2";
const trustedSharpPayload = structuredClone(payload);
trustedSharpPayload.market.currentBooks = [{
  ...trustedSharpPayload.market.currentBooks[0]!,
  provider: "sharpapi",
  providerEventId: trustedSharpEventId,
}];
const trustedSharpRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "trusted-sharp-event-row",
  payloadSha256: hashCfbForwardEvidencePayload(trustedSharpPayload),
  payload: trustedSharpPayload,
};
assert.deepEqual(trustedCfbSharpEventIdsByGame([trustedSharpRow]), { [game.providerGameId]: trustedSharpEventId });
const conflictingTrustedSharpPayload = structuredClone(trustedSharpPayload);
conflictingTrustedSharpPayload.market.currentBooks[0]!.providerEventId = `${trustedSharpEventId}-conflict`;
assert.deepEqual(trustedCfbSharpEventIdsByGame([trustedSharpRow, {
  ...trustedSharpRow,
  id: "conflicting-trusted-sharp-event-row",
  payloadSha256: hashCfbForwardEvidencePayload(conflictingTrustedSharpPayload),
  payload: conflictingTrustedSharpPayload,
}]), {}, "conflicting immutable provider IDs must disable prior-event disambiguation");
const member = buildCfbMemberFixture([evidence]);
const compactMemberSnapshot = buildCfbForwardMemberSnapshot({
  fixture: member,
  season: 2026,
  publishedAt: lockedAt,
});
assert.equal(compactMemberSnapshot.snapshotRelease, CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE);
assert.equal(compactMemberSnapshot.fixture, member, "the fast snapshot preserves the authoritative fixture byte-for-byte");
assert.equal(compactMemberSnapshot.sourceChecksum, member.provenance.sourceChecksum);
const providerAfterRunStart = new Date(Date.parse(lockedAt) + 45_000).toISOString();
const monotonicSnapshot = buildCfbForwardMemberSnapshot({
  fixture: { ...member, capturedAt: providerAfterRunStart },
  season: 2026,
  publishedAt: lockedAt,
});
assert.equal(
  monotonicSnapshot.publishedAt,
  providerAfterRunStart,
  "snapshot publication time cannot precede the newest provider observation included in that snapshot",
);
const compactMemberEnvelope = encodeCfbForwardMemberSnapshotPayload(compactMemberSnapshot);
assert.equal(compactMemberEnvelope.encoding, "gzip-base64");
assert.ok(
  Buffer.byteLength(JSON.stringify(compactMemberEnvelope)) < Buffer.byteLength(JSON.stringify(compactMemberSnapshot)),
  "the stored transport must be smaller than the complete member snapshot",
);
assert.deepEqual(
  decodeCfbForwardMemberSnapshotPayload(compactMemberEnvelope),
  compactMemberSnapshot,
  "gzip transport preserves every member prediction and evidence value",
);
assert.equal(
  decodeCfbForwardMemberSnapshotPayload({ ...compactMemberEnvelope, checksum: "0".repeat(64) }),
  null,
  "transport checksum corruption fails closed",
);
assert.equal(
  decodeCfbForwardMemberSnapshotPayload({ ...compactMemberEnvelope, compressedBytes: compactMemberEnvelope.compressedBytes + 1 }),
  null,
  "transport byte-length corruption fails closed",
);
// The immediately previous public snapshot remains readable without rerunning
// the causal reader on its stored locked picks or evidence.
const causalPreviousSnapshot = {
  ...structuredClone(compactMemberSnapshot),
  snapshotRelease: "cfb_forward_member_snapshot_2026_11_04_r61_moneyline_resistance_guard",
  evidenceRelease: "cfb_forward_evidence_snapshot_2026_10_15_r47_full_product_coordinator_compatibility",
  memberRelease: "cfb_v1_member_release_2026_10_15_r64_full_product_coordinator_compatibility",
  fixtureRelease: "cfb_v1_member_fixture_2026_11_04_r102_recommendation_edge_units",
  fixture: { ...structuredClone(member), fixtureRelease: "cfb_v1_member_fixture_2026_11_04_r102_recommendation_edge_units" },
};
const causalPreviousJson = JSON.stringify(causalPreviousSnapshot);
const causalPreviousCompressed = gzipSync(Buffer.from(causalPreviousJson));
const causalPreviousEnvelope = {
  ...compactMemberEnvelope,
  envelopeRelease: causalPreviousSnapshot.snapshotRelease,
  snapshotRelease: causalPreviousSnapshot.snapshotRelease,
  checksum: createHash("sha256").update(causalPreviousJson).digest("hex"),
  uncompressedBytes: Buffer.byteLength(causalPreviousJson),
  compressedBytes: causalPreviousCompressed.byteLength,
  payload: causalPreviousCompressed.toString("base64"),
};
let causalSnapshotQueries = 0;
const causalSnapshotClient = { from() {
  const current = ++causalSnapshotQueries === 1;
  const query = { select() { return query; }, eq() { return query; }, like() { return query; }, order() { return query; },
    maybeSingle() { return Promise.resolve({ data: null, error: null }); },
    limit() { return Promise.resolve({ data: current ? [] : [{ payload: causalPreviousEnvelope }], error: null }); } };
  return query;
} } as unknown as SupabaseClient;
const causalSnapshotRead = await readCfbForwardMemberSnapshot({ client: causalSnapshotClient, season: 2026, now: lockedAt });
assert.deepEqual(causalSnapshotRead?.fixture, causalPreviousSnapshot.fixture,
  "immediate prior locked snapshot retains exact reader precedence under the causal release");

// The earlier resistance snapshot also remains exact.
const resistancePreviousSnapshot = {
  ...structuredClone(compactMemberSnapshot),
  snapshotRelease: "cfb_forward_member_snapshot_2026_10_31_r60_market_evidence_integrity",
  evidenceRelease: "cfb_forward_evidence_snapshot_2026_10_15_r47_full_product_coordinator_compatibility",
  memberRelease: "cfb_v1_member_release_2026_10_15_r64_full_product_coordinator_compatibility",
  fixtureRelease: "cfb_v1_member_fixture_2026_10_31_r100_market_evidence_integrity",
  fixture: { ...structuredClone(member), fixtureRelease: "cfb_v1_member_fixture_2026_10_31_r100_market_evidence_integrity" },
};
const resistanceSnapshotJson = JSON.stringify(resistancePreviousSnapshot);
const resistanceSnapshotCompressed = gzipSync(Buffer.from(resistanceSnapshotJson));
const resistancePreviousEnvelope = {
  ...compactMemberEnvelope,
  envelopeRelease: resistancePreviousSnapshot.snapshotRelease,
  snapshotRelease: resistancePreviousSnapshot.snapshotRelease,
  checksum: createHash("sha256").update(resistanceSnapshotJson).digest("hex"),
  uncompressedBytes: Buffer.byteLength(resistanceSnapshotJson),
  compressedBytes: resistanceSnapshotCompressed.byteLength,
  payload: resistanceSnapshotCompressed.toString("base64"),
};
let resistanceSnapshotQueries = 0;
const resistanceSnapshotClient = { from() {
  const current = ++resistanceSnapshotQueries === 1;
  const query = { select() { return query; }, eq() { return query; }, like() { return query; }, order() { return query; },
    maybeSingle() { return Promise.resolve({ data: null, error: null }); },
    limit() { return Promise.resolve({ data: current ? [] : [{ payload: resistancePreviousEnvelope }], error: null }); } };
  return query;
} } as unknown as SupabaseClient;
const resistanceSnapshotRead = await readCfbForwardMemberSnapshot({ client: resistanceSnapshotClient, season: 2026, now: lockedAt });
assert.deepEqual(resistanceSnapshotRead?.fixture, resistancePreviousSnapshot.fixture,
  "prior snapshot reader preserves the exact legacy locked payload before new grade semantics");
assert.equal(JSON.stringify(resistancePreviousSnapshot), resistanceSnapshotJson, "snapshot read does not mutate the legacy record");
const previousFixture = structuredClone(member) as unknown as Record<string, unknown>;
previousFixture.fixtureRelease = CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE;
const previousSnapshot = {
  ...structuredClone(compactMemberSnapshot),
  snapshotRelease: CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
  evidenceRelease: CFB_PREVIOUS_EVIDENCE_RELEASE,
  memberRelease: CFB_PREVIOUS_MEMBER_RELEASE,
  fixtureRelease: CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE,
  fixture: previousFixture,
};
const previousJson = JSON.stringify(previousSnapshot);
const previousCompressed = gzipSync(Buffer.from(previousJson), { level: 9 });
const previousEnvelope = {
  kind: "cfb_forward_member_snapshot_v1",
  envelopeRelease: CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
  encoding: "gzip-base64",
  checksum: createHash("sha256").update(previousJson).digest("hex"),
  snapshotRelease: CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
  season: 2026,
  publishedAt: lockedAt,
  uncompressedBytes: Buffer.byteLength(previousJson),
  compressedBytes: previousCompressed.byteLength,
  payload: previousCompressed.toString("base64"),
};
let memberSnapshotRead = 0;
const transitionFallbackClient = {
  from() {
    memberSnapshotRead += 1;
    if (memberSnapshotRead === 1) {
      const currentQuery = {
        select() { return currentQuery; },
        eq() { return currentQuery; },
        maybeSingle() { return Promise.resolve({ data: null, error: null }); },
      };
      return currentQuery;
    }
    const fallbackQuery = {
      select() { return fallbackQuery; },
      eq() { return fallbackQuery; },
      like() { return fallbackQuery; },
      order() { return fallbackQuery; },
      limit() { return Promise.resolve({ data: [{ payload: previousEnvelope }], error: null }); },
    };
    return fallbackQuery;
  },
} as unknown as SupabaseClient;
const transitionFallback = await readCfbForwardMemberSnapshot({
  client: transitionFallbackClient,
  season: 2026,
  now: lockedAt,
});
assert.ok(transitionFallback, "a release transition must retain the immediately previous verified CFB board");
assert.equal(transitionFallback.fixtureRelease, CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE);
assert.equal(transitionFallback.fixture.snapshot.games.length, 1);
assert.equal(memberSnapshotRead, 2, "the previous release is queried only after the current release is missing");
assert.equal(member.snapshot.games.length, 1);
assert.equal(member.fixtureRelease, CFB_MEMBER_FIXTURE_RELEASE);
assert.equal(member.snapshot.games[0]!.lockState, "locked", "only a fully valid immutable T-60 tuple is labeled locked");
assert.equal(member.snapshot.games[0]!.lockedAt, lockedAt);
const precedingCollectorLock: CfbForwardStoredEvidence = {
  ...evidence,
  payload: { ...evidence.payload, collectorRelease: "cfb_forward_evidence_collector_2026_10_29_r66_owls_grade_price_ingestion" as unknown as typeof CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE },
};
precedingCollectorLock.payloadSha256 = hashCfbForwardEvidencePayload(precedingCollectorLock.payload);
const precedingCollectorBefore = JSON.stringify(precedingCollectorLock);
const precedingCollectorMember = buildCfbMemberFixture([precedingCollectorLock]);
assert.deepEqual(precedingCollectorMember.snapshot.games[0]!.markets, member.snapshot.games[0]!.markets,
  "an R66 locked payload keeps every original market value under the R67 collector");
assert.deepEqual(precedingCollectorMember.snapshot.games[0]!.projected, member.snapshot.games[0]!.projected);
assert.equal(cfbForwardReleaseRefreshNeed([precedingCollectorLock],
  new Date(Date.parse(precedingCollectorLock.gameStartAt) + 60_000).toISOString()), null,
"new collector freshness cannot schedule an old completed lock for replacement");
assert.equal(JSON.stringify(precedingCollectorLock), precedingCollectorBefore, "writer/reader migration never mutates the old locked receipt");
assert.ok(Object.values(member.snapshot.games[0]!.markets).every(market =>
  !market.recommendationDecision?.reasonCodes.includes(CURRENT_SPLIT_EVIDENCE_READER_RELEASE)),
"existing immutable T-60 cards keep legacy split interpretation without the open-card presentation stamp");
const previousExactPricePayload: CfbForwardEvidencePayload = {
  ...evidence.payload,
  schemaRelease: CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as unknown as typeof evidence.payload.schemaRelease,
  memberRelease: CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE as unknown as typeof evidence.payload.memberRelease,
  decisions: {
    ...evidence.payload.decisions,
    decisionRelease: CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE as unknown as typeof evidence.payload.decisions.decisionRelease,
    policyRelease: CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_GRADE_POLICY_RELEASE as unknown as typeof evidence.payload.decisions.policyRelease,
    evaluatedBets: evidence.payload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE as unknown as typeof decision.decisionRelease,
      policyRelease: CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_GRADE_POLICY_RELEASE as unknown as typeof decision.policyRelease,
      ...(decision.gradeAdjustment ? {
        gradeAdjustment: {
          ...decision.gradeAdjustment,
          release: CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof decision.gradeAdjustment.release,
        },
      } : {}),
    })),
  },
  authoritativeForecast: evidence.payload.authoritativeForecast ? {
    ...evidence.payload.authoritativeForecast,
    release: CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof evidence.payload.authoritativeForecast.release,
  } : undefined,
};
const previousExactPriceFixture = buildCfbMemberFixture([{
  ...evidence,
  id: "previous-exact-price-actionability",
  payloadSha256: hashCfbForwardEvidencePayload(previousExactPricePayload),
  payload: previousExactPricePayload,
}]);
assert.equal(previousExactPriceFixture.snapshot.games.length, 1, "the immediately preceding exact-price release must remain readable during rollout");
assert.equal(previousExactPriceFixture.snapshot.games[0]!.lockState, "locked", "the preceding locked payload must retain exact reader precedence");
const previousFinalWinnerPayload: CfbForwardEvidencePayload = {
  ...structuredClone(previousExactPricePayload),
  decisions: {
    ...structuredClone(previousExactPricePayload.decisions),
    decisionRelease: CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE as unknown as typeof evidence.payload.decisions.decisionRelease,
    policyRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE as typeof evidence.payload.decisions.policyRelease,
    evaluatedBets: previousExactPricePayload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE as unknown as typeof decision.decisionRelease,
      policyRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE as typeof decision.policyRelease,
      calibrationRelease: CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE as typeof decision.calibrationRelease,
      ...(decision.gradeAdjustment ? {
        gradeAdjustment: {
          ...decision.gradeAdjustment,
          release: CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof decision.gradeAdjustment.release,
        },
      } : {}),
    })),
  },
  authoritativeForecast: previousExactPricePayload.authoritativeForecast ? {
    ...previousExactPricePayload.authoritativeForecast,
    release: CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof previousExactPricePayload.authoritativeForecast.release,
  } : undefined,
};
const previousFinalWinnerFixture = buildCfbMemberFixture([{
  ...evidence,
  id: "previous-final-winner",
  payloadSha256: hashCfbForwardEvidencePayload(previousFinalWinnerPayload),
  payload: previousFinalWinnerPayload,
}]);
assert.equal(previousFinalWinnerFixture.snapshot.games.length, 1, "the immediately preceding final-winner release must remain readable during rollout");
assert.equal(previousFinalWinnerFixture.snapshot.games[0]!.lockState, "locked", "the preceding final-winner locked payload must retain exact reader precedence");
assert.equal(
  previousFinalWinnerFixture.snapshot.games[0]!.footballProjection!.homeWinProbability,
  previousFinalWinnerPayload.decisions.forecast.homeWinProbability,
  "the reader must render the exact stored locked win probability without reconstruction",
);
const previousCoordinatorIntegrationPayload: CfbForwardEvidencePayload = {
  ...structuredClone(previousFinalWinnerPayload),
  schemaRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as unknown as typeof evidence.payload.schemaRelease,
  memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE as unknown as typeof evidence.payload.memberRelease,
  decisions: {
    ...structuredClone(previousFinalWinnerPayload.decisions),
    decisionRelease: CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE as unknown as typeof evidence.payload.decisions.decisionRelease,
    evaluatedBets: previousFinalWinnerPayload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE as unknown as typeof decision.decisionRelease,
      ...(decision.gradeAdjustment ? {
        gradeAdjustment: {
          ...decision.gradeAdjustment,
          release: CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof decision.gradeAdjustment.release,
        },
      } : {}),
    })),
  },
  authoritativeForecast: previousFinalWinnerPayload.authoritativeForecast ? {
    ...previousFinalWinnerPayload.authoritativeForecast,
    release: CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE as unknown as typeof previousFinalWinnerPayload.authoritativeForecast.release,
  } : undefined,
};
const previousCoordinatorIntegrationFixture = buildCfbMemberFixture([{
  ...evidence,
  id: "previous-coordinator-integration",
  payloadSha256: hashCfbForwardEvidencePayload(previousCoordinatorIntegrationPayload),
  payload: previousCoordinatorIntegrationPayload,
}]);
assert.equal(previousCoordinatorIntegrationFixture.snapshot.games.length, 1, "the active r51 coordinator release must remain readable during the compatibility rollout");
assert.equal(previousCoordinatorIntegrationFixture.snapshot.games[0]!.lockState, "locked", "the r51 coordinator locked payload must retain exact reader precedence");
assert.equal(
  previousCoordinatorIntegrationFixture.snapshot.games[0]!.footballProjection!.homeWinProbability,
  previousCoordinatorIntegrationPayload.decisions.forecast.homeWinProbability,
  "the compatibility release must never reconstruct or reinterpret the stored r51 locked probability",
);
assert.deepEqual(
  retainCfbMemberLockedGamesForBoardDate({
    selected: [],
    evidence: [evidence],
    now: "2026-08-30T06:59:59.000Z",
  }).map((row) => row.id),
  [evidence.id],
  "a valid locked game must remain on the member board through 02:59:59 ET after its game date",
);
assert.deepEqual(
  retainCfbMemberLockedGamesForBoardDate({
    selected: [],
    evidence: [evidence],
    now: "2026-08-30T07:00:00.000Z",
  }),
  [],
  "the prior-date locked game may leave the member board at the shared 03:00 ET rollover",
);

const latePayload = structuredClone(payload);
latePayload.capturedAt = "2026-08-29T15:52:00.000Z";
latePayload.t60LagMinutes = 52;
latePayload.coverage.healthHolds = ["t60_capture_late"];
const lateRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "late-t60-row",
  capturedAt: latePayload.capturedAt,
  payload: latePayload,
  payloadSha256: hashCfbForwardEvidencePayload(latePayload),
};
const lateFixture = buildCfbMemberFixtureAtTime([lateRow], "2026-08-29T16:05:00.000Z");
assert.equal(lateFixture.snapshot.games[0]!.lockState, "missed", "a late or unhealthy T-60 attempt must never be represented as locked");
assert.equal(lateFixture.snapshot.games[0]!.lockedAt, null);

const latePublishedRecoveryPayload = structuredClone(latePayload);
latePublishedRecoveryPayload.decisions = {
  ...latePublishedRecoveryPayload.decisions,
  evaluatedBets: [],
  heldMarkets: (["moneyline", "spread", "total"] as const).map((market) => ({
    market,
    reason: "T-60 capture arrived outside the official tolerance.",
  })),
  trackingEnabled: false,
};
const latePublishedRecoveryRow: CfbForwardStoredEvidence = {
  ...lateRow,
  id: "late-published-recovery-row",
  payload: latePublishedRecoveryPayload,
  payloadSha256: hashCfbForwardEvidencePayload(latePublishedRecoveryPayload),
};
assert.equal(
  isCfbPublishedLateT60RecoveryPayload(latePublishedRecoveryPayload),
  true,
  "a current-release immutable pregame T-60 row held only for late capture is a truthful member recovery boundary",
);
const latePublishedRecoveryFixture = buildCfbMemberFixtureAtTime(
  [latePublishedRecoveryRow],
  "2026-08-29T16:05:00.000Z",
);
assert.equal(latePublishedRecoveryFixture.snapshot.games[0]!.lockState, "locked");
assert.equal(
  latePublishedRecoveryFixture.snapshot.games[0]!.lockedAt,
  latePublishedRecoveryPayload.capturedAt,
  "the member card must show the actual late pregame capture time rather than the scheduled T-60 cutoff",
);
const preCutoffPayload = structuredClone(payload);
preCutoffPayload.stage = "unlocked";
preCutoffPayload.capturedAt = "2026-08-29T14:55:00.000Z";
preCutoffPayload.cutoffAt = null;
preCutoffPayload.t60LagMinutes = null;
preCutoffPayload.decisions = {
  ...preCutoffPayload.decisions,
  trackingEnabled: false,
  evaluatedBets: preCutoffPayload.decisions.evaluatedBets.map((decision) => ({
    ...decision,
    stage: "unlocked",
    evaluatedAt: preCutoffPayload.capturedAt,
    lockedAt: null,
    evaluatedQuote: {
      ...decision.evaluatedQuote,
      observedAt: preCutoffPayload.capturedAt,
    },
  })),
};
const preCutoffRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "published-pre-cutoff-row",
  stage: "unlocked",
  capturedAt: preCutoffPayload.capturedAt,
  payload: preCutoffPayload,
  payloadSha256: hashCfbForwardEvidencePayload(preCutoffPayload),
};
const preCutoffOpenGame = buildCfbMemberFixtureAtTime(
  [preCutoffRow],
  "2026-08-29T14:56:00.000Z",
).snapshot.games[0]!;
const recoveredPreCutoffFixture = buildCfbMemberFixtureAtTime(
  [preCutoffRow, latePublishedRecoveryRow],
  "2026-08-29T16:05:00.000Z",
);
const recoveredPreCutoffGame = recoveredPreCutoffFixture.snapshot.games[0]!;
assert.equal(recoveredPreCutoffGame.lockState, "locked");
assert.equal(
  recoveredPreCutoffGame.lockedAt,
  "2026-08-29T15:00:00.000Z",
  "a missed writer boundary must lock the exact last published pre-cutoff card at the scheduled T-60 timestamp",
);
assert.deepEqual(
  {
    projected: recoveredPreCutoffGame.projected,
    moneyline: recoveredPreCutoffGame.markets.moneyline.verdict,
    spread: recoveredPreCutoffGame.markets.first_inning.verdict,
    total: recoveredPreCutoffGame.markets.total.verdict,
  },
  {
    projected: preCutoffOpenGame.projected,
    moneyline: preCutoffOpenGame.markets.moneyline.verdict,
    spread: preCutoffOpenGame.markets.first_inning.verdict,
    total: preCutoffOpenGame.markets.total.verdict,
  },
  "the late health-hold row must not replace the pre-cutoff projection or grades with No Play",
);
const malformedLateRecoveryPayload = structuredClone(latePublishedRecoveryPayload);
malformedLateRecoveryPayload.coverage.healthHolds.push("market_data_unavailable");
assert.equal(
  isCfbPublishedLateT60RecoveryPayload(malformedLateRecoveryPayload),
  false,
  "an additional health failure cannot be relabeled as a recovered member lock",
);

const unlockedPayload = structuredClone(payload);
unlockedPayload.stage = "unlocked";
unlockedPayload.captureTiming = "on_time";
unlockedPayload.capturedAt = "2026-08-29T14:00:00.000Z";
unlockedPayload.cutoffAt = null;
unlockedPayload.t60LagMinutes = null;
const unlockedRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "unlocked-row",
  stage: "unlocked",
  capturedAt: unlockedPayload.capturedAt,
  payload: unlockedPayload,
  payloadSha256: hashCfbForwardEvidencePayload(unlockedPayload),
};
const staleNewsRow = structuredClone(unlockedRow);
staleNewsRow.payload.availability.report = {
 eventId:game.providerGameId,awayTeam:game.away.abbreviation,homeTeam:game.home.abbreviation,
 source:"ESPN",sourceLabel:"ESPN public injury news",sourceUrl:"https://www.espn.com/college-football/",
 reportDate:unlockedPayload.capturedAt,reportUpdatedAt:unlockedPayload.capturedAt,
 teams:[{abbreviation:game.away.abbreviation,teamName:game.away.name,players:[{name:"close and who's",status:"Out",position:"S",detail:"Bubble Watch",reportedAt:unlockedPayload.capturedAt}]},
 {abbreviation:game.home.abbreviation,teamName:game.home.name,players:[]}],
};
staleNewsRow.payloadSha256=hashCfbForwardEvidencePayload(staleNewsRow.payload);
const staleNewsBefore=JSON.stringify(staleNewsRow);
const qualifiedNewsFixture=buildCfbMemberFixtureAtTime([staleNewsRow],unlockedPayload.capturedAt);
assert.equal(qualifiedNewsFixture.availability[game.providerGameId],undefined,"open member assembly rejects corrupt retained news even before its next source capture");
assert.deepEqual(qualifiedNewsFixture.snapshot.games,buildCfbMemberFixtureAtTime([unlockedRow],unlockedPayload.capturedAt).snapshot.games,"availability qualification does not change scores/picks/grades");
assert.equal(JSON.stringify(staleNewsRow),staleNewsBefore,"raw stored evidence stays unchanged");
const lockedNewsRow=structuredClone(evidence);
lockedNewsRow.payload.availability.report=structuredClone(staleNewsRow.payload.availability.report);
lockedNewsRow.payloadSha256=hashCfbForwardEvidencePayload(lockedNewsRow.payload);
assert.deepEqual(buildCfbMemberFixture([lockedNewsRow]).availability[game.providerGameId],lockedNewsRow.payload.availability.report,
 "legacy locked injury evidence takes precedence over new news qualification");
const openSplitSummary = buildCfbMemberFixtureAtTime([unlockedRow], unlockedPayload.capturedAt).snapshot.games[0]!;
assert.equal(openSplitSummary.lockState, "open");
assert.ok(Object.values(openSplitSummary.markets).every(market =>
  market.recommendationDecision?.reasonCodes.includes(CURRENT_SPLIT_EVIDENCE_READER_RELEASE)),
"only the open CFB card opts into current split interpretation");
for (const decision of unlockedRow.payload.decisions.evaluatedBets) {
  const key = decision.market === "spread" ? "first_inning" : decision.market;
  const market = openSplitSummary.markets[key];
  assert.equal(market.modelProb, decision.modelProbability);
  assert.equal(market.priceAmerican, decision.evaluatedQuote.price);
  assert.equal(market.verdict.label, decision.grade, "open split narration never changes the writer's grade");
}

assert.deepEqual(
  retainCfbMemberLockedGamesForBoardDate({
    selected: [],
    evidence: [unlockedRow],
    now: "2026-08-30T06:59:59.000Z",
  }),
  [],
  "an unlocked historical row must never be resurrected by board-date retention",
);
assert.equal(
  buildCfbMemberFixtureAtTime([unlockedRow], "2026-08-29T15:20:00.000Z").snapshot.games[0]!.lockState,
  "locking",
  "a game inside the T-60 window remains visibly pending until a valid immutable capture exists",
);
assert.equal(
  buildCfbMemberFixtureAtTime([unlockedRow], "2026-08-29T16:05:00.000Z").snapshot.games[0]!.lockState,
  "missed",
  "a game past kickoff without a valid immutable capture must surface the missed boundary",
);
assert.equal(member.snapshot.games[0]!.collegeFootballScope, "fbs_involved", "the CFB reader must classify every member game for the FBS-first board without changing writer scope");
assert.equal(member.snapshot.games[0]!.awayTeamDisplayName, game.away.name);
assert.equal(member.snapshot.games[0]!.homeTeamDisplayName, game.home.name);
const miamiIdentity = cfbTeamIdentity("MIA");
const houstonIdentity = cfbTeamIdentity("HOU");
assert.equal(miamiIdentity?.displayName, "Miami Hurricanes");
assert.equal(houstonIdentity?.displayName, "Houston Cougars");
assert.match(miamiIdentity?.logoUrl ?? "", /^https:\/\/a\.espncdn\.com\/i\/teamlogos\/ncaa\/500\//);
assert.match(houstonIdentity?.logoUrl ?? "", /^https:\/\/a\.espncdn\.com\/i\/teamlogos\/ncaa\/500\//);
assert.match(miamiIdentity?.primaryColor ?? "", /^#[0-9A-F]{6}$/);
assert.match(houstonIdentity?.primaryColor ?? "", /^#[0-9A-F]{6}$/);
assert.equal(member.snapshot.games[0]!.footballProjection?.expectedAwayPoints, authoritativeForecast.expectedAwayPoints);
assert.equal(member.snapshot.games[0]!.footballProjection?.expectedHomePoints, authoritativeForecast.expectedHomePoints);
assert.deepEqual(member.snapshot.games[0]!.projected, authoritativeForecast.representativeScore);
assert.equal(member.snapshot.games[0]!.footballOnlyProjection?.expectedAwayPoints, forecast.expectedAwayPoints, "the immutable independent PMF remains a diagnostic baseline");
assert.equal(member.snapshot.games[0]!.footballOnlyProjection?.expectedHomePoints, forecast.expectedHomePoints);
assert.equal(member.snapshot.games[0]!.recommendationDecision?.audit.canPublish, true);
for (const decision of payload.decisions.evaluatedBets) {
  const memberMarket = decision.market === "spread" ? "first_inning" : decision.market;
  assert.equal(
    member.snapshot.games[0]!.markets[memberMarket].recommendationDecision?.edgePp,
    decision.edgePercentagePoints,
    `${decision.market} recommendation evidence must preserve the writer's percentage-point unit`,
  );
  assert.equal(
    member.snapshot.games[0]!.markets[memberMarket].recommendationDecision?.edgePp,
    member.snapshot.games[0]!.markets[memberMarket].modelMarketGapPct,
    `${decision.market} recommendation and member comparison gaps must use the same unit`,
  );
}

const ualbLikeCapturedAt = "2026-09-02T10:39:48.862Z";
const ualbLikeGameStartAt = "2026-09-05T23:30:00.000Z";
const ualbLikeBooks: NcaafBookOdds[] = [
  ["betmgm", 48.5, -102, -118],
  ["betrivers", 48, -113, -110],
  ["caesars", 48.5, -105, -118],
  ["draftkings", 48.5, -108, -112],
  ["fanatics", 48, -110, -110],
  ["fanduel", 48.5, -110, -110],
].map(([sportsbook, line, overPrice, underPrice]) => ({
  providerGameId: "ualb-buf-publication-regression",
  sportsbook: String(sportsbook),
  observedAt: ualbLikeCapturedAt,
  moneyline: null,
  spread: null,
  total: { line: Number(line), overPrice: Number(overPrice), underPrice: Number(underPrice) },
}));
const publishedProductionTotal = payload.decisions.evaluatedBets.find((decision) => decision.market === "total");
assert.ok(publishedProductionTotal);
const ualbLikeDecision = {
  ...publishedProductionTotal,
  providerGameId: "ualb-buf-publication-regression",
  awayTeam: "UALB",
  homeTeam: "BUF",
  gameStartsAt: ualbLikeGameStartAt,
  side: "Under 48.5",
  grade: "No Play" as const,
  forecastProbability: 0.5020019998108759,
  modelProbability: 0.5020019998108759,
  marketFairProbability: 0.5363636363636364,
  edgePercentagePoints: -0.0343616365527605,
  expectedValue: -0.04345181836221879,
  stage: "unlocked" as const,
  evaluatedAt: ualbLikeCapturedAt,
  lockedAt: null,
  evaluatedQuote: {
    ...publishedProductionTotal.evaluatedQuote,
    sportsbook: "betmgm",
    side: "under" as const,
    line: 48.5,
    price: -118,
    observedAt: ualbLikeCapturedAt,
  },
};
const ualbLikeForecast = {
  ...payload.decisions.forecast,
  expectedAwayPoints: 14.5,
  expectedHomePoints: 34.32770674927421,
  expectedTotal: 48.82770674927421,
  representativeScore: { away: 14.5, home: 34.32770674927421 },
};
const ualbLikeSplits = structuredClone(payload.market.playbookSplits!);
ualbLikeSplits.total = {
  ...ualbLikeSplits.total,
  capturedAt: ualbLikeCapturedAt,
  booksUsed: 7,
  overMoneyPct: 53,
  underMoneyPct: 47,
  overBetsPct: 43,
  underBetsPct: 57,
};
const ualbLikePayload = {
  ...payload,
  runId: "00000000-0000-4000-8000-000000000029",
  stage: "unlocked" as const,
  capturedAt: ualbLikeCapturedAt,
  cutoffAt: null,
  t60LagMinutes: null,
  game: {
    ...payload.game,
    providerGameId: "ualb-buf-publication-regression",
    scheduledStart: ualbLikeGameStartAt,
    away: { ...payload.game.away, abbreviation: "UALB", name: "Albany Great Danes", fbs: false },
    home: { ...payload.game.home, abbreviation: "BUF", name: "Buffalo Bulls", fbs: true },
  },
  market: {
    ...payload.market,
    current: ualbLikeBooks[0]!,
    currentBooks: ualbLikeBooks,
    displayBooks: ualbLikeBooks,
    providerOpening: null,
    operationalOpening: { provenance: "first_observed" as const, capturedAt: ualbLikeCapturedAt, quote: ualbLikeBooks[0]! },
    playbookLine: { provider: "playbook" as const, capturedAt: ualbLikeCapturedAt, sourceTier: "tier1", homeMoneyline: null, awayMoneyline: null, homeSpread: null, awaySpread: null, total: 48.5 },
    playbookSplits: ualbLikeSplits,
    sharpApiSplits: null,
    sharpApiSplitsStatus: "event_not_published" as const,
    sharpApiSplitsError: null,
  },
  decisions: {
    ...payload.decisions,
    forecast: ualbLikeForecast,
    evaluatedBets: [ualbLikeDecision],
    heldMarkets: [],
    marketOutlooks: {
      moneyline: null,
      spread: null,
      total: { market: "total" as const, side: "under" as const, line: 48.5, independentProbability: ualbLikeDecision.forecastProbability, source: "authoritative_pmf_at_playbook_line" as const, contextObservedAt: ualbLikeCapturedAt },
    },
    trackingEnabled: false,
  },
  independentForecast: { ...payload.independentForecast!, expectedAwayPoints: 14.5, expectedHomePoints: 34.32770674927421, expectedTotal: 48.82770674927421, representativeScore: { away: 14.5, home: 34.32770674927421 } },
  coverage: { ...payload.coverage, comparableCurrentBookCount: 6, sharpApiSplits: false, healthHolds: [], availabilityWarnings: ["injury_feed_unavailable", "sharpapi_splits_unavailable"] },
} as unknown as CfbForwardEvidencePayload;
const ualbLikeRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "ualb-buf-publication-regression-row",
  providerGameId: ualbLikePayload.game.providerGameId,
  stage: "unlocked",
  capturedAt: ualbLikeCapturedAt,
  gameStartAt: ualbLikeGameStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(ualbLikePayload),
  payload: ualbLikePayload,
};
const ualbLikeMember = buildCfbMemberFixture([ualbLikeRow], ualbLikeCapturedAt);
const ualbLikeTotal = ualbLikeMember.snapshot.games[0]!.markets.total;
assert.equal(ualbLikeTotal.held, false, "complete UALB-like two-sided Total evidence must remain evaluated when sharp splits are unavailable");
assert.equal(ualbLikeTotal.marketPrediction?.status, "available");
assert.equal(ualbLikeTotal.marketPrediction?.label, "Under 48.5");
assert.equal(ualbLikeTotal.marketPrediction?.probability, ualbLikeDecision.forecastProbability);
assert.equal(ualbLikeTotal.marketPrediction?.line, 48.5);
assert.equal(ualbLikeTotal.pick, "Under 48.5");
assert.equal(ualbLikeTotal.currentPriceSportsbook, "betmgm");
assert.equal(ualbLikeTotal.currentPriceAmerican, -118);
assert.equal(ualbLikeTotal.pinnacleEvPct, ualbLikeDecision.expectedValue * 100);
assert.equal(ualbLikeTotal.verdict.label, "No Play");
assert.equal(ualbLikeTotal.actionabilityLabel, "No Play");
assert.equal(ualbLikeTotal.publicSplits[0]?.moneyPct, 53);
assert.equal(ualbLikeTotal.publicSplits[0]?.betsPct, 43);
assert.equal(ualbLikeTotal.sharpBookAvailability?.status, "pending");
assert.equal(ualbLikeMember.snapshot.games[0]!.footballProjection?.expectedAwayPoints, 14.5);
assert.equal(ualbLikeMember.snapshot.games[0]!.footballProjection?.expectedHomePoints, 34.32770674927421);

const publicationTransitionCapturedAt = "2026-09-02T12:00:00.000Z";
const publicationTransitionStartAt = "2026-09-06T17:00:00.000Z";
const r28UnlockedPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
r28UnlockedPayloadRecord.memberRelease = CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE;
r28UnlockedPayloadRecord.slateGameCount = 2;
r28UnlockedPayloadRecord.stage = "unlocked";
r28UnlockedPayloadRecord.capturedAt = publicationTransitionCapturedAt;
r28UnlockedPayloadRecord.cutoffAt = null;
r28UnlockedPayloadRecord.t60LagMinutes = null;
const r28UnlockedDecisions = r28UnlockedPayloadRecord.decisions as Record<string, unknown>;
r28UnlockedDecisions.decisionRelease = CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE;
r28UnlockedDecisions.policyRelease = CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE;
r28UnlockedDecisions.trackingEnabled = false;
r28UnlockedDecisions.evaluatedBets = (r28UnlockedDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
  policyRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE,
  calibrationRelease: CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE,
  stage: "unlocked",
  evaluatedAt: publicationTransitionCapturedAt,
  lockedAt: null,
}));
const r28UnlockedPayload = r28UnlockedPayloadRecord as unknown as CfbForwardEvidencePayload;
freezePreviousCurrentIds(r28UnlockedPayload);
const r29PartialPayload = {
  ...payload,
  slateGameCount: 2,
  stage: "unlocked" as const,
  capturedAt: publicationTransitionCapturedAt,
  cutoffAt: null,
  t60LagMinutes: null,
  decisions: {
    ...payload.decisions,
    trackingEnabled: false,
    evaluatedBets: payload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      stage: "unlocked" as const,
      evaluatedAt: publicationTransitionCapturedAt,
      lockedAt: null,
    })),
  },
};
const r29PartialRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r29-first-wave-current",
  providerGameId: "r29-current-game",
  stage: "unlocked",
  capturedAt: publicationTransitionCapturedAt,
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(r29PartialPayload),
  payload: r29PartialPayload,
};
const r28UnlockedRows: CfbForwardStoredEvidence[] = ["r29-current-game", "r29-missing-game"].map((providerGameId) => ({
  ...evidence,
  id: `r28-unlocked-${providerGameId}`,
  providerGameId,
  stage: "unlocked" as const,
  capturedAt: publicationTransitionCapturedAt,
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(r28UnlockedPayload),
  payload: r28UnlockedPayload,
}));
const firstR29WaveFallback = selectLatestCfbMemberEvidenceRows(
  [r29PartialRow, ...r28UnlockedRows],
  publicationTransitionCapturedAt,
);
assert.equal(firstR29WaveFallback.length, 2);
assert.equal(
  firstR29WaveFallback.every((row) => String(row.payload.memberRelease) === CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE),
  true,
  "an incomplete first r29 wave must retain the complete same-schema r28 member wave",
);

const r28LockedPayload = {
  ...payload,
  memberRelease: CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE,
  slateGameCount: 2,
  decisions: {
    ...payload.decisions,
    decisionRelease: CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
    policyRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE,
    evaluatedBets: payload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
      policyRelease: CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE,
      calibrationRelease: CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE,
    })),
  },
} as unknown as CfbForwardEvidencePayload;
freezePreviousCurrentIds(r28LockedPayload);
const r28LockedRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r28-immutable-t60",
  providerGameId: "r29-missing-game",
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(r28LockedPayload),
  payload: r28LockedPayload,
};
const r29ImmutableBoundary = selectLatestCfbMemberEvidenceRows(
  [r29PartialRow, r28UnlockedRows[0]!, r28LockedRow],
  publicationTransitionCapturedAt,
);
assert.equal(r29ImmutableBoundary.length, 2);
assert.equal(r29ImmutableBoundary.find((row) => row.providerGameId === "r29-current-game")?.payload.memberRelease, CFB_FORWARD_MEMBER_RELEASE);
assert.deepEqual(
  r29ImmutableBoundary.find((row) => row.providerGameId === "r29-missing-game"),
  r28LockedRow,
  "the r28 T-60 row must remain byte-for-byte authoritative while the first r29 wave refreshes only unlocked games",
);

const continuityPreviousUnlockedPayload = {
  ...r28UnlockedPayload,
  schemaRelease: CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  decisions: {
    ...r28UnlockedPayload.decisions,
    decisionRelease: CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
    evaluatedBets: r28UnlockedPayload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
    })),
  },
} as unknown as CfbForwardEvidencePayload;
const holisticPreviousLockedPayload = {
  ...payload,
  schemaRelease: CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
  slateGameCount: 2,
  decisions: {
    ...payload.decisions,
    decisionRelease: CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
    evaluatedBets: payload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
    })),
  },
} as unknown as CfbForwardEvidencePayload;
const currentPriceTierUnlockedPayload = {
  ...r29PartialPayload,
  schemaRelease: CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  slateGameCount: 2,
  decisions: {
    ...r29PartialPayload.decisions,
    decisionRelease: CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
    evaluatedBets: r29PartialPayload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
    })),
  },
} as unknown as CfbForwardEvidencePayload;
const continuityPreviousUnlockedRows: CfbForwardStoredEvidence[] = ["r21-current-game", "r21-missing-locked-game"].map((providerGameId) => ({
  ...evidence,
  id: `r19-unlocked-${providerGameId}`,
  providerGameId,
  stage: "unlocked" as const,
  capturedAt: publicationTransitionCapturedAt,
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(continuityPreviousUnlockedPayload),
  payload: continuityPreviousUnlockedPayload,
}));
const holisticPreviousLockedRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r20-immutable-t60",
  providerGameId: "r21-missing-locked-game",
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(holisticPreviousLockedPayload),
  payload: holisticPreviousLockedPayload,
};
const currentPriceTierUnlockedRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r21-current-unlocked-game",
  providerGameId: "r21-current-game",
  stage: "unlocked",
  capturedAt: publicationTransitionCapturedAt,
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(currentPriceTierUnlockedPayload),
  payload: currentPriceTierUnlockedPayload,
};
const r21LockVisibilityBoundary = selectLatestCfbMemberEvidenceRows(
  [...continuityPreviousUnlockedRows, holisticPreviousLockedRow, currentPriceTierUnlockedRow],
  publicationTransitionCapturedAt,
);
assert.equal(r21LockVisibilityBoundary.length, 2);
assert.equal(
  r21LockVisibilityBoundary.find((row) => row.providerGameId === "r21-current-game")?.payload.memberRelease,
  CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
);
assert.deepEqual(
  r21LockVisibilityBoundary.find((row) => row.providerGameId === "r21-missing-locked-game"),
  holisticPreviousLockedRow,
  "the r20 T-60 row must remain byte-for-byte authoritative while the r21 wave refreshes only another game",
);
const r21BoundaryFixture = buildCfbMemberFixture(
  [...continuityPreviousUnlockedRows, holisticPreviousLockedRow, currentPriceTierUnlockedRow],
  publicationTransitionCapturedAt,
);
const r21BoundaryLockedGame = r21BoundaryFixture.snapshot.games.find((gameRow) => gameRow.lockedAt === lockedAt);
assert.equal(r21BoundaryLockedGame?.lockState, "locked", "the member card must render the retained r20 T-60 lock timestamp");

const currentReliabilityUnlockedPayload = {
  ...payload,
  slateGameCount: 2,
} as CfbForwardEvidencePayload;
const pricePreviousLockedPayload = {
  ...holisticPreviousLockedPayload,
  schemaRelease: CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  decisions: {
    ...holisticPreviousLockedPayload.decisions,
    decisionRelease: CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
    evaluatedBets: holisticPreviousLockedPayload.decisions.evaluatedBets.map((decision) => ({
      ...decision,
      decisionRelease: CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
    })),
  },
} as unknown as CfbForwardEvidencePayload;
const r22CurrentRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r22-current-unlocked-game",
  providerGameId: "r21-current-game",
  stage: "unlocked",
  capturedAt: publicationTransitionCapturedAt,
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(currentReliabilityUnlockedPayload),
  payload: currentReliabilityUnlockedPayload,
};
const r21LockedRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "r21-immutable-t60",
  providerGameId: "r21-missing-locked-game",
  gameStartAt: publicationTransitionStartAt,
  payloadSha256: hashCfbForwardEvidencePayload(pricePreviousLockedPayload),
  payload: pricePreviousLockedPayload,
};
const r22ReliabilityBoundary = selectLatestCfbMemberEvidenceRows(
  [currentPriceTierUnlockedRow, r21LockedRow, r22CurrentRow],
  publicationTransitionCapturedAt,
);
assert.equal(r22ReliabilityBoundary.length, 2);
assert.equal(
  r22ReliabilityBoundary.find((row) => row.providerGameId === "r21-current-game")?.payload.memberRelease,
  CFB_FORWARD_MEMBER_RELEASE,
);
assert.deepEqual(
  r22ReliabilityBoundary.find((row) => row.providerGameId === "r21-missing-locked-game"),
  r21LockedRow,
  "the r21 T-60 row must remain byte-for-byte authoritative while the r22 reliability wave refreshes another game",
);
const sharpPayload: CfbForwardEvidencePayload = {
  ...payload,
  market: {
    ...payload.market,
    sharpApiSplitsStatus: "matched",
    sharpApiSplitsError: null,
    sharpApiSplits: [{
      release: CFB_SHARP_API_SPLITS_RELEASE,
      providerGameId: game.providerGameId,
      providerEventId: "ncaaf_northcarolinatarheels_tcuhornedfrogs_2026-08-29",
      sportsbook: "circa",
      sourceSemantics: "sharp_adjacent",
      capturedAt: lockedAt,
      moneyline: { away: { ticketsPct: 28, moneyPct: 34 }, home: { ticketsPct: 72, moneyPct: 66 } },
      spread: { awayLine: 7.5, homeLine: -7.5, away: { ticketsPct: 42, moneyPct: 46 }, home: { ticketsPct: 58, moneyPct: 54 } },
      total: { line: 47.5, over: { ticketsPct: 45, moneyPct: 41 }, under: { ticketsPct: 55, moneyPct: 59 } },
    }],
  },
  coverage: { ...payload.coverage, sharpApiSplits: true },
};
const sharpMember = buildCfbMemberFixture([{ ...evidence, id: "sharp-split-row", payloadSha256: hashCfbForwardEvidencePayload(sharpPayload), payload: sharpPayload }]);
assert.equal(sharpMember.snapshot.games[0]!.markets.total.sharpBookAvailability?.status, "complete");
assert.equal(sharpMember.snapshot.games[0]!.markets.total.recommendationDecision?.sharpBookSplits?.label, "Sharp Book Splits");
assert.equal(sharpMember.snapshot.games[0]!.markets.total.recommendationDecision?.sharpBookSplits?.rows[0]?.moneyPct, 41);
assert.equal(sharpMember.snapshot.games[0]!.markets.total.publicSplits[0]?.moneyPct, 27, "Playbook public consensus remains a separate display authority");
const firstTrackedSharpPayload = structuredClone(sharpPayload);
firstTrackedSharpPayload.capturedAt = new Date(Date.parse(lockedAt) - 60 * 60_000).toISOString();
firstTrackedSharpPayload.market.sharpApiSplits![0]!.capturedAt = firstTrackedSharpPayload.capturedAt;
firstTrackedSharpPayload.market.sharpApiSplits![0]!.total!.over.moneyPct = 35;
firstTrackedSharpPayload.market.sharpApiSplits![0]!.total!.over.ticketsPct = 49;
firstTrackedSharpPayload.market.sharpApiSplits![0]!.total!.under.moneyPct = 65;
firstTrackedSharpPayload.market.sharpApiSplits![0]!.total!.under.ticketsPct = 51;
const sharpMovementMember = buildCfbMemberFixture([
  {
    ...evidence,
    id: "sharp-split-first-tracked",
    capturedAt: firstTrackedSharpPayload.capturedAt,
    payloadSha256: hashCfbForwardEvidencePayload(firstTrackedSharpPayload),
    payload: firstTrackedSharpPayload,
  },
  { ...evidence, id: "sharp-split-current", payloadSha256: hashCfbForwardEvidencePayload(sharpPayload), payload: sharpPayload },
]);
const sharpMovementRows = sharpMovementMember.snapshot.games[0]!.markets.total.recommendationDecision?.sharpBookSplits?.rows;
assert.equal(sharpMovementRows?.[0]?.moneyDeltaPp, 6, "CFB split display shows the full money move since first tracked");
assert.equal(sharpMovementRows?.[0]?.betsDeltaPp, -4, "CFB split display shows the full ticket move since first tracked");
assert.equal(sharpMovementRows?.[0]?.comparisonObservedAt, firstTrackedSharpPayload.capturedAt);
const sharpOutagePayload = structuredClone(sharpPayload);
sharpOutagePayload.capturedAt = new Date(Date.parse(lockedAt) + 5 * 60_000).toISOString();
sharpOutagePayload.market.sharpApiSplits = [];
sharpOutagePayload.market.sharpApiSplitsStatus = "request_failed";
sharpOutagePayload.coverage.sharpApiSplits = false;
const sharpOutageMember = buildCfbMemberFixture([
  { ...evidence, id: "sharp-split-before-outage", payloadSha256: hashCfbForwardEvidencePayload(sharpPayload), payload: sharpPayload },
  {
    ...evidence,
    id: "sharp-split-provider-outage",
    capturedAt: sharpOutagePayload.capturedAt,
    payloadSha256: hashCfbForwardEvidencePayload(sharpOutagePayload),
    payload: sharpOutagePayload,
  },
]);
assert.equal(sharpOutageMember.snapshot.games[0]!.markets.total.sharpBookAvailability?.status, "complete");
assert.equal(sharpOutageMember.snapshot.games[0]!.markets.total.recommendationDecision?.sharpBookSplits?.rows[0]?.moneyPct, 41);
const draftKingsSplitPayload = structuredClone(sharpPayload);
draftKingsSplitPayload.market.sharpApiSplits![0]!.sportsbook = "draftkings";
draftKingsSplitPayload.market.sharpApiSplits![0]!.sourceSemantics = "public_recreational";
const draftKingsSplitMember = buildCfbMemberFixture([{
  ...evidence,
  id: "draftkings-split-row",
  payloadSha256: hashCfbForwardEvidencePayload(draftKingsSplitPayload),
  payload: draftKingsSplitPayload,
}]);
assert.equal(draftKingsSplitMember.snapshot.games[0]!.markets.total.sportsbookSplits?.label, "DraftKings Splits");
assert.equal(draftKingsSplitMember.snapshot.games[0]!.markets.total.sportsbookSplits?.rows[0]?.moneyPct, 41);
assert.equal(draftKingsSplitMember.snapshot.games[0]!.markets.total.recommendationDecision?.sharpBookSplits, null);
assert.equal(draftKingsSplitMember.snapshot.games[0]!.markets.total.sharpBookAvailability, null);
assert.equal(draftKingsSplitMember.snapshot.games[0]!.markets.total.publicSplits[0]?.moneyPct, 27, "DraftKings fallback cannot replace Playbook public consensus");
assert.equal(member.snapshot.games[0]!.markets.moneyline.held, false);
assert.equal(member.snapshot.games[0]!.markets.total.publicSplits.length, 2);
assert.equal(member.snapshot.games[0]!.markets.total.publicSplits[0]!.staleAfterMinutes, 390, "early-week CFB splits must honor the six-hour writer cadence plus grace");
assert.equal(member.tracking.trackingEligible, true);
for (const decision of payload.decisions.evaluatedBets) {
  const memberMarket = decision.market === "spread" ? "first_inning" : decision.market;
  assert.equal(member.snapshot.games[0]!.markets[memberMarket].currentPriceObservedAt, decision.evaluatedQuote.observedAt, `${decision.market} member DTO must preserve its exact evaluated tuple timestamp`);
}

const identityPreviousPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
identityPreviousPayloadRecord.schemaRelease = CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE;
identityPreviousPayloadRecord.memberRelease = CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE;
const identityPreviousDecisions = identityPreviousPayloadRecord.decisions as Record<string, unknown>;
identityPreviousDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_31_r23_authoritative_pmf_calibration";
identityPreviousDecisions.evaluatedBets = (identityPreviousDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_31_r23_authoritative_pmf_calibration",
}));
const identityPreviousPayload = identityPreviousPayloadRecord as unknown as CfbForwardEvidencePayload;
const identityPreviousMember = buildCfbMemberFixture([{
  ...evidence,
  id: "identity-previous-row",
  payloadSha256: hashCfbForwardEvidencePayload(identityPreviousPayload),
  payload: identityPreviousPayload,
}]);
assert.equal(identityPreviousMember.snapshot.games.length, 1, "the complete r46 wave remains the atomic member fallback during the identity repair rollout");
assert.notEqual(identityPreviousMember.snapshot.games[0]!.footballOnlyProjection, null, "the r46 transition fallback retains the release-separated football baseline");
for (const memberMarket of Object.values(member.snapshot.games[0]!.markets)) {
  assert.equal(memberMarket.keyStats.some((row) => row.label.startsWith("Outcome-model input ·")), true);
  assert.equal(memberMarket.keyStats.some((row) => row.label === "Current context · Expected quarterback"), true);
  assert.equal(memberMarket.keyStats.some((row) => row.label === "Outcome-model input · Frozen sample"), true);
}

const eventPaginationPreviousPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
eventPaginationPreviousPayloadRecord.schemaRelease = CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE;
eventPaginationPreviousPayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_28_r18_event_discovery_pagination";
const eventPaginationPreviousDecisions = eventPaginationPreviousPayloadRecord.decisions as Record<string, unknown>;
eventPaginationPreviousDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_28_r14_event_discovery_pagination";
eventPaginationPreviousDecisions.evaluatedBets = (eventPaginationPreviousDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_28_r14_event_discovery_pagination",
}));
const eventPaginationPreviousPayload = eventPaginationPreviousPayloadRecord as unknown as CfbForwardEvidencePayload;
const eventPaginationPreviousMember = buildCfbMemberFixture([{
  ...evidence,
  id: "event-pagination-previous-row",
  payloadSha256: hashCfbForwardEvidencePayload(eventPaginationPreviousPayload),
  payload: eventPaginationPreviousPayload,
}]);
assert.equal(eventPaginationPreviousMember.snapshot.games.length, 1, "the complete r31 wave remains the first atomic fallback during r32 rollout");

const independentPublicPreviousPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
independentPublicPreviousPayloadRecord.schemaRelease = CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE;
independentPublicPreviousPayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_28_r17_independent_public_prediction";
const independentPublicPreviousDecisions = independentPublicPreviousPayloadRecord.decisions as Record<string, unknown>;
independentPublicPreviousDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_28_r13_canonical_price_coverage";
independentPublicPreviousDecisions.evaluatedBets = (independentPublicPreviousDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_28_r13_canonical_price_coverage",
}));
const independentPublicPreviousPayload = independentPublicPreviousPayloadRecord as unknown as CfbForwardEvidencePayload;
const independentPublicPreviousMember = buildCfbMemberFixture([{
  ...evidence,
  id: "independent-public-previous-row",
  payloadSha256: hashCfbForwardEvidencePayload(independentPublicPreviousPayload),
  payload: independentPublicPreviousPayload,
}]);
assert.equal(independentPublicPreviousMember.snapshot.games.length, 1, "the complete r29 member wave remains the atomic fallback until one complete pagination-repair wave exists");

const canonicalPricePreviousPayload = {
  ...independentPublicPreviousPayload,
  memberRelease: "cfb_v1_member_release_2026_08_28_r16_canonical_price_coverage",
} as unknown as CfbForwardEvidencePayload;
const canonicalPricePreviousMember = buildCfbMemberFixture([{
  ...evidence,
  id: "canonical-price-previous-row",
  payloadSha256: hashCfbForwardEvidencePayload(canonicalPricePreviousPayload),
  payload: canonicalPricePreviousPayload,
}]);
assert.equal(canonicalPricePreviousMember.snapshot.games.length, 1, "the complete r16 member wave remains an older atomic fallback");
assert.equal(canonicalPricePreviousMember.snapshot.games[0]!.footballOnlyProjection, null, "the r29 adapter applies one independent public forecast to the atomic fallback wave");

const providerDiscoveryPreviousPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
providerDiscoveryPreviousPayloadRecord.schemaRelease = CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE;
providerDiscoveryPreviousPayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_28_r15_directional_pmf";
const providerDiscoveryPreviousDecisions = providerDiscoveryPreviousPayloadRecord.decisions as Record<string, unknown>;
providerDiscoveryPreviousDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_28_r12_directional_pmf";
providerDiscoveryPreviousDecisions.evaluatedBets = (providerDiscoveryPreviousDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_28_r12_directional_pmf",
}));
const providerDiscoveryPreviousPayload = providerDiscoveryPreviousPayloadRecord as unknown as CfbForwardEvidencePayload;
const providerDiscoveryPreviousMember = buildCfbMemberFixture([{
  ...evidence,
  id: "provider-discovery-previous-row",
  payloadSha256: hashCfbForwardEvidencePayload(providerDiscoveryPreviousPayload),
  payload: providerDiscoveryPreviousPayload,
}]);
assert.equal(providerDiscoveryPreviousMember.snapshot.games.length, 1, "the complete r8 wave must remain the atomic member fallback until one complete r9 wave exists");

const currentTransitionPayload = { ...payload, slateGameCount: 2 };
const previousTransitionPayload = { ...providerDiscoveryPreviousPayload, slateGameCount: 2 };
const ambiguousScopeTransitionPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
ambiguousScopeTransitionPayloadRecord.schemaRelease = CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE;
ambiguousScopeTransitionPayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_28_r19_ambiguous_event_scope";
ambiguousScopeTransitionPayloadRecord.slateGameCount = 2;
const ambiguousScopeTransitionDecisions = ambiguousScopeTransitionPayloadRecord.decisions as Record<string, unknown>;
ambiguousScopeTransitionDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_28_r15_ambiguous_event_scope";
ambiguousScopeTransitionDecisions.evaluatedBets = (ambiguousScopeTransitionDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_28_r15_ambiguous_event_scope",
}));
const ambiguousScopeTransitionPayload = ambiguousScopeTransitionPayloadRecord as unknown as CfbForwardEvidencePayload;
const currentTransitionRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "started-game-transition-current-a",
  providerGameId: "future-current-game",
  gameStartAt: "2026-08-29T17:00:00.000Z",
  payloadSha256: hashCfbForwardEvidencePayload(currentTransitionPayload),
  payload: currentTransitionPayload,
};
const previousTransitionRows: CfbForwardStoredEvidence[] = [{
  ...evidence,
  id: "started-game-transition-previous-a",
  providerGameId: "future-current-game",
  gameStartAt: "2026-08-29T17:00:00.000Z",
  payloadSha256: hashCfbForwardEvidencePayload(previousTransitionPayload),
  payload: previousTransitionPayload,
}, {
  ...evidence,
  id: "started-game-transition-previous-b",
  providerGameId: "started-missing-game",
  gameStartAt: "2026-08-29T16:00:00.000Z",
  payloadSha256: hashCfbForwardEvidencePayload(previousTransitionPayload),
  payload: previousTransitionPayload,
}];
const beforeStartedGame = selectLatestCfbMemberEvidenceRows(
  [currentTransitionRow, ...previousTransitionRows.map((row) => ({
    ...row,
    stage: "unlocked" as const,
    payload: { ...row.payload, stage: "unlocked" as const },
  }))],
  "2026-08-29T15:59:59.000Z",
);
assert.equal(beforeStartedGame.length, 2);
assert.equal(
  beforeStartedGame.every((row) => String(row.payload.memberRelease) === "cfb_v1_member_release_2026_08_28_r15_directional_pmf"),
  true,
  "an upcoming game missing from the current release must keep the complete prior wave",
);
const afterStartedGame = selectLatestCfbMemberEvidenceRows(
  [currentTransitionRow, ...previousTransitionRows.map((row) => ({
    ...row,
    stage: "unlocked" as const,
    payload: { ...row.payload, stage: "unlocked" as const },
  }))],
  "2026-08-29T16:00:00.000Z",
);
assert.equal(afterStartedGame.length, 2);
assert.equal(afterStartedGame.find((row) => row.providerGameId === "future-current-game")?.payload.memberRelease, CFB_FORWARD_MEMBER_RELEASE);
assert.equal(afterStartedGame.find((row) => row.providerGameId === "started-missing-game")?.payload.memberRelease, "cfb_v1_member_release_2026_08_28_r15_directional_pmf");
assert.equal(
  afterStartedGame.find((row) => row.providerGameId === "started-missing-game")?.id,
  "started-game-transition-previous-b",
  "the transition must preserve the missing game's exact immutable pregame row",
);
const precedingReleaseRows: CfbForwardStoredEvidence[] = previousTransitionRows.map((row, index) => ({
  ...row,
  id: `immutable-boundary-previous-${index}`,
  stage: index === 1 ? "t60" : "unlocked",
  payloadSha256: hashCfbForwardEvidencePayload({
    ...ambiguousScopeTransitionPayload,
    stage: index === 1 ? "t60" : "unlocked",
  }),
  payload: {
    ...ambiguousScopeTransitionPayload,
    stage: index === 1 ? "t60" : "unlocked",
  },
}));
const immutableBoundarySelection = selectLatestCfbMemberEvidenceRows(
  [currentTransitionRow, ...previousTransitionRows, ...precedingReleaseRows],
  "2026-08-29T15:59:59.000Z",
);
assert.equal(immutableBoundarySelection.length, 2);
assert.equal(immutableBoundarySelection.find((row) => row.providerGameId === "future-current-game")?.payload.memberRelease, CFB_FORWARD_MEMBER_RELEASE);
assert.equal(
  immutableBoundarySelection.find((row) => row.providerGameId === "started-missing-game")?.id,
  "immutable-boundary-previous-1",
  "a future game already frozen at T-60 must retain its exact prior locked row while the new release publishes",
);
const heldBoundaryRows = precedingReleaseRows.map((row, index) => index !== 1 ? row : ({
  ...row,
  id: "held-boundary-previous-1",
  payload: {
    ...row.payload,
    captureTiming: "late_first_observation" as const,
    t60LagMinutes: 54,
    coverage: { ...row.payload.coverage, healthHolds: ["t60_capture_late"] },
    decisions: { ...row.payload.decisions, evaluatedBets: [], trackingEnabled: false },
  },
}));
const heldBoundarySelection = selectLatestCfbMemberEvidenceRows(
  [currentTransitionRow, ...previousTransitionRows, ...heldBoundaryRows],
  "2026-08-29T15:59:59.000Z",
);
assert.equal(
  heldBoundarySelection.some((row) => row.payload.memberRelease === CFB_FORWARD_MEMBER_RELEASE),
  false,
  "a held future T-60 cannot make a partial current wave readable as an immutable boundary transition",
);

const exactPricePayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
exactPricePayloadRecord.schemaRelease = CFB_FORWARD_PRIOR_EVIDENCE_SCHEMA_RELEASE;
exactPricePayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_28_r6_exact_paired_market_evidence";
delete exactPricePayloadRecord.outcomeForecast;
delete exactPricePayloadRecord.outcomeMarketOutlooks;
const exactPriceDecisions = exactPricePayloadRecord.decisions as Record<string, unknown>;
exactPriceDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_28_r10_exact_paired_market_evidence";
exactPriceDecisions.evaluatedBets = (exactPriceDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_28_r10_exact_paired_market_evidence",
}));
const exactPricePayload = exactPricePayloadRecord as unknown as CfbForwardEvidencePayload;
const exactPriceMember = buildCfbMemberFixture([{ ...evidence, id: "exact-price-transition-row", payloadSha256: hashCfbForwardEvidencePayload(exactPricePayload), payload: exactPricePayload }]);
assert.equal(exactPriceMember.snapshot.games.length, 1, "the r4 exact-price wave remains visible through the bounded release fallbacks");
assert.equal(exactPriceMember.snapshot.games[0]!.footballOnlyProjection, null, "the bounded fallback keeps its original single-axis forecast contract");

const transitionPayload = structuredClone(payload) as unknown as Record<string, unknown>;
transitionPayload.schemaRelease = CFB_FORWARD_TRANSITION_EVIDENCE_SCHEMA_RELEASE;
transitionPayload.memberRelease = "cfb_v1_member_release_2026_08_27_r5_pmf_side_guard";
delete transitionPayload.outcomeForecast;
delete transitionPayload.outcomeMarketOutlooks;
const transitionDecisions = transitionPayload.decisions as Record<string, unknown>;
transitionDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_27_r9_pmf_side_guard";
transitionDecisions.evaluatedBets = (transitionDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_27_r9_pmf_side_guard",
}));
const priorReleasePayload = transitionPayload as unknown as CfbForwardEvidencePayload;
const priorReleaseMember = buildCfbMemberFixture([{
  ...evidence,
  id: "prior-release-transition-row",
  payloadSha256: hashCfbForwardEvidencePayload(priorReleasePayload),
  payload: priorReleasePayload,
}]);
assert.equal(priorReleaseMember.snapshot.games.length, 1, "the last complete prior member wave must remain visible until the natural r6 refresh arrives");
assert.equal(priorReleaseMember.snapshot.games[0]!.markets.moneyline.verdict.label, member.snapshot.games[0]!.markets.moneyline.verdict.label);

const priceProvenancePayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
priceProvenancePayloadRecord.schemaRelease = CFB_FORWARD_LEGACY_EVIDENCE_SCHEMA_RELEASE;
priceProvenancePayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_26_r4_price_provenance";
delete priceProvenancePayloadRecord.outcomeForecast;
delete priceProvenancePayloadRecord.outcomeMarketOutlooks;
const priceProvenanceDecisions = priceProvenancePayloadRecord.decisions as Record<string, unknown>;
priceProvenanceDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_26_r7_sharpapi_price_fallback";
priceProvenanceDecisions.evaluatedBets = (priceProvenanceDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({
  ...decision,
  decisionRelease: "cfb_v1_daily_edge_decision_2026_08_26_r7_sharpapi_price_fallback",
}));
const priceProvenancePayload = priceProvenancePayloadRecord as unknown as CfbForwardEvidencePayload;
const priceProvenanceMember = buildCfbMemberFixture([{ ...evidence, id: "price-provenance-transition-row", payloadSha256: hashCfbForwardEvidencePayload(priceProvenancePayload), payload: priceProvenancePayload }]);
assert.equal(priceProvenanceMember.snapshot.games.length, 1, "the r2 price-provenance wave remains a bounded transition fallback");

const legacyPayloadRecord = structuredClone(payload) as unknown as Record<string, unknown>;
legacyPayloadRecord.schemaRelease = CFB_FORWARD_INITIAL_EVIDENCE_SCHEMA_RELEASE;
legacyPayloadRecord.memberRelease = "cfb_v1_member_release_2026_08_25_r2_weekly";
delete legacyPayloadRecord.outcomeForecast;
delete legacyPayloadRecord.outcomeMarketOutlooks;
const legacyDecisions = legacyPayloadRecord.decisions as Record<string, unknown>;
legacyDecisions.decisionRelease = "cfb_v1_daily_edge_decision_2026_08_25_r5_weekly";
legacyDecisions.evaluatedBets = (legacyDecisions.evaluatedBets as Array<Record<string, unknown>>).map((decision) => ({ ...decision, decisionRelease: "cfb_v1_daily_edge_decision_2026_08_25_r5_weekly" }));
delete legacyDecisions.marketOutlooks;
const legacyPayload = legacyPayloadRecord as unknown as CfbForwardEvidencePayload;
const legacyMember = buildCfbMemberFixture([{ ...evidence, id: "legacy-transition-row", payloadSha256: hashCfbForwardEvidencePayload(legacyPayload), payload: legacyPayload }]);
assert.equal(legacyMember.snapshot.games.length, 1, "the actual r1 production wave must remain visible until a natural current-release refresh arrives");

const heldBundle = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: [],
  forecast,
});
assert.deepEqual(cfbMarketAnchorHealthHolds(null), ["authoritative_market_anchor_unavailable"], "a missing canonical anchor must hold only that game's exact-price markets instead of aborting the weekly wave");
assert.deepEqual(cfbMarketAnchorHealthHolds(resolveCfbCanonicalMarketAnchor({ books: currentBooks })), [], "a coherent canonical anchor must not add an availability hold");
const heldPayload: CfbForwardEvidencePayload = {
  ...payload,
  authoritativeForecast: {
    status: "market_anchor_unavailable_hold",
    release: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
    candidateRelease: CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
    marketWeight: 0,
  },
  stage: "unlocked",
  capturedAt: observedAt,
  cutoffAt: "2026-08-29T15:00:00.000Z",
  t60LagMinutes: null,
  market: {
    ...payload.market,
    current: null,
    currentBooks: [],
    providerOpening: null,
    operationalOpening: null,
  },
  decisions: {
    ...heldBundle,
    forecast: publishedForecast,
    marketOutlooks: buildCfbForwardMarketOutlooks({ forecast, playbookLine: payload.market.playbookLine }),
  },
  coverage: {
    ...payload.coverage,
    currentOdds: false,
    comparableCurrentBookCount: 0,
    targetExcludedConsensusReady: false,
    operationalOpening: false,
  },
};
const heldMember = buildCfbMemberFixture([{
  ...evidence,
  id: "held-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(heldPayload),
  payload: heldPayload,
}]);
const heldGame = heldMember.snapshot.games[0]!;
const heldProbabilities = cfbV1LineProbabilities({ forecast, homeSpread: -7.5, totalLine: 47.5 });
assert.equal(Object.values(heldGame.markets).every((market) => market.held), true, "missing named-book prices must hold exact-price grades");
assert.ok(Math.abs((heldGame.markets.moneyline.modelProb ?? 0) - heldProbabilities.moneyline.home) < 1e-12, "Held Moneyline must retain its independent winner probability");
assert.ok(Math.abs((heldGame.markets.first_inning.modelProb ?? 0) - heldProbabilities.spread.home) < 1e-12, "Held Spread must retain the same-PMF probability at the Playbook context line");
assert.ok(Math.abs((heldGame.markets.total.modelProb ?? 0) - heldProbabilities.total.over) < 1e-12, "Held Total must retain the same-PMF probability at the Playbook context line");
assert.equal(heldGame.markets.first_inning.line, -7.5);
assert.equal(heldGame.markets.total.line, 47.5);

const freshSharpCapturedAt = new Date(Date.parse(observedAt) + 60 * 60_000).toISOString();
const staleDisplayBook: NcaafBookOdds = {
  ...book("rebet", -425, 320, -7.5, -119, -101, 47.5, -114, -106),
  provider: "sharpapi",
  targetEligible: false,
};
const circaOpening: NcaafBookOdds = {
  ...book("circa", -405, 330, -7.5, -110, -110, 47.5, -110, -110),
  provider: "sharpapi",
  targetEligible: false,
};
const circaCurrent: NcaafBookOdds = {
  ...book("circa", -400, 325, -7, -105, -115, 47.5, -110, -110),
  observedAt: freshSharpCapturedAt,
  provider: "sharpapi",
  targetEligible: false,
};
const freshSharpContextPayload = structuredClone(heldPayload);
freshSharpContextPayload.capturedAt = freshSharpCapturedAt;
freshSharpContextPayload.cutoffAt = freshSharpCapturedAt;
freshSharpContextPayload.market.displayBooks = [staleDisplayBook];
freshSharpContextPayload.contextualEvidenceCapture = buildCfbForwardContextCapture({
  payload: freshSharpContextPayload,
  captureCurrentBooks: [circaCurrent],
  independentForecast: forecast,
  independentRelease: CFB_V1_WEEKLY_RUNTIME_RELEASE,
  authoritativeForecast: forecast,
  openingBooks: [circaOpening],
})!;
const freshSharpContextGame = buildCfbMemberFixture([{
  ...evidence,
  id: "fresh-sharp-context-held-row",
  stage: "unlocked",
  capturedAt: freshSharpCapturedAt,
  payloadSha256: hashCfbForwardEvidencePayload(freshSharpContextPayload),
  payload: freshSharpContextPayload,
}], "2026-08-29T15:10:00.000Z").snapshot.games[0]!;
for (const marketKey of ["moneyline", "total", "first_inning"] as const) {
  const market = freshSharpContextGame.markets[marketKey];
  assert.equal(market.held, true, `${marketKey} fresh sharp context cannot manufacture an exact-price grade`);
  assert.equal(market.pick, null, `${marketKey} fresh sharp context cannot manufacture a Bet selection`);
  assert.equal(market.priceAmerican, null, `${marketKey} fresh sharp context cannot become the evaluated price`);
  assert.equal(market.currentPriceSportsbook, "circa", `${marketKey} must prefer the fresher verified sharp-book pair over stale display fallback`);
  assert.equal(market.oddsTrail?.at(0)?.sportsbook, "circa", `${marketKey} opening trail must remain same-book`);
  assert.equal(market.oddsTrail?.at(-1)?.sportsbook, "circa", `${marketKey} current trail must remain same-book`);
  assert.equal(market.oddsTrail?.at(0)?.observedAt, observedAt, `${marketKey} must retain the real sharp-book opening timestamp`);
  assert.equal(market.oddsTrail?.at(-1)?.observedAt, freshSharpCapturedAt, `${marketKey} must retain the real sharp-book current timestamp`);
}
assert.equal(freshSharpContextGame.markets.moneyline.currentPriceAmerican, -400);
assert.equal(freshSharpContextGame.markets.first_inning.currentPriceAmerican, -105);
assert.equal(freshSharpContextGame.markets.first_inning.oddsTrail?.at(-1)?.line, -7);
assert.equal(freshSharpContextGame.markets.total.currentPriceAmerican, -110);
assert.deepEqual(heldGame.markets.first_inning.marketPrediction, {
  status: "available",
  label: heldProbabilities.spread.home >= heldProbabilities.spread.away ? "TCU -7.5" : "UNC +7.5",
  line: heldProbabilities.spread.home >= heldProbabilities.spread.away ? -7.5 : 7.5,
  probability: Math.max(heldProbabilities.spread.home, heldProbabilities.spread.away),
  source: "model_at_context_line",
  sportsbook: null,
  observedAt,
  freshnessCheckedAt: observedAt,
  reason: "The authoritative joint-score PMF is evaluated at the current context line without turning that context into a sportsbook offer.",
});
assert.equal(
  dailyEdgeOutcomeForecastLabel({ game: heldGame, market: heldGame.markets.first_inning, marketKey: "first_inning", sport: "cfb" }),
  heldGame.markets.first_inning.marketPrediction?.label,
  "a held exact-price Spread must still publish its coherent PMF side at the current market line",
);
assert.equal(heldGame.markets.moneyline.marketFairProb, null);
assert.equal(heldGame.markets.moneyline.priceAmerican, null);
assert.equal(heldGame.markets.moneyline.recommendationConfidence, null);
assert.equal(heldGame.markets.moneyline.pick, null, "MLB-parity Held semantics cannot fabricate a CFB bet selection");
assert.deepEqual(heldGame.markets.moneyline.verdict, { key: "no_play", label: "No Play" }, "CFB member markets must never expose the internal recovery state as a prediction or Bet grade");
assert.equal(heldGame.markets.moneyline.modelProb !== null, true, "Outcome confidence remains independent from an exact-price Bet-grade hold");
assert.match(heldGame.markets.moneyline.displayReason ?? "", /prediction is .* primary outcome PMF.*Bet grade is No Play/);
assert.equal(heldGame.markets.moneyline.sharpBookAvailability?.message, "No verified sharp split is available for this market yet.", "Sharp price recovery cannot be mislabeled as betting-split coverage or expose the upstream source");

const publicHeldSnapshot = structuredClone(heldMember.snapshot);
const publicHeldResponse = finalizeDailyEdgeResponseCoherence(publicHeldSnapshot);
const publicHeldGame = publicHeldSnapshot.games[0]!;
const publicHeldMoneyline = publicHeldGame.markets.moneyline;
assert.equal(publicHeldMoneyline.held, true, "public mapping must preserve the internal recovery flag");
assert.deepEqual(publicHeldMoneyline.verdict, { key: "no_play", label: "No Play" }, "CFB exact-price exceptions must not expose a Held Bet grade");
assert.equal(publicHeldMoneyline.actionabilityLabel, "No Play");
assert.ok(Math.abs((publicHeldMoneyline.modelProb ?? 0) - heldProbabilities.moneyline.home) < 1e-12, "CFB public No Play must retain the independent outcome probability");
assert.deepEqual(publicHeldGame.projected, forecast.representativeScore, "CFB public No Play must retain the independent same-PMF representative score");
assert.equal(publicHeldGame.footballProjection?.expectedAwayPoints, forecast.expectedAwayPoints, "CFB public No Play must retain independent expected away points");
assert.equal(publicHeldGame.footballProjection?.expectedHomePoints, forecast.expectedHomePoints, "CFB public No Play must retain independent expected home points");
assert.equal(publicHeldGame.footballOnlyProjection, null, "CFB must not publish a market-anchor score as a second prediction");
assert.equal(publicHeldMoneyline.pick, null, "an unavailable exact-price tuple must not fabricate a Bet pick");
assert.equal(publicHeldMoneyline.priceAmerican, null);
assert.equal(publicHeldMoneyline.marketFairProb, null);
assert.equal(publicHeldMoneyline.pinnacleEvPct, null);
assert.equal(publicHeldMoneyline.recommendationConfidence, null);
assert.equal(publicHeldResponse.memberPresentation?.counts.operationalExceptions, 3);
assert.equal(publicHeldResponse.memberPresentation?.counts.publicNoPlayMarkets, 3);
for (const marketKey of ["moneyline", "total", "first_inning"] as const) {
  const label = dailyEdgeOutcomeForecastLabel({
    game: publicHeldGame,
    market: publicHeldGame.markets[marketKey],
    marketKey,
    sport: "cfb",
  });
  assert.doesNotMatch(label, /No Play|Held/, `CFB ${marketKey} prediction label cannot reuse its Bet grade or internal health state`);
}

const oneSidedMoneylinePayload: CfbForwardEvidencePayload = {
  ...heldPayload,
  market: {
    ...heldPayload.market,
    playbookLine: {
      ...heldPayload.market.playbookLine!,
      homeMoneyline: -50000,
      awayMoneyline: 1825,
    },
    displayBooks: [
      {
        providerGameId: game.providerGameId,
        sportsbook: "betmgm",
        observedAt,
        provider: "sharpapi",
        providerEventId: "ncaaf_unc_tcu_2026-08-29_b2",
        targetEligible: true,
        marketQuotes: [
          { market: "moneyline", side: "away", line: null, price: 6600, observedAt, marketSelection: "main_line" },
          { market: "spread", side: "home", line: -24.5, price: -110, observedAt, marketSelection: "main_line" },
        ],
        moneyline: null,
        spread: null,
        total: null,
      },
      {
        providerGameId: game.providerGameId,
        sportsbook: "sportzino",
        observedAt,
        provider: "sharpapi",
        providerEventId: "ncaaf_unc_tcu_2026-08-29_b2",
        targetEligible: false,
        marketQuotes: [{ market: "moneyline", side: "away", line: null, price: 2000, observedAt, marketSelection: "main_line" }],
        moneyline: null,
        spread: null,
        total: null,
      },
    ],
  },
};
const oneSidedMoneylineMember = buildCfbMemberFixture([{
  ...evidence,
  id: "one-sided-moneyline-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(oneSidedMoneylinePayload),
  payload: oneSidedMoneylinePayload,
}]).snapshot.games[0]!.markets.moneyline;
assert.equal(oneSidedMoneylineMember.held, true, "one-sided odds cannot clear the internal exact-price grading safeguard");
assert.deepEqual(oneSidedMoneylineMember.verdict, { key: "no_play", label: "No Play" });
assert.equal(oneSidedMoneylineMember.pick, null, "one-sided context cannot become a Bet selection");
assert.equal(oneSidedMoneylineMember.priceAmerican, null, "one-sided context cannot become a grade price");
assert.equal(oneSidedMoneylineMember.currentPriceAmerican, null, "an opposing one-sided quote cannot be mislabeled as the predicted side's current price");
assert.equal(oneSidedMoneylineMember.marketSource, "sportzino", "a target-book outlier cannot outrank a corroborated representative sportsbook quote");
assert.equal(oneSidedMoneylineMember.opposingOddsTrail?.stops.at(-1)?.american, 2000, "the non-outlier opposing sportsbook quote must remain visible");
assert.match(oneSidedMoneylineMember.displayReason ?? "", /verified one-sided .*\+2000 at sportzino/i);
const contextQuoteSkewedAt = new Date(Date.parse(observedAt) + 2_000).toISOString();
const contextQuoteTooLateAt = new Date(Date.parse(observedAt) + 6_000).toISOString();
const skewedContextPayload = (quoteObservedAt: string): CfbForwardEvidencePayload => ({
  ...oneSidedMoneylinePayload,
  market: {
    ...oneSidedMoneylinePayload.market,
    displayBooks: oneSidedMoneylinePayload.market.displayBooks!.map((book) => ({
      ...book,
      observedAt: quoteObservedAt,
      marketQuotes: book.marketQuotes?.map((quote) => ({ ...quote, observedAt: quoteObservedAt })),
    })),
  },
});
const boundedSkewContextMember = buildCfbMemberFixture([{
  ...evidence,
  id: "bounded-skew-context-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(skewedContextPayload(contextQuoteSkewedAt)),
  payload: skewedContextPayload(contextQuoteSkewedAt),
}]).snapshot.games[0]!.markets.moneyline;
assert.equal(boundedSkewContextMember.marketSource, "sportzino", "a same-response one-sided quote within five seconds of run start remains visible as context");
assert.equal(boundedSkewContextMember.opposingOddsTrail?.stops.at(-1)?.american, 2000);
assert.equal(boundedSkewContextMember.currentPriceAmerican, null, "bounded timestamp tolerance cannot turn opposing context into a bet price");
const lateContextMember = buildCfbMemberFixture([{
  ...evidence,
  id: "late-context-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(skewedContextPayload(contextQuoteTooLateAt)),
  payload: skewedContextPayload(contextQuoteTooLateAt),
}]).snapshot.games[0]!.markets.moneyline;
assert.equal(lateContextMember.marketSource, null, "a one-sided quote more than five seconds after run start still fails closed");
assert.equal(lateContextMember.opposingOddsTrail?.stops.length, 0);
const outlierSpreadMember = buildCfbMemberFixture([{
  ...evidence,
  id: "outlier-spread-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(oneSidedMoneylinePayload),
  payload: oneSidedMoneylinePayload,
}]).snapshot.games[0]!.markets.first_inning;
assert.equal(outlierSpreadMember.currentPriceAmerican, null, "a -24.5 display line cannot represent a market centered at -7.5");
assert.equal(outlierSpreadMember.oddsTrail?.length, 0, "an outlier display line must not enter the movement panel");

const thinBookBundle = buildCfbV1DecisionBundle({
  priceContextPolicy: "legacy_three_book_consensus",
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: [currentBooks[0]!],
  forecast,
  contextLines: { homeSpread: -7.5, totalLine: 47.5 },
  evaluatedAt: observedAt,
});
assert.equal(thinBookBundle.evaluatedBets.length, 0, "the explicit legacy rollback policy retains its original comparison requirement");
const thinBookPayload: CfbForwardEvidencePayload = {
  ...heldPayload,
  market: {
    ...heldPayload.market,
    current: currentBooks[0]!,
    currentBooks: [currentBooks[0]!],
  },
  decisions: {
    ...thinBookBundle,
    forecast: publishedForecast,
    marketOutlooks: buildCfbForwardMarketOutlooks({ forecast, playbookLine: payload.market.playbookLine }),
  },
  coverage: {
    ...heldPayload.coverage,
    currentOdds: true,
    comparableCurrentBookCount: 1,
  },
};
const thinBookMember = buildCfbMemberFixture([{
  ...evidence,
  id: "thin-book-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(thinBookPayload),
  payload: thinBookPayload,
}]);
for (const marketKey of ["moneyline", "total", "first_inning"] as const) {
  const market = thinBookMember.snapshot.games[0]!.markets[marketKey];
  assert.equal(market.held, true, `${marketKey} remains unavailable for exact-price grading`);
  assert.equal(market.pick, null, `${marketKey} cannot turn a context quote into a Bet selection`);
  assert.equal(market.priceAmerican, null, `${marketKey} cannot turn a context quote into a grade price`);
  assert.notEqual(market.currentPriceAmerican, null, `${marketKey} must still surface the real current target-book quote`);
  assert.equal(market.currentPriceSportsbook, "fanduel", `${marketKey} must identify the real current sportsbook`);
  assert.equal(market.oddsTrail?.at(-1)?.sportsbook, "fanduel", `${marketKey} current context trail must stay same-book`);
}

const quoteOnlyOutlookPayload = structuredClone(thinBookPayload);
const quoteOnlyOutlooks = quoteOnlyOutlookPayload.decisions.marketOutlooks!;
quoteOnlyOutlookPayload.decisions.marketOutlooks = {
  moneyline: quoteOnlyOutlooks.moneyline,
  spread: null,
  total: null,
};
quoteOnlyOutlookPayload.outcomeMarketOutlooks = quoteOnlyOutlooks;
const quoteOnlyOutlookMember = buildCfbMemberFixture([{
  ...evidence,
  id: "quote-only-outlook-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(quoteOnlyOutlookPayload),
  payload: quoteOnlyOutlookPayload,
}]);
for (const marketKey of ["total", "first_inning"] as const) {
  const market = quoteOnlyOutlookMember.snapshot.games[0]!.markets[marketKey];
  assert.equal(market.marketPrediction?.status, "available", `${marketKey} must use its verified matching sportsbook quote when the separate context timestamp is absent`);
  assert.notEqual(market.currentPriceAmerican, null, `${marketKey} verified quote must remain visible`);
  assert.equal(market.pick, null, `${marketKey} verified context quote cannot manufacture a Bet selection`);
}

const continuityCapturedAt = new Date(Date.parse(observedAt) + 15 * 60_000).toISOString();
const missingCurrentBooksPayload: CfbForwardEvidencePayload = {
  ...thinBookPayload,
  capturedAt: continuityCapturedAt,
  market: {
    ...thinBookPayload.market,
    current: null,
    currentBooks: [],
    displayBooks: [],
  },
};
const thinBookHistoryRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "thin-book-history-row",
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(thinBookPayload),
  payload: thinBookPayload,
};
const missingCurrentBooksRow: CfbForwardStoredEvidence = {
  ...evidence,
  id: "missing-current-books-row",
  stage: "unlocked",
  capturedAt: continuityCapturedAt,
  payloadSha256: hashCfbForwardEvidencePayload(missingCurrentBooksPayload),
  payload: missingCurrentBooksPayload,
};
const priceContinuityMember = buildCfbMemberFixtureAtTime(
  [thinBookHistoryRow, missingCurrentBooksRow],
  continuityCapturedAt,
  [thinBookHistoryRow, missingCurrentBooksRow],
);
for (const marketKey of ["moneyline", "total", "first_inning"] as const) {
  const market = priceContinuityMember.snapshot.games[0]!.markets[marketKey];
  assert.equal(market.held, true, `${marketKey} last-known price continuity cannot manufacture an exact-price grade`);
  assert.equal(market.pick, null, `${marketKey} last-known price continuity cannot manufacture a Bet selection`);
  assert.notEqual(market.currentPriceAmerican, null, `${marketKey} must retain its latest verified price when a later provider response is empty`);
  assert.equal(market.currentPriceSportsbook, "fanduel", `${marketKey} must retain the verified sportsbook provenance`);
  assert.equal(market.currentPriceObservedAt, observedAt, `${marketKey} must retain the quote's real observation time`);
  assert.equal(market.oddsTrail?.at(-1)?.sportsbook, "fanduel", `${marketKey} retained context must remain a same-book trail`);
  assert.equal(
    market.marketPrediction?.status,
    "available",
    `${marketKey} must keep its prediction available at the latest verified retained market line`,
  );
}

const missingLinePayload = structuredClone(heldPayload);
missingLinePayload.market.playbookLine = null;
missingLinePayload.decisions.marketOutlooks = buildCfbForwardMarketOutlooks({ forecast, playbookLine: null });
const missingLineMember = buildCfbMemberFixture([{
  id: "missing-line-row",
  providerGameId: game.providerGameId,
  gameStartAt,
  stage: "unlocked",
  capturedAt: observedAt,
  payloadSha256: hashCfbForwardEvidencePayload(missingLinePayload),
  payload: missingLinePayload,
}]);
const missingSpreadMarket = missingLineMember.snapshot.games[0]!.markets.first_inning;
assert.equal(missingSpreadMarket.marketPrediction?.status, "market_data_unavailable");
assert.equal(missingSpreadMarket.marketPrediction?.label, null);
assert.equal(
  dailyEdgeOutcomeForecastLabel({ game: missingLineMember.snapshot.games[0]!, market: missingSpreadMarket, marketKey: "first_inning", sport: "cfb" }),
  `Projected margin TCU ${(forecast.expectedHomePoints - forecast.expectedAwayPoints).toFixed(1)}`,
  "missing current Spread data must retain the score-derived projected margin without inventing a market line",
);

const noTotalBooks = currentBooks.map((currentBook) => ({ ...currentBook, total: null }));
const noTotalBundle = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: noTotalBooks,
  forecast,
  contextLines: { homeSpread: -7.5, totalLine: 47.5 },
});
assert.deepEqual(noTotalBundle.evaluatedBets.map((decision) => decision.market), ["moneyline", "spread"], "missing Total prices cannot suppress coherent Moneyline and Spread siblings");
assert.deepEqual(noTotalBundle.heldMarkets.map((row) => row.market), ["total"]);

const noSpreadBooks = currentBooks.map((currentBook) => ({ ...currentBook, spread: null }));
const noSpreadBundle = buildCfbV1DecisionBundle({
  providerGameId: game.providerGameId,
  awayTeam: game.away.abbreviation,
  homeTeam: game.home.abbreviation,
  gameStartsAt: game.scheduledStart,
  comparableCurrentBooks: noSpreadBooks,
  forecast,
  contextLines: { homeSpread: -7.5, totalLine: 47.5 },
});
assert.deepEqual(noSpreadBundle.evaluatedBets.map((decision) => decision.market), ["moneyline", "total"], "missing Spread prices cannot suppress coherent Moneyline and Total siblings when contextual calibration lines exist");
assert.deepEqual(noSpreadBundle.heldMarkets.map((row) => row.market), ["spread"]);

const earlierAt = "2026-08-25T14:50:05.583Z";
const unchangedMiddleAt = "2026-08-25T15:20:05.583Z";
const decisionBooksByMarket = new Map(productionBundle.evaluatedBets.map((decision) => [decision.market, normalizeSportsbook(decision.evaluatedQuote.sportsbook)]));
const earlierBooks = currentBooks.map((currentBook) => {
  const normalized = normalizeSportsbook(currentBook.sportsbook);
  return {
    ...currentBook,
    observedAt: earlierAt,
    moneyline: currentBook.moneyline && decisionBooksByMarket.get("moneyline") === normalized
      ? { homePrice: currentBook.moneyline.homePrice - 15, awayPrice: currentBook.moneyline.awayPrice - 10 }
      : currentBook.moneyline,
    spread: currentBook.spread && decisionBooksByMarket.get("spread") === normalized
      ? { homeLine: currentBook.spread.homeLine + 0.5, awayLine: currentBook.spread.awayLine - 0.5, homePrice: currentBook.spread.homePrice - 5, awayPrice: currentBook.spread.awayPrice + 5 }
      : currentBook.spread,
    total: currentBook.total && decisionBooksByMarket.get("total") === normalized
      ? { line: currentBook.total.line - 0.5, overPrice: currentBook.total.overPrice - 5, underPrice: currentBook.total.underPrice + 5 }
      : currentBook.total,
  } satisfies NcaafBookOdds;
});
const earlierPayload: CfbForwardEvidencePayload = {
  ...payload,
  schemaRelease: CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as typeof CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: "cfb_v1_member_release_2026_08_25_r1" as typeof CFB_FORWARD_MEMBER_RELEASE,
  runId: "00000000-0000-4000-8000-000000000002",
  stage: "opening",
  captureTiming: "on_time",
  capturedAt: earlierAt,
  cutoffAt: earlierAt,
  t60LagMinutes: null,
  market: {
    ...payload.market,
    current: earlierBooks[0]!,
    currentBooks: earlierBooks,
    operationalOpening: { provenance: "first_observed", capturedAt: earlierAt, quote: earlierBooks[0]! },
    playbookSplits: splitSetAt(earlierAt),
  },
  decisions: { ...payload.decisions, trackingEnabled: false },
};
const earlierEvidence: CfbForwardStoredEvidence = {
  ...evidence,
  id: "test-row-earlier",
  stage: "opening",
  capturedAt: earlierAt,
  payloadSha256: hashCfbForwardEvidencePayload(earlierPayload),
  payload: earlierPayload,
};
const unchangedMiddlePayload: CfbForwardEvidencePayload = {
  ...earlierPayload,
  runId: "00000000-0000-4000-8000-000000000003",
  stage: "unlocked",
  capturedAt: unchangedMiddleAt,
  cutoffAt: unchangedMiddleAt,
  market: {
    ...earlierPayload.market,
    current: { ...earlierBooks[0]!, observedAt: unchangedMiddleAt },
    currentBooks: earlierBooks.map((historicalBook) => ({ ...historicalBook, observedAt: unchangedMiddleAt })),
  },
};
const unchangedMiddleEvidence: CfbForwardStoredEvidence = {
  ...earlierEvidence,
  id: "test-row-unchanged-middle",
  stage: "unlocked",
  capturedAt: unchangedMiddleAt,
  payloadSha256: hashCfbForwardEvidencePayload(unchangedMiddlePayload),
  payload: unchangedMiddlePayload,
};
const movementMember = buildCfbMemberFixture([earlierEvidence, unchangedMiddleEvidence, evidence]);
const movementGame = movementMember.snapshot.games[0]!;
const compactHistoryMember = buildCfbMemberFixtureAtTime(
  [evidence],
  "2026-08-29T15:10:00.000Z",
  [earlierEvidence, unchangedMiddleEvidence, evidence],
);
assert.deepEqual(
  compactHistoryMember.snapshot.games[0]!.markets,
  movementGame.markets,
  "the bounded market-only history must restore the same complete same-book trails without reloading historical forecast payloads",
);
assert.equal(compactHistoryMember.provenance.sourceChecksum, movementMember.provenance.sourceChecksum);
for (const decision of productionBundle.evaluatedBets) {
  const market = decision.market === "spread" ? movementGame.markets.first_inning : movementGame.markets[decision.market];
  const selectedSide = decision.market === "total"
    ? /^over\b/i.test(decision.side) ? "over" : "under"
    : decision.side.startsWith(game.home.abbreviation) ? "home" : "away";
  const opposingSide = selectedSide === "home" ? "away" : selectedSide === "away" ? "home" : selectedSide === "over" ? "under" : "over";
  const earlierBook = earlierBooks.find((candidate) => normalizeSportsbook(candidate.sportsbook) === normalizeSportsbook(decision.evaluatedQuote.sportsbook));
  const currentBook = currentBooks.find((candidate) => normalizeSportsbook(candidate.sportsbook) === normalizeSportsbook(decision.evaluatedQuote.sportsbook));
  assert.ok(earlierBook && currentBook, `${decision.market} must retain its exact evaluated sportsbook`);
  const expectedFirst = selectedQuote(earlierBook, decision.market, selectedSide);
  const expectedCurrent = selectedQuote(currentBook, decision.market, selectedSide);
  const expectedOpposingFirst = selectedQuote(earlierBook, decision.market, opposingSide);
  const expectedOpposingCurrent = selectedQuote(currentBook, decision.market, opposingSide);
  const oddsTrail = market.oddsTrail;
  const opposingTrail = market.opposingOddsTrail?.stops;
  assert.ok(oddsTrail, `${decision.market} must expose its selected-side movement trail`);
  assert.ok(opposingTrail, `${decision.market} must expose its opposing-side movement trail`);
  assert.deepEqual(
    oddsTrail.map((stop) => ({ price: stop.american, line: stop.line, at: stop.observedAt, book: normalizeSportsbook(stop.sportsbook ?? "") })),
    [
      { price: expectedFirst.price, line: expectedFirst.line, at: earlierAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
      { price: expectedCurrent.price, line: expectedCurrent.line, at: decision.evaluatedQuote.observedAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
    ],
    `${decision.market} must compact the unchanged prior-release capture while preserving exact earlier and current tuples`,
  );
  assert.deepEqual(
    opposingTrail.map((stop) => ({ price: stop.american, line: stop.line, at: stop.observedAt, book: normalizeSportsbook(stop.sportsbook ?? "") })),
    [
      { price: expectedOpposingFirst.price, line: expectedOpposingFirst.line, at: earlierAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
      { price: expectedOpposingCurrent.price, line: expectedOpposingCurrent.line, at: decision.evaluatedQuote.observedAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
    ],
    `${decision.market} opposing trail must never mix sportsbooks`,
  );
  assert.equal(market.pick, decision.side, `${decision.market} movement display cannot alter the evaluated pick`);
  assert.equal(market.actionabilityLabel, decision.grade, `${decision.market} movement display cannot alter the grade`);
  assert.ok(Date.parse(oddsTrail[0]!.observedAt!) < Date.parse(oddsTrail.at(-1)!.observedAt!), `${decision.market} trail must be chronological`);
}

const selectedBookOpeningPayload = structuredClone(payload);
selectedBookOpeningPayload.contextualEvidenceCapture = buildCfbForwardContextCapture({
  payload: selectedBookOpeningPayload,
  independentForecast: forecast,
  independentRelease: CFB_V1_WEEKLY_RUNTIME_RELEASE,
  authoritativeForecast,
  openingBooks: earlierBooks,
})!;
const selectedBookOpeningEvidence: CfbForwardStoredEvidence = {
  ...evidence,
  id: "test-row-selected-book-openings",
  payloadSha256: hashCfbForwardEvidencePayload(selectedBookOpeningPayload),
  payload: selectedBookOpeningPayload,
};
const selectedBookOpeningGame = buildCfbMemberFixture([selectedBookOpeningEvidence]).snapshot.games[0]!;
for (const decision of productionBundle.evaluatedBets) {
  const market = decision.market === "spread"
    ? selectedBookOpeningGame.markets.first_inning
    : selectedBookOpeningGame.markets[decision.market];
  const selectedSide = decision.market === "total"
    ? /^over\b/i.test(decision.side) ? "over" : "under"
    : decision.side.startsWith(game.home.abbreviation) ? "home" : "away";
  const earlierBook = earlierBooks.find((candidate) => normalizeSportsbook(candidate.sportsbook) === normalizeSportsbook(decision.evaluatedQuote.sportsbook));
  assert.ok(earlierBook, `${decision.market} evaluated book must have a captured opening landmark`);
  const expectedOpening = selectedQuote(earlierBook, decision.market, selectedSide);
  assert.deepEqual(
    market.oddsTrail?.map((stop) => ({ price: stop.american, line: stop.line, at: stop.observedAt, book: normalizeSportsbook(stop.sportsbook ?? "") })),
    [
      { price: expectedOpening.price, line: expectedOpening.line, at: earlierAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
      { price: decision.evaluatedQuote.price, line: decision.evaluatedQuote.line, at: decision.evaluatedQuote.observedAt, book: normalizeSportsbook(decision.evaluatedQuote.sportsbook) },
    ],
    `${decision.market} must restore its evaluated book opening from the compact all-book capture`,
  );
  assert.equal(market.pick, decision.side, `${decision.market} opening restoration cannot change the prediction side`);
  assert.equal(market.actionabilityLabel, decision.grade, `${decision.market} opening restoration cannot change the grade`);
}
assert.notEqual(member.provenance.sourceChecksum, movementMember.provenance.sourceChecksum, "historical evidence must contribute to the member checksum");
assert.equal(movementGame.markets.moneyline.moneyPctObservedAt, payload.market.playbookSplits?.moneyline.capturedAt, "split freshness must come from the authoritative latest row");
assert.equal(movementGame.markets.total.moneyPctObservedAt, payload.market.playbookSplits?.total.capturedAt, "Total split freshness must remain market-specific");
assert.equal(movementGame.markets.first_inning.moneyPctObservedAt, payload.market.playbookSplits?.spread.capturedAt, "Spread split freshness must remain market-specific");

const tracking = buildCfbOfficialTrackingRecords({ payload, gameId: 9001 });
assert.equal(tracking.length, 3);
assert.deepEqual(tracking.map((row) => row.market), ["moneyline", "spread", "total"]);
assert.equal(tracking.every((row) => row.locked_at === lockedAt), true);
assert.equal(tracking.every((row) => row.model_version === CFB_V1_DECISION_RELEASE), true);
assert.equal(tracking.every((row) => row.snapshot_json && !("pmf" in (row.snapshot_json.forecast as Record<string, unknown>))), true);
assert.equal(tracking.every((row) => row.snapshot_json?.football_market_scoped_tracking_release === FOOTBALL_MARKET_SCOPED_T60_TRACKING_RELEASE), true);

// Original R59/R58 priced T-60 locks survive R60 without changing their
// stored side, line, price, probability or grade. This is history materialization.
const originalPreCausalPayload = structuredClone(payload) as unknown as CfbForwardEvidencePayload;
Object.assign(originalPreCausalPayload, {
  schemaRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
});
Object.assign(originalPreCausalPayload.authoritativeForecast!, {
  release: "cfb_market_sharp_aware_production_2026_10_27_r41_near_tie_pmf_winner_coherence",
});
Object.assign(originalPreCausalPayload.decisions, { decisionRelease: CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE });
for (const decision of originalPreCausalPayload.decisions.evaluatedBets) {
  Object.assign(decision, { decisionRelease: CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE });
}
const originalPreCausalBytes = structuredClone(originalPreCausalPayload);
assert.equal(isEligibleCfbOfficialTrackingPayload(originalPreCausalPayload), true);
const originalPreCausalCandidates = cfbTrackingCandidatesForRun([{ ...evidence, payload: originalPreCausalPayload }], [], gameStartAt);
assert.equal(originalPreCausalCandidates[0]?.mode, "official_t60", "a valid original priced lock cannot become a replacement No Play forecast");
const originalPreCausalRecords = buildCfbOfficialTrackingRecords({ payload: originalPreCausalPayload, gameId: 9001 });
assert.deepEqual(originalPreCausalRecords.map(r => [r.pick, r.side, r.line_value, r.odds_american, r.model_probability, r.play_grade]),
  tracking.map(r => [r.pick, r.side, r.line_value, r.odds_american, r.model_probability, r.play_grade]));
assert.equal(originalPreCausalRecords.every(r => r.model_version === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE), true);
assert.deepEqual(originalPreCausalPayload, originalPreCausalBytes, "writer history materialization leaves exact locked payloads unchanged");
for (const invalid of [
  { ...originalPreCausalPayload, memberRelease: CFB_FORWARD_MEMBER_RELEASE },
  { ...originalPreCausalPayload, captureTiming: "late_first_observation" },
  { ...originalPreCausalPayload, authoritativeForecast: { ...originalPreCausalPayload.authoritativeForecast, release: "unreleased" } },
]) assert.equal(isEligibleCfbOfficialTrackingPayload(invalid as CfbForwardEvidencePayload), false, "mixed, late and unknown release locks fail closed");

// The real sole tracking writer must ignore an already-materialized historical
// candidate before rebuilding it, then insert each new market once. No provider
// requests or replacement prediction writes are available in this test client.
const writtenTracking: PredictionRecordRow[] = [];
const alreadyTrackedId = 900099;
const alreadyTrackedIds = Array.from({ length: 400 }, (_, index) => alreadyTrackedId + index);
const alreadyTrackedKeys = alreadyTrackedIds.flatMap(external_id =>
  ["moneyline", "spread", "total"].map(market => ({ external_id, market })));
const beforeExistingKeys = structuredClone(alreadyTrackedKeys);
const untouchedLegacy = structuredClone(originalPreCausalPayload);
untouchedLegacy.game.providerGameId = String(alreadyTrackedId);
Object.assign(untouchedLegacy, { schemaRelease: "unreadable-old-schema" });
const historyClient = { from(table: string) {
  let data: unknown[] = table === "prediction_records" ? [...alreadyTrackedKeys, ...writtenTracking] : [];
  const q = {
    select() { return q; }, eq() { return q; },
    in(column: string, ids: number[]) {
      if (table === "prediction_records" && column === "external_id") {
        data = (data as Array<{ external_id: number }>).filter(row => ids.includes(row.external_id));
      }
      return q;
    },
    order() { return q; },
    range(from: number, to: number) { data = data.slice(from, to + 1); return q; },
    upsert(rows: Array<Record<string, unknown>>) {
      assert(rows.length > 0);
      assert(rows.every(r => !alreadyTrackedIds.includes(Number(r.external_id))), "canonical old games are never rewritten during a new lock");
      data = rows.map((r, i) => ({ id: 9001 + i, external_id: r.external_id })); return q;
    },
    insert(rows: PredictionRecordRow[]) {
      assert.equal(table, "prediction_records");
      assert.equal(rows.length, 3);
      writtenTracking.push(...rows);
      data = rows.map((_, i) => ({ id: 100 + i })); return q;
    },
    then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
      return Promise.resolve({ data: data.slice(0, 1_000), error: null }).then(resolve, reject);
    },
  }; return q;
} } as unknown as import("@supabase/supabase-js").SupabaseClient;
const runOriginalLock = () => writeCfbOfficialTracking({ client: historyClient, apply: true, metadata: [],
  balldontlieApiKey: "test-no-provider", now: gameStartAt, candidates: [
    ...alreadyTrackedIds.map(id => {
      const legacy = structuredClone(untouchedLegacy);
      legacy.game.providerGameId = String(id);
      return { payload: legacy, mode: "published_pregame_accuracy_recovery" as const, publishedPregamePayload: legacy };
    }),
    ...originalPreCausalCandidates,
  ] });
const firstOriginalLock = await runOriginalLock();
assert.equal(firstOriginalLock.trackingRecordsInserted, 3);
assert.equal(firstOriginalLock.trackingRecordsExisting, 1_200, "all season identities beyond the production 1,000-row cap must be retained");
assert.deepEqual(alreadyTrackedKeys, beforeExistingKeys, "the complete historical ledger remains immutable");
assert.equal(firstOriginalLock.trackingError, null);
const repeatOriginalLock = await runOriginalLock();
assert.equal(repeatOriginalLock.trackingRecordsInserted, 0, "retry is idempotent across the release transition");
assert.deepEqual(writtenTracking.map(r => [r.pick, r.line_value, r.odds_american, r.model_probability, r.play_grade]),
  originalPreCausalRecords.map(r => [r.pick, r.line_value, r.odds_american, r.model_probability, r.play_grade]));
assert.deepEqual(originalPreCausalPayload, originalPreCausalBytes);

let failedReadWrites = 0;
const failedPageClient = { from() {
  let offset = 0;
  const q = {
    select() { return q; }, eq() { return q; }, in() { return q; }, order() { return q; },
    range(from: number) { offset = from; return q; },
    upsert() { failedReadWrites++; return q; }, insert() { failedReadWrites++; return q; },
    then(resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) {
      return Promise.resolve(offset === 0
        ? { data: alreadyTrackedKeys.slice(0, 500), error: null }
        : { data: null, error: { message: "later page unavailable" } }).then(resolve, reject);
    },
  }; return q;
} } as unknown as import("@supabase/supabase-js").SupabaseClient;
await assert.rejects(writeCfbOfficialTracking({ client: failedPageClient, apply: true, metadata: [],
  balldontlieApiKey: "test-no-provider", now: gameStartAt,
  candidates: originalPreCausalCandidates,
}), /CFB tracking record read failed: later page unavailable/);
assert.equal(failedReadWrites, 0, "any incomplete identity read must stop the canonical writer before mutations");
assert.deepEqual(await readCfbExistingTrackingRecords(historyClient, []), []);

const recoveryCutoffAt = new Date(Date.parse(game.scheduledStart) - 60 * 60_000).toISOString();
const recoverySourceCapturedAt = new Date(Date.parse(recoveryCutoffAt) - 10 * 60_000).toISOString();
const recoveredPayload: CfbForwardEvidencePayload = {
  ...structuredClone(payload),
  stage: "unlocked",
  capturedAt: recoveryCutoffAt,
  cutoffAt: recoveryCutoffAt,
  captureTiming: "on_time",
  t60LagMinutes: 0,
  decisions: {
    ...structuredClone(payload.decisions),
    trackingEnabled: true,
    evaluatedBets: payload.decisions.evaluatedBets.map((decision) => ({
      ...structuredClone(decision),
      stage: "t60_locked",
      evaluatedAt: recoveryCutoffAt,
      lockedAt: recoveryCutoffAt,
      evaluatedQuote: { ...decision.evaluatedQuote, observedAt: recoverySourceCapturedAt },
    })),
  },
  lockRecovery: {
    release: "cfb_pre_t60_published_payload_recovery_2026_10_13_r1",
    sourcePayloadSha256: hashCfbForwardEvidencePayload(payload),
    sourceCapturedAt: recoverySourceCapturedAt,
    recoveredAt: new Date(Date.parse(recoveryCutoffAt) + 30 * 60_000).toISOString(),
    reason: "provider_kickoff_time_changed_during_t60_cycle",
  },
};
assert.equal(isCfbPreT60PublishedPayloadRecovery(recoveredPayload), true);
const recoveredTracking = buildCfbOfficialTrackingRecords({ payload: recoveredPayload, gameId: 9001 });
assert.deepEqual(
  recoveredTracking.map((row) => ({ market: row.market, pick: row.pick, grade: row.play_grade, lockedAt: row.locked_at })),
  tracking.map((row) => ({ market: row.market, pick: row.pick, grade: row.play_grade, lockedAt: recoveryCutoffAt })),
  "a pre-T60 published-payload recovery must preserve the exact locked decisions",
);
const invalidLatePayload: CfbForwardEvidencePayload = {
  ...structuredClone(payload),
  stage: "t60",
  capturedAt: new Date(Date.parse(lockedAt) + 25 * 60_000).toISOString(),
  captureTiming: "on_time",
  t60LagMinutes: 25,
  decisions: { ...structuredClone(payload.decisions), trackingEnabled: false, evaluatedBets: [] },
  coverage: { ...structuredClone(payload.coverage), healthHolds: ["t60_capture_late"] },
};
const recoveredFixture = buildCfbMemberFixture([
  { ...evidence, id: "recovered-lock", stage: "unlocked", capturedAt: recoveryCutoffAt, payload: recoveredPayload, payloadSha256: hashCfbForwardEvidencePayload(recoveredPayload) },
  { ...evidence, id: "invalid-late-lock", stage: "t60", capturedAt: invalidLatePayload.capturedAt, payload: invalidLatePayload, payloadSha256: hashCfbForwardEvidencePayload(invalidLatePayload) },
]);
assert.equal(recoveredFixture.snapshot.games[0]?.lockState, "locked", "a valid recovery must outrank a later empty capture");
assert.equal(recoveredFixture.snapshot.games[0]?.lockedAt, recoveryCutoffAt);

const marginalNegativeEvDecision = {
  ...payload.decisions.evaluatedBets[0]!,
  grade: "Lean" as const,
  expectedValue: -0.01,
};
const marginalNegativeEvTracking = buildCfbOfficialTrackingRecords({
  payload: {
    ...payload,
    decisions: { ...payload.decisions, evaluatedBets: [marginalNegativeEvDecision] },
  },
  gameId: 9001,
});
assert.equal(marginalNegativeEvTracking[0]!.play_grade, "lean", "predictive grade remains visible at a marginally negative exact quote");
assert.equal(marginalNegativeEvTracking[0]!.no_bet, true, "negative exact-price EV cannot become an official wager");
assert.equal(marginalNegativeEvTracking[0]!.best_angle, false);
assert.equal(marginalNegativeEvTracking[0]!.no_bet_reason, "displayed_quote_negative_expected_value_shop");
assert.equal(marginalNegativeEvTracking[0]!.odds_american, marginalNegativeEvDecision.evaluatedQuote.price);
assert.equal(marginalNegativeEvTracking[0]!.line_value, null);

const marketScopedPayload: CfbForwardEvidencePayload = {
  ...payload,
  decisions: {
    ...applyCfbMarketSharpAwareGrades({
      homeTeam: game.home.abbreviation,
      bundle: buildCfbV1DecisionBundle({
        providerGameId: game.providerGameId,
        awayTeam: game.away.abbreviation,
        homeTeam: game.home.abbreviation,
        gameStartsAt: game.scheduledStart,
        comparableCurrentBooks: noMoneylineBooks,
        stage: "t60_locked",
        evaluatedAt: lockedAt,
        lockedAt,
        forecast: authoritativeForecast,
      }),
      sharpSplits: [],
      playbookLine: payload.market.playbookLine,
      publicSplits: payload.market.playbookSplits,
      operationalOpening: { quote: currentBooks[0]! },
    }),
    forecast: publishedAuthoritativeForecast,
    marketOutlooks: buildCfbForwardMarketOutlooks({
      forecast: authoritativeForecast,
      playbookLine: payload.market.playbookLine,
    }),
  },
};
const marketScopedTracking = buildCfbOfficialTrackingRecords({ payload: marketScopedPayload, gameId: 9001 });
assert.deepEqual(marketScopedTracking.map((row) => row.market), ["moneyline", "spread", "total"]);
assert.equal(marketScopedTracking.every((row) => row.locked_at === lockedAt), true);
const noPlayMoneylineTracking = marketScopedTracking.find((row) => row.market === "moneyline")!;
assert.equal(noPlayMoneylineTracking.held, false, "a missing exact Moneyline price must remain a prediction, never a Held row");
assert.equal(noPlayMoneylineTracking.no_bet, true, "a no-price forecast must remain non-actionable");
assert.equal(noPlayMoneylineTracking.odds_american, null, "a no-price forecast must not invent executable economics");
assert.equal(noPlayMoneylineTracking.side, "home", "No Play Moneyline tracking must preserve the authoritative forecast side");
assert.equal((noPlayMoneylineTracking.snapshot_json?.forecast_outlook as { market?: string } | undefined)?.market, "moneyline");
const priorT60Stored: CfbForwardStoredEvidence = {
  id: "71",
  providerGameId: marketScopedPayload.game.providerGameId,
  stage: "t60",
  capturedAt: marketScopedPayload.capturedAt,
  gameStartAt: marketScopedPayload.game.scheduledStart,
  payloadSha256: "tracking-backfill-fixture",
  payload: marketScopedPayload,
};
const previousReleaseRecoveredPayload = structuredClone(recoveredPayload) as CfbForwardEvidencePayload;
previousReleaseRecoveredPayload.game.providerGameId = "457759";
previousReleaseRecoveredPayload.schemaRelease = CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as typeof previousReleaseRecoveredPayload.schemaRelease;
previousReleaseRecoveredPayload.memberRelease = CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE as typeof previousReleaseRecoveredPayload.memberRelease;
previousReleaseRecoveredPayload.decisions.decisionRelease = CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE as typeof previousReleaseRecoveredPayload.decisions.decisionRelease;
previousReleaseRecoveredPayload.authoritativeForecast!.release = CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE as unknown as NonNullable<typeof previousReleaseRecoveredPayload.authoritativeForecast>["release"];
previousReleaseRecoveredPayload.decisions.evaluatedBets = previousReleaseRecoveredPayload.decisions.evaluatedBets.map((decision) => ({
  ...decision,
  providerGameId: previousReleaseRecoveredPayload.game.providerGameId,
  decisionRelease: CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE as typeof decision.decisionRelease,
}));
const previousReleaseRecoveredStored: CfbForwardStoredEvidence = {
  id: "previous-release-recovered-lock",
  providerGameId: previousReleaseRecoveredPayload.game.providerGameId,
  stage: previousReleaseRecoveredPayload.stage,
  capturedAt: previousReleaseRecoveredPayload.capturedAt,
  gameStartAt: previousReleaseRecoveredPayload.game.scheduledStart,
  payloadSha256: hashCfbForwardEvidencePayload(previousReleaseRecoveredPayload),
  payload: previousReleaseRecoveredPayload,
};
const mixedReleaseTrackingCandidates = cfbTrackingCandidatesForRun(
  [previousReleaseRecoveredStored, priorT60Stored],
  [],
  new Date(Date.parse(game.scheduledStart) + 60_000).toISOString(),
);
assert.deepEqual(
  mixedReleaseTrackingCandidates.map((candidate) => ({
    providerGameId: candidate.payload.game.providerGameId,
    mode: candidate.mode,
  })),
  [
    { providerGameId: marketScopedPayload.game.providerGameId, mode: "official_t60" },
    { providerGameId: previousReleaseRecoveredPayload.game.providerGameId, mode: "published_pregame_accuracy_recovery" },
  ],
  "a previous-release published lock must remain a recovery candidate and cannot abort a current official T-60 lock",
);
assert.doesNotThrow(() => {
  for (const candidate of mixedReleaseTrackingCandidates) {
    if (candidate.mode === "official_t60") buildCfbOfficialTrackingRecords({ payload: candidate.payload, gameId: 9001 });
    else buildCfbPublishedPregameRecoveryRecords({ payload: candidate.payload, gameId: 9001 });
  }
}, "mixed current and legacy lock candidates must remain independently buildable");
const ordinaryRefreshPayload = { ...marketScopedPayload, stage: "unlocked" as const, capturedAt: "2026-08-29T15:20:00.000Z" };
assert.deepEqual(
  cfbTrackingCandidatesForRun([priorT60Stored], [ordinaryRefreshPayload], "2026-08-29T15:20:00.000Z")
    .map((row) => row.payload.game.providerGameId),
  [marketScopedPayload.game.providerGameId],
  "an ordinary collection run must retain prior immutable T-60 payloads for missing-market backfill",
);
const publishedCutoffPayload = structuredClone(marketScopedPayload) as CfbForwardEvidencePayload;
publishedCutoffPayload.stage = "unlocked";
publishedCutoffPayload.captureTiming = "on_time";
publishedCutoffPayload.capturedAt = "2026-08-29T14:55:00.000Z";
publishedCutoffPayload.cutoffAt = "2026-08-29T15:00:00.000Z";
publishedCutoffPayload.t60LagMinutes = null;
(publishedCutoffPayload.authoritativeForecast as { release: string }).release = CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE;
const afterCutoffPayload = structuredClone(publishedCutoffPayload);
afterCutoffPayload.capturedAt = "2026-08-29T15:05:00.000Z";
const publishedCutoffStored: CfbForwardStoredEvidence = {
  ...priorT60Stored,
  id: "published-cutoff-row",
  stage: "unlocked",
  capturedAt: publishedCutoffPayload.capturedAt,
  payload: publishedCutoffPayload,
};
const afterCutoffStored: CfbForwardStoredEvidence = {
  ...publishedCutoffStored,
  id: "after-cutoff-row",
  capturedAt: afterCutoffPayload.capturedAt,
  payload: afterCutoffPayload,
};
const correctedScheduleAfterCutoffPayload = structuredClone(publishedCutoffPayload);
correctedScheduleAfterCutoffPayload.capturedAt = "2026-08-29T14:58:00.000Z";
correctedScheduleAfterCutoffPayload.game.scheduledStart = "2026-08-29T15:30:00.000Z";
const correctedScheduleAfterCutoffStored: CfbForwardStoredEvidence = {
  ...publishedCutoffStored,
  id: "corrected-schedule-after-cutoff-row",
  capturedAt: correctedScheduleAfterCutoffPayload.capturedAt,
  gameStartAt: correctedScheduleAfterCutoffPayload.game.scheduledStart,
  payload: correctedScheduleAfterCutoffPayload,
};
const recoveryCandidates = cfbTrackingCandidatesForRun(
  [publishedCutoffStored, afterCutoffStored, correctedScheduleAfterCutoffStored],
  [],
  "2026-08-29T17:00:00.000Z",
);
assert.equal(recoveryCandidates.length, 1);
assert.equal(recoveryCandidates[0]!.mode, "published_pregame_accuracy_recovery");
assert.equal(recoveryCandidates[0]!.payload.capturedAt, afterCutoffPayload.capturedAt, "recovery must use the latest immutable prediction published before kickoff, including after a provider kickoff correction");
assert.deepEqual(cfbTrackingCandidatesForRun([publishedCutoffStored], [], "2026-08-29T14:59:00.000Z"), [], "recovery must never write before a game starts while a real T-60 capture can still occur");
const placeholder = structuredClone(publishedCutoffPayload);
placeholder.capturedAt = "2026-08-28T12:00:00Z";
placeholder.game.scheduledStart = "2026-08-29T04:00:00Z";
const scheduled = structuredClone(publishedCutoffPayload);
scheduled.capturedAt = "2026-08-29T03:00:00Z";
scheduled.game.scheduledStart = "2026-08-29T20:30:00Z";
const scheduleBytes = JSON.stringify([placeholder, scheduled]);
assert.deepEqual(cfbTrackingCandidatesForRun([], [placeholder, scheduled], "2026-08-29T04:01:00Z"), [], "An expired opening placeholder cannot preempt the known future priced lock");
assert.deepEqual(cfbTrackingCandidatesForRun([], [placeholder, scheduled], "2026-08-29T20:31:00Z").map(c => c.payload), [scheduled], "After genuine kickoff the latest exact fixture remains recoverable");
const futureCapture = {...placeholder, capturedAt:"2026-08-29T21:00:00Z"};
assert.deepEqual(cfbTrackingCandidatesForRun([], [scheduled, futureCapture], "2026-08-29T20:31:00Z").map(c => c.payload), [scheduled], "Future evidence cannot supply current fixture authority");
const conflict = structuredClone(scheduled);
conflict.game.scheduledStart = "2026-08-29T04:00:00Z";
assert.deepEqual(cfbTrackingCandidatesForRun([], [placeholder, scheduled, conflict], "2026-08-29T20:31:00Z"), [], "Conflicting same-time fixture clocks cannot invent recovery authority");
const changedTeams = structuredClone(scheduled);
changedTeams.capturedAt = "2026-08-29T20:32:00Z";
changedTeams.game.home.id += 1;
changedTeams.decisions.publicationEnabled = false;
assert.deepEqual(cfbTrackingCandidatesForRun([], [scheduled, changedTeams], "2026-08-29T20:33:00Z"), [], "A stale different-team packet cannot borrow current fixture identity");
assert.equal(JSON.stringify([placeholder, scheduled]), scheduleBytes);
assert.equal(cfbTrackingCandidatesForRun([priorT60Stored], [scheduled], "2026-08-29T04:01:00Z")[0]?.mode, "official_t60", "Existing exact official locks retain precedence over recovery guards");
const publishedT60AccuracyPayload = structuredClone(publishedCutoffPayload) as CfbForwardEvidencePayload;
publishedT60AccuracyPayload.stage = "t60";
publishedT60AccuracyPayload.capturedAt = "2026-08-29T15:10:00.000Z";
publishedT60AccuracyPayload.cutoffAt = "2026-08-29T15:00:00.000Z";
publishedT60AccuracyPayload.t60LagMinutes = 10;
publishedT60AccuracyPayload.authoritativeForecast = {
  status: "market_anchor_unavailable_hold",
  release: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  candidateRelease: CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
  marketWeight: 0,
};
publishedT60AccuracyPayload.coverage.healthHolds = ["authoritative_market_anchor_unavailable"];
publishedT60AccuracyPayload.decisions.evaluatedBets = [];
publishedT60AccuracyPayload.decisions.heldMarkets = (["moneyline", "spread", "total"] as const).map((market) => ({
  market,
  reason: "authoritative_market_anchor_unavailable",
  reasonCodes: ["global_health_hold" as const],
}));
publishedT60AccuracyPayload.decisions.trackingEnabled = false;
const publishedT60AccuracyStored: CfbForwardStoredEvidence = {
  ...publishedCutoffStored,
  id: "published-t60-accuracy-lock",
  stage: "t60",
  capturedAt: publishedT60AccuracyPayload.capturedAt,
  payload: publishedT60AccuracyPayload,
};
assert.equal(isCfbPublishedT60AccuracyLockPayload(publishedT60AccuracyPayload), true);
const previousCoordinatorAccuracyLockPayload: CfbForwardEvidencePayload = {
  ...structuredClone(publishedT60AccuracyPayload),
  schemaRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as unknown as typeof publishedT60AccuracyPayload.schemaRelease,
  memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE as unknown as typeof publishedT60AccuracyPayload.memberRelease,
  decisions: {
    ...structuredClone(publishedT60AccuracyPayload.decisions),
    decisionRelease: CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE as unknown as typeof publishedT60AccuracyPayload.decisions.decisionRelease,
  },
};
assert.equal(
  isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload(previousCoordinatorAccuracyLockPayload),
  true,
  "the previous coordinator release's accuracy-only lock must remain immutable and readable",
);
assert.equal(
  isCfbPublishedT60AccuracyLockPayload(previousCoordinatorAccuracyLockPayload),
  false,
  "previous-release compatibility must remain separate from the current-release predicate",
);
const previousCoordinatorAccuracyLockStored: CfbForwardStoredEvidence = {
  ...publishedT60AccuracyStored,
  id: "previous-coordinator-t60-accuracy-lock",
  payload: previousCoordinatorAccuracyLockPayload,
};
const previousCoordinatorAccuracyCandidates = cfbTrackingCandidatesForRun(
  [previousCoordinatorAccuracyLockStored],
  [],
  "2026-08-29T15:20:00.000Z",
);
assert.equal(previousCoordinatorAccuracyCandidates.length, 1);
assert.equal(previousCoordinatorAccuracyCandidates[0]!.mode, "published_t60_accuracy_lock");
const previousCoordinatorAccuracyFixture = buildCfbMemberFixture(
  [previousCoordinatorAccuracyLockStored],
  "2026-08-29T15:20:00.000Z",
);
assert.equal(previousCoordinatorAccuracyFixture.snapshot.games[0]!.lockState, "locked");
assert.equal(
  previousCoordinatorAccuracyFixture.snapshot.games[0]!.footballProjection!.homeWinProbability,
  previousCoordinatorAccuracyLockPayload.decisions.forecast.homeWinProbability,
  "the previous coordinator accuracy-only lock must render its exact stored probability",
);
const accuracyLockCandidates = cfbTrackingCandidatesForRun(
  [publishedT60AccuracyStored],
  [],
  "2026-08-29T15:20:00.000Z",
);
assert.equal(accuracyLockCandidates.length, 1);
assert.equal(accuracyLockCandidates[0]!.mode, "published_t60_accuracy_lock");
assert.deepEqual(candidateTrackingMarkets(accuracyLockCandidates[0]!), ["moneyline", "spread", "total"]);
const accuracyLockFixture = buildCfbMemberFixture([publishedT60AccuracyStored], "2026-08-29T15:20:00.000Z");
assert.equal(accuracyLockFixture.snapshot.games[0]!.lockState, "locked", "a coherent on-time T-60 prediction card must freeze even when exact-price economics remain held");
assert.equal(accuracyLockFixture.snapshot.games[0]!.lockedAt, publishedT60AccuracyPayload.capturedAt);
const namedQuoteHeldT60AccuracyPayload = structuredClone(publishedT60AccuracyPayload) as CfbForwardEvidencePayload;
namedQuoteHeldT60AccuracyPayload.authoritativeForecast = {
  ...namedQuoteHeldT60AccuracyPayload.authoritativeForecast!,
  status: "market_sharp_applied",
  marketWeight: 0.75,
};
namedQuoteHeldT60AccuracyPayload.coverage.healthHolds = [];
namedQuoteHeldT60AccuracyPayload.decisions.heldMarkets = (["moneyline", "spread", "total"] as const).map((market) => ({
  market,
  reason: "named_target_quote_unavailable",
  reasonCodes: ["named_target_quote_unavailable" as const],
}));
assert.equal(
  isCfbPublishedT60AccuracyLockPayload(namedQuoteHeldT60AccuracyPayload),
  true,
  "a complete on-time T-60 forecast must freeze before kickoff when only the exact target quote is unavailable",
);
const namedQuoteHeldCandidates = cfbTrackingCandidatesForRun([{
  ...publishedT60AccuracyStored,
  id: "named-quote-held-t60-accuracy-lock",
  payload: namedQuoteHeldT60AccuracyPayload,
}], [], "2026-08-29T15:20:00.000Z");
assert.equal(namedQuoteHeldCandidates.length, 1);
assert.equal(namedQuoteHeldCandidates[0]!.mode, "published_t60_accuracy_lock");
assert.deepEqual(candidateTrackingMarkets(namedQuoteHeldCandidates[0]!), ["moneyline", "spread", "total"]);
const namedQuoteHeldFixture = buildCfbMemberFixture([{
  ...publishedT60AccuracyStored,
  id: "named-quote-held-t60-member-lock",
  payload: namedQuoteHeldT60AccuracyPayload,
}], "2026-08-29T15:20:00.000Z");
assert.equal(namedQuoteHeldFixture.snapshot.games[0]!.lockState, "locked");
assert.equal(namedQuoteHeldFixture.snapshot.games[0]!.lockedAt, namedQuoteHeldT60AccuracyPayload.capturedAt);
assert.equal(isCfbPublishedT60AccuracyLockPayload({
  ...publishedT60AccuracyPayload,
  coverage: { ...publishedT60AccuracyPayload.coverage, healthHolds: ["authoritative_market_anchor_unavailable", "away_model_team_profile_unavailable"] },
}), false, "a model-input health failure must never be reclassified as an accuracy lock");
const recoveryTracking = buildCfbPublishedPregameRecoveryRecords({ payload: publishedCutoffPayload, gameId: 9001 });
assert.deepEqual(recoveryTracking.map((row) => row.market), ["moneyline", "spread", "total"]);
assert.equal(recoveryTracking.every((row) => !row.held && row.no_bet && row.play_grade === "no_play"), true, "recovered predictions must remain accuracy-only No Play predictions, never Held rows");
assert.equal(recoveryTracking.every((row) => row.odds_american === null && row.edge === null && row.expected_value === null), true, "recovery must never reconstruct betting economics");
assert.equal(recoveryTracking.every((row) => row.prediction_source === "cfb_forward_evidence_published_pregame_accuracy_recovery"), true);
const evaluatedWithoutOutlookPayload = structuredClone(publishedCutoffPayload);
delete evaluatedWithoutOutlookPayload.decisions.marketOutlooks;
const evaluatedWithoutOutlookTracking = buildCfbPublishedPregameRecoveryRecords({
  payload: evaluatedWithoutOutlookPayload,
  gameId: 9001,
});
assert.deepEqual(
  evaluatedWithoutOutlookTracking.map((row) => row.market),
  ["spread", "total"],
  "an immutable exact-price prediction remains trackable when an older payload omitted the redundant outlook map",
);
assert.equal(
  evaluatedWithoutOutlookTracking.every((row) => row.odds_american === null && row.expected_value === null),
  true,
  "pregame recovery must strip betting economics even when the immutable prediction originally had a price",
);
assert.deepEqual(
  candidateTrackingMarkets(recoveryCandidates[0]!),
  ["moneyline", "spread", "total"],
  "every defined member prediction must be included in the lock denominator regardless of price availability",
);
const completeTrackingGame = recoveryTracking.map((row) => ({ ...row, external_id: 9101 }));
const incompleteTrackingGame = recoveryTracking
  .filter((row) => row.market === "moneyline")
  .map((row) => ({ ...row, external_id: 9102 }));
const isolatedTrackingPlan = planCfbTrackingRecordInsert({
  trackingGames: [9101, 9102].map((externalId) => ({
    externalId,
    decisions: (["moneyline", "spread", "total"] as const).map((market) => ({ market })),
  })),
  existingKeys: new Set<string>(),
  candidateRecords: [...completeTrackingGame, ...incompleteTrackingGame],
});
assert.deepEqual(
  isolatedTrackingPlan.records.map((row) => `${row.external_id}:${row.market}`),
  ["9101:moneyline", "9101:spread", "9101:total"],
  "an incomplete recovery game must not block a complete sibling game's three-market lock insert",
);
assert.deepEqual(
  isolatedTrackingPlan.missing,
  ["9102:moneyline", "9102:spread", "9102:total"],
  "an incomplete recovery game must remain explicitly missing rather than being partially written",
);
const missingAnchorRecovery = structuredClone(publishedCutoffPayload);
missingAnchorRecovery.decisions.marketOutlooks!.spread!.line = null;
missingAnchorRecovery.decisions.marketOutlooks!.total!.line = null;
assert.deepEqual(
  buildCfbPublishedPregameRecoveryRecords({ payload: missingAnchorRecovery, gameId: 9001 }).map((row) => row.market),
  ["moneyline"],
  "missing historical reference lines must stay missing instead of being fabricated",
);
const espnRecoveryPayload = structuredClone(missingAnchorRecovery);
espnRecoveryPayload.decisions.evaluatedBets = [];
espnRecoveryPayload.decisions.heldMarkets = (["moneyline", "spread", "total"] as const).map((market) => ({
  market,
  reason: "authoritative_market_anchor_unavailable",
  reasonCodes: ["global_health_hold" as const],
}));
espnRecoveryPayload.decisions.forecast = publishedForecast;
espnRecoveryPayload.authoritativeForecast = {
  status: "market_anchor_unavailable_hold",
  release: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  candidateRelease: CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
  marketWeight: 0,
};
espnRecoveryPayload.contextualEvidenceCapture = buildCfbForwardContextCapture({
  payload: espnRecoveryPayload,
  independentForecast: forecast,
  independentRelease: CFB_V1_WEEKLY_RUNTIME_RELEASE,
  authoritativeForecast: forecast,
  openingBooks: [],
})!;
const espnRecovery = buildCfbEspnOpeningRecoveryRecords({
  payload: espnRecoveryPayload,
  gameId: 9001,
  replayForecast: forecast,
  referenceLine: {
    release: CFB_ESPN_REFERENCE_LINE_RELEASE,
    provider: "espn",
    sportsbook: "DraftKings",
    providerEventId: "401000001",
    capturedAt: "2026-08-30T12:00:00.000Z",
    lineType: "opening",
    homeSpread: -7.5,
    awaySpread: 7.5,
    total: 47.5,
  },
});
assert.deepEqual(espnRecovery.map((row) => row.market), ["spread", "total"]);
assert.equal(espnRecovery.every((row) => row.no_bet && !row.held && row.odds_american === null && row.expected_value === null), true);
assert.equal(espnRecovery.every((row) => row.prediction_source === "cfb_forward_evidence_espn_opening_accuracy_recovery"), true);
const namedBookRecovery = buildCfbNamedBookLineRecoveryRecords({
  payload: espnRecoveryPayload,
  gameId: 9001,
  replayForecast: forecast,
});
assert.deepEqual(namedBookRecovery.map((row) => row.market), ["spread", "total"]);
assert.equal(namedBookRecovery.every((row) => row.no_bet && !row.held && row.odds_american === null && row.expected_value === null), true);
assert.equal(namedBookRecovery.every((row) => row.prediction_source === "cfb_forward_evidence_named_book_line_accuracy_recovery"), true);
assert.equal(namedBookRecovery.every((row) => row.source_quality === "authoritative_pmf_at_named_book_line"), true);
const postCaptureNamedLine = structuredClone(espnRecoveryPayload);
postCaptureNamedLine.market.current!.observedAt = new Date(Date.parse(postCaptureNamedLine.capturedAt) + 1).toISOString();
assert.throws(
  () => buildCfbNamedBookLineRecoveryRecords({ payload: postCaptureNamedLine, gameId: 9001, replayForecast: forecast }),
  /not coherent with its immutable pregame payload/,
  "named-book recovery must reject a quote observed after the immutable payload capture",
);
assert.deepEqual(
  candidateTrackingMarkets({
    payload: espnRecoveryPayload,
    mode: "published_pregame_accuracy_recovery",
    publishedPregamePayload: espnRecoveryPayload,
  }),
  ["moneyline", "spread", "total"],
  "stored named-book lines make the immutable spread and total predictions recoverable without their prices",
);
const lineLessRecoveryPayload = structuredClone(espnRecoveryPayload);
lineLessRecoveryPayload.market.current = null;
lineLessRecoveryPayload.market.currentBooks = [];
delete lineLessRecoveryPayload.market.displayBooks;
assert.deepEqual(
  candidateTrackingMarkets({
    payload: lineLessRecoveryPayload,
    mode: "published_pregame_accuracy_recovery",
    publishedPregamePayload: lineLessRecoveryPayload,
  }),
  ["moneyline"],
  "a game with no stored pregame spread or total line still locks its Moneyline prediction without fabricating markets",
);
const displayedLineRecoveryPayload = structuredClone(lineLessRecoveryPayload);
const displayedFallbackBooks: NcaafBookOdds[] = [
  { sportsbook: "betonline", observedAt: displayedLineRecoveryPayload.capturedAt },
  { sportsbook: "onexbet", observedAt: new Date(Date.parse(displayedLineRecoveryPayload.capturedAt) - 1_000).toISOString() },
].map(({ sportsbook, observedAt }) => ({
  providerGameId: displayedLineRecoveryPayload.game.providerGameId,
  provider: "sharpapi" as const,
  providerEventId: "ncaaf_test_event",
  sportsbook,
  observedAt,
  targetEligible: false,
  marketObservedAt: { spread: observedAt, total: observedAt },
  moneyline: null,
  spread: { awayLine: 20.5, awayPrice: -115, homeLine: -20.5, homePrice: -115 },
  total: { line: 55.5, overPrice: -115, underPrice: -115 },
}));
displayedLineRecoveryPayload.market.currentBooks = displayedFallbackBooks;
displayedLineRecoveryPayload.market.displayBooks = displayedFallbackBooks;
assert.deepEqual(
  candidateTrackingMarkets({
    payload: displayedLineRecoveryPayload,
    mode: "published_pregame_accuracy_recovery",
    publishedPregamePayload: displayedLineRecoveryPayload,
  }),
  ["moneyline", "spread", "total"],
  "paired immutable member-display lines must remain in the tracking denominator even when no target book is eligible",
);
const displayedLineRecovery = buildCfbDisplayedBookLineRecoveryRecords({
  payload: displayedLineRecoveryPayload,
  gameId: 9001,
  replayForecast: forecast,
});
assert.deepEqual(displayedLineRecovery.map((row) => row.market), ["spread", "total"]);
assert.equal(Math.abs(displayedLineRecovery.find((row) => row.market === "spread")!.line_value!), 20.5);
assert.equal(displayedLineRecovery.find((row) => row.market === "total")!.line_value, 55.5);
assert.equal(displayedLineRecovery.every((row) => row.no_bet && !row.held && row.play_grade === "no_play"), true);
assert.equal(displayedLineRecovery.every((row) => row.odds_american === null && row.market_probability === null && row.edge === null && row.expected_value === null), true);
assert.equal(displayedLineRecovery.every((row) => row.prediction_source === "cfb_forward_evidence_displayed_book_line_accuracy_recovery"), true);
const invalidDisplayedLinePayload = structuredClone(displayedLineRecoveryPayload);
invalidDisplayedLinePayload.market.displayBooks = invalidDisplayedLinePayload.market.displayBooks!.map((book, index) => ({
  ...book,
  providerGameId: index === 0 ? "wrong-event" : book.providerGameId,
  observedAt: index === 1 ? new Date(Date.parse(invalidDisplayedLinePayload.capturedAt) + 1).toISOString() : book.observedAt,
  marketObservedAt: index === 1
    ? {
      spread: new Date(Date.parse(invalidDisplayedLinePayload.capturedAt) + 1).toISOString(),
      total: new Date(Date.parse(invalidDisplayedLinePayload.capturedAt) + 1).toISOString(),
    }
    : book.marketObservedAt,
}));
assert.deepEqual(
  buildCfbDisplayedBookLineRecoveryRecords({ payload: invalidDisplayedLinePayload, gameId: 9001, replayForecast: forecast }),
  [],
  "displayed-line recovery must reject wrong-event and post-capture quotes instead of fabricating a denominator",
);
const noExtraMarketPlan = planCfbTrackingRecordInsert({
  trackingGames: [{ externalId: 9201, decisions: [{ market: "moneyline" }] }],
  existingKeys: new Set<string>(),
  candidateRecords: recoveryTracking.map((row) => ({ ...row, external_id: 9201 })),
});
assert.deepEqual(
  noExtraMarketPlan.records.map((row) => row.market),
  ["moneyline"],
  "tracking recovery must never insert an unplanned synthetic sibling market",
);
assert.throws(
  () => buildCfbEspnOpeningRecoveryRecords({
    payload: espnRecoveryPayload,
    gameId: 9001,
    replayForecast: { ...forecast, expectedHomePoints: forecast.expectedHomePoints + 1 },
    referenceLine: {
      release: CFB_ESPN_REFERENCE_LINE_RELEASE,
      provider: "espn",
      sportsbook: "DraftKings",
      providerEventId: "401000001",
      capturedAt: "2026-08-30T12:00:00.000Z",
      lineType: "opening",
      homeSpread: -7.5,
      awaySpread: 7.5,
      total: 47.5,
    },
  }),
  /immutable independent PMF replay mismatch/,
  "recovery must fail closed when any immutable forecast output differs even if the PMF hash is unchanged",
);
assert.throws(
  () => buildCfbPublishedPregameRecoveryRecords({ payload: { ...afterCutoffPayload, capturedAt: afterCutoffPayload.game.scheduledStart }, gameId: 9001 }),
  /supported immutable pregame prediction payload/,
);
assert.throws(
  () => buildCfbOfficialTrackingRecords({ payload: { ...marketScopedPayload, captureTiming: "late_first_observation" }, gameId: 9001 }),
  /eligible on-time T-60 evidence payload/,
);
assert.throws(
  () => buildCfbOfficialTrackingRecords({ payload: { ...marketScopedPayload, decisions: { ...marketScopedPayload.decisions, evaluatedBets: [] } }, gameId: 9001 }),
  /one to three exact-price market decisions/,
);

const openingPlan = planCfbForwardEvidenceCaptures({ games: [game], existing: [], capturedAt: "2026-08-25T16:00:00.000Z" });
assert.deepEqual(openingPlan.map((row) => row.stage), ["opening"]);
assert.equal(determineCfbForwardCollectionNeed({ existing: [], now: observedAt }).reason, "opening_seed");
const farFutureNeed = determineCfbForwardCollectionNeed({ existing: [evidenceAt("opening", "2026-08-25T16:00:00.000Z")], now: "2026-08-25T17:00:00.000Z" });
assert.deepEqual(farFutureNeed, { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: 60 }, "CFB games refresh hourly even beyond 48 hours so available market data cannot wait six hours");
const within48HourlyNeed = determineCfbForwardCollectionNeed({ existing: [evidenceAt("opening", "2026-08-27T19:00:00.000Z")], now: "2026-08-27T20:00:00.000Z" });
assert.deepEqual(within48HourlyNeed, { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: 60 }, "CFB refreshes hourly once kickoff is within 48 hours");
const exact48HourlyNeed = determineCfbForwardCollectionNeed({ existing: [evidenceAt("opening", "2026-08-27T15:00:00.000Z")], now: "2026-08-27T16:00:00.000Z" });
assert.deepEqual(exact48HourlyNeed, { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: 60 }, "the exact 48-hour boundary uses the hourly cadence");
const within24HourlyNeed = determineCfbForwardCollectionNeed({ existing: [evidenceAt("opening", "2026-08-28T19:00:00.000Z")], now: "2026-08-28T20:00:00.000Z" });
assert.deepEqual(within24HourlyNeed, { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: 60 }, "CFB refreshes hourly once kickoff is within 24 hours");
const farGame: NcaafGame = { ...game, providerGameId: "far-game", scheduledStart: "2026-08-31T20:00:00.000Z" };
const farEvidenceBase = evidenceAt("opening", "2026-08-28T19:00:00.000Z");
const farEvidence: CfbForwardStoredEvidence = {
  ...farEvidenceBase,
  id: "far-game-opening",
  providerGameId: farGame.providerGameId,
  gameStartAt: farGame.scheduledStart,
  payload: { ...farEvidenceBase.payload, game: farGame },
};
assert.deepEqual(
  cfbForwardReleaseRefreshNeed([farEvidence], "2026-08-28T20:00:00.000Z"),
  { collect: true, reason: "release_refresh_due", cadenceMinutes: 0 },
  "a newly deployed contextual capture release must seed immediately instead of waiting for the six-hour far-slate cadence",
);
const currentCaptureEvidence = structuredClone(farEvidence);
currentCaptureEvidence.payload.contextualEvidenceCapture = buildCfbForwardContextCapture({
  payload: currentCaptureEvidence.payload,
  independentForecast: forecast,
  independentRelease: CFB_V1_WEEKLY_RUNTIME_RELEASE,
  authoritativeForecast,
  openingBooks: [],
})!;
const staleCollectorEvidence = structuredClone(currentCaptureEvidence);
staleCollectorEvidence.payload.collectorRelease = "cfb_forward_evidence_collector_stale_test" as typeof CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE;
assert.deepEqual(
  cfbForwardReleaseRefreshNeed([staleCollectorEvidence], "2026-08-28T20:00:00.000Z"),
  { collect: true, reason: "release_refresh_due", cadenceMinutes: 0 },
  "a newly deployed market-input collector must refresh upcoming games immediately",
);
assert.equal(
  cfbForwardReleaseRefreshNeed([currentCaptureEvidence], "2026-08-28T20:00:00.000Z"),
  null,
  "a current contextual capture must return to the ordinary bounded collection cadence",
);
const unseededFcsEvidence = structuredClone(currentCaptureEvidence);
unseededFcsEvidence.payload.game.away.fbs = false;
unseededFcsEvidence.payload.game.home.fbs = false;
unseededFcsEvidence.payload.market.currentBooks = [];
unseededFcsEvidence.payload.market.displayBooks = [];
unseededFcsEvidence.payload.requestBudget.theOddsApi = 0;
assert.equal(
  cfbTheOddsApiProviderSeedNeeded(unseededFcsEvidence, "2026-08-28T20:00:00.000Z"),
  false,
  "a far-window unresolved provider gap must respect the twelve-hour paid retry cadence",
);
const recentlyEvaluatedFcsEvidence = structuredClone(unseededFcsEvidence);
recentlyEvaluatedFcsEvidence.capturedAt = "2026-08-28T19:55:00.000Z";
recentlyEvaluatedFcsEvidence.payload.capturedAt = recentlyEvaluatedFcsEvidence.capturedAt;
assert.equal(
  cfbTheOddsApiProviderSeedNeeded(recentlyEvaluatedFcsEvidence, "2026-08-28T20:00:00.000Z"),
  false,
  "a zero-request fallback evaluation must not reopen the complete provider bundle five minutes later",
);
assert.equal(
  cfbForwardReleaseRefreshNeed([recentlyEvaluatedFcsEvidence], "2026-08-28T20:00:00.000Z"),
  null,
  "the five-minute T-60 scheduler must not become a paid-provider retry loop",
);
const t60DueDuringProviderCooldown = structuredClone(recentlyEvaluatedFcsEvidence);
t60DueDuringProviderCooldown.gameStartAt = "2026-08-28T21:00:00.000Z";
t60DueDuringProviderCooldown.payload.game.scheduledStart = t60DueDuringProviderCooldown.gameStartAt;
assert.deepEqual(
  resolveCfbForwardCollectionNeed({
    ordinaryNeed: determineCfbForwardCollectionNeed({
      existing: [t60DueDuringProviderCooldown],
      now: "2026-08-28T20:00:00.000Z",
    }),
    releaseNeed: cfbForwardReleaseRefreshNeed([t60DueDuringProviderCooldown], "2026-08-28T20:00:00.000Z"),
  }),
  { collect: true, reason: "t60_due", cadenceMinutes: null },
  "a due T-60 capture must remain immediate while the paid-provider retry is cooling down",
);
assert.equal(
  cfbTheOddsApiProviderSeedNeeded(recentlyEvaluatedFcsEvidence, "2026-08-29T07:55:00.000Z"),
  true,
  "an unresolved far-window provider seed must become eligible again at the twelve-hour cadence",
);
assert.deepEqual(
  cfbForwardReleaseRefreshNeed([unseededFcsEvidence], "2026-08-28T20:00:00.000Z"),
  null,
  "a far-window FCS price gap must not bypass the bounded twelve-hour paid-provider retry cadence",
);
assert.deepEqual(
  cfbForwardReleaseRefreshNeed([unseededFcsEvidence], "2026-08-29T07:00:00.000Z"),
  { collect: true, reason: "provider_seed_due", cadenceMinutes: 0 },
  "a far-window FCS price gap becomes due after twelve hours",
);
const attemptedFcsEvidence = structuredClone(unseededFcsEvidence);
attemptedFcsEvidence.payload.requestBudget.theOddsApi = 1;
assert.equal(cfbTheOddsApiProviderSeedNeeded(attemptedFcsEvidence, "2026-08-28T20:00:00.000Z"), false, "a recorded provider attempt prevents repeat seeding");
assert.equal(cfbForwardReleaseRefreshNeed([attemptedFcsEvidence], "2026-08-28T20:00:00.000Z"), null);
assert.equal(cfbTheOddsApiProviderSeedNeeded(unseededFcsEvidence, unseededFcsEvidence.gameStartAt), false, "a started game can never enter the immediate seed path");
assert.equal(cfbTheOddsApiProviderSeedNeeded(currentCaptureEvidence, "2026-08-28T20:00:00.000Z"), false, "FBS games remain outside the FCS fallback seed");
const mixedCadencePlans = planCfbForwardEvidenceCaptures({
  games: [game, farGame],
  existing: [evidenceAt("opening", "2026-08-28T19:00:00.000Z"), farEvidence],
  capturedAt: "2026-08-28T20:00:00.000Z",
});
assert.deepEqual(mixedCadencePlans.map((plan) => plan.game.providerGameId), [game.providerGameId, farGame.providerGameId], "every unlocked CFB game receives the same hourly provider freshness cadence");
const mixedCollectionNeed = determineCfbForwardCollectionNeed({
  existing: [evidenceAt("opening", "2026-08-28T19:30:00.000Z"), { ...farEvidence, capturedAt: "2026-08-28T13:00:00.000Z", payload: { ...farEvidence.payload, capturedAt: "2026-08-28T13:00:00.000Z" } }],
  now: "2026-08-28T20:00:00.000Z",
});
assert.deepEqual(mixedCollectionNeed, { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: 60 }, "a due distant game cannot be masked by a newer near-game observation");
const deferredReferenceEvidence = structuredClone(farEvidence);
deferredReferenceEvidence.payload.schemaRelease = CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE;
deferredReferenceEvidence.payload.memberRelease = CFB_FORWARD_MEMBER_RELEASE;
deferredReferenceEvidence.payload.market.playbookLine = null;
deferredReferenceEvidence.payload.market.espnReferenceLine = null;
deferredReferenceEvidence.payload.coverage.availabilityWarnings = ["espn_reference_line_deferred"];
const unavailableReferenceGame = { ...farGame, providerGameId: "unavailable-reference-game", scheduledStart: "2026-08-31T21:00:00.000Z" };
const unavailableReferenceEvidence = structuredClone(deferredReferenceEvidence);
unavailableReferenceEvidence.providerGameId = unavailableReferenceGame.providerGameId;
unavailableReferenceEvidence.gameStartAt = unavailableReferenceGame.scheduledStart;
unavailableReferenceEvidence.payload.game = unavailableReferenceGame;
unavailableReferenceEvidence.payload.coverage.availabilityWarnings = ["espn_reference_line_unavailable"];
assert.equal(cfbReferenceCompletionNeeded(deferredReferenceEvidence, "2026-08-28T20:00:00.000Z"), true, "a deferred exact-event reference must request the next bounded completion batch");
assert.equal(cfbReferenceCompletionNeeded(unavailableReferenceEvidence, "2026-08-28T20:00:00.000Z"), false, "a provider-confirmed not-yet-published opening must wait for the ordinary refresh cadence");
assert.deepEqual(
  selectCfbEspnReferenceGames({
    games: [unavailableReferenceGame, farGame],
    latestByGame: new Map([
      [farGame.providerGameId, deferredReferenceEvidence],
      [unavailableReferenceGame.providerGameId, unavailableReferenceEvidence],
    ]),
    maximum: 1,
  }).map((candidate) => candidate.providerGameId),
  [farGame.providerGameId],
  "the cursor must advance deferred games before retrying a known unavailable opening",
);
const lateT60 = planCfbForwardEvidenceCaptures({ games: [game], existing: [evidenceAt("opening", "2026-08-25T16:00:00.000Z")], capturedAt: "2026-08-29T15:21:00.000Z" });
assert.equal(lateT60[0]?.stage, "t60");
assert.equal(lateT60[0]?.t60LagMinutes, 21);
assert.ok((lateT60[0]?.t60LagMinutes ?? 0) > CFB_T60_MAX_CAPTURE_LAG_MINUTES);
assert.deepEqual(determineCfbForwardCollectionNeed({ existing: [evidenceAt("opening", "2026-08-29T14:00:00.000Z")], now: "2026-08-29T15:00:00.000Z" }), { collect: true, reason: "t60_due", cadenceMinutes: null }, "T-60 is an event-triggered lock, not a 15-minute collection cadence");
const openingIncompleteAtT60 = evidenceAt("opening", "2026-08-29T14:00:00.000Z");
openingIncompleteAtT60.payload.slateGameCount = 2;
const t60NeedDespiteIncompleteOpening = determineCfbForwardCollectionNeed({
  existing: [openingIncompleteAtT60],
  now: "2026-08-29T15:00:00.000Z",
});
assert.deepEqual(
  t60NeedDespiteIncompleteOpening,
  { collect: true, reason: "t60_due", cadenceMinutes: null },
  "a due immutable T-60 must outrank incomplete opening enrichment elsewhere on the slate",
);
assert.deepEqual(
  resolveCfbForwardCollectionNeed({
    ordinaryNeed: t60NeedDespiteIncompleteOpening,
    releaseNeed: { collect: true, reason: "reference_line_completion_due", cadenceMinutes: 0 },
  }),
  t60NeedDespiteIncompleteOpening,
  "reference completion cannot override a due T-60 lock",
);
const dueT60Plans = planCfbForwardEvidenceCaptures({
  games: [game],
  existing: [openingIncompleteAtT60],
  capturedAt: "2026-08-29T15:00:00.000Z",
});
assert.equal(dueT60Plans[0]?.stage, "t60");
assert.equal(
  filterCfbForwardCapturePlansForNeed({
    plans: dueT60Plans,
    ordinaryDueGameIds: new Set(),
    needReason: "reference_line_completion_due",
    latestByGame: new Map([[game.providerGameId, openingIncompleteAtT60]]),
    now: "2026-08-29T15:00:00.000Z",
  })[0]?.stage,
  "t60",
  "reference-completion filtering must preserve every due T-60 plan",
);
assert.equal(
  filterCfbForwardCapturePlansForNeed({
    plans: dueT60Plans,
    ordinaryDueGameIds: new Set(),
    needReason: "provider_seed_due",
    latestByGame: new Map([[game.providerGameId, openingIncompleteAtT60]]),
    now: "2026-08-29T15:00:00.000Z",
  })[0]?.stage,
  "t60",
  "provider-seed filtering must preserve every due T-60 plan",
);
const seedOnlyGame: NcaafGame = {
  ...farGame,
  providerGameId: "seed-only-fcs-game",
  away: { ...farGame.away, fbs: false },
  home: { ...farGame.home, fbs: false },
};
const seedOnlyEvidence = structuredClone(unseededFcsEvidence);
seedOnlyEvidence.providerGameId = seedOnlyGame.providerGameId;
seedOnlyEvidence.gameStartAt = seedOnlyGame.scheduledStart;
seedOnlyEvidence.capturedAt = "2026-08-28T19:30:00.000Z";
seedOnlyEvidence.payload.game = seedOnlyGame;
seedOnlyEvidence.payload.capturedAt = seedOnlyEvidence.capturedAt;
const cadenceDueGame: NcaafGame = { ...farGame, providerGameId: "cadence-due-fbs-game" };
const cadenceDueEvidence = structuredClone(currentCaptureEvidence);
cadenceDueEvidence.providerGameId = cadenceDueGame.providerGameId;
cadenceDueEvidence.gameStartAt = cadenceDueGame.scheduledStart;
cadenceDueEvidence.capturedAt = "2026-08-28T18:30:00.000Z";
cadenceDueEvidence.payload.game = cadenceDueGame;
cadenceDueEvidence.payload.capturedAt = cadenceDueEvidence.capturedAt;
const cadenceFreshGame: NcaafGame = { ...farGame, providerGameId: "cadence-fresh-fbs-game" };
const cadenceFreshEvidence = structuredClone(currentCaptureEvidence);
cadenceFreshEvidence.providerGameId = cadenceFreshGame.providerGameId;
cadenceFreshEvidence.gameStartAt = cadenceFreshGame.scheduledStart;
cadenceFreshEvidence.capturedAt = "2026-08-28T19:30:00.000Z";
cadenceFreshEvidence.payload.game = cadenceFreshGame;
cadenceFreshEvidence.payload.capturedAt = cadenceFreshEvidence.capturedAt;
const completionExisting = [seedOnlyEvidence, cadenceDueEvidence, cadenceFreshEvidence];
const completionGames = [seedOnlyGame, cadenceDueGame, cadenceFreshGame];
const forcedCompletionPlans = planCfbForwardEvidenceCaptures({
  games: completionGames,
  existing: completionExisting,
  capturedAt: "2026-08-28T20:00:00.000Z",
  unlockedCadenceMinutesOverride: 0,
});
const ordinaryCompletionPlans = planCfbForwardEvidenceCaptures({
  games: completionGames,
  existing: completionExisting,
  capturedAt: "2026-08-28T20:00:00.000Z",
});
assert.deepEqual(
  filterCfbForwardCapturePlansForNeed({
    plans: forcedCompletionPlans,
    ordinaryDueGameIds: new Set(ordinaryCompletionPlans.map((plan) => plan.game.providerGameId)),
    needReason: "provider_seed_due",
    latestByGame: new Map(completionExisting.map((row) => [row.providerGameId, row])),
    now: "2026-08-28T20:00:00.000Z",
  }).map((plan) => plan.game.providerGameId).sort(),
  [cadenceDueGame.providerGameId],
  "a cooling provider seed must stay excluded without starving an FBS game whose ordinary hourly refresh is due",
);
const referenceOnlyEvidence = structuredClone(seedOnlyEvidence);
referenceOnlyEvidence.payload.game.away.fbs = true;
referenceOnlyEvidence.payload.market.playbookLine = null;
referenceOnlyEvidence.payload.market.espnReferenceLine = null;
referenceOnlyEvidence.payload.coverage.availabilityWarnings = ["espn_reference_line_deferred"];
assert.deepEqual(
  filterCfbForwardCapturePlansForNeed({
    plans: forcedCompletionPlans,
    ordinaryDueGameIds: new Set(ordinaryCompletionPlans.map((plan) => plan.game.providerGameId)),
    needReason: "reference_line_completion_due",
    latestByGame: new Map([
      ...completionExisting.map((row) => [row.providerGameId, row] as const),
      [seedOnlyGame.providerGameId, referenceOnlyEvidence],
    ]),
    now: "2026-08-28T20:00:00.000Z",
  }).map((plan) => plan.game.providerGameId).sort(),
  [cadenceDueGame.providerGameId, seedOnlyGame.providerGameId].sort(),
  "reference completion must not starve a game whose ordinary hourly refresh is already due",
);
const isolatedTrackingFailure = await runCfbOfficialTrackingSafely(async () => {
  throw new Error("historical row is ineligible");
});
assert.equal(isolatedTrackingFailure.trackingAttempted, true);
assert.match(isolatedTrackingFailure.trackingError ?? "", /^official_tracking_failed:historical row is ineligible$/);
assert.equal(isolatedTrackingFailure.trackingRecordsInserted, 0, "a malformed historical tracking row is isolated instead of aborting publication");

const legacyHeldT60Base = evidenceAt("t60", "2026-08-29T15:54:00.000Z");
const legacyHeldT60: CfbForwardStoredEvidence = {
  ...legacyHeldT60Base,
  payload: {
    ...legacyHeldT60Base.payload,
    schemaRelease: CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as typeof CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    stage: "t60",
    t60LagMinutes: 54,
    coverage: { ...legacyHeldT60Base.payload.coverage, healthHolds: ["t60_capture_late"] },
    decisions: { ...legacyHeldT60Base.payload.decisions, evaluatedBets: [], trackingEnabled: false },
  },
};
const planningWithoutLegacyHold = cfbLockPlanningEvidence([evidenceAt("opening", "2026-08-28T20:00:00.000Z"), legacyHeldT60]);
assert.equal(planningWithoutLegacyHold.some((row) => row.stage === "t60"), false, "a held prior-release T-60 cannot satisfy the active release lock boundary");
assert.equal(planCfbForwardEvidenceCaptures({ games: [game], existing: planningWithoutLegacyHold, capturedAt: "2026-08-29T15:55:00.000Z" })[0]?.stage, "t60");
const validPriorT60: CfbForwardStoredEvidence = {
  ...legacyHeldT60,
  capturedAt: lockedAt,
  payload: {
    ...payload,
    schemaRelease: CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE as typeof CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  },
};
assert.equal(cfbLockPlanningEvidence([validPriorT60]).length, 1, "a genuinely valid immutable prior-release T-60 remains frozen and blocks a replacement lock");
const currentHeldT60: CfbForwardStoredEvidence = {
  ...legacyHeldT60,
  payload: { ...legacyHeldT60.payload, schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE },
};
assert.equal(cfbLockPlanningEvidence([currentHeldT60]).length, 1, "an active-release held T-60 remains terminal for that release and cannot be appended twice");

const playbookLine = normalizeCfbPlaybookLine({ lineSourceTier: "tier1", lines: { spread: { home: -7.5, away: 7.5 }, total: 47.5, moneyline: { home: -330, away: 260 } } }, observedAt);
assert.deepEqual(playbookLine && { home: playbookLine.homeSpread, away: playbookLine.awaySpread, total: playbookLine.total }, { home: -7.5, away: 7.5, total: 47.5 });
const playbookSplits = normalizeCfbPlaybookSplits(playbookRaw(), observedAt);
assert.equal(playbookSplits?.moneyline.homeMoneyPct, 90);
assert.equal(playbookSplits?.spread.awayBetsPct, 29);
assert.equal(playbookSplits?.total.overMoneyPct, 27);
assert.equal(playbookSplits?.total.underBetsPct, 65);

const requestedUrls: string[] = [];
const qbResult = await fetchBalldontlieNcaafQuarterbacks({
  teams: [{ id: 10, abbreviation: "UNC" }],
  previousSeason: 2025,
  capturedAt: observedAt,
  apiKey: "test",
  fetchImpl: (async (input: URL | RequestInfo) => {
    const url = String(input);
    requestedUrls.push(url);
    if (url.includes("/players/active")) return Response.json({ data: [
      { id: 101, first_name: "Experienced", last_name: "QB", position_abbreviation: "QB", jersey_number: "7", team: { id: 10 } },
      { id: 102, first_name: "Backup", last_name: "QB", position_abbreviation: "QB", jersey_number: "12", team: { id: 10 } },
    ], meta: { next_cursor: null } });
    return Response.json({ data: [
      { player: { id: 101 }, passing_attempts: 310, passing_yards: 2600 },
      { player: { id: 102 }, passing_attempts: 22, passing_yards: 150 },
    ], meta: { next_cursor: null } });
  }) as typeof fetch,
});
assert.equal(qbResult.providerRequests, 2);
assert.equal(qbResult.byTeamId.get(10)?.expectedStartingQuarterback?.name, "Experienced QB");
assert.equal(qbResult.byTeamId.get(10)?.starterStatus, "projected");
assert.equal(requestedUrls.every((url) => url.startsWith("https://api.balldontlie.io/ncaaf/v1/")), true);

const launchTeams = [
  { id: 10, abbreviation: "UNC" },
  { id: 43, abbreviation: "TCU" },
  { id: 101, abbreviation: "SJSU" },
  { id: 63, abbreviation: "USC" },
  { id: 9, abbreviation: "NCSU" },
  { id: 15, abbreviation: "UVA" },
  { id: 68, abbreviation: "JXST" },
  { id: 183, abbreviation: "NDSU" },
  { id: 146, abbreviation: "SAC" },
  { id: 85, abbreviation: "EMU" },
  { id: 97, abbreviation: "HAW" },
  { id: 13, abbreviation: "STAN" },
  { id: 74, abbreviation: "NMSU" },
  { id: 5, abbreviation: "FSU" },
  { id: 22, abbreviation: "MEM" },
  { id: 102, abbreviation: "UNLV" },
];
const launchRosterUrls: string[] = [];
const launchQbs = await fetchBalldontlieNcaafQuarterbacks({
  teams: launchTeams,
  previousSeason: 2025,
  capturedAt: observedAt,
  apiKey: "test",
  fetchImpl: (async (input: URL | RequestInfo) => {
    const url = new URL(String(input));
    launchRosterUrls.push(url.toString());
    if (url.pathname.endsWith("/players/active")) {
      const requestedTeamIds = url.searchParams.getAll("team_ids[]");
      assert.equal(requestedTeamIds.length, 1, "active roster requests must be scoped to one exact slate team");
      const teamId = Number(requestedTeamIds[0]);
      assert.ok(launchTeams.some((team) => team.id === teamId));
      return Response.json({ data: [{ id: teamId * 100, first_name: `QB${teamId}`, last_name: "Starter", position_abbreviation: "QB", team: { id: teamId } }], meta: { next_cursor: null } });
    }
    const requestedPlayerIds = url.searchParams.getAll("player_ids[]").map(Number);
    assert.equal(requestedPlayerIds.length, launchTeams.length);
    return Response.json({ data: requestedPlayerIds.map((playerId) => ({ player: { id: playerId }, passing_attempts: playerId, passing_yards: playerId * 8 })), meta: { next_cursor: null } });
  }) as typeof fetch,
});
assert.equal(launchQbs.byTeamId.size, 16);
assert.equal(launchQbs.providerRequests, 17, "the exact eight-game launch slate must use 16 team-scoped roster calls plus one QB-stat call when each fits one page");
assert.equal(launchRosterUrls.filter((url) => url.includes("/players/active")).length, 16);
assert.ok(launchQbs.providerRequests <= 34, "the launch slate must remain inside the hard 34-call QB-context budget");

let boundedFailureRequests = 0;
await assert.rejects(
  fetchBalldontlieNcaafQuarterbacks({
    teams: [{ id: 10, abbreviation: "UNC" }],
    previousSeason: 2025,
    capturedAt: observedAt,
    apiKey: "test",
    activeRosterPagesPerTeam: 2,
    statsPageBudget: 1,
    maxProviderRequests: 3,
    fetchImpl: (async () => {
      boundedFailureRequests += 1;
      return Response.json({ data: [{ id: 101, first_name: "QB", last_name: "One", position_abbreviation: "QB", team: { id: 10 } }], meta: { next_cursor: boundedFailureRequests } });
    }) as typeof fetch,
  }),
  /\/players\/active exceeded its pagination budget/,
);
assert.equal(boundedFailureRequests, 2, "team-scoped pagination must fail closed at its declared per-team page limit");

await assert.rejects(
  fetchBalldontlieNcaafQuarterbacks({
    teams: [{ id: 10, abbreviation: "UNC" }],
    previousSeason: 2025,
    capturedAt: observedAt,
    apiKey: "test",
    fetchImpl: (async () => Response.json({ data: [{ id: 999, first_name: "Wrong", last_name: "Team", position_abbreviation: "QB", team: { id: 43 } }], meta: { next_cursor: null } })) as typeof fetch,
  }),
  /returned team 43 for team-scoped request 10/,
);

const writerSource = readFileSync(path.join(process.cwd(), "lib/services/football/cfbForwardEvidenceWriter.ts"), "utf8");
const memberSnapshotStoreSource = readFileSync(path.join(process.cwd(), "lib/services/football/cfbForwardMemberSnapshotStore.ts"), "utf8");
const sharpOddsSource = readFileSync(path.join(process.cwd(), "lib/services/football/cfbSharpApiOdds.ts"), "utf8");
const owlsProviderSource = readFileSync(path.join(process.cwd(), "lib/services/football/cfbOwlsProvider.ts"), "utf8");
const cfbRouteSource = readFileSync(path.join(process.cwd(), "app/api/cron/cfb-forward-evidence/route.ts"), "utf8");
const quarterbackCollectionIndex = writerSource.indexOf("fetchBalldontlieNcaafQuarterbacks");
const owlsCaptureIndex = writerSource.indexOf("fetchCfbOwlsProvider({");
const coherenceIndex = writerSource.indexOf("assertFootballCrossMarketCoherence({");
const evidenceAppendIndex = writerSource.lastIndexOf("appendCfbForwardEvidence(");
const memberSnapshotPublishIndex = writerSource.indexOf("const memberSnapshot = await refreshCompactMemberSnapshot", evidenceAppendIndex);
const officialTrackingIndex = writerSource.indexOf("const tracking = await writeOfficialTrackingSafely", evidenceAppendIndex);
assert.ok(quarterbackCollectionIndex >= 0 && evidenceAppendIndex > quarterbackCollectionIndex, "the writer must finish bounded QB collection before its sole evidence append");
assert.equal(
  resolveCfbGameUpsertStatus({ existingStatus: "final", incomingStatus: "scheduled" }),
  "final",
  "a stale forward payload must not regress an already-final CFB game",
);
assert.equal(
  resolveCfbGameUpsertStatus({ existingStatus: "STATUS_FINAL", incomingStatus: "in_progress" }),
  "final",
  "an already-final CFB game must remain terminal across provider status formats",
);
assert.equal(
  resolveCfbGameUpsertStatus({ existingStatus: "in_progress", incomingStatus: "scheduled" }),
  "in_progress",
  "a stale scheduled payload must not move an active CFB game backward",
);
assert.equal(
  resolveCfbGameUpsertStatus({ existingStatus: "scheduled", incomingStatus: "final" }),
  "final",
  "a current terminal provider status must still advance the stored game",
);
assert.equal(
  resolveCfbGameUpsertStatus({ existingStatus: "postponed", incomingStatus: "scheduled" }),
  "scheduled",
  "a legitimately rescheduled CFB game must be allowed back onto the schedule",
);
assert.match(writerSource, /select\("external_id,status"\)/, "the writer must read persisted game status before its upsert");
assert.match(writerSource, /resolveCfbGameUpsertStatus/, "the writer must apply terminal-status immutability before its upsert");
assert.ok(
  evidenceAppendIndex < memberSnapshotPublishIndex && memberSnapshotPublishIndex < officialTrackingIndex,
  "append-only evidence and member lock publication must complete before fallible historical tracking",
);
assert.match(writerSource, /const need = resolveCfbForwardCollectionNeed\(\{[\s\S]*ordinaryNeed,[\s\S]*releaseNeed: cfbForwardReleaseRefreshNeed\(existing, args\.now\),[\s\S]*\}\);/, "release refresh may outrank ordinary cadence but must pass through the immutable T-60 priority resolver");
assert.match(writerSource, /contextualEvidenceCapture\?\.release !== CFB_FORWARD_CONTEXT_CAPTURE_RELEASE/, "a new evidence-only capture release must seed without waiting for ordinary far-slate cadence");
assert.match(writerSource, /need\.reason === "provider_seed_due"/, "the sole leased writer must admit the one-time paid-provider seed through its existing capture planner");
assert.ok(owlsCaptureIndex >= 0 && evidenceAppendIndex > owlsCaptureIndex, "the writer must finish its bounded Owls capture before its sole evidence append");
assert.match(writerSource, /reconcileCfbNearTiePmfWinnerCoherence\(marketReader\.forecast\)/, "the complete professional market reader may be changed only by the narrow same-PMF winner-coherence invariant");
assert.match(writerSource, /auditDisableNearTiePmfCoherence/, "the near-tie invariant must retain a read-only same-input rollback comparator");
assert.match(writerSource, /finalWinnerCoordinatorApplied: false/, "the incompatible final-winner coordinator must not alter future unlocked forecasts");
assert.match(writerSource, /finalWinnerCoordinatorWouldApply: finalWinnerCoordinator\.applied/, "the held coordinator must retain explicit would-apply telemetry for retraining");
assert.match(writerSource, /\? "full_product_compatibility_hold"/, "a would-be coordinator cross must be labeled as a full-product compatibility hold");
assert.doesNotMatch(writerSource, /const forecast = coordinatorTargetBookStable/, "the held coordinator must not retain a hidden forecast-application path");
const fallbackSelection = selectCfbSharpFallbackGames({
  games: Array.from({ length: 30 }, (_, index) => ({
    ...game,
    providerGameId: String(index + 1),
    scheduledStart: new Date(Date.parse(game.scheduledStart) + index * 60_000).toISOString(),
  })),
  trustedEventIdsByGame: Object.fromEntries(Array.from({ length: 10 }, (_, index) => [String(index + 1), `trusted-${index + 1}`])),
  maximum: 24,
});
assert.equal(fallbackSelection.length, 24, "week-ahead enrichment must remain inside its per-run exact-game budget");
assert.deepEqual(fallbackSelection.slice(0, 20).map((value) => value.providerGameId), Array.from({ length: 20 }, (_, index) => String(index + 11)), "games without retained canonical identities must rotate ahead of already-enriched games");
assert.equal(fallbackSelection.some((value) => value.providerGameId === "1"), true, "remaining capacity may refresh an already-enriched game after every unseeded game is selected");
const zeroPricePriorityGames = Array.from({ length: 30 }, (_, index) => ({
  ...game,
  providerGameId: String(index + 1),
  scheduledStart: new Date(Date.parse(game.scheduledStart) + index * 60_000).toISOString(),
}));
const partialCoverageBook = {
  ...payload.market.currentBooks[0]!,
  spread: null,
  total: null,
};
const zeroPricePrioritySelection = selectCfbSharpFallbackGames({
  games: zeroPricePriorityGames,
  trustedEventIdsByGame: Object.fromEntries(Array.from({ length: 6 }, (_, index) => [String(index + 25), `trusted-zero-${index + 25}`])),
  currentBooksByGame: Object.fromEntries(Array.from({ length: 24 }, (_, index) => [String(index + 1), [{ ...partialCoverageBook, providerGameId: String(index + 1) }]])),
  maximum: 6,
});
assert.deepEqual(
  zeroPricePrioritySelection.map((value) => value.providerGameId),
  ["25", "26", "27", "28", "29", "30"],
  "games with zero paired prices must be attempted before priced games that merely need broader consensus",
);
const latestFallbackAttempts = new Map<string, CfbForwardStoredEvidence>(Array.from({ length: 30 }, (_, index) => {
  const providerGameId = String(index + 1);
  const deferred = index >= 24;
  const rowPayload = structuredClone(payload);
  rowPayload.game.providerGameId = providerGameId;
  rowPayload.coverage.availabilityWarnings = deferred
    ? [...rowPayload.coverage.availabilityWarnings, "sharpapi_odds_fallback_deferred"]
    : rowPayload.coverage.availabilityWarnings.filter((warning) => warning !== "sharpapi_odds_fallback_deferred");
  return [providerGameId, {
    ...evidence,
    id: `fallback-attempt-${providerGameId}`,
    providerGameId,
    payloadSha256: hashCfbForwardEvidencePayload(rowPayload),
    payload: rowPayload,
  }];
}));
const rotatedFallbackSelection = selectCfbSharpFallbackGames({
  games: Array.from({ length: 30 }, (_, index) => ({
    ...game,
    providerGameId: String(index + 1),
    scheduledStart: new Date(Date.parse(game.scheduledStart) + index * 60_000).toISOString(),
  })),
  trustedEventIdsByGame: {},
  latestByGame: latestFallbackAttempts,
  maximum: 24,
});
assert.deepEqual(
  rotatedFallbackSelection.slice(0, 6).map((value) => value.providerGameId),
  ["25", "26", "27", "28", "29", "30"],
  "deferred missing-price games must rotate ahead of games already attempted by the bounded fallback",
);
const isolatedSharpNetworkFailure = await fetchCfbSharpOddsFallbackAttempt(
  { games: [game], apiKey: "test" },
  (async () => { throw new Error("SharpAPI network error on /events: fetch failed"); }) as Parameters<typeof fetchCfbSharpOddsFallbackAttempt>[1],
);
assert.match(isolatedSharpNetworkFailure.error ?? "", /network error/);
assert.equal(isolatedSharpNetworkFailure.result.attemptedGames, 1);
assert.equal(isolatedSharpNetworkFailure.result.matchedGames, 0);
const isolatedSharpBadRequest = await fetchCfbSharpOddsFallbackAttempt(
  { games: [game], apiKey: "test" },
  (async () => { throw new SharpApiClientError("SharpAPI HTTP 400 on /odds", { endpoint: "/odds", status: 400 }); }) as Parameters<typeof fetchCfbSharpOddsFallbackAttempt>[1],
);
assert.match(isolatedSharpBadRequest.error ?? "", /HTTP 400 on \/odds/);
assert.equal(isolatedSharpBadRequest.result.attemptedGames, 1);
assert.equal(isolatedSharpBadRequest.result.matchedGames, 0);
const isolatedPlaybookFailure = await fetchCfbPlaybookRowsAttempt(async () => {
  throw new Error("Playbook HTTP 429 on /v1/lines");
});
assert.deepEqual(isolatedPlaybookFailure.rows, [], "Playbook throttling must become an isolated empty attempt");
assert.match(isolatedPlaybookFailure.error ?? "", /HTTP 429/);
const freshPlaybookRows = await fetchCfbPlaybookRowsAttempt(async () => ({ body: { data: [{ id: "fresh" }] } }));
assert.deepEqual(freshPlaybookRows, { rows: [{ id: "fresh" }], error: null });
const retainedPlaybook = { capturedAt: "2026-09-25T18:24:48.501Z", total: 55.5 };
assert.equal(retainLatestCfbPlaybookObservation(null, retainedPlaybook), retainedPlaybook, "a missing refresh must preserve the exact prior timestamped observation");
assert.deepEqual(retainLatestCfbPlaybookObservation({ capturedAt: "2026-09-26T13:39:48.278Z", total: 56.5 }, retainedPlaybook), { capturedAt: "2026-09-26T13:39:48.278Z", total: 56.5 }, "a fresh exact observation must silently replace the retained fallback");
await assert.rejects(
  fetchCfbSharpOddsFallbackAttempt(
    { games: [game], apiKey: "test" },
    (async () => { throw new Error("CFB SharpAPI fallback exhausted its hard cap"); }) as Parameters<typeof fetchCfbSharpOddsFallbackAttempt>[1],
  ),
  /exhausted its hard cap/,
  "structural SharpAPI fallback failures must remain fail-closed",
);
assert.ok(owlsCaptureIndex >= 0 && evidenceAppendIndex > owlsCaptureIndex, "the sole writer must finish its one league-level Owls read before the all-game append");
assert.ok(coherenceIndex >= 0 && evidenceAppendIndex > coherenceIndex, "the sole CFB writer must pass coherence before its append boundary");
assert.equal((writerSource.match(/assertFootballCrossMarketCoherence\(\{/g) ?? []).length, 1, "the CFB writer must use one shared per-payload coherence gate");
assert.match(writerSource, /requireDecisionSideFromForecast: true/, "the CFB writer must fail closed on an exact-line PMF/decision-side contradiction");
assert.match(writerSource, /publicScoreDirectionTolerancePoints: CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS/, "the CFB writer must apply the publication contract's narrow 0.5-point mean/median tolerance");
assert.match(writerSource, /executionStatus: decision\.gradeAdjustment\?\.executionStatus/, "the CFB writer must pass its explicit Bet\/Shop axis into shared coherence");
assert.equal((writerSource.match(/fetchCfbOwlsProvider\(\{/g) ?? []).length, 1, "Owls must remain one bounded league-level capture rather than a per-game loop");
assert.match(writerSource, /const modelSharpSplits = cfbModelSharpSplits\(\{[\s\S]*providerGameId: plan\.game\.providerGameId,[\s\S]*kickoffAt: plan\.game\.scheduledStart,[\s\S]*evaluatedAt: args\.now/, "the promoted reader must bind Owls evidence to the exact game and causal clock");
assert.match(writerSource, /row\.provider === "owls"[\s\S]*row\.sportsbook === "circa"[\s\S]*row\.sourceSemantics === "sharp_adjacent"/, "only exact Owls Circa sharp-adjacent rows may receive model authority");
assert.match(owlsProviderSource, /targetEligible: false,[\s\S]*marketReadingEligible: false/, "Owls sharp prices must be capture-only until a separate market-reader release");
assert.match(cfbRouteSource, /owlsApiKey: requiredEnv\("OWLS_INSIGHT_API_KEY"\)/, "the production CFB writer must require Owls");
assert.doesNotMatch(cfbRouteSource, /SHARPAPI_KEY/, "the production CFB writer route must not require the cancelled SharpAPI subscription");
assert.match(writerSource, /buildCfbMarketSharpAwareForecast/, "the sole writer must build the bounded market\/sharp-aware authoritative PMF");
assert.match(writerSource, /applyCfbMarketSharpAwareGrades/, "the sole writer must own balanced market\/sharp-aware grade promotion and demotion");
assert.match(writerSource, /readCfbForwardWriterEvidence/, "the scheduled writer must use the bounded current game-stage payload reader");
assert.doesNotMatch(writerSource, /readCfbForwardEvidence\(\{ client: args\.client/, "the scheduled writer must not reload every historical JSON payload");
assert.match(sharpOddsSource, /path: "\/events"/, "CFB named-book recovery must discover SharpAPI's canonical events before requesting odds");
assert.match(sharpOddsSource, /league: "ncaaf"/, "canonical event discovery must stay league-scoped");
assert.match(sharpOddsSource, /path: "\/odds"[\s\S]*event_id: eventId[\s\S]*market: "main"/, "canonical event odds must stay exact-event and main-market scoped");
assert.doesNotMatch(sharpOddsSource, /sharpEventIdCandidates|teamSlug\(/, "the writer path must not reconstruct or guess provider event bucket IDs");
assert.equal((writerSource.match(/appendCfbForwardEvidence\(/g) ?? []).length, 1, "the writer must keep one all-payload append and never insert partial game evidence inside the collection loop");
assert.match(writerSource, /refreshCompactMemberSnapshot\(\{ client: args\.client, existing: allExisting, marketHistory, payloads/, "the sole writer must publish the compact member snapshot from the authoritative rows and their bounded market history");
assert.match(writerSource, /memberSnapshotError: error instanceof Error/, "member snapshot publication failure must be isolated from authoritative evidence and tracking writes");
assert.match(memberSnapshotStoreSource, /\.from\("lab_response_snapshots"\)\.upsert/, "CFB must reuse the existing response snapshot table rather than add a writer or table");
assert.match(memberSnapshotStoreSource, /const SNAPSHOT_STALE_MS = 8 \* 24 \* 60 \* 60 \* 1000/, "the published fixture must retain a bounded eight-day weekly-board continuity window");
assert.doesNotMatch(memberSnapshotStoreSource, /\.gt\("stale_until", now\)/, "reader continuity must use the payload publication timestamp so an already-written eight-hour row can recover after deployment");
assert.match(memberSnapshotStoreSource, /Date\.parse\(expected\.now\) - Date\.parse\(snapshot\.publishedAt/, "reader continuity must remain bounded by the published payload timestamp");
const evidenceStoreSource = readFileSync(path.join(process.cwd(), "lib/services/football/cfbForwardEvidenceStore.ts"), "utf8");
const launchReadinessAuditSource = readFileSync(path.join(process.cwd(), "scripts/operator/audit-current-cfb-launch-readiness.ts"), "utf8");
assert.match(launchReadinessAuditSource, /readCfbForwardWriterEvidence/, "the current CFB readiness audit must use the bounded game-stage reader");
assert.doesNotMatch(launchReadinessAuditSource, /readCfbForwardEvidence\(/, "the current CFB readiness audit must not exhaust the full-season archive ceiling");
assert.match(evidenceStoreSource, /CFB_FORWARD_PREVIOUS_EVIDENCE_SCHEMA_RELEASE/, "the reader must retain the complete r4 exact-price wave during the natural r5 transition");
assert.match(evidenceStoreSource, /CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE/, "the reader must retain the complete r46 wave during the natural r47 transition");
assert.match(evidenceStoreSource, /CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE/, "the reader must retain valid immutable r20 T-60 rows during a partial r21 transition");
assert.equal(CFB_FORWARD_EVIDENCE_PAGE_SIZE, 1_000);
assert.equal(CFB_FORWARD_EVIDENCE_MAX_ROWS, 50_000);
assert.equal(CFB_FORWARD_MARKET_HISTORY_PAGE_SIZE, 1_000);
assert.equal(CFB_FORWARD_MARKET_HISTORY_MAX_ROWS, 50_000);
assert.ok(
  CFB_FORWARD_MARKET_HISTORY_MAX_ROWS >= 96 * (72 * 4 + 2),
  "the bounded movement reader must hold a 96-game board at the documented 15-minute cadence for 72 hours plus opening/T-60 lifecycle rows",
);
assert.equal(CFB_FORWARD_MARKET_HISTORY_CONTINUITY_HOURS, 72);
assert.equal(CFB_FORWARD_WRITER_LIFECYCLE_MAX_ROWS, 12_000);
assert.equal(CFB_FORWARD_WRITER_RECENT_UNLOCKED_MAX_ROWS, 30_000);
assert.equal(CFB_FORWARD_WRITER_UNLOCKED_CONTINUITY_HOURS, 48);
assert.match(evidenceStoreSource, /\.order\("captured_at", \{ ascending: true \}\)\s*\.order\("id", \{ ascending: true \}\)\s*\.range\(from, from \+ CFB_FORWARD_EVIDENCE_PAGE_SIZE - 1\)/, "the CFB evidence reader must paginate with a stable timestamp-and-ID order");
assert.match(evidenceStoreSource, /exceeded its bounded.*row season limit/, "the CFB evidence reader must fail explicitly at its hard cap instead of silently truncating a release wave");
assert.match(evidenceStoreSource, /select\("id,evidence_release,provider_game_id,stage,captured_at,game_start_at"\)/, "the writer history scan must stay payload-free");
assert.match(evidenceStoreSource, /\.in\("stage", \["opening", "t60"\]\)/, "the complete season trail must be limited to bounded lifecycle facts");
assert.match(evidenceStoreSource, /\.eq\("stage", "unlocked"\)[\s\S]*\.gte\("captured_at", unlockedAfter\)/, "high-volume unlocked continuity must be time bounded");
assert.match(evidenceStoreSource, /latestCurrentByGameStage/, "the writer must retain the latest current-release opening, unlocked, and T-60 rows separately");
assert.match(evidenceStoreSource, /latestTransitionPreviousByGame/, "the bounded writer read must retain one latest prior-release row per game so a started-game transition can publish the current member snapshot");
assert.match(evidenceStoreSource, /latestPublishedByGameAtCutoff/, "the bounded writer read must retain the last immutable pre-boundary prediction for denominator recovery");
assert.match(evidenceStoreSource, /CFB_FORWARD_WRITER_PAYLOAD_BATCH_SIZE = 100/, "current writer payload reads must remain bounded");
assert.match(evidenceStoreSource, /current_books:payload->market->currentBooks/, "movement recovery must project compact market fields instead of reloading historical forecast payloads");
assert.match(evidenceStoreSource, /stage\.eq\.opening,captured_at\.gte\./, "movement recovery must preserve openings while bounding repeated observations to the recent continuity horizon");
assert.match(evidenceStoreSource, /exceeded its bounded.*row visible-board limit/, "movement recovery must fail explicitly at its visible-board row ceiling");
const evidenceRanges: Array<[number, number]> = [];
const storedEvidenceRow = {
  id: evidence.id,
  provider_game_id: evidence.providerGameId,
  stage: evidence.stage,
  captured_at: evidence.capturedAt,
  game_start_at: evidence.gameStartAt,
  payload_sha256: evidence.payloadSha256,
  payload: evidence.payload,
};
const pagedEvidenceClient = {
  from() {
    const query = {
      select() { return query; },
      in() { return query; },
      eq() { return query; },
      order() { return query; },
      range(from: number, to: number) {
        evidenceRanges.push([from, to]);
        return Promise.resolve({ data: from === 0 ? Array.from({ length: 1_000 }, () => storedEvidenceRow) : [{ ...storedEvidenceRow, id: "second-page-row" }], error: null });
      },
    };
    return query;
  },
} as unknown as SupabaseClient;
const pagedEvidence = await readCfbForwardEvidence({ client: pagedEvidenceClient, season: 2026 });
assert.equal(pagedEvidence.length, 1_001, "a complete evidence read must include the second Supabase page");
assert.deepEqual(evidenceRanges, [[0, 999], [1_000, 1_999]], "the reader must advance in exact non-overlapping 1,000-row pages");

const lifecycleMetadataRow = {
  id: "bounded-lifecycle-valid",
  evidence_release: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  provider_game_id: evidence.providerGameId,
  stage: evidence.stage,
  captured_at: evidence.capturedAt,
  game_start_at: evidence.gameStartAt,
};
const malformedUnlockedMetadataRow = {
  ...lifecycleMetadataRow,
  id: "bounded-unlocked-malformed",
  stage: "unlocked",
  captured_at: new Date(Date.parse(evidence.capturedAt) + 60_000).toISOString(),
};
const writerMetadataFilters: string[] = [];
const boundedWriterClient = {
  from() {
    let projection = "";
    let stageEquality: string | null = null;
    let lifecycleStages: string[] = [];
    let ids: string[] = [];
    const query = {
      select(value: string) { projection = value; return query; },
      eq(column: string, value: unknown) {
        if (column === "stage") stageEquality = String(value);
        return query;
      },
      in(column: string, values: string[]) {
        if (column === "stage") lifecycleStages = values;
        if (column === "id") ids = values;
        return query;
      },
      gte(column: string) { writerMetadataFilters.push(`gte:${column}`); return query; },
      lte(column: string) { writerMetadataFilters.push(`lte:${column}`); return query; },
      order() { return query; },
      range() {
        if (lifecycleStages.length > 0) return Promise.resolve({ data: [lifecycleMetadataRow], error: null });
        if (stageEquality === "unlocked") return Promise.resolve({ data: [malformedUnlockedMetadataRow], error: null });
        return Promise.resolve({ data: null, error: new Error("an unscoped 50,001-row historical scan is forbidden") });
      },
      then(resolve: (value: unknown) => unknown) {
        assert.match(projection, /payload_sha256,payload/);
        return Promise.resolve(resolve({
          data: ids.map((id) => id === lifecycleMetadataRow.id
            ? { ...storedEvidenceRow, id }
            : {
                ...storedEvidenceRow,
                id,
                stage: "unlocked",
                captured_at: malformedUnlockedMetadataRow.captured_at,
                payload_sha256: "0".repeat(64),
              }),
          error: null,
        }));
      },
    };
    return query;
  },
} as unknown as SupabaseClient;
const boundedWriterEvidence = await readCfbForwardWriterEvidence({
  client: boundedWriterClient,
  season: 2026,
  now: new Date(Date.parse(evidence.capturedAt) + 2 * 60_000).toISOString(),
});
assert.deepEqual(writerMetadataFilters, ["gte:captured_at", "lte:captured_at"], "the recurring writer must never ask the database for old unlocked history");
assert.equal(boundedWriterEvidence.evidence.length, 1, "a malformed unlocked row must not suppress its valid locked sibling");
assert.equal(boundedWriterEvidence.evidence[0]?.id, lifecycleMetadataRow.id);
assert.deepEqual(boundedWriterEvidence.quarantined.map((row) => row.id), [malformedUnlockedMetadataRow.id]);
assert.equal(boundedWriterEvidence.metadata.length, 2, "payload quarantine must not erase the lightweight prior-game identity trail");

const projectedMarketHistoryRow = {
  id: earlierEvidence.id,
  evidence_release: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  provider_game_id: earlierEvidence.providerGameId,
  stage: earlierEvidence.stage,
  captured_at: earlierEvidence.capturedAt,
  game_start_at: earlierEvidence.gameStartAt,
  payload_sha256: earlierEvidence.payloadSha256,
  payload_schema_release: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  payload_provider_game_id: earlierEvidence.providerGameId,
  payload_stage: earlierEvidence.stage,
  payload_captured_at: earlierEvidence.capturedAt,
  current: earlierEvidence.payload.market.current,
  current_books: earlierEvidence.payload.market.currentBooks,
  provider_opening: earlierEvidence.payload.market.providerOpening,
  operational_opening: earlierEvidence.payload.market.operationalOpening,
  playbook_splits: earlierEvidence.payload.market.playbookSplits,
  sharp_api_splits: earlierEvidence.payload.market.sharpApiSplits,
  context_moneyline_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.moneyline.families ?? null,
  context_spread_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.spread.families ?? null,
  context_total_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.total.families ?? null,
  context_moneyline_target_excluded_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.moneyline.targetExcludedFamilies ?? null,
  context_spread_target_excluded_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.spread.targetExcludedFamilies ?? null,
  context_total_target_excluded_families: selectedBookOpeningPayload.contextualEvidenceCapture?.markets.total.targetExcludedFamilies ?? null,
};
let marketHistorySelect = "";
let marketHistoryReleaseFilter: string[] = [];
const marketHistoryClient = {
  from() {
    const query = {
      select(value: string) { marketHistorySelect = value; return query; },
      in(column: string, values: string[]) {
        if (column === "evidence_release") marketHistoryReleaseFilter = values;
        return query;
      },
      eq() { return query; },
      order() { return query; },
      range() {
        return Promise.resolve({
          data: [
            {
              ...projectedMarketHistoryRow,
              id: "market-history-r22",
              evidence_release: CFB_FORWARD_MARKET_HISTORY_BASE_EVIDENCE_SCHEMA_RELEASE,
              payload_schema_release: CFB_FORWARD_MARKET_HISTORY_BASE_EVIDENCE_SCHEMA_RELEASE,
            },
            {
              ...projectedMarketHistoryRow,
              id: "market-history-r23",
              evidence_release: CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
              payload_schema_release: CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
            },
            projectedMarketHistoryRow,
          ],
          error: null,
        });
      },
    };
    return query;
  },
} as unknown as SupabaseClient;
const marketHistoryRows = await readCfbForwardMarketHistory({
  client: marketHistoryClient,
  season: 2026,
  providerGameIds: [earlierEvidence.providerGameId, earlierEvidence.providerGameId],
});
assert.equal(marketHistoryRows.length, 3, "member movement history must survive compatible prediction-release bumps");
assert.deepEqual(marketHistoryRows[0]!.payload.market.currentBooks, earlierEvidence.payload.market.currentBooks);
assert.deepEqual(
  marketHistoryRows[0]!.payload.contextualEvidenceCapture?.markets.spread.families,
  selectedBookOpeningPayload.contextualEvidenceCapture?.markets.spread.families,
  "the compact movement reader must retain evaluated-book opening landmarks without loading the full historical payload",
);
assert.deepEqual(
  marketHistoryRows[0]!.payload.contextualEvidenceCapture?.markets.spread.targetExcludedFamilies,
  selectedBookOpeningPayload.contextualEvidenceCapture?.markets.spread.targetExcludedFamilies,
  "the compact movement reader must retain the stored target-exclusion contract",
);
assert.deepEqual(marketHistoryReleaseFilter, [...CFB_FORWARD_MARKET_HISTORY_COMPATIBLE_RELEASES]);
assert.match(marketHistorySelect, /current_books:payload->market->currentBooks/);
assert.match(marketHistorySelect, /context_spread_families:payload->contextualEvidenceCapture->markets->spread->families/);
assert.match(marketHistorySelect, /context_spread_target_excluded_families:payload->contextualEvidenceCapture->markets->spread->targetExcludedFamilies/);
assert.doesNotMatch(marketHistorySelect, /(?:^|,)payload(?:,|$)/, "the recurring movement reader must never select the full historical payload");

const scoreReadClient = {
  from(table: string) {
    assert.equal(table, "games");
    const query = {
      select() { return query; },
      eq() { return query; },
      then(resolve: (value: unknown) => unknown) {
        return Promise.resolve(resolve({ data: [{ id: 9001, external_id: 457157, game_date: gameStartAt, status: "scheduled", home_score: null, away_score: null }], error: null }));
      },
    };
    return query;
  },
} as unknown as SupabaseClient;
const scoreProviderUrls: string[] = [];
const scoreIngest = await ingestCfbFinalScores({
  supabase: scoreReadClient,
  slateDate: "2026-08-29",
  apply: false,
  apiKey: "test",
  fetchImpl: (async (input) => {
    scoreProviderUrls.push(input instanceof Request ? input.url : String(input));
    return Response.json({ data: [{
    id: 457157,
    season: 2026,
    week: 1,
    date: gameStartAt,
    status_state: "final",
    home_team_score: 34,
    visitor_team_score: 17,
    home_team: { id: 43, conference: 3, abbreviation: "TCU", full_name: "TCU Horned Frogs" },
    visitor_team: { id: 10, conference: 1, abbreviation: "UNC", full_name: "North Carolina Tar Heels" },
    // Same-date rows that were not requested must never reach settlement.
  }, {
    id: 999999,
    season: 2026,
    week: 1,
    date: gameStartAt,
    status_state: "final",
    home_score: 21,
    away_score: 20,
    home_team: { id: 1, conference: 1, abbreviation: "AAA", full_name: "AAA" },
    visitor_team: { id: 2, conference: 1, abbreviation: "BBB", full_name: "BBB" },
  }], meta: { next_cursor: null } });
  }) as typeof fetch,
});
assert.equal(scoreIngest.providerRequests, 1);
assert.equal(scoreIngest.updatedCount, 1);
assert.equal(scoreIngest.errors.length, 0);
assert.equal(scoreProviderUrls.length, 1);
const scoreProviderUrl = new URL(scoreProviderUrls[0]!);
assert.deepEqual(scoreProviderUrl.searchParams.getAll("dates[]"), ["2026-08-29"], "CFB settlement must use the supported UTC dates filter");
assert.equal(scoreProviderUrl.searchParams.has("game_ids[]"), false, "the NCAAF games collection does not support game_ids[]");

const fallbackScoreClient = {
  from(table: string) {
    const query = {
      select() { return query; },
      eq() { return query; },
      in() { return query; },
      then(resolve: (value: unknown) => unknown) {
        if (table === "games") {
          return Promise.resolve(resolve({
            data: [{
              id: 9002,
              external_id: 457739,
              game_date: "2026-10-07T23:30:00.000Z",
              status: "scheduled",
              home_score: null,
              away_score: null,
              home_team_id: 101,
              away_team_id: 102,
            }],
            error: null,
          }));
        }
        assert.equal(table, "teams");
        return Promise.resolve(resolve({
          data: [
            { id: 101, abbreviation: "FIU" },
            { id: 102, abbreviation: "NMSU" },
          ],
          error: null,
        }));
      },
    };
    return query;
  },
} as unknown as SupabaseClient;
const fallbackScoreUrls: string[] = [];
const fallbackScoreIngest = await ingestCfbFinalScores({
  supabase: fallbackScoreClient,
  slateDate: "2026-10-07",
  apply: false,
  apiKey: "test",
  now: "2026-10-08T05:00:00.000Z",
  fetchImpl: (async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    fallbackScoreUrls.push(url);
    if (url.includes("api.balldontlie.io")) {
      return Response.json({ data: [], meta: { next_cursor: null } });
    }
    const group = new URL(url).searchParams.get("groups");
    return Response.json({ events: group === "80" ? [{
      id: "401871066",
      date: "2026-10-08T00:04:00.000Z",
      status: { type: { completed: true, state: "post", name: "STATUS_FINAL" } },
      competitions: [{ competitors: [
        { homeAway: "home", score: "22", team: { id: "2229" } },
        { homeAway: "away", score: "3", team: { id: "166" } },
      ] }],
    }] : [] });
  }) as typeof fetch,
});
assert.equal(fallbackScoreIngest.providerRequests, 3, "a missing primary final may use one bounded two-group ESPN slate read");
assert.equal(fallbackScoreIngest.updatedCount, 1, "the strict official-score fallback must make the omitted final settleable");
assert.equal(fallbackScoreIngest.errors.length, 0);
assert.equal(fallbackScoreUrls.filter((url) => url.includes("api.balldontlie.io")).length, 1);
assert.equal(fallbackScoreUrls.filter((url) => url.includes("site.api.espn.com")).length, 2);

const pregameFallbackUrls: string[] = [];
const pregameFallbackIngest = await ingestCfbFinalScores({
  supabase: fallbackScoreClient,
  slateDate: "2026-10-07",
  apply: false,
  apiKey: "test",
  now: "2026-10-07T23:00:00.000Z",
  fetchImpl: (async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    pregameFallbackUrls.push(url);
    return Response.json({ data: [], meta: { next_cursor: null } });
  }) as typeof fetch,
});
assert.equal(pregameFallbackIngest.providerRequests, 1, "an upcoming game must remain on the primary path only");
assert.equal(pregameFallbackUrls.filter((url) => url.includes("site.api.espn.com")).length, 0, "the score fallback must not read an upcoming slate");

const route = readFileSync(path.resolve("app/api/cron/cfb-forward-evidence/route.ts"), "utf8");
assert.match(route, /member_snapshot_updated: result\.memberSnapshotUpdated/, "the existing CFB cron must report compact snapshot health truthfully");
assert.match(route, /member_snapshot_error: result\.memberSnapshotError/, "the existing CFB cron must expose isolated snapshot publication failures");
assert.match(route, /provider_errors: result\.providerErrors/, "the CFB cron must expose redacted provider failure diagnostics for live continuity verification");
assert.match(route, /leaseGroup: "prediction_pipeline"/);
assert.match(route, /requireLease: true/);
assert.match(route, /runCfbForwardEvidenceWriter/);
assert.match(route, /requiredEnv\("OWLS_INSIGHT_API_KEY"\)/);
assert.doesNotMatch(route, /SHARPAPI_KEY/, "the production CFB route must not require the cancelled SharpAPI subscription");
const writer = readFileSync(path.resolve("lib/services/football/cfbForwardEvidenceWriter.ts"), "utf8");
assert.match(writer, /buildCfbV1DecisionBundle/);
assert.match(writer, /publishCfbForwardDecisionBundle/);
assert.doesNotMatch(writer, /mean_pmf_near_tossup_conflict|shouldHoldCfbNearTossupTotalConflict/, "the writer cannot delete a complete authoritative Total as a near-tossup publication hold");
assert.match(writer, /buildCfbOfficialTrackingRecords/);
assert.match(writer, /buildMarketScopedFootballTrackingPlan/);
assert.doesNotMatch(writer, /eligible\.length \* 3/);
assert.doesNotMatch(writer, /create.*writer|second.*writer/i);
const migration = readFileSync(path.resolve("lib/db/schema-migration-v40-cfb-forward-evidence.sql"), "utf8");
const executableMigration = migration.replace(/--.*$/gm, "");
assert.match(migration, /GRANT SELECT, INSERT ON TABLE public\.cfb_forward_evidence_snapshots TO service_role/);
assert.match(migration, /REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER/);
assert.doesNotMatch(executableMigration, /GRANT[^;]*(UPDATE|DELETE)[^;]*cfb_forward_evidence_snapshots/i);
const vercel = JSON.parse(readFileSync(path.resolve("vercel.json"), "utf8")) as { crons: Array<{ path: string; schedule: string }> };
assert.equal(vercel.crons.filter((cron) => cron.path === "/api/cron/cfb-forward-evidence").length, 1);
assert.equal(
  vercel.crons.find((cron) => cron.path === "/api/cron/cfb-forward-evidence")?.schedule,
  "*/5 * * * *",
  "the sole leased CFB writer must receive multiple attempts inside the immutable 20-minute T-60 tolerance",
);
const reader = readFileSync(path.resolve("app/dev/experience-preview/ActualDailyEdgePreview.tsx"), "utf8");
assert.match(
  reader,
  /sport === "nfl" \|\| sport === "cfb" \|\| illustrativeSample \? "Expected score"/,
  "football and the explicit illustrative sample must retain the Expected score label",
);
assert.match(reader, /Representative final/);
assert.match(reader, /footballExpectedAway\.toFixed\(1\)/);
assert.match(reader, /presentDailyEdgeOperationalNoPlay/, "CFB must pass through the shared operational-health presentation boundary");
assert.match(reader, /dailyEdgeOutcomeForecastLabel/, "CFB prediction surfaces must use the protected-main model-native forecast helper");
assert.doesNotMatch(reader, /market\.pick \?\? "No Play"/, "CFB prediction surfaces cannot reuse a Bet grade as the forecast label");
const outcomeForecast = readFileSync(path.resolve("app/lab/lib/dailyEdgeOutcomeForecast.ts"), "utf8");
assert.match(outcomeForecast, /game\.footballProjection/, "CFB unavailable Moneyline must recover its football-only winner forecast");
assert.match(outcomeForecast, /market\.modelTotal/, "CFB unavailable Total must retain its same-PMF projected total");
const presentation = readFileSync(path.resolve("app/lab/lib/dailyEdgeMarketPresentation.ts"), "utf8");
assert.match(presentation, /No Play — required evidence is incomplete\./, "the public No Play must retain an explicit data-health reason");
assert.match(presentation, /held.{0,20}deliberately remains true/, "the member mapping must preserve internal recovery state");
const sharedTypes = readFileSync(path.resolve("app/lab/lib/labTypes.ts"), "utf8");
assert.match(sharedTypes, /export (?:interface|type) MarketEdgeDto/, "CFB must continue to adapt into the shared Daily Edge market DTO");
assert.match(sharedTypes, /held: boolean/, "shared Held semantics remain a DTO contract rather than a CFB presentation fork");
assert.match(sharedTypes, /footballOnlyProjection\?:/, "the legacy secondary forecast field remains readable while the active CFB contract leaves it null");
const dailyEdgeShell = readFileSync(path.resolve("app/lab/components/daily-edge/DailyEdgeShell.tsx"), "utf8");
assert.match(dailyEdgeShell, /const usesSportOwnedLogo = isSoccer \|\| shellSport === "cfb" \|\| shellSport === "cbb";/,
  "CFB and CBB team abbreviations must never fall through to another sport's ESPN logo namespace");
assert.match(dailyEdgeShell, /if \(usesSportOwnedLogo && !sportOwnedLogo\)/,
  "CFB teams without an authoritative sport-owned logo must render the abbreviation fallback");
const trackingRefresh = readFileSync(path.resolve("lib/services/trackingRefreshService.ts"), "utf8");
assert.match(trackingRefresh, /sport === "cfb"/);
assert.match(trackingRefresh, /ingestCfbFinalScores/);
const trackingRoute = readFileSync(path.resolve("app/api/cron/tracking-refresh/route.ts"), "utf8");
assert.match(trackingRoute, /const DEFAULT_SPORTS: Sport\[\] = \["cfb", "mlb", "nba", "wnba", "soccer", "nfl", "nhl"\]/);

await assert.rejects(
  runCfbForwardEvidenceWriter({
    client: {} as SupabaseClient,
    season: 2026,
    runId: "audit-override-must-never-write",
    now: "2026-10-08T12:00:00.000Z",
    apply: true,
    balldontlieApiKey: "unused",
    playbookApiKey: "unused",
    sharpApiKey: "unused",
    auditWindowStartDate: "2026-10-05",
    auditForceUnlocked: true,
    auditForceTheOddsApi: true,
    auditDisableIndependentPriceLane: true,
  }),
  /audit planning overrides are forbidden when apply=true/,
  "read-only CFB audit planning overrides must fail before any production read or write",
);

console.log("CFB v1 production contract: PMF coherence, representative score, exact-price grades, compact evidence, T-60 tracking, provider normalization, one writer, and normal reader passed.");

function book(sportsbook: string, homeMl: number, awayMl: number, homeLine: number, homeSpreadPrice: number, awaySpreadPrice: number, totalLine: number, overPrice: number, underPrice: number): NcaafBookOdds {
  return { providerGameId: game.providerGameId, sportsbook, observedAt, moneyline: { homePrice: homeMl, awayPrice: awayMl }, spread: { homeLine, homePrice: homeSpreadPrice, awayLine: -homeLine, awayPrice: awaySpreadPrice }, total: { line: totalLine, overPrice, underPrice } };
}

function quarterback(teamId: number, team: string, name: string) {
  const player = { playerId: String(teamId * 100), name, position: "QB" as const, jerseyNumber: null, previousSeasonPassingAttempts: 200, previousSeasonPassingYards: 1800 };
  return { provider: "balldontlie" as const, teamId, team, capturedAt: lockedAt, starterStatus: "projected" as const, projectionMethod: "active_roster_previous_season_attempts" as const, expectedStartingQuarterback: player, activeQuarterbacks: [player] };
}

function splitSet() {
  const result = normalizeCfbPlaybookSplits(playbookRaw(), observedAt);
  assert.ok(result);
  return result;
}

function splitSetAt(capturedAt: string) {
  const result = normalizeCfbPlaybookSplits(playbookRaw(), capturedAt);
  assert.ok(result);
  return result;
}

// Immediately preceding R61 records stay readable without current price requalification.
const legacyPricePayload=structuredClone(payload);
legacyPricePayload.decisions.decisionRelease="cfb_v1_daily_edge_decision_2026_11_05_r61_professional_pressure_reaction" as typeof legacyPricePayload.decisions.decisionRelease;
legacyPricePayload.decisions.modelRelease="cfb_v1_professional_score_model_2026_11_05_r28_professional_pressure_reaction" as typeof legacyPricePayload.decisions.modelRelease;
legacyPricePayload.decisions.policyRelease="cfb_v1_composite_grade_policy_2026_11_05_r32_professional_pressure_reaction" as typeof legacyPricePayload.decisions.policyRelease;
legacyPricePayload.authoritativeForecast!.release="cfb_market_sharp_aware_production_2026_11_05_r43_professional_pressure_reaction" as NonNullable<typeof legacyPricePayload.authoritativeForecast>["release"];
for(const d of legacyPricePayload.decisions.evaluatedBets){
 d.modelRelease=legacyPricePayload.decisions.modelRelease;d.distributionRelease="cfb_v1_professional_joint_distribution_2026_11_05_r26_professional_pressure_reaction" as typeof d.distributionRelease;d.probabilityRelease="cfb_v1_professional_joint_probability_2026_11_05_r30_professional_pressure_reaction" as typeof d.probabilityRelease;
 d.decisionRelease=legacyPricePayload.decisions.decisionRelease;d.policyRelease=legacyPricePayload.decisions.policyRelease;
 if(d.gradeAdjustment)d.gradeAdjustment.release=legacyPricePayload.authoritativeForecast!.release;
}
const legacyPriceRow={...evidence,id:"r61-price-legacy",payload:legacyPricePayload,payloadSha256:hashCfbForwardEvidencePayload(legacyPricePayload)},legacyPriceBytes=JSON.stringify(legacyPriceRow);
const legacyPriceMember=buildCfbMemberFixtureAtTime([legacyPriceRow],lockedAt);
assert.equal(legacyPriceMember.snapshot.games.length,1);assert.equal(legacyPriceMember.snapshot.games[0]!.lockedAt,lockedAt);
for(const kind of ["moneyline","spread","total"] as const){const d=legacyPricePayload.decisions.evaluatedBets.find(d=>d.market===kind)!;
 const m=legacyPriceMember.snapshot.games[0]!.markets[kind==="spread"?"first_inning":kind];assert.equal(m.priceAmerican,d.evaluatedQuote.price);}
const legacyPriceTracking=buildCfbOfficialTrackingRecords({payload:legacyPricePayload,gameId:9001});
assert.equal(legacyPriceTracking.length,legacyPricePayload.decisions.evaluatedBets.length);
for(const r of legacyPriceTracking){assert.equal(r.model_version,legacyPricePayload.decisions.decisionRelease);const d=legacyPricePayload.decisions.evaluatedBets.find(d=>d.market===r.market)!;assert.equal(r.odds_american,d.evaluatedQuote.price);assert.equal(r.calibration_version,d.calibrationRelease);}
assert.equal(cfbLockPlanningEvidence([legacyPriceRow]).length,1);assert.equal(JSON.stringify(legacyPriceRow),legacyPriceBytes);

// Actual future head -> source receipt -> frozen member/record round-trip.
const nativeLockedAt="2026-12-21T16:10:00.000Z";
const nativeGame={...game,providerWeek:999,scheduledStart:"2026-12-21T17:00:00.000Z"};
const nativeForecast={...forecast,gameStartsAt:nativeGame.scheduledStart};
const nativeAuthoritativeForecast={...authoritativeForecast,gameStartsAt:nativeGame.scheduledStart};
const freshNativeTotalBooks=currentBooks.map(b=>({...b,observedAt:nativeLockedAt,marketObservedAt:{moneyline:nativeLockedAt,spread:nativeLockedAt,total:nativeLockedAt}}));
const nativeTotalFinal = buildCfbConditionalTotalDecision({
  independentWeather: nativeAuthoritativeForecast, rawIndependent: nativeForecast,
  learningContext:buildCfbTotalLearningContext({asOf:nativeLockedAt,observations:[]}),
  decision: {providerGameId:game.providerGameId,awayTeam:game.away.abbreviation,homeTeam:game.home.abbreviation,
    gameStartsAt:nativeGame.scheduledStart,comparableCurrentBooks:freshNativeTotalBooks,forecast:nativeAuthoritativeForecast,
    stage:"t60_locked",evaluatedAt:nativeLockedAt,lockedAt:nativeLockedAt,
    fixedEvaluatedSportsbookByMarket:Object.fromEntries(fullBundle.evaluatedBets.map(d=>[d.market,d.evaluatedQuote.sportsbook]))},
});
assert(nativeTotalFinal.receipt.applied,JSON.stringify(nativeTotalFinal.receipt));
const nativeTotalGraded=applyCfbMarketSharpAwareGrades({bundle:nativeTotalFinal.bundle,homeTeam:game.home.abbreviation,
  sharpSplits:[],playbookLine:payload.market.playbookLine,publicSplits:payload.market.playbookSplits,operationalOpening:payload.market.operationalOpening});
const nativeTotalPayload=structuredClone(payload);
nativeTotalPayload.game=nativeGame;nativeTotalPayload.capturedAt=nativeLockedAt;
nativeTotalPayload.cutoffAt="2026-12-21T16:00:00.000Z";nativeTotalPayload.week=999;
nativeTotalPayload.independentForecast=nativeForecast;
nativeTotalPayload.market.currentBooks=freshNativeTotalBooks;
nativeTotalPayload.decisions=publishCfbForwardDecisionBundle(nativeTotalGraded,payload.market.playbookLine);
const nativeTotalDecision=nativeTotalPayload.decisions.evaluatedBets.find(d=>d.market==="total")!;
nativeTotalPayload.authoritativeForecast!.conditionalTotalReceipt=bindCfbConditionalTotalContract(nativeTotalFinal.receipt,nativeTotalFinal.forecast,nativeTotalDecision.evaluatedQuote.line);
nativeTotalPayload.contextualEvidenceCapture=buildCfbForwardContextCapture({payload:nativeTotalPayload,independentForecast:nativeForecast,
  independentRelease:CFB_V1_BASE_SCORE_ARTIFACT_RELEASE,authoritativeForecast:nativeTotalFinal.forecast,openingBooks:[]})!;
assert(nativeTotalPayload.contextualEvidenceCapture);
const nativeTotalRow={...evidence,id:"synthetic-native-r64",capturedAt:nativeLockedAt,gameStartAt:nativeGame.scheduledStart,payload:nativeTotalPayload,payloadSha256:hashCfbForwardEvidencePayload(nativeTotalPayload)};
const nativeMember=buildCfbMemberFixtureAtTime([nativeTotalRow],nativeLockedAt);
assert.equal(nativeMember.snapshot.games.length,1);
const nativeRecords=buildCfbOfficialTrackingRecords({payload:nativeTotalPayload,gameId:9001});
assert.equal(nativeRecords.find(r=>r.market==="total")?.calibration_version,CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE);
assert.equal(nativeRecords.find(r=>r.market==="total")?.model_probability,nativeTotalDecision.modelProbability);
assert.equal("conditionalTotalReceipt" in nativeTotalPayload.decisions.forecast,false,"store the final ledger once");
const nativeHeldTotal=structuredClone(nativeTotalPayload);
nativeHeldTotal.decisions.evaluatedBets=nativeHeldTotal.decisions.evaluatedBets.filter(d=>d.market!=="total");
nativeHeldTotal.decisions.heldMarkets.push({market:"total",reason:"synthetic_unpriced_contract"});
const nativeHeldRecords=buildCfbOfficialTrackingRecords({payload:nativeHeldTotal,gameId:9001});
assert.equal(nativeHeldRecords.length,3,"an unpriced Total remains in tracking through its frozen outlook");
assert.equal(nativeHeldRecords.find(r=>r.market==="total")?.calibration_version,CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE);
assert.equal(nativeHeldRecords.find(r=>r.market==="total")?.odds_american,null);
assert.equal(nativeHeldRecords.find(r=>r.market==="total")?.play_grade,"no_play");

for(const field of ["line","overProbability","pushProbability","expectedTotal","pmfSha256"] as const){
  const bad=structuredClone(nativeTotalPayload),contract=bad.authoritativeForecast!.conditionalTotalReceipt!.finalContract!;
  if(field==="pmfSha256")contract[field]="bad";else contract[field]+=1;
  assert.throws(()=>buildCfbMemberFixtureAtTime([{...nativeTotalRow,payload:bad,payloadSha256:hashCfbForwardEvidencePayload(bad)}],nativeLockedAt),/native Total contract/);
}

const nativeWithoutOptionalContext=structuredClone(nativeTotalPayload);delete nativeWithoutOptionalContext.contextualEvidenceCapture;
assert.equal(buildCfbMemberFixtureAtTime([{...nativeTotalRow,payload:nativeWithoutOptionalContext,payloadSha256:hashCfbForwardEvidencePayload(nativeWithoutOptionalContext)}],nativeLockedAt).snapshot.games.length,1,"optional diagnostics cannot block the complete authoritative native receipt");

for(const key of ["providerGameId","asOf","runtimeHeadSha256","scientificHeadSha256","executionExcluded"] as const){
  const bad=structuredClone(nativeTotalPayload);bad.authoritativeForecast!.conditionalTotalReceipt![key]="wrong";
  assert.throws(()=>buildCfbMemberFixtureAtTime([{...nativeTotalRow,payload:bad,payloadSha256:hashCfbForwardEvidencePayload(bad)}],nativeLockedAt),/native Total contract/);
}

// The immediately preceding R62 lock wins even over a complete, later R63
// wave. These are synthetic fixtures; no stored history is altered.
const legacyTotalPayload = structuredClone(payload);
legacyTotalPayload.decisions.decisionRelease = CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE as typeof legacyTotalPayload.decisions.decisionRelease;
freezePreviousCurrentIds(legacyTotalPayload);
for (const d of legacyTotalPayload.decisions.evaluatedBets) d.decisionRelease = legacyTotalPayload.decisions.decisionRelease;
const legacyTotalRow = {...evidence, id:"r62-original-lock", payload:legacyTotalPayload,payloadSha256:hashCfbForwardEvidencePayload(legacyTotalPayload)};
const legacyTotalBytes = JSON.stringify(legacyTotalRow);
const laterTotalPayload = structuredClone(payload);
laterTotalPayload.capturedAt = new Date(Date.parse(payload.capturedAt)+60_000).toISOString();
for(const d of laterTotalPayload.decisions.evaluatedBets){d.evaluatedAt=laterTotalPayload.capturedAt;d.lockedAt=laterTotalPayload.capturedAt;d.grade="No Play";}
const laterTotalRow={...evidence,id:"synthetic-later-r63-lock",capturedAt:laterTotalPayload.capturedAt,payload:laterTotalPayload,payloadSha256:hashCfbForwardEvidencePayload(laterTotalPayload)};
const selectedTotalLock=selectLatestCfbMemberEvidenceRows([laterTotalRow,legacyTotalRow],laterTotalPayload.capturedAt);
assert.equal(selectedTotalLock[0],legacyTotalRow,"a complete later release cannot replace an original member lock");
const oldTotalMember=buildCfbMemberFixtureAtTime([legacyTotalRow],laterTotalPayload.capturedAt);
assert.deepEqual(buildCfbMemberFixtureAtTime([laterTotalRow,legacyTotalRow],laterTotalPayload.capturedAt).snapshot.games,oldTotalMember.snapshot.games);
assert.equal(oldTotalMember.snapshot.games[0]?.footballProjection?.modelRelease,"cfb_v1_professional_score_model_2026_11_05_r28_professional_pressure_reaction");
assert.equal(cfbLockPlanningEvidence([legacyTotalRow]).length,1);
const oldTotalRecords=buildCfbOfficialTrackingRecords({payload:legacyTotalPayload,gameId:9001});
assert(oldTotalRecords.every(r=>r.model_version===CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE));
assert.equal(JSON.stringify(legacyTotalRow),legacyTotalBytes);
const mixedOldPayload=structuredClone(legacyTotalPayload);mixedOldPayload.slateGameCount=2;
const mixedOldRow={...legacyTotalRow,id:"r62-mixed-original",payload:mixedOldPayload,payloadSha256:hashCfbForwardEvidencePayload(mixedOldPayload)};
const mixedOtherPayload=releaseTransitionPayload({providerGameId:"900177",gameStartsAt:"2026-08-29T20:00:00.000Z",capturedAt:lockedAt,stage:"unlocked",
  schemaRelease:CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,memberRelease:CFB_FORWARD_MEMBER_RELEASE,decisionRelease:CFB_V1_DECISION_RELEASE,forecastRelease:CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE});
mixedOtherPayload.slateGameCount=2;
const mixedOtherRow={...evidence,id:"r63-mixed-new",providerGameId:"900177",stage:"unlocked" as const,gameStartAt:mixedOtherPayload.game.scheduledStart,
  payload:mixedOtherPayload,payloadSha256:hashCfbForwardEvidencePayload(mixedOtherPayload)};
const mixedNewScope=selectLatestCfbMemberEvidenceRows([mixedOtherRow,mixedOldRow],lockedAt);
assert.equal(mixedNewScope.length,2,"partial fresh wave plus original locks is complete without a retained old unlocked wave");
assert.equal(mixedNewScope.find(r=>r.providerGameId===mixedOldRow.providerGameId),mixedOldRow);
assert.equal(mixedNewScope.find(r=>r.providerGameId==="900177"),mixedOtherRow);


function normalizeSportsbook(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function selectedQuote(book: NcaafBookOdds, market: "moneyline" | "spread" | "total", side: "home" | "away" | "over" | "under"): { price: number; line: number | null } {
  if (market === "moneyline" && book.moneyline) return { price: side === "home" ? book.moneyline.homePrice : book.moneyline.awayPrice, line: null };
  if (market === "spread" && book.spread) return { price: side === "home" ? book.spread.homePrice : book.spread.awayPrice, line: side === "home" ? book.spread.homeLine : book.spread.awayLine };
  if (market === "total" && book.total) return { price: side === "over" ? book.total.overPrice : book.total.underPrice, line: book.total.line };
  throw new Error(`Missing ${market} quote for ${book.sportsbook}.`);
}

function playbookRaw() {
  return { splits: {
    moneyline: { bets: { homePercent: 85, awayPercent: 15 }, money: { homePercent: 90, awayPercent: 10 }, source: { booksUsed: 11 } },
    spread: { bets: { homePercent: 71, awayPercent: 29 }, money: { homePercent: 75, awayPercent: 25 }, source: { booksUsed: 11 } },
    total: { bets: { overPercent: 35, underPercent: 65 }, money: { overPercent: 27, underPercent: 73 }, source: { booksUsed: 11 } },
  } };
}

function evidenceAt(stage: "opening" | "unlocked" | "t60", capturedAt: string): CfbForwardStoredEvidence {
  return { ...evidence, id: `${stage}-${capturedAt}`, stage, capturedAt, payload: { ...payload, stage, capturedAt, decisions: { ...payload.decisions, trackingEnabled: stage === "t60" } } };
}
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});

// These are synthetic fixtures for old releases. Keep their old IDs literal
// instead of constructing impossible old tuples using the new Total model IDs.
function freezePreviousCurrentIds(value: CfbForwardEvidencePayload) {
  value.decisions = structuredClone(value.decisions);
  if(value.authoritativeForecast) value.authoritativeForecast = structuredClone(value.authoritativeForecast);
  value.decisions.modelRelease = "cfb_v1_professional_score_model_2026_11_05_r28_professional_pressure_reaction" as typeof value.decisions.modelRelease;
  if (value.authoritativeForecast?.release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE) value.authoritativeForecast.release = "cfb_market_sharp_aware_production_2026_11_06_r44_moneyline_wager_price_boundaries";
  for (const d of value.decisions.evaluatedBets) {
    d.modelRelease = value.decisions.modelRelease;
    d.distributionRelease = "cfb_v1_professional_joint_distribution_2026_11_05_r26_professional_pressure_reaction" as typeof d.distributionRelease;
    d.probabilityRelease = "cfb_v1_professional_joint_probability_2026_11_05_r30_professional_pressure_reaction" as typeof d.probabilityRelease;
    if (d.gradeAdjustment?.release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE) d.gradeAdjustment.release = value.authoritativeForecast!.release;
  }
}
