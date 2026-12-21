import { CFB_TEAM_MARGIN_CALIBRATION_RELEASE, assertCfbTeamMarginSourceIdentity } from "./cfbTeamMarginVersion";
import { cfbPublicationUsesPrimaryPriceIntegrity, trustedCfbSourceHistory } from "./cfbPrimaryPriceIntegrity";
import { CFB_CONDITIONAL_TOTAL_RELEASE, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256, CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256 } from "./cfbConditionalTotal";
import { CFB_V1_MODEL_CONDITIONAL_TOTAL_PREVIOUS_RELEASE, CFB_V1_DISTRIBUTION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE, CFB_V1_PROBABILITY_CONDITIONAL_TOTAL_PREVIOUS_RELEASE, CFB_V1_SCORE_ARTIFACT_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "./cfbV1Decision";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_TOTAL_LEARNING_RELEASE, CFB_TOTAL_R4_FAMILY, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY, cfbLegacyTotalFamily } from "./cfbConditionalTotalVersion";
import { CFB_TOTAL_LEARNING_SEED_OBSERVATIONS, cfbTotalLearningFeatures, cfbTotalPredictiveProbability } from "./cfbTotalSequentialLearning";
import { CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "./cfbV1Decision";
import { CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE } from "./cfbMarketSharpAwareShadow";
import {MONEYLINE_PRICE_NO_PLAY_REASON,MONEYLINE_PRICE_NO_PLAY_EXPLANATION} from "../dailyEdge/moneylinePricePolicy";
import {CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE,CFB_V1_PRICE_BOUNDARY_PREVIOUS_GRADE_POLICY_RELEASE} from "./cfbV1Decision";
import {CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE} from "./cfbMarketSharpAwareShadow";
import { cfbMemberAvailabilityReport, CFB_MEMBER_AVAILABILITY_RELEASE } from "./cfbMemberAvailability";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyEdgeGameDto, DailyEdgePredictionDto, MarketEdgeDto, OddsTrailStopDto } from "@/app/lab/lib/labTypes";
import type { PreviewHistoryByTeam } from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import type { DailyEdgeGameAvailability } from "@/lib/services/dailyEdge/gameAvailability";
import { computeSlateDate, currentDailyEdgeBoardDate } from "@/lib/dates/slateDate";
import { buildRecommendationDecision } from "@/lib/services/recommendationDecision";
import { withFirstTrackedSplitObservation } from "@/lib/services/splitDisplayMovement";
import type { MarketSplitDisplaySection } from "@/lib/types/domain/RecommendationDecision";
import {
  CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_AVAILABILITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_COHERENT_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COHERENT_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_WEATHER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_CALIBRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_CALIBRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_DATA_QUALITY_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_INITIAL_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_LEGACY_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MARKET_SHARP_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_SHARP_PRIOR_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MARKET_SHARP_PRIOR_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRE_DIRECTIONAL_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRIOR_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_TRANSITION_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_TRANSITION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_TRANSITION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_MEMBER_RELEASE,
  CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
  hashCfbForwardEvidencePayload,
  matchesCfbForwardEvidencePayloadHash,
  isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload,
  isCfbPublishedLateT60RecoveryPayload,
  isCfbPublishedT60AccuracyLockPayload,
  isCfbPreT60PublishedPayloadRecovery,
  CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE,
  type CfbForwardMarketOutlook,
  type CfbForwardEvidencePayload,
  type CfbForwardMarketHistoryEvidence,
  type CfbForwardPlaybookSplit,
  type CfbForwardStoredEvidence,
} from "./cfbForwardEvidence";
import { readCfbForwardEvidence } from "./cfbForwardEvidenceStore";
import { cfbForwardContextSharpHistoryBooks } from "./cfbForwardEvidenceCapture";
import {
  CFB_V1_CALIBRATION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_MODEL_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_DISTRIBUTION_RELEASE,
  CFB_V1_PRESSURE_REACTION_PREVIOUS_PROBABILITY_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_BASE_DISTRIBUTION_RELEASE,
  CFB_V1_BASE_MODEL_RELEASE,
  CFB_V1_BASE_PROBABILITY_RELEASE,
  CFB_V1_BASE_SCORE_ARTIFACT_RELEASE,
  CFB_V1_DECISION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_MODEL_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DISTRIBUTION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_PROBABILITY_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE,
  CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
  CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_GRADE_POLICY_RELEASE,
  CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_CONFIRMATION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_SPREAD_SIGNAL_PREVIOUS_DECISION_RELEASE,
  CFB_V1_AVAILABILITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_SCORE_COHERENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
  CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_DISTRIBUTION_RELEASE,
  CFB_V1_GRADE_POLICY_RELEASE,
  CFB_V1_MODEL_RELEASE,
  CFB_V1_PROBABILITY_RELEASE,
  CFB_V1_SCORE_ARTIFACT_RELEASE,
  CFB_T60_MAX_CAPTURE_LAG_MINUTES,
  type CfbV1ExactPriceDecision,
  type CfbV1Market,
} from "./cfbV1Decision";
import { isGameInCfbWeeklyWindow, resolveCfbVisibleWindows } from "./cfbWeeklyWindow";
import { cfbFootballEvidenceStats } from "./footballMemberEvidence";
import { CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE, CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE, CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE, CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE, CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE, CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE } from "./cfbMarketSharpAwareShadow";
import { cfbTeamIdentity } from "./cfbTeamIdentity";
import { CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS } from "./footballCrossMarketCoherence";
import { isCurrentMarketCycleOpening } from "../dailyEdge/marketCycleOpening";

export const CFB_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_12_21_r108_team_margin" as const;
export const CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE =
  "cfb_market_sharp_public_outcome_contract_2026_12_21_r87_team_margin" as const;
export const CFB_MEMBER_GAME_LIFECYCLE_RELEASE =
  "cfb_member_game_lifecycle_2026_10_14_r3_precutoff_card_lock_recovery" as const;
export const CFB_CONTEXT_ONLY_QUOTE_CAPTURE_SKEW_MS = 5_000 as const;
const CFB_PRE_DIRECTIONAL_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r14_expanded_sharp_budget" as const;
const CFB_PRE_DIRECTIONAL_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r11_market_scoped_data_quality" as const;
const CFB_AMBIGUOUS_SCOPE_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r19_ambiguous_event_scope" as const;
const CFB_AMBIGUOUS_SCOPE_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r15_ambiguous_event_scope" as const;
const CFB_MARKET_SHARP_PRIOR_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r15_ambiguous_event_scope" as const;
const CFB_MARKET_SHARP_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_29_r16_market_sharp_authoritative" as const;
const CFB_TRANSITION_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_29_r17_transition_coherent" as const;
const CFB_PUBLIC_SPLITS_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_30_r21_missing_anchor_game_hold" as const;
const CFB_CALIBRATION_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_31_r22_public_consensus_market_input" as const;
const CFB_IDENTITY_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_31_r23_authoritative_pmf_calibration" as const;
const CFB_WEATHER_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_31_r24_playbook_event_identity" as const;
const CFB_COHERENT_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_31_r25_kickoff_weather" as const;
const CFB_PROVIDER_DISCOVERY_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r15_directional_pmf" as const;
const CFB_PROVIDER_DISCOVERY_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r12_directional_pmf" as const;
const CFB_CANONICAL_PRICE_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r16_canonical_price_coverage" as const;
const CFB_EVENT_PAGINATION_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r18_event_discovery_pagination" as const;
const CFB_EVENT_PAGINATION_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r14_event_discovery_pagination" as const;
const CFB_INDEPENDENT_PUBLIC_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r17_independent_public_prediction" as const;
const CFB_INDEPENDENT_PUBLIC_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r13_canonical_price_coverage" as const;
const CFB_DATA_QUALITY_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r8_market_scoped_data_quality" as const;
const CFB_DATA_QUALITY_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r11_market_scoped_data_quality" as const;
const CFB_PREVIOUS_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r7_two_axis_outcome_sharp_splits" as const;
const CFB_PREVIOUS_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r10_exact_paired_market_evidence" as const;
const CFB_PRIOR_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_28_r6_exact_paired_market_evidence" as const;
const CFB_PRIOR_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_28_r10_exact_paired_market_evidence" as const;
const CFB_TRANSITION_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_27_r5_pmf_side_guard" as const;
const CFB_TRANSITION_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_27_r9_pmf_side_guard" as const;
const CFB_LEGACY_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_26_r4_price_provenance" as const;
const CFB_LEGACY_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_26_r7_sharpapi_price_fallback" as const;
const CFB_INITIAL_MEMBER_RELEASE = "cfb_v1_member_release_2026_08_25_r2_weekly" as const;
const CFB_INITIAL_DECISION_RELEASE = "cfb_v1_daily_edge_decision_2026_08_25_r5_weekly" as const;

export type CfbMemberFixture = {
  fixtureRelease: typeof CFB_MEMBER_FIXTURE_RELEASE;
  capturedAt: string;
  snapshot: { as_of: string; sport: "cfb"; date: string; requested_date: string; fallback_used: false; slateState: "today_draft_only"; slate_status: string; last_slate_update_at: string; games: DailyEdgeGameDto[] };
  history: PreviewHistoryByTeam;
  availability: Record<string, DailyEdgeGameAvailability>;
  week: { label: string };
  provenance: { lockedMemberContinuity?: { release: string; retained: Array<{ providerGameId: string; lockedAt: string; dtoSha256: string }> }; availabilityEvidenceRelease?: typeof CFB_MEMBER_AVAILABILITY_RELEASE; sourceChecksum: string; openingCoverageGames: number; splitCoverageGames: number; sharpSplitCoverageGames: number; quarterbackCoverageGames: number; currentOddsGames: number };
  tracking: { trackingEligible: boolean; reason: string };
};

export async function readCurrentCfbMemberFixture(args: { client: SupabaseClient; season?: number }): Promise<CfbMemberFixture> {
  return buildCfbMemberFixture(await readCfbForwardEvidence({ client: args.client, season: args.season ?? 2026 }));
}

export function buildCfbMemberFixture(
  rows: CfbForwardStoredEvidence[],
  now = new Date().toISOString(),
  marketHistory: CfbForwardMarketHistoryEvidence[] = rows,
): CfbMemberFixture {
  const memberRows = recoverCfbPublishedPreCutoffMemberLocks(rows);
  const windows = resolveCfbVisibleWindows({ now, evidence: memberRows });
  const selectedWindows = windows.flatMap((window) => {
    const evidence = memberRows.filter((row) => isGameInCfbWeeklyWindow({ scheduledStart: row.gameStartAt }, window));
    return evidence.length === 0 ? [] : [{
      window,
      evidence,
      latest: retainCfbMemberLockedGamesForBoardDate({
        selected: selectLatestCfbMemberEvidenceRows(evidence, now),
        evidence,
        now,
      }),
    }];
  });
  if (selectedWindows.length === 0) throw new Error("CFB forward evidence has no visible weekly window.");
  const visibleWindows = selectedWindows.map((value) => value.window);
  const windowRows = marketHistory.filter((row) =>
    visibleWindows.some((window) => isGameInCfbWeeklyWindow({ scheduledStart: row.gameStartAt }, window))
  );
  const latest = selectedWindows.flatMap((value) => value.latest);
  const movementRowsByGame = new Map(latest.map((row) => [
    row.providerGameId,
    movementRowsForGame(windowRows, row),
  ]));
  const capturedAt = latest.reduce((value, row) => Date.parse(row.capturedAt) > Date.parse(value) ? row.capturedAt : value, latest[0]!.capturedAt);
  const games = latest
    .map((row) => buildGame(row, movementRowsByGame.get(row.providerGameId)!, now))
    .sort((a, b) => Date.parse(a.gameStartAt ?? "") - Date.parse(b.gameStartAt ?? ""));
  const gameByProviderId = new Map(games.map(game => [String(game.external_id), game]));
  const date = localDate(games[0]!.gameStartAt!);
  const sourceChecksum = createHash("sha256")
    .update([...movementRowsByGame.values()].flat()
      .map((row) => `${row.providerGameId}:${row.capturedAt}:${row.payloadSha256}`)
      .sort()
      .join("|"))
    .digest("hex");
  const trackingGames = latest.filter((row) => row.payload.decisions.trackingEnabled).length;
  return {
    fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE,
    capturedAt,
    snapshot: { as_of: capturedAt, sport: "cfb", date, requested_date: date, fallback_used: false, slateState: "today_draft_only", slate_status: "cfb_week_one_model_live", last_slate_update_at: capturedAt, games },
    history: {},
    availability: Object.fromEntries(latest.flatMap((row) => {
      const report = cfbMemberAvailabilityReport(row.payload.availability.report ?? null, gameByProviderId.get(row.providerGameId));
      return report ? [[row.providerGameId, report] as const] : [];
    })),
    week: { label: selectedWindows.map(({ window }) => window.boardStartDate === "2026-08-25" ? "Opening Week" : `Week of ${shortDate(window.boardStartDate)}`).join(" + ") },
    provenance: {
      availabilityEvidenceRelease: CFB_MEMBER_AVAILABILITY_RELEASE,
      sourceChecksum,
      openingCoverageGames: latest.filter((row) => row.payload.market.operationalOpening !== null).length,
      splitCoverageGames: latest.filter((row) => row.payload.market.playbookSplits !== null).length,
      sharpSplitCoverageGames: latest.filter((row) => (row.payload.market.sharpApiSplits?.length ?? 0) > 0).length,
      quarterbackCoverageGames: latest.filter((row) => row.payload.coverage.activeQuarterbacks).length,
      currentOddsGames: latest.filter((row) => row.payload.market.current !== null).length,
    },
    tracking: { trackingEligible: trackingGames > 0, reason: trackingGames > 0 ? `${trackingGames} game${trackingGames === 1 ? " has" : "s have"} a valid immutable T-60 exact-price tuple.` : "Official CFB tracking begins game by game only after a valid T-60 lock; unlocked grades are not counted yet." },
  };
}

/**
 * If the sole writer misses the formal T-60 run but later persists a complete
 * pre-kickoff payload held only for lateness, preserve the exact last complete
 * card that members actually received before the scheduled cutoff. The late
 * row proves the incident; it never supplies replacement picks, grades,
 * prices, probabilities, or projected scores.
 *
 * The recovered row exists only in the member publication path. Both original
 * append-only payloads remain unchanged and the source hash/timestamps remain
 * explicit in `lockRecovery`.
 */
export function recoverCfbPublishedPreCutoffMemberLocks(
  rows: CfbForwardStoredEvidence[],
): CfbForwardStoredEvidence[] {
  const recovered: CfbForwardStoredEvidence[] = [];
  const byGame = new Map<string, CfbForwardStoredEvidence[]>();
  for (const row of rows) {
    const gameRows = byGame.get(row.providerGameId) ?? [];
    gameRows.push(row);
    byGame.set(row.providerGameId, gameRows);
  }
  for (const [providerGameId, gameRows] of byGame) {
    if (gameRows.some((row) => isCfbPreT60PublishedPayloadRecovery(row.payload))) continue;
    const late = gameRows
      .filter((row) => row.stage === "t60" && isCfbPublishedLateT60RecoveryPayload(row.payload))
      .sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0];
    if (!late) continue;
    const cutoffAtMs = Date.parse(late.gameStartAt) - 60 * 60_000;
    if (!Number.isFinite(cutoffAtMs)) continue;
    const cutoffAt = new Date(cutoffAtMs).toISOString();
    const source = gameRows
      .filter((row) =>
        row.payload.schemaRelease === late.payload.schemaRelease &&
        row.payload.memberRelease === late.payload.memberRelease &&
        row.payload.decisions.decisionRelease === late.payload.decisions.decisionRelease &&
        row.stage !== "t60" &&
        Date.parse(row.capturedAt) <= cutoffAtMs &&
        row.payload.coverage.healthHolds.length === 0 &&
        row.payload.decisions.publicationEnabled &&
        row.payload.decisions.evaluatedBets.length === 3 &&
        row.payload.decisions.heldMarkets.length === 0 &&
        row.payload.decisions.evaluatedBets.every((decision) =>
          Date.parse(decision.evaluatedQuote.observedAt) <= Date.parse(row.capturedAt)
        )
      )
      .sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0];
    if (!source) continue;
    const sourcePayloadSha256 = hashCfbForwardEvidencePayload(source.payload);
    if (sourcePayloadSha256 !== source.payloadSha256) continue;
    const payload: CfbForwardEvidencePayload = {
      ...structuredClone(source.payload),
      runId: late.payload.runId,
      stage: "unlocked",
      capturedAt: cutoffAt,
      cutoffAt,
      captureTiming: "on_time",
      t60LagMinutes: 0,
      decisions: {
        ...structuredClone(source.payload.decisions),
        trackingEnabled: true,
        evaluatedBets: source.payload.decisions.evaluatedBets.map((decision) => ({
          ...structuredClone(decision),
          stage: "t60_locked",
          evaluatedAt: cutoffAt,
          lockedAt: cutoffAt,
        })),
      },
      lockRecovery: {
        release: "cfb_pre_t60_published_payload_recovery_2026_10_14_r2",
        sourcePayloadSha256,
        sourceCapturedAt: source.capturedAt,
        recoveredAt: late.capturedAt,
        reason: "writer_t60_cycle_interrupted",
      },
    };
    if (!isCfbPreT60PublishedPayloadRecovery(payload)) continue;
    recovered.push({
      id: `member-lock-recovery:${source.id}:${late.id}`,
      providerGameId,
      stage: "unlocked",
      capturedAt: cutoffAt,
      gameStartAt: late.gameStartAt,
      payloadSha256: hashCfbForwardEvidencePayload(payload),
      payload,
    });
  }
  return recovered.length === 0 ? rows : [...rows, ...recovered];
}

/**
 * A release deployed after kickoff may have no new capture plan for an already
 * locked game. Keep the exact immutable T-60 payload on the member board until
 * the shared 03:00 ET Daily Edge rollover instead of letting the shorter new
 * release wave erase it at kickoff.
 */
export function retainCfbMemberLockedGamesForBoardDate(args: {
  selected: CfbForwardStoredEvidence[];
  evidence: CfbForwardStoredEvidence[];
  now: string;
}): CfbForwardStoredEvidence[] {
  const instant = new Date(args.now);
  if (!Number.isFinite(instant.getTime())) throw new Error("CFB member game retention requires a valid timestamp.");
  const boardDate = currentDailyEdgeBoardDate("cfb", instant);
  const selectedIds = new Set(args.selected.map((row) => row.providerGameId));
  const retained = new Map<string, CfbForwardStoredEvidence>();
  for (const row of args.evidence) {
    if (
      selectedIds.has(row.providerGameId) ||
      computeSlateDate("cfb", row.gameStartAt) !== boardDate ||
      !isValidImmutableBoundaryT60(row)
    ) continue;
    const current = retained.get(row.providerGameId);
    if (!current || Date.parse(row.capturedAt) > Date.parse(current.capturedAt)) {
      retained.set(row.providerGameId, row);
    }
  }
  return [...args.selected, ...retained.values()];
}

function movementRowsForGame(
  rows: CfbForwardMarketHistoryEvidence[],
  latest: CfbForwardStoredEvidence,
): CfbForwardMarketHistoryEvidence[] {
  return rows
    .filter((row) =>
      row.providerGameId === latest.providerGameId &&
      Date.parse(row.capturedAt) <= Date.parse(latest.capturedAt))
    .sort((first, second) => Date.parse(first.capturedAt) - Date.parse(second.capturedAt));
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${value}T12:00:00.000Z`));
}

/** A newer complete wave cannot outrank any valid original immutable lock. */
export function selectLatestCfbMemberEvidenceRows(rows: CfbForwardStoredEvidence[], now = new Date().toISOString()): CfbForwardStoredEvidence[] {
  const selected = selectCfbMemberEvidenceWave(rows, now);
  const nextIds = new Set(selected.map(row => row.providerGameId));
  const originals = new Map<string, CfbForwardStoredEvidence>();
  for (const row of rows) {
    if (!nextIds.has(row.providerGameId) || !isValidImmutableBoundaryT60(row)) continue;
    if (row.providerGameId !== row.payload.game.providerGameId || row.stage !== row.payload.stage || Date.parse(row.gameStartAt) !== Date.parse(row.payload.game.scheduledStart) || Date.parse(row.capturedAt) !== Date.parse(row.payload.capturedAt)) continue;
    if (!matchesCfbForwardEvidencePayloadHash(row.payload, row.payloadSha256) || !latestValidRowsForRelease([row], String(row.payload.schemaRelease), String(row.payload.memberRelease), String(row.payload.decisions.decisionRelease))) continue;
    const old = originals.get(row.providerGameId);
    if (!old || Date.parse(row.capturedAt) < Date.parse(old.capturedAt)) originals.set(row.providerGameId, row);
  }
  return selected.map(row => originals.get(row.providerGameId) ?? row);
}

function selectCfbMemberEvidenceWave(
  rows: CfbForwardStoredEvidence[],
  now = new Date().toISOString(),
): CfbForwardStoredEvidence[] {
  if (rows.length === 0) throw new Error("CFB forward evidence is empty.");
  const providerDiscoveryPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_PROVIDER_DISCOVERY_PREVIOUS_MEMBER_RELEASE,
    CFB_PROVIDER_DISCOVERY_PREVIOUS_DECISION_RELEASE,
  );
  const ambiguousScopePrevious = completeRowsForRelease(rows, CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_AMBIGUOUS_SCOPE_PREVIOUS_MEMBER_RELEASE, CFB_AMBIGUOUS_SCOPE_PREVIOUS_DECISION_RELEASE);
  const ambiguousScopeBoundaryTransition = providerDiscoveryPrevious
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_AMBIGUOUS_SCOPE_PREVIOUS_MEMBER_RELEASE,
        CFB_AMBIGUOUS_SCOPE_PREVIOUS_DECISION_RELEASE,
        providerDiscoveryPrevious,
      )
    : null;
  const precedingRelease = ambiguousScopePrevious ?? ambiguousScopeBoundaryTransition;
  const marketSharpPriorTransitionBase = precedingRelease ?? providerDiscoveryPrevious;
  const marketSharpPrior = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_SHARP_PRIOR_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MARKET_SHARP_PRIOR_MEMBER_RELEASE,
    CFB_MARKET_SHARP_PRIOR_DECISION_RELEASE,
  );
  const marketSharpPriorBoundary = marketSharpPriorTransitionBase
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_SHARP_PRIOR_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_SHARP_PRIOR_MEMBER_RELEASE,
        CFB_MARKET_SHARP_PRIOR_DECISION_RELEASE,
        marketSharpPriorTransitionBase,
      )
    : null;
  const marketSharpPriorAuthority = marketSharpPrior ?? marketSharpPriorBoundary ?? marketSharpPriorTransitionBase;
  const marketSharpPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MARKET_SHARP_PREVIOUS_MEMBER_RELEASE,
    CFB_MARKET_SHARP_PREVIOUS_DECISION_RELEASE,
  );
  const marketSharpPreviousBoundary = marketSharpPriorAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_SHARP_PREVIOUS_MEMBER_RELEASE,
        CFB_MARKET_SHARP_PREVIOUS_DECISION_RELEASE,
        marketSharpPriorAuthority,
      )
    : null;
  const marketSharpPreviousAuthority = marketSharpPrevious ?? marketSharpPreviousBoundary ?? marketSharpPriorAuthority;
  const transitionPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_TRANSITION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_TRANSITION_PREVIOUS_MEMBER_RELEASE,
    CFB_TRANSITION_PREVIOUS_DECISION_RELEASE,
  );
  const transitionPreviousBoundary = marketSharpPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_TRANSITION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_TRANSITION_PREVIOUS_MEMBER_RELEASE,
        CFB_TRANSITION_PREVIOUS_DECISION_RELEASE,
        marketSharpPreviousAuthority,
      )
    : null;
  const transitionPreviousAuthority = transitionPrevious ?? transitionPreviousBoundary ?? marketSharpPreviousAuthority;
  const publicSplitsPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_MEMBER_RELEASE,
    CFB_PUBLIC_SPLITS_PREVIOUS_DECISION_RELEASE,
  );
  const publicSplitsPreviousBoundary = transitionPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_MEMBER_RELEASE,
        CFB_PUBLIC_SPLITS_PREVIOUS_DECISION_RELEASE,
        transitionPreviousAuthority,
      )
    : null;
  const publicSplitsPreviousAuthority = publicSplitsPrevious ?? publicSplitsPreviousBoundary ?? transitionPreviousAuthority;
  const calibrationPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_CALIBRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_CALIBRATION_PREVIOUS_MEMBER_RELEASE,
    CFB_CALIBRATION_PREVIOUS_DECISION_RELEASE,
  );
  const calibrationPreviousBoundary = publicSplitsPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_CALIBRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_CALIBRATION_PREVIOUS_MEMBER_RELEASE,
        CFB_CALIBRATION_PREVIOUS_DECISION_RELEASE,
        publicSplitsPreviousAuthority,
      )
    : null;
  const calibrationPreviousAuthority = calibrationPrevious ?? calibrationPreviousBoundary ?? publicSplitsPreviousAuthority;
  const identityPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE,
    CFB_IDENTITY_PREVIOUS_DECISION_RELEASE,
  );
  const identityPreviousBoundary = calibrationPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE,
        CFB_IDENTITY_PREVIOUS_DECISION_RELEASE,
        calibrationPreviousAuthority,
      )
    : null;
  const identityPreviousAuthority = identityPrevious ?? identityPreviousBoundary ?? calibrationPreviousAuthority;
  const weatherPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_WEATHER_PREVIOUS_MEMBER_RELEASE,
    CFB_WEATHER_PREVIOUS_DECISION_RELEASE,
  );
  const weatherPreviousBoundary = identityPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_WEATHER_PREVIOUS_MEMBER_RELEASE,
        CFB_WEATHER_PREVIOUS_DECISION_RELEASE,
        identityPreviousAuthority,
      )
    : null;
  const weatherPreviousAuthority = weatherPrevious ?? weatherPreviousBoundary ?? identityPreviousAuthority;
  const coherentPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_COHERENT_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_COHERENT_PREVIOUS_MEMBER_RELEASE,
    CFB_COHERENT_PREVIOUS_DECISION_RELEASE,
  );
  const coherentPreviousBoundary = weatherPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_COHERENT_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_COHERENT_PREVIOUS_MEMBER_RELEASE,
        CFB_COHERENT_PREVIOUS_DECISION_RELEASE,
        weatherPreviousAuthority,
      )
    : null;
  const coherentPreviousAuthority = coherentPrevious ?? coherentPreviousBoundary ?? weatherPreviousAuthority;
  const publicationPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
  );
  const publicationPreviousBoundary = coherentPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_GRADE_PREVIOUS_DECISION_RELEASE,
        coherentPreviousAuthority,
      )
    : null;
  const publicationPreviousAuthority = publicationPrevious ?? publicationPreviousBoundary ?? coherentPreviousAuthority;
  const continuityPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
  );
  const continuityPreviousBoundary = publicationPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_CONTINUITY_PREVIOUS_DECISION_RELEASE,
        publicationPreviousAuthority,
      )
    : null;
  const continuityPreviousAuthority = continuityPrevious ?? continuityPreviousBoundary ?? publicationPreviousAuthority;
  const holisticPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
  );
  const holisticPreviousBoundary = continuityPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
        continuityPreviousAuthority,
      )
    : null;
  const holisticPreviousLockOverlay = continuityPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_HOLISTIC_PREVIOUS_DECISION_RELEASE,
        continuityPreviousAuthority,
      )
    : null;
  const holisticPreviousAuthority = holisticPrevious ?? holisticPreviousBoundary ?? holisticPreviousLockOverlay ?? continuityPreviousAuthority;
  const pricePrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
  );
  const pricePreviousBoundary = holisticPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
        holisticPreviousAuthority,
      )
    : null;
  const pricePreviousLockOverlay = holisticPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_PRICE_PREVIOUS_DECISION_RELEASE,
        holisticPreviousAuthority,
      )
    : null;
  const pricePreviousAuthority = pricePrevious ?? pricePreviousBoundary ?? pricePreviousLockOverlay ?? holisticPreviousAuthority;
  const scoreCoherencePrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_SCORE_COHERENCE_PREVIOUS_DECISION_RELEASE,
  );
  const scoreCoherencePreviousBoundary = pricePreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_SCORE_COHERENCE_PREVIOUS_DECISION_RELEASE,
        pricePreviousAuthority,
      )
    : null;
  const scoreCoherencePreviousLockOverlay = pricePreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_SCORE_COHERENCE_PREVIOUS_DECISION_RELEASE,
        pricePreviousAuthority,
      )
    : null;
  const scoreCoherencePreviousAuthority = scoreCoherencePrevious ?? scoreCoherencePreviousBoundary ?? scoreCoherencePreviousLockOverlay ?? pricePreviousAuthority;
  const availabilityPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_AVAILABILITY_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_AVAILABILITY_PREVIOUS_DECISION_RELEASE,
  );
  const availabilityPreviousBoundary = scoreCoherencePreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_AVAILABILITY_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_AVAILABILITY_PREVIOUS_DECISION_RELEASE,
        scoreCoherencePreviousAuthority,
      )
    : null;
  const availabilityPreviousLockOverlay = scoreCoherencePreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_AVAILABILITY_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_AVAILABILITY_PREVIOUS_DECISION_RELEASE,
        scoreCoherencePreviousAuthority,
      )
    : null;
  const availabilityPreviousAuthority = availabilityPrevious ?? availabilityPreviousBoundary ?? availabilityPreviousLockOverlay ?? scoreCoherencePreviousAuthority;
  const spreadSignalPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_SPREAD_SIGNAL_PREVIOUS_DECISION_RELEASE,
  );
  const spreadSignalPreviousBoundary = availabilityPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_SPREAD_SIGNAL_PREVIOUS_DECISION_RELEASE,
        availabilityPreviousAuthority,
      )
    : null;
  const spreadSignalPreviousLockOverlay = availabilityPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_SPREAD_SIGNAL_PREVIOUS_DECISION_RELEASE,
        availabilityPreviousAuthority,
      )
    : null;
  const spreadSignalPreviousAuthority = spreadSignalPrevious ?? spreadSignalPreviousBoundary ?? spreadSignalPreviousLockOverlay ?? availabilityPreviousAuthority;
  const marketConfirmationPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_MARKET_CONFIRMATION_PREVIOUS_DECISION_RELEASE,
  );
  const marketConfirmationPreviousBoundary = spreadSignalPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_CONFIRMATION_PREVIOUS_DECISION_RELEASE,
        spreadSignalPreviousAuthority,
      )
    : null;
  const marketConfirmationPreviousLockOverlay = spreadSignalPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_CONFIRMATION_PREVIOUS_DECISION_RELEASE,
        spreadSignalPreviousAuthority,
      )
    : null;
  const marketConfirmationPreviousAuthority = marketConfirmationPrevious ?? marketConfirmationPreviousBoundary ?? marketConfirmationPreviousLockOverlay ?? spreadSignalPreviousAuthority;
  const priceQbPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE,
  );
  const priceQbPreviousBoundary = marketConfirmationPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE,
        marketConfirmationPreviousAuthority,
      )
    : null;
  const priceQbPreviousLockOverlay = marketConfirmationPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_PRICE_QB_PREVIOUS_DECISION_RELEASE,
        marketConfirmationPreviousAuthority,
      )
    : null;
  const priceQbPreviousAuthority = priceQbPrevious ?? priceQbPreviousBoundary ?? priceQbPreviousLockOverlay ?? marketConfirmationPreviousAuthority;
  const fcsPricePrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE,
  );
  const fcsPricePreviousBoundary = priceQbPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE,
        priceQbPreviousAuthority,
      )
    : null;
  const fcsPricePreviousLockOverlay = priceQbPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE,
        priceQbPreviousAuthority,
      )
    : null;
  const fcsPricePreviousAuthority = fcsPricePrevious ?? fcsPricePreviousBoundary ?? fcsPricePreviousLockOverlay ?? priceQbPreviousAuthority;
  const releaseWavePrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  );
  const releaseWavePreviousBoundary = fcsPricePreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
        fcsPricePreviousAuthority,
      )
    : null;
  const releaseWavePreviousLockOverlay = fcsPricePreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
        fcsPricePreviousAuthority,
      )
    : null;
  const releaseWavePreviousAuthority = releaseWavePrevious ?? releaseWavePreviousBoundary ?? releaseWavePreviousLockOverlay ?? fcsPricePreviousAuthority;
  const gapFallbackPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
  );
  const gapFallbackPreviousBoundary = releaseWavePreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
        releaseWavePreviousAuthority,
      )
    : null;
  const gapFallbackPreviousLockOverlay = releaseWavePreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE,
        releaseWavePreviousAuthority,
      )
    : null;
  const gapFallbackPreviousAuthority = gapFallbackPrevious ?? gapFallbackPreviousBoundary ?? gapFallbackPreviousLockOverlay ?? releaseWavePreviousAuthority;
  const completeReaderPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE,
  );
  const completeReaderPreviousBoundary = gapFallbackPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE,
        gapFallbackPreviousAuthority,
      )
    : null;
  const completeReaderPreviousLockOverlay = gapFallbackPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE,
        gapFallbackPreviousAuthority,
      )
    : null;
  const completeReaderPreviousAuthority = completeReaderPrevious ?? completeReaderPreviousBoundary ?? completeReaderPreviousLockOverlay ?? gapFallbackPreviousAuthority;
  const providerFeedPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  );
  const providerFeedPreviousBoundary = completeReaderPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        completeReaderPreviousAuthority,
      )
    : null;
  const providerFeedPreviousLockOverlay = completeReaderPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        completeReaderPreviousAuthority,
      )
    : null;
  const providerFeedPreviousAuthority = providerFeedPrevious ?? providerFeedPreviousBoundary ?? providerFeedPreviousLockOverlay ?? completeReaderPreviousAuthority;
  const injuryContractPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  );
  const injuryContractPreviousBoundary = providerFeedPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        providerFeedPreviousAuthority,
      )
    : null;
  const injuryContractPreviousLockOverlay = providerFeedPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        providerFeedPreviousAuthority,
      )
    : null;
  const injuryContractPreviousAuthority = injuryContractPrevious ?? injuryContractPreviousBoundary ?? injuryContractPreviousLockOverlay ?? providerFeedPreviousAuthority;
  const providerContinuityPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  );
  const providerContinuityPreviousBoundary = injuryContractPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        injuryContractPreviousAuthority,
      )
    : null;
  const providerContinuityPreviousLockOverlay = injuryContractPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        injuryContractPreviousAuthority,
      )
    : null;
  const providerContinuityPreviousAuthority = providerContinuityPrevious ?? providerContinuityPreviousBoundary ?? providerContinuityPreviousLockOverlay ?? injuryContractPreviousAuthority;
  const marketReaderPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
  );
  const marketReaderPreviousBoundary = providerContinuityPreviousAuthority
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        providerContinuityPreviousAuthority,
      )
    : null;
  const marketReaderPreviousLockOverlay = providerContinuityPreviousAuthority
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_MARKET_READER_PREVIOUS_DECISION_RELEASE,
        providerContinuityPreviousAuthority,
      )
    : null;
  const marketReaderPreviousAuthority = marketReaderPrevious ?? marketReaderPreviousBoundary ??
    marketReaderPreviousLockOverlay ?? providerContinuityPreviousAuthority;
  // Preserve the complete immutable release chain. R50 reused the r45/r62
  // envelope and advanced only the decision/grade identity, so its locked
  // boundary must first be assembled over the complete r49 authority before
  // r51 can assemble over r50. No stored row is reinterpreted or rewritten.
  const exactPriceActionabilityPrevious = completeRowsForRelease(
    rows,
    CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE,
  );
  const finalWinnerPreviousComplete = completeRowsForRelease(
    rows,
    CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
  );
  const finalWinnerPreviousBoundary = exactPriceActionabilityPrevious
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
        exactPriceActionabilityPrevious,
      )
    : null;
  const finalWinnerPreviousLockOverlay = exactPriceActionabilityPrevious
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
        exactPriceActionabilityPrevious,
      )
    : null;
  const finalWinnerPrevious = finalWinnerPreviousComplete ?? finalWinnerPreviousBoundary ??
    finalWinnerPreviousLockOverlay;
  const coordinatorIntegrationPreviousComplete = completeRowsForRelease(
    rows,
    CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
  );
  const coordinatorIntegrationPreviousBoundary = finalWinnerPrevious
    ? immutableBoundaryTransitionRows(
        rows,
        now,
        CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
        finalWinnerPrevious,
      )
    : null;
  const coordinatorIntegrationPreviousLockOverlay = finalWinnerPrevious
    ? immutableLockOverlayRows(
        rows,
        CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
        CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
        finalWinnerPrevious,
      )
    : null;
  const coordinatorIntegrationPrevious = coordinatorIntegrationPreviousComplete ??
    coordinatorIntegrationPreviousBoundary ?? coordinatorIntegrationPreviousLockOverlay;
  const parlayLeanPreviousRows = rows.filter((row) =>
    // Stored evidence legitimately spans release literals even though the
    // in-process decision bundle is typed to the current writer release.
    String(row.payload.decisions.decisionRelease) === CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE);
  const parlayLeanPreviousComplete = completeRowsForRelease(
    parlayLeanPreviousRows,
    CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MEMBER_RELEASE,
    CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
  );
  const parlayLeanPreviousBoundary = coordinatorIntegrationPrevious
    ? immutableBoundaryTransitionRows(
        parlayLeanPreviousRows,
        now,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MEMBER_RELEASE,
        CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
        coordinatorIntegrationPrevious,
      )
    : null;
  const parlayLeanPreviousLockOverlay = coordinatorIntegrationPrevious
    ? immutableLockOverlayRows(
        parlayLeanPreviousRows,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MEMBER_RELEASE,
        CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
        coordinatorIntegrationPrevious,
      )
    : null;
  const parlayLeanPrevious = parlayLeanPreviousComplete ?? parlayLeanPreviousBoundary ??
    parlayLeanPreviousLockOverlay;
  const pmfCoherencePreviousRows = rows.filter((row) =>
    String(row.payload.decisions.decisionRelease) === CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE);
  const pmfCoherencePreviousComplete = completeRowsForRelease(
    pmfCoherencePreviousRows,
    CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_MEMBER_RELEASE,
    CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
  );
  const pmfCoherencePreviousBoundary = parlayLeanPrevious
    ? immutableBoundaryTransitionRows(
        pmfCoherencePreviousRows,
        now,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MEMBER_RELEASE,
        CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
        parlayLeanPrevious,
      )
    : null;
  const pmfCoherencePreviousLockOverlay = parlayLeanPrevious
    ? immutableLockOverlayRows(
        pmfCoherencePreviousRows,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MEMBER_RELEASE,
        CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
        parlayLeanPrevious,
      )
    : null;
  const pmfCoherencePrevious = pmfCoherencePreviousComplete ?? pmfCoherencePreviousBoundary ??
    pmfCoherencePreviousLockOverlay;
  const pressureReactionPreviousRows = rows.filter((row) =>
    String(row.payload.decisions.decisionRelease) === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE);
  const pressureReactionPrevious = completeRowsForRelease(
    pressureReactionPreviousRows,
    CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE,
    CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE,
  );
  const priceBoundaryPreviousRows=rows.filter(row=>String(row.payload.decisions.decisionRelease)===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE);
  const priceBoundaryPrevious=completeRowsForRelease(priceBoundaryPreviousRows,CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,CFB_FORWARD_MEMBER_RELEASE,CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE);
  const conditionalTotalPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE);
  const conditionalTotalPrevious = completeRowsForRelease(conditionalTotalPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE);
  const sequentialTotalPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision);
  const sequentialTotalPrevious = completeRowsForRelease(sequentialTotalPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_TOTAL_R4_FAMILY.decision);
  const resolvedMarginPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision);
  const resolvedMarginPrevious = completeRowsForRelease(resolvedMarginPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_TOTAL_R5_FAMILY.decision);
  const teamMarginPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision);
  const teamMarginPrevious = completeRowsForRelease(teamMarginPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_TOTAL_R65_FAMILY.decision);
  const currentDecisionRows = rows.filter((row) =>
    row.payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE);
  const current = completeRowsForRelease(currentDecisionRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_DECISION_RELEASE);
  if (current) return current;
  // The bounded source view need not retain a complete older unlocked wave.
  // A new partial wave plus its original R62 locks is a complete scope too.
  const newWave = latestValidRowsForRelease(currentDecisionRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_DECISION_RELEASE);
  if (newWave && newWave.values.length < newWave.expected) {
    const merged = new Map(newWave.values.map(row => [row.providerGameId,row]));
    for (const row of [...conditionalTotalPreviousRows, ...sequentialTotalPreviousRows, ...resolvedMarginPreviousRows, ...teamMarginPreviousRows]) {
      if (row.payload.slateGameCount !== newWave.expected || row.payload.season !== newWave.values[0]?.payload.season || !isValidImmutableBoundaryT60(row)) continue;
      if (!matchesCfbForwardEvidencePayloadHash(row.payload,row.payloadSha256) || !latestValidRowsForRelease([row], CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, String(row.payload.decisions.decisionRelease))) continue;
      merged.set(row.providerGameId,row);
    }
    if (merged.size === newWave.expected) return [...merged.values()];
  }
  const owlsGradePreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE);
  const previousAuthority = pmfCoherencePrevious ?? parlayLeanPrevious ?? coordinatorIntegrationPrevious ?? finalWinnerPrevious ?? exactPriceActionabilityPrevious ?? marketReaderPreviousAuthority;
  const owlsGradePrevious = completeRowsForRelease(owlsGradePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE) ??
    (previousAuthority ? immutableBoundaryTransitionRows(owlsGradePreviousRows, now, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE, previousAuthority) ??
      immutableLockOverlayRows(owlsGradePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE, previousAuthority) : null);
  const normalizedPmfPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE);
  const normalizedPmfPrevious = completeRowsForRelease(normalizedPmfPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE) ??
    (owlsGradePrevious ? immutableBoundaryTransitionRows(normalizedPmfPreviousRows, now, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE, owlsGradePrevious) ??
      immutableLockOverlayRows(normalizedPmfPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE, owlsGradePrevious) : null);
  const priceContextPreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE);
  const priceContextPriorAuthority = normalizedPmfPrevious ?? owlsGradePrevious ?? pmfCoherencePrevious ?? parlayLeanPrevious ?? coordinatorIntegrationPrevious ?? finalWinnerPrevious ??
    exactPriceActionabilityPrevious ?? marketReaderPreviousAuthority;
  const priceContextPrevious = completeRowsForRelease(priceContextPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE) ??
    (priceContextPriorAuthority ? immutableBoundaryTransitionRows(priceContextPreviousRows, now, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE, priceContextPriorAuthority) ??
      immutableLockOverlayRows(priceContextPreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE, priceContextPriorAuthority) : null);
  const marketEvidencePreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE);
  const marketEvidencePriorAuthority = priceContextPrevious ?? normalizedPmfPrevious ?? owlsGradePrevious ?? pmfCoherencePrevious ?? parlayLeanPrevious ?? coordinatorIntegrationPrevious ?? finalWinnerPrevious ??
    exactPriceActionabilityPrevious ?? marketReaderPreviousAuthority;
  const marketEvidencePrevious = completeRowsForRelease(marketEvidencePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE) ??
    (marketEvidencePriorAuthority ? immutableBoundaryTransitionRows(marketEvidencePreviousRows, now, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE, marketEvidencePriorAuthority) ??
      immutableLockOverlayRows(marketEvidencePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE, marketEvidencePriorAuthority) : null);
  const resistancePreviousRows = rows.filter(row => String(row.payload.decisions.decisionRelease) === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE);
  const resistancePriorAuthority = marketEvidencePrevious ?? marketEvidencePriorAuthority;
  const resistancePrevious = completeRowsForRelease(resistancePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE) ??
    (resistancePriorAuthority ? immutableBoundaryTransitionRows(resistancePreviousRows, now, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE, resistancePriorAuthority) ??
      immutableLockOverlayRows(resistancePreviousRows, CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, CFB_FORWARD_MEMBER_RELEASE, CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE, resistancePriorAuthority) : null);
  const coordinatorIntegrationPreviousAuthority = teamMarginPrevious ?? resolvedMarginPrevious ?? sequentialTotalPrevious ?? conditionalTotalPrevious ?? priceBoundaryPrevious ?? pressureReactionPrevious ?? resistancePrevious ?? marketEvidencePrevious ?? priceContextPrevious ?? normalizedPmfPrevious ?? owlsGradePrevious ?? pmfCoherencePrevious ?? parlayLeanPrevious ?? coordinatorIntegrationPrevious ?? finalWinnerPrevious ??
    exactPriceActionabilityPrevious ?? marketReaderPreviousAuthority;
  const immutableBoundaryTransition = coordinatorIntegrationPreviousAuthority
    ? immutableBoundaryTransitionRows(
        currentDecisionRows,
        now,
        CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
        CFB_FORWARD_MEMBER_RELEASE,
        CFB_V1_DECISION_RELEASE,
        coordinatorIntegrationPreviousAuthority,
      )
    : null;
  if (immutableBoundaryTransition) return immutableBoundaryTransition;
  if (teamMarginPrevious) return teamMarginPrevious;
  if (resolvedMarginPrevious) return resolvedMarginPrevious;
  if (sequentialTotalPrevious) return sequentialTotalPrevious;
  if (conditionalTotalPrevious) return conditionalTotalPrevious;
  if (priceBoundaryPrevious) return priceBoundaryPrevious;
  if (pressureReactionPrevious) return pressureReactionPrevious;
  if (marketEvidencePrevious) return marketEvidencePrevious;
  if (priceContextPrevious) return priceContextPrevious;
  if (normalizedPmfPrevious) return normalizedPmfPrevious;
  if (owlsGradePrevious) return owlsGradePrevious;
  if (pmfCoherencePrevious) return pmfCoherencePrevious;
  if (parlayLeanPrevious) return parlayLeanPrevious;
  if (coordinatorIntegrationPrevious) return coordinatorIntegrationPrevious;
  if (finalWinnerPrevious) return finalWinnerPrevious;
  if (exactPriceActionabilityPrevious) return exactPriceActionabilityPrevious;
  if (marketReaderPrevious) return marketReaderPrevious;
  if (marketReaderPreviousBoundary) return marketReaderPreviousBoundary;
  if (marketReaderPreviousLockOverlay) return marketReaderPreviousLockOverlay;
  if (providerContinuityPrevious) return providerContinuityPrevious;
  if (providerContinuityPreviousBoundary) return providerContinuityPreviousBoundary;
  if (providerContinuityPreviousLockOverlay) return providerContinuityPreviousLockOverlay;
  if (injuryContractPrevious) return injuryContractPrevious;
  if (injuryContractPreviousBoundary) return injuryContractPreviousBoundary;
  if (injuryContractPreviousLockOverlay) return injuryContractPreviousLockOverlay;
  if (providerFeedPrevious) return providerFeedPrevious;
  if (providerFeedPreviousBoundary) return providerFeedPreviousBoundary;
  if (providerFeedPreviousLockOverlay) return providerFeedPreviousLockOverlay;
  if (gapFallbackPrevious) return gapFallbackPrevious;
  if (gapFallbackPreviousBoundary) return gapFallbackPreviousBoundary;
  if (gapFallbackPreviousLockOverlay) return gapFallbackPreviousLockOverlay;
  if (releaseWavePrevious) return releaseWavePrevious;
  if (releaseWavePreviousBoundary) return releaseWavePreviousBoundary;
  if (releaseWavePreviousLockOverlay) return releaseWavePreviousLockOverlay;
  if (fcsPricePrevious) return fcsPricePrevious;
  if (fcsPricePreviousBoundary) return fcsPricePreviousBoundary;
  if (fcsPricePreviousLockOverlay) return fcsPricePreviousLockOverlay;
  if (priceQbPrevious) return priceQbPrevious;
  if (marketConfirmationPrevious) return marketConfirmationPrevious;
  if (marketConfirmationPreviousBoundary) return marketConfirmationPreviousBoundary;
  if (marketConfirmationPreviousLockOverlay) return marketConfirmationPreviousLockOverlay;
  if (spreadSignalPrevious) return spreadSignalPrevious;
  if (spreadSignalPreviousBoundary) return spreadSignalPreviousBoundary;
  if (spreadSignalPreviousLockOverlay) return spreadSignalPreviousLockOverlay;
  if (availabilityPrevious) return availabilityPrevious;
  if (availabilityPreviousBoundary) return availabilityPreviousBoundary;
  if (availabilityPreviousLockOverlay) return availabilityPreviousLockOverlay;
  if (scoreCoherencePrevious) return scoreCoherencePrevious;
  if (scoreCoherencePreviousBoundary) return scoreCoherencePreviousBoundary;
  if (scoreCoherencePreviousLockOverlay) return scoreCoherencePreviousLockOverlay;
  if (pricePrevious) return pricePrevious;
  if (pricePreviousBoundary) return pricePreviousBoundary;
  if (pricePreviousLockOverlay) return pricePreviousLockOverlay;
  if (holisticPrevious) return holisticPrevious;
  if (holisticPreviousBoundary) return holisticPreviousBoundary;
  if (continuityPrevious) return continuityPrevious;
  if (continuityPreviousBoundary) return continuityPreviousBoundary;
  if (publicationPrevious) return publicationPrevious;
  if (publicationPreviousBoundary) return publicationPreviousBoundary;
  if (coherentPrevious) return coherentPrevious;
  if (coherentPreviousBoundary) return coherentPreviousBoundary;
  if (weatherPrevious) return weatherPrevious;
  if (weatherPreviousBoundary) return weatherPreviousBoundary;
  if (identityPrevious) return identityPrevious;
  if (identityPreviousBoundary) return identityPreviousBoundary;
  if (calibrationPrevious) return calibrationPrevious;
  if (calibrationPreviousBoundary) return calibrationPreviousBoundary;
  if (publicSplitsPrevious) return publicSplitsPrevious;
  if (publicSplitsPreviousBoundary) return publicSplitsPreviousBoundary;
  if (transitionPrevious) return transitionPrevious;
  if (transitionPreviousBoundary) return transitionPreviousBoundary;
  if (marketSharpPrevious) return marketSharpPrevious;
  if (marketSharpPreviousBoundary) return marketSharpPreviousBoundary;
  if (marketSharpPrior) return marketSharpPrior;
  if (marketSharpPriorBoundary) return marketSharpPriorBoundary;
  if (ambiguousScopePrevious) return ambiguousScopePrevious;
  if (ambiguousScopeBoundaryTransition) return ambiguousScopeBoundaryTransition;
  const eventPaginationFallback = completeRowsForRelease(rows, CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_EVENT_PAGINATION_PREVIOUS_MEMBER_RELEASE, CFB_EVENT_PAGINATION_PREVIOUS_DECISION_RELEASE);
  if (eventPaginationFallback) return eventPaginationFallback;
  const independentPublicFallback = completeRowsForRelease(rows, CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_INDEPENDENT_PUBLIC_PREVIOUS_MEMBER_RELEASE, CFB_INDEPENDENT_PUBLIC_PREVIOUS_DECISION_RELEASE);
  if (independentPublicFallback) return independentPublicFallback;
  const canonicalPriceFallback = completeRowsForRelease(rows, CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_CANONICAL_PRICE_PREVIOUS_MEMBER_RELEASE, CFB_INDEPENDENT_PUBLIC_PREVIOUS_DECISION_RELEASE);
  if (canonicalPriceFallback) return canonicalPriceFallback;
  const providerDiscoveryPreviousFallback = completeRowsForRelease(rows, CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_PROVIDER_DISCOVERY_PREVIOUS_MEMBER_RELEASE, CFB_PROVIDER_DISCOVERY_PREVIOUS_DECISION_RELEASE);
  if (providerDiscoveryPreviousFallback) return providerDiscoveryPreviousFallback;
  const preDirectionalFallback = completeRowsForRelease(rows, CFB_FORWARD_PRE_DIRECTIONAL_EVIDENCE_SCHEMA_RELEASE, CFB_PRE_DIRECTIONAL_MEMBER_RELEASE, CFB_PRE_DIRECTIONAL_DECISION_RELEASE);
  if (preDirectionalFallback) return preDirectionalFallback;
  const dataQualityFallback = completeRowsForRelease(rows, CFB_FORWARD_DATA_QUALITY_EVIDENCE_SCHEMA_RELEASE, CFB_DATA_QUALITY_MEMBER_RELEASE, CFB_DATA_QUALITY_DECISION_RELEASE);
  if (dataQualityFallback) return dataQualityFallback;
  const previousFallback = completeRowsForRelease(rows, CFB_FORWARD_PREVIOUS_EVIDENCE_SCHEMA_RELEASE, CFB_PREVIOUS_MEMBER_RELEASE, CFB_PREVIOUS_DECISION_RELEASE);
  if (previousFallback) return previousFallback;
  const priorFallback = completeRowsForRelease(rows, CFB_FORWARD_PRIOR_EVIDENCE_SCHEMA_RELEASE, CFB_PRIOR_MEMBER_RELEASE, CFB_PRIOR_DECISION_RELEASE);
  if (priorFallback) return priorFallback;
  const transitionFallback = completeRowsForRelease(rows, CFB_FORWARD_TRANSITION_EVIDENCE_SCHEMA_RELEASE, CFB_TRANSITION_MEMBER_RELEASE, CFB_TRANSITION_DECISION_RELEASE);
  if (transitionFallback) return transitionFallback;
  const legacyFallback = completeRowsForRelease(rows, CFB_FORWARD_LEGACY_EVIDENCE_SCHEMA_RELEASE, CFB_LEGACY_MEMBER_RELEASE, CFB_LEGACY_DECISION_RELEASE);
  if (legacyFallback) return legacyFallback;
  const initialFallback = completeRowsForRelease(rows, CFB_FORWARD_INITIAL_EVIDENCE_SCHEMA_RELEASE, CFB_INITIAL_MEMBER_RELEASE, CFB_INITIAL_DECISION_RELEASE);
  if (initialFallback) return initialFallback;
  const observed = [...new Set(rows.map((row) => `${row.payload.schemaRelease}|${row.payload.memberRelease}|${row.payload.decisions.decisionRelease}|${row.payload.slateGameCount}`))].join(",");
  throw new Error(`CFB has no complete current or release-transition member evidence (observed=${observed}).`);
}

function immutableBoundaryTransitionRows(
  rows: CfbForwardStoredEvidence[],
  now: string,
  schemaRelease: string,
  memberRelease: string,
  decisionRelease: string,
  previous: CfbForwardStoredEvidence[],
): CfbForwardStoredEvidence[] | null {
  const current = latestValidRowsForRelease(
    rows,
    schemaRelease,
    memberRelease,
    decisionRelease,
  );
  if (!current || current.values.length >= current.expected) return null;

  if (previous.length !== current.expected) return null;

  const previousByGame = new Map(previous.map((row) => [row.providerGameId, row]));
  if (current.values.some((row) => !previousByGame.has(row.providerGameId))) return null;
  const currentByGame = new Map(current.values.map((row) => [row.providerGameId, row]));
  const missing = previous.filter((row) => !currentByGame.has(row.providerGameId));
  if (missing.length !== current.expected - current.values.length) return null;

  const responseTime = Date.parse(now);
  if (!Number.isFinite(responseTime) || missing.some((row) =>
    Date.parse(row.gameStartAt) > responseTime && !isValidImmutableBoundaryT60(row)
  )) return null;
  return previous.map((row) => {
    const next = currentByGame.get(row.providerGameId);
    if (!next) return row;
    // An immutable lock is terminal. A later release refresh may contribute a
    // new locked row, but it may never replace that lock with an unlocked row.
    return isValidImmutableBoundaryT60(row) && !isValidImmutableBoundaryT60(next)
      ? row
      : next;
  });
}

function immutableLockOverlayRows(
  rows: CfbForwardStoredEvidence[],
  schemaRelease: string,
  memberRelease: string,
  decisionRelease: string,
  previous: CfbForwardStoredEvidence[],
): CfbForwardStoredEvidence[] | null {
  const current = latestValidRowsForRelease(rows, schemaRelease, memberRelease, decisionRelease);
  if (!current || current.values.length >= current.expected || previous.length !== current.expected) return null;

  const previousByGame = new Map(previous.map((row) => [row.providerGameId, row]));
  if (current.values.some((row) => !previousByGame.has(row.providerGameId))) return null;
  const lockedByGame = new Map(
    current.values
      .filter(isValidImmutableBoundaryT60)
      .map((row) => [row.providerGameId, row]),
  );
  if (lockedByGame.size === 0) return null;
  return previous.map((row) => isValidImmutableBoundaryT60(row) ? row : lockedByGame.get(row.providerGameId) ?? row);
}

function isValidImmutableBoundaryT60(row: CfbForwardStoredEvidence): boolean {
  if (isCfbPreT60PublishedPayloadRecovery(row.payload) ||
    isCfbPublishedLateT60RecoveryPayload(row.payload)) return true;
  const lag = row.payload.t60LagMinutes;
  const officialLock = row.stage === "t60" &&
    row.payload.stage === "t60" &&
    row.payload.captureTiming === "on_time" &&
    lag !== null &&
    Number.isFinite(lag) &&
    lag >= 0 &&
    lag <= CFB_T60_MAX_CAPTURE_LAG_MINUTES &&
    row.payload.coverage.healthHolds.length === 0 &&
    row.payload.decisions.trackingEnabled &&
    row.payload.decisions.evaluatedBets.length > 0 &&
    row.payload.decisions.evaluatedBets.every((decision) =>
      decision.stage === "t60_locked" &&
      decision.lockedAt === row.payload.capturedAt &&
      decision.evaluatedAt === row.payload.capturedAt
    );
  return officialLock || (row.stage === "t60" && (
    isCfbPublishedT60AccuracyLockPayload(row.payload) ||
    isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload(row.payload)
  ));
}

function latestValidRowsForRelease(
  rows: CfbForwardStoredEvidence[],
  schemaRelease: string,
  memberRelease: string,
  decisionRelease: string,
): { values: CfbForwardStoredEvidence[]; expected: number } | null {
  const coordinatorIntegrationPrevious = decisionRelease === CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE;
  const finalWinnerPrevious = decisionRelease === CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE;
  const exactPricePrevious = decisionRelease === CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE;
  const pmfCoherencePrevious = decisionRelease === CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE;
  const priorCompatibilityFamily = pmfCoherencePrevious ||
    decisionRelease === CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE;
  const legacyTotal = cfbLegacyTotalFamily(decisionRelease);
  const expectedProductionRelease = legacyTotal ? legacyTotal.production : decisionRelease === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE ? CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE : decisionRelease===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE?CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE:priorCompatibilityFamily
    ? CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE
    : coordinatorIntegrationPrevious
    ? CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE
    : finalWinnerPrevious
      ? CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE
      : exactPricePrevious
        ? CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE
        : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE
          ? CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE
          : decisionRelease === CFB_V1_DECISION_RELEASE ? CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE : CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE;
  const expectedPolicyRelease = decisionRelease===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE?CFB_V1_PRICE_BOUNDARY_PREVIOUS_GRADE_POLICY_RELEASE:exactPricePrevious
    ? CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_GRADE_POLICY_RELEASE
    : legacyTotal || decisionRelease === CFB_V1_DECISION_RELEASE || decisionRelease === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE ? CFB_V1_GRADE_POLICY_RELEASE
    : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE ? CFB_V1_PRESSURE_REACTION_PREVIOUS_GRADE_POLICY_RELEASE
    : decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE || decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_RESISTANCE_PREVIOUS_GRADE_POLICY_RELEASE : CFB_V1_PRICE_CONTEXT_PREVIOUS_GRADE_POLICY_RELEASE;
  const expectedModelRelease = legacyTotal ? legacyTotal.model : decisionRelease === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE ? CFB_V1_MODEL_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : priorCompatibilityFamily
    ? CFB_V1_PMF_COHERENCE_PREVIOUS_MODEL_RELEASE
    : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_PRESSURE_REACTION_PREVIOUS_MODEL_RELEASE : decisionRelease === CFB_V1_DECISION_RELEASE ? CFB_V1_MODEL_RELEASE : CFB_V1_MODEL_CONDITIONAL_TOTAL_PREVIOUS_RELEASE;
  const expectedDistributionRelease = legacyTotal ? legacyTotal.distribution : decisionRelease === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE ? CFB_V1_DISTRIBUTION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : priorCompatibilityFamily
    ? CFB_V1_PMF_COHERENCE_PREVIOUS_DISTRIBUTION_RELEASE
    : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_PRESSURE_REACTION_PREVIOUS_DISTRIBUTION_RELEASE : decisionRelease === CFB_V1_DECISION_RELEASE ? CFB_V1_DISTRIBUTION_RELEASE : CFB_V1_DISTRIBUTION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE;
  const expectedProbabilityRelease = legacyTotal ? legacyTotal.probability : decisionRelease === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE ? CFB_V1_PROBABILITY_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : priorCompatibilityFamily
    ? CFB_V1_PMF_COHERENCE_PREVIOUS_PROBABILITY_RELEASE
    : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE
      ? CFB_V1_PRESSURE_REACTION_PREVIOUS_PROBABILITY_RELEASE : decisionRelease === CFB_V1_DECISION_RELEASE ? CFB_V1_PROBABILITY_RELEASE : CFB_V1_PROBABILITY_CONDITIONAL_TOTAL_PREVIOUS_RELEASE;
  const expectedCalibrationRelease = priorCompatibilityFamily
    ? CFB_V1_PMF_COHERENCE_PREVIOUS_CALIBRATION_RELEASE
    : decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE ? CFB_V1_NORMALIZED_PMF_PREVIOUS_CALIBRATION_RELEASE
    : decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE ? CFB_V1_PRICE_CONTEXT_PREVIOUS_CALIBRATION_RELEASE
    : decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE ? CFB_V1_MARKET_EVIDENCE_PREVIOUS_CALIBRATION_RELEASE
    : decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE ? CFB_V1_RESISTANCE_PREVIOUS_CALIBRATION_RELEASE
    : decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE ? CFB_V1_PRESSURE_REACTION_PREVIOUS_CALIBRATION_RELEASE
    : legacyTotal || decisionRelease === CFB_V1_DECISION_RELEASE || String(decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || decisionRelease === CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE ? CFB_V1_CALIBRATION_RELEASE : CFB_V1_OWLS_PREVIOUS_CALIBRATION_RELEASE;
  const latest = new Map<string, CfbForwardStoredEvidence>();
  for (const row of rows) {
    if (row.payload.schemaRelease !== schemaRelease || row.payload.memberRelease !== memberRelease) continue;
    const current = latest.get(row.providerGameId);
    const rowIsRecovery = isCfbPreT60PublishedPayloadRecovery(row.payload);
    const currentIsRecovery = current ? isCfbPreT60PublishedPayloadRecovery(current.payload) : false;
    if (!current || (rowIsRecovery && !currentIsRecovery) ||
      (rowIsRecovery === currentIsRecovery && Date.parse(row.capturedAt) > Date.parse(current.capturedAt))) {
      latest.set(row.providerGameId, row);
    }
  }
  const values = [...latest.values()];
  if (values.length === 0) return null;
  const expected = Math.max(...values.map((row) => row.payload.slateGameCount));
  if (values.some((row) =>
    row.payload.slateGameCount !== expected ||
    !row.payload.decisions.publicationEnabled ||
    row.payload.decisions.decisionRelease !== decisionRelease ||
    row.payload.decisions.evaluatedBets.some((decision) => decision.decisionRelease !== decisionRelease) ||
    (schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE && (
      row.payload.authoritativeForecast?.release !== expectedProductionRelease ||
      !row.payload.independentForecast ||
      row.payload.decisions.modelRelease !== expectedModelRelease ||
      row.payload.decisions.policyRelease !== expectedPolicyRelease ||
      row.payload.decisions.evaluatedBets.some((decision) =>
        decision.modelRelease !== expectedModelRelease ||
        decision.distributionRelease !== expectedDistributionRelease ||
        decision.probabilityRelease !== expectedProbabilityRelease ||
        decision.calibrationRelease !== (decisionRelease === CFB_V1_DECISION_RELEASE && decision.market !== "total" && row.payload.authoritativeForecast?.teamMarginReceipt?.applied ? CFB_TEAM_MARGIN_CALIBRATION_RELEASE : decision.market === "total" && row.payload.authoritativeForecast?.conditionalTotalReceipt?.applied && (legacyTotal || decisionRelease === CFB_V1_DECISION_RELEASE) ? legacyTotal ? legacyTotal.calibration : CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE : expectedCalibrationRelease) ||
        decision.policyRelease !== expectedPolicyRelease ||
        decision.gradeAdjustment?.release !== expectedProductionRelease
      )
    ))
  )) return null;
  return { values, expected };
}

function completeRowsForRelease(
  rows: CfbForwardStoredEvidence[],
  schemaRelease: string,
  memberRelease: string,
  decisionRelease: string,
): CfbForwardStoredEvidence[] | null {
  const release = latestValidRowsForRelease(rows, schemaRelease, memberRelease, decisionRelease);
  if (!release) return null;
  const { values, expected } = release;
  if (values.length !== expected) return null;
  return values;
}

function buildGame(row: CfbForwardStoredEvidence, movementRows: CfbForwardMarketHistoryEvidence[], now: string): DailyEdgeGameDto {
  const payload = row.payload;
  // An old lock has no new receipt and keeps its exact legacy reader semantics.
  // New publications must not chart known-corrupt primary quotes as movement.
  if (cfbPublicationUsesPrimaryPriceIntegrity(payload.game, payload.market.primaryPriceIntegrity)) {
    movementRows = trustedCfbSourceHistory(payload.game, movementRows);
  }
  const awayIdentity = cfbTeamIdentity(payload.game.away.abbreviation);
  const homeIdentity = cfbTeamIdentity(payload.game.home.abbreviation);
  const decisions = payload.decisions.evaluatedBets;
  const moneylineDecision = decisionFor(decisions, "moneyline");
  const totalDecision = decisionFor(decisions, "total");
  const spreadDecision = decisionFor(decisions, "spread");
  const moneyline = buildMarket(payload, "moneyline", moneylineDecision, movementRows);
  const total = buildMarket(payload, "total", totalDecision, movementRows);
  const spread = buildMarket(payload, "spread", spreadDecision, movementRows);
  const startsAt = payload.game.scheduledStart;
  const startsAtMs = Date.parse(startsAt);
  const nowMs = Date.parse(now);
  const scheduledLockAt = new Date(startsAtMs - 60 * 60_000).toISOString();
  const validT60 = isValidImmutableBoundaryT60(row);
  const lockState = validT60
    ? "locked" as const
    : nowMs >= startsAtMs
      ? "missed" as const
      : nowMs >= startsAtMs - 60 * 60_000
        ? "locking" as const
        : "open" as const;
  const allHeld = payload.decisions.heldMarkets.length === 3;
  const headline = [moneyline, total, spread].sort((a, b) => verdictRank(b.verdict.key) - verdictRank(a.verdict.key))[0]!;
  const primaryForecast = payload.decisions.forecast;
  const independentForecast = (payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
    payload.schemaRelease === CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE) &&
    payload.authoritativeForecast?.status === "market_sharp_applied"
    ? payload.independentForecast ?? null
    : null;
  const projected = primaryForecast.representativeScore;
  const recommendationDecision = buildCfbRecommendationDecision({
    payload,
    movementRows,
    projected,
    currentSplitEvidenceOnly: lockState === "open",
    moneyline: { market: moneyline, decision: moneylineDecision },
    total: { market: total, decision: totalDecision },
    spread: { market: spread, decision: spreadDecision },
  });
  moneyline.recommendationDecision = recommendationDecision.markets.moneyline;
  total.recommendationDecision = recommendationDecision.markets.total;
  spread.recommendationDecision = recommendationDecision.markets.firstInning;
  moneyline.sportsbookSplits = buildSportsbookSplitSection(payload, "moneyline", movementRows);
  total.sportsbookSplits = buildSportsbookSplitSection(payload, "total", movementRows);
  spread.sportsbookSplits = buildSportsbookSplitSection(payload, "spread", movementRows);
  if (moneyline.sportsbookSplits) moneyline.sharpBookAvailability = null;
  if (total.sportsbookSplits) total.sharpBookAvailability = null;
  if (spread.sportsbookSplits) spread.sharpBookAvailability = null;
  const game: DailyEdgeGameDto = {
    id: `cfb-${payload.game.providerGameId}`,
    sport: "cfb",
    collegeFootballScope: payload.game.away.fbs || payload.game.home.fbs
      ? "fbs_involved"
      : "fcs_only",
    external_id: Number(payload.game.providerGameId),
    awayTeam: payload.game.away.abbreviation,
    awayTeamDisplayName: payload.game.away.name,
    awayTeamLogo: awayIdentity?.logoUrl ?? null,
    awayTeamPrimaryColor: awayIdentity?.primaryColor ?? null,
    homeTeam: payload.game.home.abbreviation,
    homeTeamDisplayName: payload.game.home.name,
    homeTeamLogo: homeIdentity?.logoUrl ?? null,
    homeTeamPrimaryColor: homeIdentity?.primaryColor ?? null,
    gameTime: timeEt(startsAt),
    gameStartAt: startsAt,
    gameStartMinutes: minutesEt(startsAt),
    scheduledLockAt,
    lockState,
    lockedAt: validT60 ? row.capturedAt : null,
    updatedAt: row.capturedAt,
    generatedAt: row.capturedAt,
    holdReason: null,
    homeStarter: null,
    awayStarter: null,
    predictions: { ml: legacyPrediction(moneyline), total: { ...legacyPrediction(total), line: total.line }, nrfi: legacyPrediction(spread) },
    markets: { moneyline, total, first_inning: spread },
    decisionLine: headline.verdict.key === "best_angle" ? `Best angle: ${headline.pick}` : headline.verdict.key === "lean" ? `Lean: ${headline.pick}` : headline.verdict.key === "watchlist" ? `Watchlist: ${headline.pick}` : allHeld ? "Predictions are live · exact-price Bet grades are No Play until sportsbook evidence is complete" : "No exact-price play clears the current policy",
    projected,
    footballProjection: {
      awayWinProbability: 1 - primaryForecast.homeWinProbability,
      homeWinProbability: primaryForecast.homeWinProbability,
      expectedAwayPoints: primaryForecast.expectedAwayPoints,
      expectedHomePoints: primaryForecast.expectedHomePoints,
      representativeScore: primaryForecast.representativeScore,
      interval80: primaryForecast.interval80,
      modelRelease: String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.model : String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.model : String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.model : String(payload.decisions.decisionRelease) !== CFB_V1_DECISION_RELEASE ? CFB_V1_MODEL_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : CFB_V1_MODEL_RELEASE,
      distributionRelease: String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.distribution : String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.distribution : String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.distribution : String(payload.decisions.decisionRelease) !== CFB_V1_DECISION_RELEASE ? CFB_V1_DISTRIBUTION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : CFB_V1_DISTRIBUTION_RELEASE,
      probabilityRelease: String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.probability : String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.probability : String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.probability : String(payload.decisions.decisionRelease) !== CFB_V1_DECISION_RELEASE ? CFB_V1_PROBABILITY_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : CFB_V1_PROBABILITY_RELEASE,
      artifactRelease: String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY.artifact : String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY.artifact : String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY.artifact : String(payload.decisions.decisionRelease) !== CFB_V1_DECISION_RELEASE ? CFB_V1_SCORE_ARTIFACT_CONDITIONAL_TOTAL_PREVIOUS_RELEASE : CFB_V1_SCORE_ARTIFACT_RELEASE,
    },
    footballOnlyProjection: independentForecast ? {
      awayWinProbability: 1 - independentForecast.homeWinProbability,
      homeWinProbability: independentForecast.homeWinProbability,
      expectedAwayPoints: independentForecast.expectedAwayPoints,
      expectedHomePoints: independentForecast.expectedHomePoints,
      representativeScore: independentForecast.representativeScore,
      interval80: independentForecast.interval80,
      modelRelease: CFB_V1_BASE_MODEL_RELEASE,
      distributionRelease: CFB_V1_BASE_DISTRIBUTION_RELEASE,
      probabilityRelease: CFB_V1_BASE_PROBABILITY_RELEASE,
      artifactRelease: CFB_V1_BASE_SCORE_ARTIFACT_RELEASE,
    } : null,
    sharpSignals: buildSignals(payload),
    status: { lineupConfirmed: null, linesLocked: payload.market.current !== null || payload.market.playbookLine !== null || payload.market.espnReferenceLine != null, sharpSignalPending: !payload.market.sharpApiSplits?.some((record) => record.sourceSemantics === "sharp_adjacent"), marketDataLimited: payload.market.current === null && payload.market.playbookLine === null && payload.market.espnReferenceLine == null },
    result: null,
    breakdown: { verdict: headline.verdict, sharpRead: { key: "mixed", sentence: "The authoritative CFB forecast coherently combines football, bounded market state, and strictly matched sharp evidence before exact-price grading." }, modelBreakdown: `OddSphere's authoritative joint PMF projects ${payload.game.away.abbreviation} ${primaryForecast.expectedAwayPoints.toFixed(1)}–${primaryForecast.expectedHomePoints.toFixed(1)} ${payload.game.home.abbreviation}; the reachable representative score is ${primaryForecast.representativeScore.away}–${primaryForecast.representativeScore.home}.` },
    recommendationDecision,
  };
  assertCfbPublicPredictionCoherence({ payload, game });
  return game;
}

function assertCfbPublicPredictionCoherence(args: {
  payload: CfbForwardEvidencePayload;
  game: DailyEdgeGameDto;
}): void {
  assertCfbTeamMarginSourceIdentity(args.payload, args.payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE);
  const forecast = args.payload.decisions.forecast;
  const football = args.game.footballProjection;
  if (!football) {
    throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: CFB must publish exactly one authoritative prediction.`);
  }
  if (
    (args.payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE ||
      args.payload.schemaRelease === CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
      args.payload.schemaRelease === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
      args.payload.schemaRelease === CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
      args.payload.schemaRelease === CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE ||
      args.payload.schemaRelease === CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE) &&
    args.payload.authoritativeForecast?.status === "market_sharp_applied" &&
    !args.game.footballOnlyProjection
  ) {
    throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: the market/sharp release must retain its immutable football-only baseline.`);
  }
  if (
    Math.abs(football.expectedAwayPoints - forecast.expectedAwayPoints) > 1e-9 ||
    Math.abs(football.expectedHomePoints - forecast.expectedHomePoints) > 1e-9 ||
    Math.abs(football.homeWinProbability - forecast.homeWinProbability) > 1e-9 ||
    args.game.projected.away !== forecast.representativeScore.away ||
    args.game.projected.home !== forecast.representativeScore.home
  ) {
    throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: public score/winner fields do not match the authoritative PMF.`);
  }
  const expectedMarginHome = forecast.expectedHomePoints - forecast.expectedAwayPoints;
  const expectedTotal = forecast.expectedHomePoints + forecast.expectedAwayPoints;
  const markets: Array<{
    market: CfbV1Market;
    dto: MarketEdgeDto;
    decision: CfbV1ExactPriceDecision | null;
  }> = [
    { market: "moneyline", dto: args.game.markets.moneyline, decision: decisionFor(args.payload.decisions.evaluatedBets, "moneyline") },
    { market: "spread", dto: args.game.markets.first_inning, decision: decisionFor(args.payload.decisions.evaluatedBets, "spread") },
    { market: "total", dto: args.game.markets.total, decision: decisionFor(args.payload.decisions.evaluatedBets, "total") },
  ];
  for (const { market, dto, decision } of markets) {
    const prediction = dto.marketPrediction;
    if (!decision) continue;
    if (
      !prediction || prediction.status !== "available" ||
      prediction.label !== decision.side ||
      prediction.line !== decision.evaluatedQuote.line ||
      Math.abs((prediction.probability ?? -1) - decisionForecastProbability(decision)) > 1e-9
    ) {
      throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: ${market} prediction does not match the authoritative PMF at the evaluated line.`);
    }
    const totalReceipt = args.payload.authoritativeForecast?.conditionalTotalReceipt;
    const originalR4 = String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision;
    const originalR5 = String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(args.payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision;
    if (market === "total" && (String(args.payload.decisions.decisionRelease) === CFB_V1_DECISION_RELEASE || originalR4 || originalR5) && totalReceipt?.applied) {
      if (!originalR4) {
        const learning = totalReceipt.learning;
        if (!learning || learning.release !== CFB_TOTAL_LEARNING_RELEASE || !/^[a-f0-9]{64}$/.test(learning.stateSha256) || !Number.isFinite(Date.parse(learning.asOf)) || Date.parse(learning.asOf) > Date.parse(args.payload.capturedAt) || !Number.isInteger(learning.observationCount) || learning.observationCount < CFB_TOTAL_LEARNING_SEED_OBSERVATIONS || !Array.isArray(learning.features) || learning.features.length !== 7 || !learning.features.every(Number.isFinite) || learning.features[0] !== 1 || !Number.isFinite(totalReceipt.targetConditionalOver) || !Number.isFinite(learning.logitMean) || !(learning.logitVariance > 0) || !Number.isFinite(learning.logitVariance) || Math.abs(cfbTotalPredictiveProbability(learning.logitMean, learning.logitVariance) - totalReceipt.targetConditionalOver!) > 1e-9 || Math.abs(learning.conditionalOver - totalReceipt.targetConditionalOver!) > 1e-9) {
          throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: sequential Total does not match its original predictive uncertainty receipt.`);
        }
        const features = cfbTotalLearningFeatures({ readerConditionalOver: totalReceipt.readerConditionalOver!, marketConditionalOver: totalReceipt.marketConditionalOver!, independentMargin: args.payload.independentForecast!.expectedMarginHome, referenceMean: totalReceipt.referenceMean! });
        if (features.some((value, i) => Math.abs(value - learning.features[i]!) > 1e-9)) throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: sequential Total original features do not match their source.`);
      }
      const contract = totalReceipt.finalContract;
      const selected = canonicalSide(args.payload, decision);
      const expectedP = selected === "over" ? contract?.overProbability : contract?.underProbability;
      const contextHash = args.payload.contextualEvidenceCapture?.authoritative?.pmf?.sha256;
      if (totalReceipt.release !== (originalR4 ? CFB_TOTAL_R4_FAMILY.conditional : CFB_CONDITIONAL_TOTAL_RELEASE) || totalReceipt.runtimeHeadSha256 !== (originalR4 ? CFB_TOTAL_R4_FAMILY.runtimeHead : CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256) ||
          totalReceipt.scientificHeadSha256 !== (originalR4 ? CFB_TOTAL_R4_FAMILY.scientificHead : CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256) || totalReceipt.calibrationRelease !== (originalR4 ? CFB_TOTAL_R4_FAMILY.calibration : CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE) ||
          totalReceipt.providerGameId !== args.payload.game.providerGameId || Date.parse(totalReceipt.asOf) !== Date.parse(args.payload.capturedAt) ||
          totalReceipt.executionExcluded !== decision.evaluatedQuote.sportsbook.toLowerCase().replace(/[^a-z0-9]+/g, "") ||
          decision.calibrationRelease !== (originalR4 ? CFB_TOTAL_R4_FAMILY.calibration : CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE) || !contract ||
          contract.line !== decision.evaluatedQuote.line || !Number.isFinite(expectedP) ||
          ![contract.line,contract.overProbability,contract.underProbability,contract.pushProbability,contract.expectedTotal].every(Number.isFinite) ||
          contract.overProbability < 0 || contract.overProbability > 1 || contract.underProbability < 0 || contract.underProbability > 1 || contract.pushProbability < 0 || contract.pushProbability > 1 ||
          Math.abs(contract.overProbability+contract.underProbability-1)>1e-8 || expectedP! < 0.5 - 1e-12 ||
          Math.abs(expectedP! - decision.modelProbability)>1e-8 || Math.abs(expectedP! - decisionForecastProbability(decision))>1e-8 ||
          Math.abs(contract.pushProbability-decision.pushProbability)>1e-8 || Math.abs(contract.expectedTotal-expectedTotal)>1e-8 ||
          !/^[a-f0-9]{64}$/.test(contract.pmfSha256) || (contextHash !== undefined && contract.pmfSha256 !== contextHash)) {
        throw new Error(`${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: native Total contract does not match its original final law and decision.`);
      }
      // The exact stored native probability owns the pick; a skewed law's
      // expected score remains its truthful mean, never a patched median.
      continue;
    }
    const selected = canonicalSide(args.payload, decision);
    let scoreSide: "home" | "away" | "over" | "under" | null = null;
    if (market === "moneyline" && Math.abs(expectedMarginHome) > CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS) {
      scoreSide = expectedMarginHome > 0 ? "home" : "away";
    } else if (market === "spread" && decision.evaluatedQuote.line !== null) {
      const homeSpread = selected === "home" ? decision.evaluatedQuote.line : -decision.evaluatedQuote.line;
      const scoreCoverMargin = expectedMarginHome + homeSpread;
      if (Math.abs(scoreCoverMargin) > CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS) scoreSide = scoreCoverMargin > 0 ? "home" : "away";
    } else if (market === "total" && decision.evaluatedQuote.line !== null) {
      const scoreTotalMargin = expectedTotal - decision.evaluatedQuote.line;
      if (Math.abs(scoreTotalMargin) > CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS) scoreSide = scoreTotalMargin > 0 ? "over" : "under";
    }
    if (scoreSide && scoreSide !== selected) {
      throw new Error(
        `${CFB_PUBLIC_OUTCOME_CONTRACT_RELEASE}: ${args.payload.game.away.abbreviation}@${args.payload.game.home.abbreviation} ` +
        `${market} score direction ${scoreSide} conflicts with ${selected} at line ${decision.evaluatedQuote.line}; ` +
        `expected margin ${expectedMarginHome.toFixed(4)}, expected total ${expectedTotal.toFixed(4)}.`,
      );
    }
  }
}

function buildCfbRecommendationDecision(args: {
  payload: CfbForwardEvidencePayload;
  movementRows: CfbForwardMarketHistoryEvidence[];
  projected: { away: number; home: number };
  currentSplitEvidenceOnly: boolean;
  moneyline: { market: MarketEdgeDto; decision: CfbV1ExactPriceDecision | null };
  total: { market: MarketEdgeDto; decision: CfbV1ExactPriceDecision | null };
  spread: { market: MarketEdgeDto; decision: CfbV1ExactPriceDecision | null };
}) {
  const marketInput = (
    key: "moneyline" | "total" | "firstInning",
    marketName: CfbV1Market,
    value: { market: MarketEdgeDto; decision: CfbV1ExactPriceDecision | null },
  ) => ({
    key,
    pick: value.market.pick,
    selectedSide: selectedMarketSide(args.payload, marketName, value.decision),
    modelProbability: value.market.modelProb,
    marketImplied: value.market.marketFairProb,
    // The writer already stores this value in percentage points (for example,
    // 20.8 means a 20.8 pp gap). RecommendationDecision uses the same unit.
    // Multiplying again made the evidence receipt claim a 2,080 pp edge while
    // the forecast, exact-price decision, grade and modelMarketGapPct all
    // correctly retained 20.8 pp.
    edgePp: value.decision ? value.decision.edgePercentagePoints : null,
    price: value.market.priceAmerican,
    playGrade: value.decision?.grade ?? "No Play",
    quickRead: value.market.displayReason ?? "The outcome forecast and exact-price Bet grade remain separate.",
    riskNote: "Outcome forecast, public consensus, sharp-book context and exact-price Bet grade are separate evidence layers.",
    publicSplits: value.market.publicSplits,
    marketReadV2: null,
    marketReadV2Enabled: false,
    sharpBookSplitsOverride: buildSharpBookSplitSection(args.payload, marketName, args.movementRows),
    lineMovementOverride: value.decision?.gradeAdjustment?.movementDirection === "unknown"
      ? null
      : value.decision?.gradeAdjustment?.movementDirection ?? null,
    allowBestAngleMarketConflict: value.decision !== null,
  });
  return buildRecommendationDecision({
    sport: "cfb",
    currentSplitEvidenceOnly: args.currentSplitEvidenceOnly,
    slateDate: localDate(args.payload.game.scheduledStart),
    gameId: `cfb-${args.payload.game.providerGameId}`,
    homeTeam: args.payload.game.home.abbreviation,
    awayTeam: args.payload.game.away.abbreviation,
    projectedScore: args.projected,
    markets: [
      marketInput("moneyline", "moneyline", args.moneyline),
      marketInput("total", "total", args.total),
      marketInput("firstInning", "spread", args.spread),
    ],
  });
}

function selectedMarketSide(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  decision: CfbV1ExactPriceDecision | null,
): "home" | "away" | "over" | "under" | null {
  if (decision) return canonicalSide(payload, decision);
  return payload.decisions.marketOutlooks?.[market]?.side ?? null;
}

function buildSharpBookSplitSection(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  movementRows: CfbForwardMarketHistoryEvidence[] = [],
): MarketSplitDisplaySection | null {
  const record = sourceSpecificSplitRecords(payload, movementRows)
    .filter((candidate) => candidate.sourceSemantics === "sharp_adjacent" && sharpMarketAvailable(candidate, market))
    .sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0];
  if (!record) return null;
  return cfbSplitSection(payload, market, record, "Sharp Book Splits", previousSharpSplitRecord({
    movementRows,
    market,
    current: record,
  }));
}

function buildSportsbookSplitSection(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  movementRows: CfbForwardMarketHistoryEvidence[] = [],
): MarketSplitDisplaySection | null {
  if (buildSharpBookSplitSection(payload, market, movementRows)) return null;
  const record = sourceSpecificSplitRecords(payload, movementRows)
    .filter((candidate) => candidate.sourceSemantics === "public_recreational" && sharpMarketAvailable(candidate, market))
    .sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0];
  if (!record) return null;
  return cfbSplitSection(
    payload,
    market,
    record,
    record.sportsbook === "draftkings" ? "DraftKings Splits" : "BetMGM Splits",
    previousSharpSplitRecord({ movementRows, market, current: record }),
  );
}

function sourceSpecificSplitRecords(
  payload: CfbForwardEvidencePayload,
  movementRows: CfbForwardMarketHistoryEvidence[],
): NonNullable<CfbForwardEvidencePayload["market"]["sharpApiSplits"]> {
  const records = [
    ...(payload.market.sharpApiSplits ?? []),
    ...movementRows.flatMap((row) => row.payload.market.sharpApiSplits ?? []),
  ].filter((record) => Date.parse(record.capturedAt) <= Date.parse(payload.capturedAt));
  return [...new Map(records.map((record) => [
    `${record.providerEventId}:${record.sportsbook}:${record.capturedAt}`,
    record,
  ])).values()];
}

function cfbSplitSection(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  record: NonNullable<CfbForwardEvidencePayload["market"]["sharpApiSplits"]>[number],
  label: MarketSplitDisplaySection["label"],
  previous: NonNullable<CfbForwardEvidencePayload["market"]["sharpApiSplits"]>[number] | null = null,
): MarketSplitDisplaySection | null {
  const staleAfterMinutes = cfbSplitStaleAfterMinutes(payload.game.scheduledStart, record.capturedAt);
  const isStale = Date.parse(payload.capturedAt) - Date.parse(record.capturedAt) > staleAfterMinutes * 60_000;
  const stamp = { observedAt: record.capturedAt, freshnessCheckedAt: record.capturedAt, staleAfterMinutes, isStale };
  const rows = market === "total" && record.total
    ? [
        withFirstTrackedSplitObservation({ side: "over" as const, label: "Over", moneyPct: record.total.over.moneyPct, betsPct: record.total.over.ticketsPct, ...stamp }, previous?.total ? { moneyPct: previous.total.over.moneyPct, betsPct: previous.total.over.ticketsPct, observedAt: previous.capturedAt } : null),
        withFirstTrackedSplitObservation({ side: "under" as const, label: "Under", moneyPct: record.total.under.moneyPct, betsPct: record.total.under.ticketsPct, ...stamp }, previous?.total ? { moneyPct: previous.total.under.moneyPct, betsPct: previous.total.under.ticketsPct, observedAt: previous.capturedAt } : null),
      ]
    : market === "spread" && record.spread
      ? [
          withFirstTrackedSplitObservation({ side: "home" as const, label: payload.game.home.abbreviation, moneyPct: record.spread.home.moneyPct, betsPct: record.spread.home.ticketsPct, ...stamp }, previous?.spread ? { moneyPct: previous.spread.home.moneyPct, betsPct: previous.spread.home.ticketsPct, observedAt: previous.capturedAt } : null),
          withFirstTrackedSplitObservation({ side: "away" as const, label: payload.game.away.abbreviation, moneyPct: record.spread.away.moneyPct, betsPct: record.spread.away.ticketsPct, ...stamp }, previous?.spread ? { moneyPct: previous.spread.away.moneyPct, betsPct: previous.spread.away.ticketsPct, observedAt: previous.capturedAt } : null),
        ]
      : record.moneyline
        ? [
            withFirstTrackedSplitObservation({ side: "home" as const, label: payload.game.home.abbreviation, moneyPct: record.moneyline.home.moneyPct, betsPct: record.moneyline.home.ticketsPct, ...stamp }, previous?.moneyline ? { moneyPct: previous.moneyline.home.moneyPct, betsPct: previous.moneyline.home.ticketsPct, observedAt: previous.capturedAt } : null),
            withFirstTrackedSplitObservation({ side: "away" as const, label: payload.game.away.abbreviation, moneyPct: record.moneyline.away.moneyPct, betsPct: record.moneyline.away.ticketsPct, ...stamp }, previous?.moneyline ? { moneyPct: previous.moneyline.away.moneyPct, betsPct: previous.moneyline.away.ticketsPct, observedAt: previous.capturedAt } : null),
          ]
        : [];
  if (rows.length === 0) return null;
  return {
    label,
    sourceBook: record.sportsbook,
    sourceObservedAt: record.capturedAt,
    rows,
    signal: null,
    lastUpdated: record.capturedAt,
  };
}

function previousSharpSplitRecord(args: {
  movementRows: CfbForwardMarketHistoryEvidence[];
  market: CfbV1Market;
  current: NonNullable<CfbForwardEvidencePayload["market"]["sharpApiSplits"]>[number];
}) {
  return args.movementRows
    .flatMap((row) => row.payload.market.sharpApiSplits ?? [])
    .filter((record) =>
      record.sportsbook === args.current.sportsbook &&
      record.sourceSemantics === args.current.sourceSemantics &&
      sharpMarketAvailable(record, args.market) &&
      Date.parse(record.capturedAt) < Date.parse(args.current.capturedAt)
    )
    .sort((first, second) => Date.parse(first.capturedAt) - Date.parse(second.capturedAt))[0] ?? null;
}

function sharpMarketAvailable(
  record: NonNullable<CfbForwardEvidencePayload["market"]["sharpApiSplits"]>[number],
  market: CfbV1Market,
): boolean {
  return (market === "moneyline" ? record.moneyline : market === "spread" ? record.spread : record.total) !== null;
}

function sharpBookAvailability(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  movementRows: CfbForwardMarketHistoryEvidence[] = [],
): NonNullable<MarketEdgeDto["sharpBookAvailability"]> {
  const sharp = buildSharpBookSplitSection(payload, market, movementRows);
  if (sharp) return { status: "complete", message: "Verified sharp splits are available for this game and market.", lastUpdated: sharp.lastUpdated };
  const records = sourceSpecificSplitRecords(payload, movementRows);
  const latest = records.reduce<string | null>((value, record) => value === null || record.capturedAt > value ? record.capturedAt : value, null);
  if (payload.market.sharpApiSplitsStatus === "request_failed") {
    return { status: "unavailable", message: "Verified sharp splits are unavailable for this capture. Public consensus remains separate.", lastUpdated: null };
  }
  if (records.some((record) => record.sourceSemantics === "public_recreational" && sharpMarketAvailable(record, market))) {
    return { status: "provider_limited", message: "A public split is available, but no verified sharp split is available for this market yet.", lastUpdated: latest };
  }
  return { status: "pending", message: "No verified sharp split is available for this market yet.", lastUpdated: latest };
}

function buildMarket(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  decision: CfbV1ExactPriceDecision | null,
  movementRows: CfbForwardMarketHistoryEvidence[],
): MarketEdgeDto {
  const held = decision === null;
  const outlook = payload.decisions.marketOutlooks?.[market] ?? payload.outcomeMarketOutlooks?.[market] ?? null;
  const displayedProbability = decision?.modelProbability ?? outlook?.independentProbability ?? null;
  const slot = market === "spread" ? payload.market.current?.spread : market === "total" ? payload.market.current?.total : payload.market.current?.moneyline;
  const split = payload.market.playbookSplits?.[market] ?? null;
  const selectedSide = decision ? canonicalSide(payload, decision) : outlook?.side ?? (market === "total" ? "over" : "home");
  const selectedSplit = splitValue(split, market, selectedSide);
  const currentQuote = decision === null
    ? currentDisplayQuote(payload, market, selectedSide) ??
      latestHistoricalDisplayQuote(payload, market, selectedSide, movementRows)
    : null;
  const contextOnlyQuote = decision === null && currentQuote === null
    ? currentDisplayQuote(payload, market, opposingCanonicalSide(selectedSide)) ??
      latestHistoricalDisplayQuote(payload, market, opposingCanonicalSide(selectedSide), movementRows)
    : null;
  const trails = decision
    ? decisionTrails(payload, decision, movementRows)
    : currentQuote
      ? contextQuoteTrails(payload, market, selectedSide, currentQuote, movementRows)
      : contextOnlyQuote
        ? {
            selected: [] as OddsTrailStopDto[],
            opposing: buildSameBookTrail({
              rows: movementRows,
              sportsbook: contextOnlyQuote.book.sportsbook,
              market,
              side: opposingCanonicalSide(selectedSide),
              terminal: { ...contextOnlyQuote.quote, american: contextOnlyQuote.quote.price, observedAt: contextOnlyQuote.observedAt, locked: false },
            }),
          }
        : { selected: [] as OddsTrailStopDto[], opposing: [] as OddsTrailStopDto[] };
  const isBest = decision?.grade === "Best Angle";
  const isLean = decision?.grade === "Lean";
  const isWatch = decision?.grade === "Watchlist";
  const pricePass=decision?.gradeAdjustment?.reasonCodes.includes(MONEYLINE_PRICE_NO_PLAY_REASON)===true || decision !== null && (decision.decisionRelease===CFB_V1_DECISION_RELEASE || String(decision.decisionRelease)===CFB_TOTAL_R65_FAMILY.decision || String(decision.decisionRelease)===CFB_TOTAL_R4_FAMILY.decision || String(decision.decisionRelease)===CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE)&&market==="moneyline"&&decision.evaluatedQuote.price<-500;
  const actionability = pricePass?null:isBest ? 82 : isLean ? 62 : isWatch ? 45 : decision ? 30 : null;
  const label = market === "moneyline" ? "moneyline" : market;
  const unavailable = payload.decisions.heldMarkets.find((value) => value.market === market);
  const unavailableReason = unavailable
    ? unavailableReasonSentence(unavailable.reasonCodes ?? unavailable.reason.split(";"))
    : null;
  const oneSidedContext = contextOnlyQuote
    ? ` A verified one-sided ${opposingLabel(payload, market, selectedSide, contextOnlyQuote.quote.line)} quote is ${formatAmerican(contextOnlyQuote.quote.price)} at ${contextOnlyQuote.book.sportsbook}; it is shown as sportsbook context and is not treated as a two-sided fair-price or grading input.`
    : "";
  const reason = held
    ? outlook
      ? `The ${label} prediction is ${outlookLabel(payload, outlook)} at ${(100 * outlook.independentProbability).toFixed(1)}% from the primary outcome PMF. The exact-price Bet grade is No Play because ${unavailableReason ?? "the exact-price evidence is incomplete"}.${oneSidedContext}`
      : `The ${label} Bet grade is No Play because ${unavailableReason ?? "the exact-price evidence is incomplete"}. The game-level prediction remains live.${oneSidedContext}`
    : `${decision.side} is evaluated at ${formatAmerican(decision.evaluatedQuote.price)} from ${decision.evaluatedQuote.sportsbook}; the ${decision.grade} grade uses that exact ${decision.evaluatedQuote.marketSelection === "coherent_paired_alternate" ? "paired alternate offer" : "main-line quote"}, the authoritative PMF and calibrated probability, public money-versus-ticket divergence, stronger strictly matched sharp-book evidence when available, same-book movement, and other-book fair consensus.${crossMarketExplanation(payload, market, decision)}`;
  const publicSplits = buildPublicSplits(payload, market, movementRows);
  const marketPrediction = buildMarketPrediction(payload, market, decision, outlook, currentQuote);
  return {
    pick: decision?.side ?? null,
    confidence: displayedProbability,
    grade: isBest ? "best_signal" : isLean ? "model_only" : isWatch ? "market_watch" : null,
    signalType: isBest ? "balanced" : isLean ? "model_only" : null,
    marketSignal: "market_neutral",
    sharpStatus: "mixed",
    held,
    marketPrediction,
    verdict: held ? { key: "no_play", label: "No Play" } : isBest ? { key: "best_angle", label: "Best Angle" } : isLean ? { key: "lean", label: "Lean" } : isWatch ? { key: "watchlist", label: "Watchlist" } : { key: "no_play", label: "No Play" },
    rawGrade: isBest ? "best_signal" : isLean ? "model_only" : isWatch ? "market_watch" : null,
    rawRecScore: actionability,
    capReasons: held ? ["cfb_exact_price_tuple_incomplete"] : [`cfb_${decision.grade.toLowerCase().replace(/\s+/g, "_")}`, ...payload.coverage.availabilityWarnings],
    finalGrade: isBest ? "best_signal" : isLean ? "model_only" : isWatch ? "market_watch" : null,
    finalRecScore: actionability,
    actionabilityLabel: held ? "No Play" : decision!.grade,
    displayReason: reason,
    parlayProfile: decision?.parlayProfile ?? null,
    guidedGuide: reason,
    guidedWatchOut: "Prices, projected quarterback context, and verified kickoff weather refresh until T-60. Injury-report context remains labeled unavailable when no timestamped source exists.",
    whyLine: pricePass?MONEYLINE_PRICE_NO_PLAY_EXPLANATION:reason,
    riskLine: decision?.evaluatedQuote.marketSelection === "coherent_paired_alternate"
      ? "The sportsbook labels this as an alternate offer. It is evaluated only because at least two other trusted named books carry the identical line; no line interpolation or consensus price is used."
      : "The authoritative forecast and exact-price Bet grade share one coherent PMF. Playbook public money-versus-ticket divergence is a bounded lower-strength model input; it remains separately labeled and is never relabeled as strictly matched Circa sharp evidence.",
    modelProb: displayedProbability,
    marketFairProb: decision?.marketFairProbability ?? null,
    pinnacleEvPct: decision ? decision.expectedValue * 100 : null,
    moneyPct: selectedSplit.money,
    betsPct: selectedSplit.bets,
    publicSplits,
    sharpBookAvailability: sharpBookAvailability(payload, market, movementRows),
    priceAmerican: decision?.evaluatedQuote.price ?? null,
    currentPriceAmerican: decision?.evaluatedQuote.price ?? currentQuote?.quote.price ?? null,
    currentPriceSportsbook: decision?.evaluatedQuote.sportsbook ?? currentQuote?.book.sportsbook ?? null,
    currentPriceObservedAt: decision?.evaluatedQuote.observedAt ?? currentQuote?.observedAt ?? null,
    bestAvailablePriceAmerican: null,
    bestAvailableSportsbook: null,
    bestAvailableObservedAt: null,
    gradePriceAmerican: decision?.evaluatedQuote.price ?? null,
    fiMarketBoard: null,
    lineOpenAmerican: trails.selected[0]?.american ?? null,
    priceUnavailableAtLock: false,
    priceObservedAt: decision?.evaluatedQuote.observedAt ?? null,
    priceIsStale: false,
    lineOpenObservedAt: trails.selected[0]?.observedAt ?? null,
    lineOpenIsStale: false,
    moneyPctObservedAt: split?.capturedAt ?? null,
    moneyPctIsStale: false,
    betsPctObservedAt: split?.capturedAt ?? null,
    betsPctIsStale: false,
    oddspherePostedAmerican: decision?.evaluatedQuote.price ?? null,
    oddspherePostedAt: decision?.evaluatedAt ?? null,
    oddspherePostedMatchesPick: decision !== null,
    lockedLineAmerican: decision?.stage === "t60_locked" ? decision.evaluatedQuote.price : null,
    lockedLineAt: decision?.lockedAt ?? null,
    oddsTrail: trails.selected,
    lineTrail: market === "moneyline" ? [] : trails.selected,
    opposingOddsTrail: { side: opposingCanonicalSide(selectedSide), label: opposingLabel(payload, market, selectedSide, decision?.evaluatedQuote.line ?? currentQuote?.quote.line ?? contextOnlyQuote?.quote.line ?? outlook?.line ?? lineFromSlot(slot)), stops: trails.opposing },
    marketInterpretation: null,
    marketReadV2: null,
    marketReadV2Enabled: false,
    writerMovementDirection: decision?.gradeAdjustment?.movementDirection === "unknown"
      ? null
      : decision?.gradeAdjustment?.movementDirection ?? null,
    lastMovePrevAmerican: trails.selected.length > 1 ? trails.selected.at(-2)!.american : null,
    lastMoveNextAmerican: trails.selected.at(-1)?.american ?? null,
    lastMoveAtIso: trails.selected.at(-1)?.observedAt ?? null,
    lastMoveLinePrev: trails.selected.length > 1 ? trails.selected.at(-2)!.line : null,
    lastMoveLineNext: trails.selected.at(-1)?.line ?? null,
    modelTotal: market === "total" ? payload.decisions.forecast.expectedTotal : null,
    marketTotal: market === "total" ? decision?.evaluatedQuote.line ?? outlook?.line ?? lineFromSlot(slot) : null,
    line: decision?.evaluatedQuote.line ?? currentQuote?.quote.line ?? outlook?.line ?? lineFromSlot(slot),
    keyStats: keyStats(payload, market),
    modelTrustPct: displayedProbability === null ? null : displayedProbability * 100,
    marketImpliedPct: decision ? decision.marketFairProbability * 100 : null,
    modelMarketGapPct: decision ? decision.edgePercentagePoints : null,
    recommendationConfidence: actionability,
    marketSource: decision?.evaluatedQuote.sportsbook ?? currentQuote?.book.sportsbook ?? contextOnlyQuote?.book.sportsbook ?? null,
    marketDataQuality: decision ? "two_sided_consensus" : currentQuote || contextOnlyQuote ? "single_book" : payload.market.playbookLine ? "single_book" : "unavailable",
    reviewFlags: [
      ...(pricePass?["informational_non_actionable_price"]:[]),...new Set([
      ...(decision?.gradeAdjustment?.reasonCodes ?? []),
      ...payload.coverage.availabilityWarnings,
    ])],
    reviewActionSummary: held ? "repair_price_coverage" : "keep",
  };
}

function unavailableReasonSentence(codes: string[]): string {
  const descriptions: Record<string, string> = {
    named_target_quote_unavailable: "no complete target-book quote pair is currently available",
    market_context_line_unavailable: "the line needed to evaluate this market is unavailable",
    target_excluded_same_line_consensus_insufficient: "fewer than two other named books corroborate the identical line",
    quote_timestamp_invalid: "the provider quote timestamp is invalid",
    quote_observed_after_evaluation: "the provider quote is timestamped after this evaluation",
    evaluation_not_pregame: "the evaluation timestamp is not pregame",
    global_health_hold: "a game-level health requirement is incomplete",
    mean_pmf_near_tossup_conflict: "the PMF is effectively tied at this Total while its mean falls narrowly on the other side",
  };
  const values = [...new Set(codes.map((code) => descriptions[code] ?? code.replaceAll("_", " ")))].filter(Boolean);
  return values.length > 1
    ? `${values.slice(0, -1).join(", ")}, and ${values.at(-1)}`
    : values[0] ?? "the exact-price evidence is incomplete";
}

type CfbCurrentDisplayQuote = {
  book: NonNullable<CfbForwardEvidencePayload["market"]["current"]>;
  quote: { price: number; line: number | null };
  observedAt: string;
  paired: boolean;
};

function currentDisplayQuote(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  side: "home" | "away" | "over" | "under",
): CfbCurrentDisplayQuote | null {
  const capturedAt = Date.parse(payload.capturedAt);
  const startsAt = Date.parse(payload.game.scheduledStart);
  if (!Number.isFinite(capturedAt) || !Number.isFinite(startsAt)) return null;
  // The bounded context capture can contain a fresher Circa/Pinnacle pair than
  // the retained display-book array when the full SharpAPI odds fallback is
  // deferred by the slate request budget. Those pairs already feed the
  // internal market context; make them eligible for the held-market price map
  // as well so the member surface does not prefer an older fallback quote.
  // Target-book exact-price decisions remain unchanged and continue to use the
  // immutable evaluated quote path above this presentation-only fallback.
  const displayBooks = [
    ...(payload.market.displayBooks ?? payload.market.currentBooks),
    ...cfbForwardContextSharpHistoryBooks(payload.contextualEvidenceCapture),
  ];
  const candidates = displayBooks
    .flatMap((book): CfbCurrentDisplayQuote[] => {
      const displayQuote = marketQuoteFor(book, market, side);
      const quote = displayQuote ? { price: displayQuote.price, line: displayQuote.line } : null;
      const observedAt = displayQuote?.observedAt ?? book.marketObservedAt?.[market] ?? book.observedAt;
      const observed = Date.parse(observedAt);
      if (
        !quote ||
        !Number.isFinite(observed) ||
        observed > capturedAt + CFB_CONTEXT_ONLY_QUOTE_CAPTURE_SKEW_MS ||
        observed >= startsAt
      ) return [];
      return [{ book, quote, observedAt, paired: displayQuote?.paired ?? false }];
    });
  return representativeDisplayQuotes(payload, market, side, candidates)
    .sort((first, second) => Number(second.paired) - Number(first.paired) ||
      Number(second.book.targetEligible !== false) - Number(first.book.targetEligible !== false) ||
      Date.parse(second.observedAt) - Date.parse(first.observedAt) ||
      first.book.sportsbook.localeCompare(second.book.sportsbook))[0] ?? null;
}

function latestHistoricalDisplayQuote(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  side: "home" | "away" | "over" | "under",
  movementRows: CfbForwardMarketHistoryEvidence[],
): CfbCurrentDisplayQuote | null {
  for (const row of [...movementRows].sort((first, second) =>
    Date.parse(second.capturedAt) - Date.parse(first.capturedAt))) {
    if (row.payload.market.currentBooks.length === 0) continue;
    const quote = currentDisplayQuote({
      ...payload,
      market: {
        ...payload.market,
        current: null,
        currentBooks: row.payload.market.currentBooks,
        displayBooks: row.payload.market.currentBooks,
      },
    }, market, side);
    if (quote) return quote;
  }
  return null;
}

function marketQuoteFor(
  book: NonNullable<CfbForwardEvidencePayload["market"]["current"]>,
  market: CfbV1Market,
  side: string,
): { price: number; line: number | null; observedAt: string; paired: boolean } | null {
  const paired = quoteFor(book, market, side);
  if (paired) return { ...paired, observedAt: book.marketObservedAt?.[market] ?? book.observedAt, paired: true };
  const quote = [...(book.marketQuotes ?? [])]
    .filter((value) => value.market === market && value.side === side && value.marketSelection === "main_line")
    .sort((first, second) => Date.parse(second.observedAt) - Date.parse(first.observedAt))[0];
  return quote ? { price: quote.price, line: quote.line, observedAt: quote.observedAt, paired: false } : null;
}

function representativeDisplayQuotes(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  side: "home" | "away" | "over" | "under",
  candidates: CfbCurrentDisplayQuote[],
): CfbCurrentDisplayQuote[] {
  if (candidates.length === 0) return [];
  if (market === "moneyline") {
    const playbookPrice = side === "home"
      ? payload.market.playbookLine?.homeMoneyline
      : side === "away"
        ? payload.market.playbookLine?.awayMoneyline
        : null;
    const decimalPrices = [
      ...candidates.map((candidate) => decimalOdds(candidate.quote.price)),
      ...(playbookPrice === null || playbookPrice === undefined ? [] : [decimalOdds(playbookPrice)]),
    ].filter((value) => Number.isFinite(value));
    if (decimalPrices.length < 2) return candidates;
    const center = playbookPrice === null || playbookPrice === undefined
      ? median(decimalPrices)
      : decimalOdds(playbookPrice);
    return candidates.filter((candidate) => {
      const ratio = decimalOdds(candidate.quote.price) / center;
      return ratio >= 0.6 && ratio <= 1.8;
    });
  }
  const playbookLine = market === "spread"
    ? side === "home"
      ? payload.market.playbookLine?.homeSpread
      : payload.market.playbookLine?.awaySpread
    : payload.market.playbookLine?.total;
  const lines = [
    ...candidates.map((candidate) => candidate.quote.line).filter((value): value is number => value !== null),
    ...(playbookLine === null || playbookLine === undefined ? [] : [playbookLine]),
  ];
  if (lines.length < 2) return candidates;
  const center = playbookLine === null || playbookLine === undefined ? median(lines) : playbookLine;
  const tolerance = market === "spread" ? 1 : 2;
  return candidates.filter((candidate) => candidate.quote.line !== null && Math.abs(candidate.quote.line - center) <= tolerance);
}

function decimalOdds(american: number): number {
  return american > 0 ? 1 + american / 100 : 1 + 100 / Math.abs(american);
}

function median(values: number[]): number {
  const ordered = [...values].sort((first, second) => first - second);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 0
    ? (ordered[middle - 1]! + ordered[middle]!) / 2
    : ordered[middle]!;
}

function contextQuoteTrails(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  side: "home" | "away" | "over" | "under",
  current: CfbCurrentDisplayQuote,
  movementRows: CfbForwardMarketHistoryEvidence[],
): { selected: OddsTrailStopDto[]; opposing: OddsTrailStopDto[] } {
  const selected = buildSameBookTrail({
    rows: movementRows,
    sportsbook: current.book.sportsbook,
    market,
    side,
    terminal: { ...current.quote, american: current.quote.price, observedAt: current.observedAt, locked: false },
  });
  const opposingSide = opposingCanonicalSide(side);
  const opposing = quoteFor(current.book, market, opposingSide);
  return {
    selected,
    opposing: opposing ? buildSameBookTrail({
      rows: movementRows,
      sportsbook: current.book.sportsbook,
      market,
      side: opposingSide,
      terminal: {
        american: opposing.price,
        line: opposing.line,
        observedAt: current.observedAt,
        locked: false,
      },
    }) : [],
  };
}

function crossMarketExplanation(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  decision: CfbV1ExactPriceDecision,
): string {
  const notes: string[] = [];
  const primary = payload.decisions.forecast;
  if (market === "moneyline") {
    const selected = canonicalSide(payload, decision);
    const predictedWinner = primary.homeWinProbability >= 0.5 ? "home" : "away";
    if ((selected === "home" || selected === "away") && selected !== predictedWinner) {
      const winner = predictedWinner === "home" ? payload.game.home.abbreviation : payload.game.away.abbreviation;
      notes.push(
        ` ${decision.side} has ${(decision.modelProbability * 100).toFixed(1)}% win probability and is a price-value evaluation, not the predicted winner; the primary forecast still favors ${winner} at ${(Math.max(primary.homeWinProbability, 1 - primary.homeWinProbability) * 100).toFixed(1)}%.`,
      );
    }
  }
  if (market === "moneyline" || market === "spread") {
    const moneyline = payload.decisions.evaluatedBets.find((value) => value.market === "moneyline");
    const spread = payload.decisions.evaluatedBets.find((value) => value.market === "spread");
    if (moneyline && spread && moneyline.grade !== spread.grade) {
      notes.push(
        ` Moneyline and Spread grade differently because they are separate exact-price contracts: ${moneyline.side} ${formatAmerican(moneyline.evaluatedQuote.price)} is ${moneyline.grade} at ${(moneyline.expectedValue * 100).toFixed(1)}% EV, while ${spread.side} ${formatAmerican(spread.evaluatedQuote.price)} is ${spread.grade} at ${(spread.expectedValue * 100).toFixed(1)}% EV.`,
      );
    }
  }
  return notes.join("");
}

function buildMarketPrediction(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  decision: CfbV1ExactPriceDecision | null,
  outlook: CfbForwardMarketOutlook | null,
  currentQuote: CfbCurrentDisplayQuote | null,
): NonNullable<MarketEdgeDto["marketPrediction"]> {
  if (decision) {
    return {
      status: "available",
      label: decision.side,
      line: decision.evaluatedQuote.line,
      probability: decisionForecastProbability(decision),
      source: market === "moneyline" ? "model_outcome" : "model_at_context_line",
      sportsbook: decision.evaluatedQuote.sportsbook,
      observedAt: decision.evaluatedQuote.observedAt,
      freshnessCheckedAt: payload.capturedAt,
      reason: market === "moneyline"
        ? "The authoritative market/sharp-aware joint PMF supplies the winner prediction and the exact-price decision is derived from that same forecast."
        : "The authoritative market/sharp-aware joint PMF is evaluated at the identical sportsbook line used by the exact-price decision.",
    };
  }
  if (outlook && market === "moneyline") {
    return {
      status: "available",
      label: outlookLabel(payload, outlook),
      line: null,
      probability: outlook.independentProbability,
      source: "model_outcome",
      sportsbook: null,
      observedAt: null,
      freshnessCheckedAt: payload.capturedAt,
      reason: "The authoritative game forecast remains available without an offered Moneyline price; no price or grade is fabricated.",
    };
  }
  if (outlook && (
    currentMarketContextIsVerified(payload, outlook) ||
    verifiedQuoteMatchesOutlook(currentQuote, outlook)
  )) {
    return {
      status: "available",
      label: outlookLabel(payload, outlook),
      line: outlook.line,
      probability: outlook.independentProbability,
      source: "model_at_context_line",
      sportsbook: null,
      observedAt: outlook.contextObservedAt,
      freshnessCheckedAt: payload.capturedAt,
      reason: "The authoritative joint-score PMF is evaluated at the current context line without turning that context into a sportsbook offer.",
    };
  }
  return {
    status: "market_data_unavailable",
    label: null,
    line: null,
    probability: null,
    source: null,
    sportsbook: null,
    observedAt: outlook?.contextObservedAt ?? null,
    freshnessCheckedAt: payload.capturedAt,
    reason: `A fresh coherent current ${market} line is unavailable; projected score context is not substituted for a bettable market prediction.`,
  };
}

function verifiedQuoteMatchesOutlook(
  currentQuote: CfbCurrentDisplayQuote | null,
  outlook: CfbForwardMarketOutlook,
): boolean {
  return currentQuote !== null &&
    currentQuote.quote.line !== null &&
    outlook.line !== null &&
    Math.abs(currentQuote.quote.line - outlook.line) < 1e-9;
}

function currentMarketContextIsVerified(
  payload: CfbForwardEvidencePayload,
  outlook: CfbForwardMarketOutlook,
): boolean {
  if (outlook.line === null || outlook.contextObservedAt === null) return false;
  const captured = Date.parse(payload.capturedAt);
  const observed = Date.parse(outlook.contextObservedAt);
  if (!Number.isFinite(captured) || !Number.isFinite(observed) || observed > captured) return false;
  return observed <= captured;
}

function outlookLabel(payload: CfbForwardEvidencePayload, outlook: CfbForwardMarketOutlook): string {
  if (outlook.market === "moneyline") return outlook.side === "home" ? payload.game.home.abbreviation : payload.game.away.abbreviation;
  if (outlook.market === "spread") {
    const team = outlook.side === "home" ? payload.game.home.abbreviation : payload.game.away.abbreviation;
    return `${team} ${signed(outlook.line ?? 0)}`;
  }
  return `${outlook.side === "over" ? "Over" : "Under"} ${marketNumber(outlook.line ?? 0)}`;
}

function decisionTrails(
  payload: CfbForwardEvidencePayload,
  decision: CfbV1ExactPriceDecision,
  movementRows: CfbForwardMarketHistoryEvidence[],
): { selected: OddsTrailStopDto[]; opposing: OddsTrailStopDto[] } {
  const selectedSide = canonicalSide(payload, decision);
  const exactBook = payload.market.currentBooks.find((book) => normalizeBook(book.sportsbook) === normalizeBook(decision.evaluatedQuote.sportsbook));
  const opposingQuote = exactBook ? quoteFor(exactBook, decision.market, opposingCanonicalSide(selectedSide)) : null;
  const selected = buildSameBookTrail({
    rows: movementRows,
    sportsbook: decision.evaluatedQuote.sportsbook,
    market: decision.market,
    side: selectedSide,
    terminal: {
      american: decision.evaluatedQuote.price,
      line: decision.evaluatedQuote.line,
      observedAt: decision.evaluatedQuote.observedAt,
      locked: decision.stage === "t60_locked",
    },
  });
  const opposing = opposingQuote ? buildSameBookTrail({
    rows: movementRows,
    sportsbook: decision.evaluatedQuote.sportsbook,
    market: decision.market,
    side: opposingCanonicalSide(selectedSide),
    terminal: {
      american: opposingQuote.price,
      line: opposingQuote.line,
      observedAt: exactBook!.marketObservedAt?.[decision.market] ?? exactBook!.observedAt,
      locked: decision.stage === "t60_locked",
    },
  }) : [];
  return { selected, opposing };
}

function buildSameBookTrail(args: {
  rows: CfbForwardMarketHistoryEvidence[];
  sportsbook: string;
  market: CfbV1Market;
  side: "home" | "away" | "over" | "under";
  terminal: { american: number; line: number | null; observedAt: string; locked: boolean };
}): OddsTrailStopDto[] {
  const sportsbook = normalizeBook(args.sportsbook);
  const gameStartAt = args.rows[0]?.gameStartAt ?? null;
  const candidates: OddsTrailStopDto[] = [];
  const append = (stop: OddsTrailStopDto, replaceDuplicate = false) => {
    const key = `${normalizeBook(stop.sportsbook ?? "")}:${stop.observedAt}:${stop.american}:${stop.line ?? "null"}`;
    const duplicateIndex = candidates.findIndex((candidate) =>
      `${normalizeBook(candidate.sportsbook ?? "")}:${candidate.observedAt}:${candidate.american}:${candidate.line ?? "null"}` === key);
    if (duplicateIndex >= 0) {
      if (replaceDuplicate) candidates.splice(duplicateIndex, 1);
      else return;
    }
    candidates.push(stop);
  };

  // The compact forward-context capture retains the opening landmark for
  // every evaluated/consensus book family. `providerOpening` below is only
  // the single representative book used by forecast arbitration, so relying
  // on it alone leaves a one-point member trail whenever exact-price shopping
  // selects a different book. Restore the selected book's own opening here;
  // this is presentation-only and cannot alter the immutable decision tuple.
  for (const row of args.rows) {
    const family = row.payload.contextualEvidenceCapture?.markets[args.market].families.find(
      (candidate) => normalizeBook(candidate[0]) === sportsbook,
    );
    const opening = family?.[4] ?? null;
    if (!family || !opening) continue;
    const [observedAt, , freshness, homeOrTotalLine, firstPrice, secondPrice] = opening;
    if (freshness === "x") continue;
    if (!isCurrentMarketCycleOpening({
      openingObservedAt: observedAt,
      gameStartAt,
      locked: args.terminal.locked,
    })) continue;
    const selected = args.side === "away" || args.side === "over"
      ? { american: firstPrice, line: args.market === "spread" && homeOrTotalLine !== null ? -homeOrTotalLine : homeOrTotalLine }
      : { american: secondPrice, line: homeOrTotalLine };
    append({
      ...selected,
      observedAt,
      sportsbook: family[0],
      source: family[1] === "b" ? "provider_opening" : "line_history",
      label: family[1] === "b" ? "open" : "first",
    });
  }

  for (const row of args.rows) {
    const opening = row.payload.market.providerOpening;
    if (!opening || normalizeBook(opening.sportsbook) !== sportsbook) continue;
    if (!isCurrentMarketCycleOpening({
      openingObservedAt: opening.marketObservedAt?.[args.market] ?? opening.observedAt,
      gameStartAt,
      locked: args.terminal.locked,
    })) continue;
    const value = quoteFor(opening, args.market, args.side);
    if (!value) continue;
    append({
      american: value.price,
      line: value.line,
      observedAt: opening.marketObservedAt?.[args.market] ?? opening.observedAt,
      sportsbook: opening.sportsbook,
      source: "provider_opening",
      label: "open",
    });
  }

  const operationalOpening = args.rows[0]?.payload.market.operationalOpening ?? null;
  if (operationalOpening && normalizeBook(operationalOpening.quote.sportsbook) === sportsbook) {
    const openingEligible = isCurrentMarketCycleOpening({
      openingObservedAt: operationalOpening.capturedAt,
      gameStartAt,
      locked: args.terminal.locked,
    });
    const value = quoteFor(operationalOpening.quote, args.market, args.side);
    if (value && openingEligible) append({
      american: value.price,
      line: value.line,
      observedAt: operationalOpening.capturedAt,
      sportsbook: operationalOpening.quote.sportsbook,
      source: operationalOpening.provenance === "provider_opening" ? "provider_opening" : "line_history",
      label: operationalOpening.provenance === "provider_opening" ? "open" : "first",
    });
  }

  for (const row of args.rows.slice(0, -1)) {
    const current = row.payload.market.currentBooks.find((candidate) =>
      normalizeBook(candidate.sportsbook) === sportsbook) ??
      (row.payload.market.current && normalizeBook(row.payload.market.current.sportsbook) === sportsbook
        ? row.payload.market.current
        : null);
    if (!current) continue;
    const value = quoteFor(current, args.market, args.side);
    if (!value) continue;
    append({
      american: value.price,
      line: value.line,
      observedAt: current.marketObservedAt?.[args.market] ?? current.observedAt,
      sportsbook: current.sportsbook,
      source: "line_history",
      label: "move",
    });
  }

  append({
    american: args.terminal.american,
    line: args.terminal.line,
    observedAt: args.terminal.observedAt,
    sportsbook: args.sportsbook,
    source: args.terminal.locked ? "locked_snapshot" : "current_line",
    label: args.terminal.locked ? "locked" : "current",
  }, true);

  candidates.sort((first, second) => Date.parse(first.observedAt ?? "") - Date.parse(second.observedAt ?? ""));
  const materialStops = candidates.reduce<OddsTrailStopDto[]>((stops, stop, index) => {
    if (index === 0) return [stop];
    const previous = stops[stops.length - 1]!;
    const changed = previous.american !== stop.american || previous.line !== stop.line;
    const terminal = index === candidates.length - 1;
    if (changed || terminal) stops.push(stop);
    return stops;
  }, []);

  return materialStops.map((stop, index, stops) => ({
    ...stop,
    source: index === stops.length - 1
      ? args.terminal.locked ? "locked_snapshot" : "current_line"
      : stop.source === "provider_opening" ? "provider_opening" : "line_history",
    label: index === stops.length - 1
      ? args.terminal.locked ? "locked" : "current"
      : index === 0
        ? stop.source === "provider_opening" ? "open" : "first"
        : "move",
  }));
}

function keyStats(payload: CfbForwardEvidencePayload, market: CfbV1Market): MarketEdgeDto["keyStats"] {
  const forecast = payload.decisions.forecast;
  const footballEvidence = cfbFootballEvidenceStats({
    awayTeamName: payload.game.away.name,
    homeTeamName: payload.game.home.name,
    market,
    awayQuarterback: { name: payload.quarterbacks.away.expectedStartingQuarterback?.name ?? null, status: payload.quarterbacks.away.starterStatus },
    homeQuarterback: { name: payload.quarterbacks.home.expectedStartingQuarterback?.name ?? null, status: payload.quarterbacks.home.starterStatus },
  });
  if (market === "moneyline") return [
    { label: "Projected winner probability", awayValue: `${((1 - forecast.homeWinProbability) * 100).toFixed(1)}%`, homeValue: `${(forecast.homeWinProbability * 100).toFixed(1)}%`, source: "computed" },
    { label: "Expected points", awayValue: forecast.expectedAwayPoints.toFixed(1), homeValue: forecast.expectedHomePoints.toFixed(1), source: "computed" },
    ...footballEvidence,
  ];
  if (market === "spread") return [
    { label: "Model scoring margin", awayValue: forecast.expectedMarginHome < 0 ? `${payload.game.away.abbreviation} by ${Math.abs(forecast.expectedMarginHome).toFixed(1)}` : null, homeValue: forecast.expectedMarginHome >= 0 ? `${payload.game.home.abbreviation} by ${forecast.expectedMarginHome.toFixed(1)}` : null, source: "computed" },
    { label: "80% margin range", awayValue: null, homeValue: `${forecast.interval80.marginHome[0].toFixed(0)} to ${forecast.interval80.marginHome[1].toFixed(0)}`, source: "computed" },
    ...footballEvidence,
  ];
  return [
    { label: "Model expected total", awayValue: null, homeValue: forecast.expectedTotal.toFixed(1), source: "computed" },
    { label: "Expected points", awayValue: forecast.expectedAwayPoints.toFixed(1), homeValue: forecast.expectedHomePoints.toFixed(1), source: "computed" },
    { label: "80% total range", awayValue: null, homeValue: `${forecast.interval80.total[0].toFixed(0)} to ${forecast.interval80.total[1].toFixed(0)}`, source: "computed" },
    ...footballEvidence,
  ];
}

function buildPublicSplits(
  payload: CfbForwardEvidencePayload,
  market: CfbV1Market,
  movementRows: CfbForwardMarketHistoryEvidence[] = [],
): MarketEdgeDto["publicSplits"] {
  const split = payload.market.playbookSplits?.[market];
  if (!split) return [];
  const previous = movementRows
    .map((row) => row.payload.market.playbookSplits?.[market] ?? null)
    .filter((candidate): candidate is CfbForwardPlaybookSplit =>
      candidate !== null && Date.parse(candidate.capturedAt) < Date.parse(split.capturedAt)
    )
    .sort((first, second) => Date.parse(first.capturedAt) - Date.parse(second.capturedAt))[0] ?? null;
  const stamp = {
    observedAt: split.capturedAt,
    freshnessCheckedAt: split.capturedAt,
    staleAfterMinutes: cfbSplitStaleAfterMinutes(payload.game.scheduledStart, split.capturedAt),
    isStale: false,
  };
  if (market === "total") return [
    withFirstTrackedSplitObservation({ side: "over", label: "Over", moneyPct: split.overMoneyPct, betsPct: split.overBetsPct, ...stamp }, previous ? { moneyPct: previous.overMoneyPct, betsPct: previous.overBetsPct, observedAt: previous.capturedAt } : null),
    withFirstTrackedSplitObservation({ side: "under", label: "Under", moneyPct: split.underMoneyPct, betsPct: split.underBetsPct, ...stamp }, previous ? { moneyPct: previous.underMoneyPct, betsPct: previous.underBetsPct, observedAt: previous.capturedAt } : null),
  ];
  return [
    withFirstTrackedSplitObservation({ side: "home", label: payload.game.home.abbreviation, moneyPct: split.homeMoneyPct, betsPct: split.homeBetsPct, ...stamp }, previous ? { moneyPct: previous.homeMoneyPct, betsPct: previous.homeBetsPct, observedAt: previous.capturedAt } : null),
    withFirstTrackedSplitObservation({ side: "away", label: payload.game.away.abbreviation, moneyPct: split.awayMoneyPct, betsPct: split.awayBetsPct, ...stamp }, previous ? { moneyPct: previous.awayMoneyPct, betsPct: previous.awayBetsPct, observedAt: previous.capturedAt } : null),
  ];
}

function cfbSplitStaleAfterMinutes(gameStartsAt: string, observedAt: string): number {
  const untilKickoff = Date.parse(gameStartsAt) - Date.parse(observedAt);
  return untilKickoff <= 48 * 60 * 60_000 ? 90 : 390;
}

function splitValue(split: CfbForwardPlaybookSplit | null, market: CfbV1Market, side: string): { money: number | null; bets: number | null } {
  if (!split) return { money: null, bets: null };
  if (market === "total") return side === "over" ? { money: split.overMoneyPct, bets: split.overBetsPct } : { money: split.underMoneyPct, bets: split.underBetsPct };
  return side === "home" ? { money: split.homeMoneyPct, bets: split.homeBetsPct } : { money: split.awayMoneyPct, bets: split.awayBetsPct };
}

function buildSignals(payload: CfbForwardEvidencePayload): DailyEdgeGameDto["sharpSignals"] {
  if (!payload.market.playbookSplits) return [];
  return [
    { market: "ML", category: "handle_gap", description: "Playbook public money-versus-ticket divergence is available as a bounded market input for both teams.", source: "Playbook public consensus", direction: "neutral" },
    { market: "OU", category: "handle_gap", description: "Playbook public money-versus-ticket divergence is available as a bounded market input for Over and Under.", source: "Playbook public consensus", direction: "neutral" },
    { market: "NRFI", category: "handle_gap", description: "Playbook public money-versus-ticket divergence is available as a bounded market input for both spread sides.", source: "Playbook public consensus", direction: "neutral" },
  ];
}

function legacyPrediction(market: MarketEdgeDto): DailyEdgePredictionDto { return { pick: market.pick, confidence: market.confidence, grade: market.grade, signalType: market.signalType, marketSignal: market.marketSignal, sharpStatus: market.sharpStatus }; }
function decisionFor(decisions: CfbV1ExactPriceDecision[], market: CfbV1Market): CfbV1ExactPriceDecision | null { const matches = decisions.filter((row) => row.market === market); if (matches.length > 1) throw new Error(`CFB member fixture has duplicate ${market} decisions.`); return matches[0] ?? null; }
function decisionForecastProbability(decision: CfbV1ExactPriceDecision): number {
  return decision.forecastProbability ?? decision.independentProbability;
}
function canonicalSide(payload: CfbForwardEvidencePayload, decision: CfbV1ExactPriceDecision): "home" | "away" | "over" | "under" { if (decision.market === "total") return /^over\b/i.test(decision.side) ? "over" : "under"; return decision.side.startsWith(payload.game.home.abbreviation) ? "home" : "away"; }
function opposingCanonicalSide(side: string): "home" | "away" | "over" | "under" { return side === "home" ? "away" : side === "away" ? "home" : side === "over" ? "under" : "over"; }
function opposingLabel(payload: CfbForwardEvidencePayload, market: CfbV1Market, side: string, line: number | null): string { if (market === "moneyline") return side === "home" ? payload.game.away.abbreviation : payload.game.home.abbreviation; if (market === "spread") return `${side === "home" ? payload.game.away.abbreviation : payload.game.home.abbreviation} ${signed(line === null ? 0 : -line)}`; return `${side === "over" ? "Under" : "Over"} ${marketNumber(line ?? 0)}`; }
function quoteFor(book: NonNullable<CfbForwardEvidencePayload["market"]["current"]>, market: CfbV1Market, side: string): { price: number; line: number | null } | null { if (market === "moneyline" && book.moneyline) return { price: side === "home" ? book.moneyline.homePrice : book.moneyline.awayPrice, line: null }; if (market === "spread" && book.spread) return { price: side === "home" ? book.spread.homePrice : book.spread.awayPrice, line: side === "home" ? book.spread.homeLine : book.spread.awayLine }; if (market === "total" && book.total) return { price: side === "over" ? book.total.overPrice : book.total.underPrice, line: book.total.line }; return null; }
function lineFromSlot(slot: CfbForwardEvidencePayload["market"]["current"] extends never ? never : unknown): number | null { if (!slot || typeof slot !== "object") return null; const record = slot as Record<string, unknown>; return typeof record.line === "number" ? record.line : typeof record.homeLine === "number" ? record.homeLine : null; }
function normalizeBook(value: string): string { return value.toLowerCase().replace(/[^a-z0-9]+/g, ""); }
function formatAmerican(value: number): string { return value > 0 ? `+${value}` : String(value); }
function marketNumber(value: number): string { return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1); }
function signed(value: number): string { return value > 0 ? `+${marketNumber(value)}` : marketNumber(value); }
function verdictRank(value: string): number { return value === "best_angle" ? 3 : value === "lean" ? 2 : value === "watchlist" ? 1 : 0; }
function localDate(value: string): string { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)); }
function timeEt(value: string): string { return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(new Date(value)); }
function minutesEt(value: string): number { const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(value)); return Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60 + Number(parts.find((part) => part.type === "minute")?.value ?? 0); }
