import type { CfbTeamMarginReceipt } from "./cfbTeamMarginForecast";
import { CFB_TOTAL_R4_FAMILY, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY } from "./cfbConditionalTotalVersion";
import type { CfbPrimaryPriceIntegrityReceipt } from "./cfbPrimaryPriceIntegrity";
import type { CfbConditionalTotalReceipt } from "./cfbConditionalTotal";
import { CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "./cfbV1Decision";
import { createHash } from "node:crypto";
import type { NcaafBookOdds, NcaafGame } from "./balldontlieNcaafSlate";
import type { CFB_SHARP_API_ODDS_RELEASE } from "./cfbSharpApiOdds";
import type { CfbMarketInformedOutcomeForecast } from "./cfbMarketInformedOutcome";
import type { CfbSharpApiSplitRecord } from "./cfbSharpApiSplits";
import type { CfbKickoffWeatherSnapshot } from "./cfbKickoffWeather";
import type { CfbForwardContextCapture } from "./cfbForwardEvidenceCapture";
import type { CfbMarketReaderReceipt } from "./cfbCompleteMarketReader";
import type { CfbEspnReferenceLine } from "./cfbEspnReferenceLine";
import type { CfbVerifiedQuarterbackAvailability } from "./cfbVerifiedAvailability";
import type { DailyEdgeGameAvailability } from "@/lib/services/dailyEdge/gameAvailability";
import {
  CFB_T60_MAX_CAPTURE_LAG_MINUTES,
  CFB_V1_DECISION_RELEASE,
  CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE,
  CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE,
  CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE,
  CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE,
  CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE,
  CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE,
  CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE,
  CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE,
  cfbV1LineProbabilities,
  type CfbV1DecisionBundle,
  type CfbV1Forecast,
  type CfbV1Market,
} from "./cfbV1Decision";

export const CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_11_05_r49_professional_pressure_reaction" as const;
export const CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_11_04_r48_causal_reader_receipt" as const;
export const CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_15_r47_full_product_coordinator_compatibility" as const;
export const CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_12_r45_provider_team_identity_consensus_authority_split_specialization" as const;
export const CFB_FORWARD_PROVIDER_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_11_r44_consensus_authority_split_specialization" as const;
export const CFB_FORWARD_MARKET_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_09_r43_joint_moneyline_spread_reconciliation" as const;
export const CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_08_r39_independent_price_spread_lane" as const;
export const CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_08_r38_the_odds_api_fcs_gap_fallback" as const;
export const CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_07_r36_fcs_price_public_injury_continuity" as const;
export const CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_07_r35_price_qb_continuity" as const;
export const CFB_FORWARD_PRICE_QB_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_04_r34_moneyline_market_confirmation" as const;
export const CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_03_r33_display_context_outlook" as const;
export const CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_03_r30_spread_signal_continuity" as const;
export const CFB_FORWARD_AVAILABILITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_02_r29_verified_qb_market_continuity" as const;
export const CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_26_r27_score_side_coherent" as const;
export const CFB_FORWARD_MARKET_HISTORY_BASE_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_05_r22_confidence_economics_bridge" as const;
export const CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_20_r25_complete_tracking_reference" as const;
export const CFB_FORWARD_MARKET_HISTORY_PRICE_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_19_r24_contained_spread_counter_signal" as const;
export const CFB_FORWARD_SPREAD_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_19_r23_spread_counter_signal" as const;
export const CFB_FORWARD_HOLISTIC_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_04_r20_holistic_confidence" as const;
export const CFB_FORWARD_CONTINUITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_09_01_r19_coherent_movement_evidence" as const;
export const CFB_FORWARD_COHERENT_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_31_r18_kickoff_weather" as const;
export const CFB_FORWARD_WEATHER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_31_r17_playbook_event_identity" as const;
export const CFB_FORWARD_IDENTITY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_31_r16_authoritative_pmf_calibration" as const;
export const CFB_FORWARD_CALIBRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_31_r15_public_consensus_market_input" as const;
export const CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_30_r14_market_dominant_fresh_sharp" as const;
export const CFB_FORWARD_TRANSITION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_29_r13_transition_coherent" as const;
export const CFB_FORWARD_MARKET_SHARP_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_29_r12_market_sharp_authoritative" as const;
export const CFB_FORWARD_MARKET_SHARP_PRIOR_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r11_prior_event_disambiguation" as const;
export const CFB_FORWARD_AMBIGUOUS_SCOPE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r10_event_discovery_pagination" as const;
export const CFB_FORWARD_CANONICAL_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r9_canonical_price_coverage" as const;
export const CFB_FORWARD_PROVIDER_DISCOVERY_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r8_directional_pmf" as const;
export const CFB_FORWARD_PRE_DIRECTIONAL_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r7_display_quote_coverage" as const;
export const CFB_FORWARD_DATA_QUALITY_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r6_market_scoped_data_quality" as const;
export const CFB_FORWARD_PREVIOUS_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r5_two_axis_outcome_sharp_splits" as const;
export const CFB_FORWARD_PRIOR_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_28_r4_market_selection_provenance" as const;
export const CFB_FORWARD_TRANSITION_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_27_r3_pmf_side_guard" as const;
export const CFB_FORWARD_LEGACY_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_26_r2_price_provenance" as const;
export const CFB_FORWARD_INITIAL_EVIDENCE_SCHEMA_RELEASE =
  "cfb_forward_evidence_snapshot_2026_08_25_r1" as const;
export const CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE =
  "cfb_forward_evidence_collector_2026_12_15_r70_verified_team_orientation" as const;
export const CFB_FORWARD_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_11_05_r66_professional_pressure_reaction" as const;
export const CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_11_04_r65_causal_reader_receipt" as const;
export const CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_15_r64_full_product_coordinator_compatibility" as const;
export const CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_12_r62_provider_team_identity_consensus_authority_split_specialization" as const;
export const CFB_FORWARD_PROVIDER_IDENTITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_11_r61_consensus_authority_split_specialization" as const;
export const CFB_FORWARD_MARKET_READER_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_10_r60_last_known_injury_report_continuity" as const;
export const CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r59_provider_continuity_board_retention" as const;
export const CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r58_provider_feed_continuity" as const;
export const CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r57_joint_moneyline_spread_reconciliation" as const;
export const CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_08_r53_independent_price_spread_lane" as const;
export const CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_08_r52_the_odds_api_fcs_gap_fallback" as const;
export const CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_07_r50_fcs_price_public_injury_continuity" as const;
export const CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_07_r49_price_qb_continuity" as const;
export const CFB_FORWARD_PRICE_QB_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_04_r48_moneyline_market_confirmation" as const;
export const CFB_FORWARD_MARKET_CONFIRMATION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_03_r47_display_context_outlook" as const;
export const CFB_FORWARD_SPREAD_SIGNAL_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_03_r42_spread_signal_continuity" as const;
export const CFB_FORWARD_AVAILABILITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_02_r41_verified_qb_market_continuity" as const;
export const CFB_FORWARD_SCORE_COHERENCE_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_09_26_r39_score_side_coherent" as const;
export const CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_09_20_r37_complete_tracking_reference" as const;
export const CFB_FORWARD_HOLISTIC_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_09_04_r32_holistic_confidence" as const;
export const CFB_FORWARD_CONTINUITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_09_04_r31_evidence_identity_continuity" as const;
export const CFB_FORWARD_PUBLICATION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_09_02_r29_total_publication_coherence" as const;
export const CFB_FORWARD_COHERENT_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_31_r27_kickoff_weather" as const;
export const CFB_FORWARD_WEATHER_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_31_r26_playbook_event_identity" as const;
export const CFB_FORWARD_IDENTITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_31_r25_authoritative_pmf_calibration" as const;
export const CFB_FORWARD_CALIBRATION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_31_r24_public_consensus_market_input" as const;
export const CFB_FORWARD_PUBLIC_SPLITS_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_30_r23_market_dominant_fresh_sharp" as const;
export const CFB_FORWARD_TRANSITION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_29_r22_transition_coherent" as const;
export const CFB_FORWARD_MARKET_SHARP_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_29_r21_market_sharp_authoritative" as const;
export const CFB_FORWARD_MARKET_SHARP_PRIOR_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_08_28_r20_prior_event_disambiguation" as const;

export type CfbForwardEvidenceStage = "opening" | "unlocked" | "t60";

/**
 * A complete, on-time T-60 prediction remains a real immutable accuracy
 * boundary even when exact-price grading is held because no canonical market
 * anchor is available. This never authorizes reconstructed economics or an
 * actionable grade; it only freezes the three published forecast directions.
 */
export function isCfbPublishedT60AccuracyLockPayload(payload: CfbForwardEvidencePayload): boolean {
  const lag = payload.t60LagMinutes;
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStartsAt = Date.parse(payload.game.scheduledStart);
  const outlooks = payload.decisions.marketOutlooks;
  const completeOutlooks = outlooks !== undefined &&
    outlooks.moneyline !== null &&
    outlooks.spread !== null && outlooks.spread.line !== null &&
    outlooks.total !== null && outlooks.total.line !== null &&
    ([outlooks.moneyline, outlooks.spread, outlooks.total] as const).every((outlook) =>
      Number.isFinite(outlook.independentProbability) &&
      outlook.independentProbability >= 0 &&
      outlook.independentProbability <= 1 &&
      Boolean(outlook.side));
  const accuracyOnlyHold = (
    payload.coverage.healthHolds.length === 1 &&
    payload.coverage.healthHolds[0] === "authoritative_market_anchor_unavailable" &&
    payload.authoritativeForecast?.status === "market_anchor_unavailable_hold"
  ) || (
    payload.coverage.healthHolds.length === 0 &&
    payload.authoritativeForecast?.status === "market_sharp_applied"
  );
  return payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE &&
    payload.memberRelease === CFB_FORWARD_MEMBER_RELEASE &&
    (payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || String(payload.decisions.decisionRelease) === CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE ||
      payload.decisions.decisionRelease === CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE ||
      (payload.decisions.decisionRelease === CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE ||
        payload.decisions.decisionRelease === CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE)) &&
    payload.stage === "t60" &&
    payload.captureTiming === "on_time" &&
    lag !== null && Number.isFinite(lag) && lag >= 0 && lag <= CFB_T60_MAX_CAPTURE_LAG_MINUTES &&
    Number.isFinite(capturedAt) && Number.isFinite(gameStartsAt) && capturedAt < gameStartsAt &&
    payload.decisions.publicationEnabled &&
    !payload.decisions.trackingEnabled &&
    payload.decisions.evaluatedBets.length === 0 &&
    payload.decisions.heldMarkets.length === 3 &&
    accuracyOnlyHold &&
    completeOutlooks;
}

/**
 * Preserve accuracy-only locks written by the immediately preceding
 * coordinator-integration release. Keep this separate from the current-release
 * predicate above so adding rollout compatibility cannot narrow or reinterpret
 * any release tuple that predicate already accepts.
 */
export function isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload(
  payload: CfbForwardEvidencePayload,
): boolean {
  const lag = payload.t60LagMinutes;
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStartsAt = Date.parse(payload.game.scheduledStart);
  const outlooks = payload.decisions.marketOutlooks;
  const completeOutlooks = outlooks !== undefined &&
    outlooks.moneyline !== null &&
    outlooks.spread !== null && outlooks.spread.line !== null &&
    outlooks.total !== null && outlooks.total.line !== null &&
    ([outlooks.moneyline, outlooks.spread, outlooks.total] as const).every((outlook) =>
      Number.isFinite(outlook.independentProbability) &&
      outlook.independentProbability >= 0 &&
      outlook.independentProbability <= 1 &&
      Boolean(outlook.side));
  const accuracyOnlyHold = (
    payload.coverage.healthHolds.length === 1 &&
    payload.coverage.healthHolds[0] === "authoritative_market_anchor_unavailable" &&
    payload.authoritativeForecast?.status === "market_anchor_unavailable_hold"
  ) || (
    payload.coverage.healthHolds.length === 0 &&
    payload.authoritativeForecast?.status === "market_sharp_applied"
  );
  return String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE &&
    String(payload.memberRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE &&
    String(payload.decisions.decisionRelease) === CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE &&
    payload.stage === "t60" &&
    payload.captureTiming === "on_time" &&
    lag !== null && Number.isFinite(lag) && lag >= 0 && lag <= CFB_T60_MAX_CAPTURE_LAG_MINUTES &&
    Number.isFinite(capturedAt) && Number.isFinite(gameStartsAt) && capturedAt < gameStartsAt &&
    payload.decisions.publicationEnabled &&
    !payload.decisions.trackingEnabled &&
    payload.decisions.evaluatedBets.length === 0 &&
    payload.decisions.heldMarkets.length === 3 &&
    accuracyOnlyHold &&
    completeOutlooks;
}

/**
 * A provider/writer incident can miss the ordinary on-time T-60 tolerance but
 * still leave one append-only, pre-kickoff T-60 payload that was actually
 * published to members and later persisted as accuracy-only tracking. Keep
 * that boundary distinct from an official on-time T-60 lock internally while
 * allowing the member reader to freeze at the payload's real capture time.
 *
 * This predicate is intentionally current-release and fail-closed. It cannot
 * reinterpret an unlocked row, a post-kickoff row, an actionable decision, or
 * any late payload with additional health failures as a recovered lock.
 */
export function isCfbPublishedLateT60RecoveryPayload(payload: CfbForwardEvidencePayload): boolean {
  const lag = payload.t60LagMinutes;
  const capturedAt = Date.parse(payload.capturedAt);
  const gameStartsAt = Date.parse(payload.game.scheduledStart);
  const outlooks = payload.decisions.marketOutlooks;
  const completeOutlooks = outlooks !== undefined &&
    outlooks.moneyline !== null &&
    outlooks.spread !== null && outlooks.spread.line !== null &&
    outlooks.total !== null && outlooks.total.line !== null &&
    ([outlooks.moneyline, outlooks.spread, outlooks.total] as const).every((outlook) =>
      Number.isFinite(outlook.independentProbability) &&
      outlook.independentProbability >= 0 &&
      outlook.independentProbability <= 1 &&
      Boolean(outlook.side));
  const heldMarkets = new Set(payload.decisions.heldMarkets.map((market) => market.market));
  return payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE &&
    payload.memberRelease === CFB_FORWARD_MEMBER_RELEASE &&
    (payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || String(payload.decisions.decisionRelease) === CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE) &&
    payload.stage === "t60" &&
    payload.captureTiming === "on_time" &&
    lag !== null && Number.isFinite(lag) && lag > CFB_T60_MAX_CAPTURE_LAG_MINUTES &&
    Number.isFinite(capturedAt) && Number.isFinite(gameStartsAt) && capturedAt < gameStartsAt &&
    payload.coverage.healthHolds.length === 1 &&
    payload.coverage.healthHolds[0] === "t60_capture_late" &&
    payload.authoritativeForecast?.status === "market_sharp_applied" &&
    payload.decisions.publicationEnabled &&
    !payload.decisions.trackingEnabled &&
    payload.decisions.evaluatedBets.length === 0 &&
    heldMarkets.size === 3 &&
    (["moneyline", "spread", "total"] as const).every((market) => heldMarkets.has(market)) &&
    completeOutlooks;
}

export type CfbForwardQuarterback = {
  playerId: string;
  name: string;
  position: "QB";
  jerseyNumber: string | null;
  previousSeasonPassingAttempts: number | null;
  previousSeasonPassingYards: number | null;
};

export type CfbForwardTeamQuarterbacks = {
  provider: "balldontlie";
  teamId: number;
  team: string;
  capturedAt: string;
  starterStatus: "projected" | "unknown";
  projectionMethod: "active_roster_previous_season_attempts" | "no_active_quarterback";
  expectedStartingQuarterback: CfbForwardQuarterback | null;
  activeQuarterbacks: CfbForwardQuarterback[];
};

export type CfbForwardPlaybookLine = {
  provider: "playbook" | "collegefootballdata";
  capturedAt: string;
  sourceTier: string | null;
  sportsbook?: string;
  providerEventId?: string;
  homeMoneyline: number | null;
  awayMoneyline: number | null;
  homeSpread: number | null;
  awaySpread: number | null;
  total: number | null;
  homeSpreadOpen?: number | null;
  awaySpreadOpen?: number | null;
  totalOpen?: number | null;
};

export type CfbForwardPlaybookSplit = {
  provider: "playbook";
  capturedAt: string;
  booksUsed: number | null;
  homeMoneyPct: number | null;
  awayMoneyPct: number | null;
  homeBetsPct: number | null;
  awayBetsPct: number | null;
  overMoneyPct: number | null;
  underMoneyPct: number | null;
  overBetsPct: number | null;
  underBetsPct: number | null;
};

export type CfbForwardPlaybookSplitSet = Record<"moneyline" | "spread" | "total", CfbForwardPlaybookSplit>;

export type CfbForwardOperationalOpening = {
  provenance: "provider_opening" | "first_observed";
  capturedAt: string;
  quote: NcaafBookOdds;
};

export type CfbForwardPublishedForecast = Omit<CfbV1Forecast, "pmf">;
export type CfbForwardPublishedOutcomeForecast = Omit<CfbMarketInformedOutcomeForecast, "pmf">;

export type CfbForwardMarketOutlook = {
  market: CfbV1Market;
  side: "home" | "away" | "over" | "under";
  line: number | null;
  independentProbability: number;
  source: "authoritative_pmf" | "authoritative_pmf_at_playbook_line" | "authoritative_pmf_at_named_book_line" | "authoritative_pmf_at_espn_opening_line" | "independent_pmf" | "independent_pmf_at_playbook_line";
  contextObservedAt: string | null;
};

export type CfbForwardPublishedDecisionBundle = Omit<CfbV1DecisionBundle, "forecast"> & {
  forecast: CfbForwardPublishedForecast;
  /** Added by member release r3; optional only while the prior r2 wave is the release-transition fallback. */
  marketOutlooks?: Record<CfbV1Market, CfbForwardMarketOutlook | null>;
};

export type CfbForwardEvidencePayload = {
  schemaRelease: typeof CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE;
  collectorRelease: typeof CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE;
  memberRelease: typeof CFB_FORWARD_MEMBER_RELEASE;
  runId: string;
  season: number;
  week: number;
  slateGameCount: number;
  stage: CfbForwardEvidenceStage;
  captureTiming: "on_time" | "late_first_observation";
  capturedAt: string;
  cutoffAt: string | null;
  t60LagMinutes: number | null;
  game: NcaafGame;
  market: {
    /** New source-qualified publications only; absent legacy locked records retain literal precedence. */
    primaryPriceIntegrity?: CfbPrimaryPriceIntegrityReceipt;
    /** Separate from forecast/reader price inputs, including on future refreshes. */
    supplementalGradingBooks?: NcaafBookOdds[];
    current: NcaafBookOdds | null;
    currentBooks: NcaafBookOdds[];
    /** All verified named-book display observations, including one-sided offers excluded from grading. */
    displayBooks?: NcaafBookOdds[];
    providerOpening: NcaafBookOdds | null;
    operationalOpening: CfbForwardOperationalOpening | null;
    playbookLine: CfbForwardPlaybookLine | null;
    /** Strictly identified DraftKings opening reference used only when the primary context line is absent. */
    espnReferenceLine?: CfbEspnReferenceLine | null;
    playbookSplits: CfbForwardPlaybookSplitSet | null;
    sharpApiOddsRelease: typeof CFB_SHARP_API_ODDS_RELEASE | null;
    sharpApiSplits: CfbSharpApiSplitRecord[] | null;
    /** Explicit source for new rows; absent immutable rows retain SharpAPI semantics. */
    sharpSplitsProvider?: "sharpapi" | "owls";
    sharpApiSplitsStatus?: "matched" | "event_not_published" | "request_failed";
    sharpApiSplitsError?: string | null;
  };
  quarterbacks: {
    away: CfbForwardTeamQuarterbacks;
    home: CfbForwardTeamQuarterbacks;
  };
  availability: {
    injuryStatus: "provider_unavailable" | "verified_report";
    /** Complete selected paid-or-fallback matchup report retained for the existing member panel. */
    report?: DailyEdgeGameAvailability | null;
    /** Source-attributed operator evidence; absent only on compatible earlier releases. */
    verifiedQuarterback?: CfbVerifiedQuarterbackAvailability | null;
    weatherStatus: CfbKickoffWeatherSnapshot["status"] | "venue_weather_unavailable";
    /** Required on the current weather-aware schema; absent only on immutable prior releases. */
    weather?: CfbKickoffWeatherSnapshot;
    note: string;
  };
  decisions: CfbForwardPublishedDecisionBundle;
  contextualEvidenceCapture?: CfbForwardContextCapture;
  /** Immutable football-only baseline retained for release-separated diagnostics.
   * It never overrides the authoritative `decisions.forecast`. */
  independentForecast?: CfbForwardPublishedForecast | null;
  authoritativeForecast?: {
    status: "market_sharp_applied" | "market_anchor_unavailable_hold";
    release: string;
    candidateRelease: string;
    marketWeight: number;
    completeMarketReaderRelease?: string;
    completeMarketReaderArtifactRelease?: string;
    marketReaderMarginShiftPoints?: number;
    marketReaderTotalShiftPoints?: number;
    marketReaderTotalSideFlipped?: boolean;
    marketReaderNamedMarginStatus?: string;
    marketReaderNamedTotalStatus?: string;
    marketReaderTotalEvidenceRoute?: string;
    marketReaderReceipt?: CfbMarketReaderReceipt;
    /** Final Total authority; legacy R9 reader deltas above remain upstream component facts. */
    conditionalTotalReceipt?: CfbConditionalTotalReceipt;
    teamMarginReceipt?: CfbTeamMarginReceipt;
    finalWinnerCoordinatorRelease?: string;
    finalWinnerCoordinatorArtifactRelease?: string;
    finalWinnerCoordinatorBoundaryRelease?: string;
    finalWinnerCoordinatorApplied?: boolean;
    finalWinnerCoordinatorReason?: "winner_boundary_cross" | "same_winner_side" | "team_profile_unavailable" | "runtime_fallback" | "target_book_cycle_fallback" | "full_product_compatibility_hold";
    finalWinnerCoordinatorWouldApply?: boolean;
    finalWinnerCoordinatorAuthority?: number;
    finalWinnerCoordinatorLearnedHomeWinProbability?: number | null;
    finalWinnerCoordinatorCombinedHomeWinProbability?: number;
    finalWinnerCoordinatorTargetMarginHome?: number | null;
    finalWinnerCoordinatorFeatureSnapshot?: Record<string, number | null> | null;
    weatherIndependentTotalAdjustmentPoints?: number;
    weatherAuthoritativeTotalAdjustmentPoints?: number;
  };
  /** Legacy shadow market-context score distribution retained only on old rows. */
  outcomeForecast?: CfbForwardPublishedOutcomeForecast | null;
  /** Legacy shadow market-context directions retained only on old rows. */
  outcomeMarketOutlooks?: Record<CfbV1Market, CfbForwardMarketOutlook | null>;
  coverage: {
    currentOdds: boolean;
    comparableCurrentBookCount: number;
    currentOddsProviders: Array<"balldontlie" | "sharpapi" | "owls" | "espn" | "collegefootballdata" | "theoddsapi">;
    sharpApiOddsFallback: boolean;
    owlsSharpCapture?: boolean;
    targetExcludedConsensusReady: boolean;
    operationalOpening: boolean;
    playbookLine: boolean;
    espnReferenceLine?: boolean;
    playbookSplits: boolean;
    sharpApiSplits: boolean;
    activeQuarterbacks: boolean;
    injuries: boolean;
    weather: boolean;
    healthHolds: string[];
    availabilityWarnings: string[];
  };
  requestBudget: {
    balldontlieSlate: number;
    balldontlieQuarterbacks: number;
    playbook: number;
    publicReference?: number;
    collegeFootballData?: number;
    theOddsApi?: number;
    /** Current sport-level odds pulls. Kept separate so historical-opening
     * recovery cannot postpone the hourly live-price cadence. */
    theOddsApiCurrent?: number;
    theOddsApiCurrentAttemptedAt?: string | null;
    /** Historical opening-snapshot pulls. These are transition-only and must
     * not be counted as a current-price refresh. */
    theOddsApiHistorical?: number;
    theOddsApiHistoricalAttemptedAt?: string | null;
    theOddsApiCredits?: number;
    theOddsApiCurrentCredits?: number;
    theOddsApiHistoricalCredits?: number;
    theOddsApiRemainingCredits?: number | null;
    officialAvailability?: number;
    espnInjuryNews?: number;
    sportsDataIoAvailability?: number;
    espnReference?: number;
    sharpApiOdds: number;
    sharpApiSplits?: number;
    owls?: number;
    weather?: number;
    totalMaximum: number;
  };
  /** Internal-only provenance for a boundary recovered from the exact last
   * member-published pre-cutoff payload after a provider kickoff-time defect.
   * It never changes or reconstructs prediction economics. */
  lockRecovery?: {
    release:
      | "cfb_pre_t60_published_payload_recovery_2026_10_13_r1"
      | "cfb_pre_t60_published_payload_recovery_2026_10_14_r2";
    sourcePayloadSha256: string;
    sourceCapturedAt: string;
    recoveredAt: string;
    reason:
      | "provider_kickoff_time_changed_during_t60_cycle"
      | "writer_t60_cycle_interrupted";
  };
};

export function isCfbPreT60PublishedPayloadRecovery(payload: CfbForwardEvidencePayload): boolean {
  const recovery = payload.lockRecovery;
  const cutoffAt = Date.parse(payload.cutoffAt ?? "");
  const capturedAt = Date.parse(payload.capturedAt);
  const sourceCapturedAt = Date.parse(recovery?.sourceCapturedAt ?? "");
  const gameStartsAt = Date.parse(payload.game.scheduledStart);
  const supportedRecovery = (
    recovery?.release === "cfb_pre_t60_published_payload_recovery_2026_10_13_r1" &&
    recovery.reason === "provider_kickoff_time_changed_during_t60_cycle"
  ) || (
    recovery?.release === "cfb_pre_t60_published_payload_recovery_2026_10_14_r2" &&
    recovery.reason === "writer_t60_cycle_interrupted"
  );
  return supportedRecovery &&
    /^[a-f0-9]{64}$/.test(recovery.sourcePayloadSha256) &&
    payload.stage === "unlocked" &&
    payload.captureTiming === "on_time" &&
    payload.t60LagMinutes === 0 &&
    Number.isFinite(cutoffAt) && Number.isFinite(capturedAt) && capturedAt === cutoffAt &&
    Number.isFinite(sourceCapturedAt) && sourceCapturedAt <= cutoffAt &&
    Number.isFinite(gameStartsAt) && cutoffAt === gameStartsAt - 60 * 60_000 &&
    payload.coverage.healthHolds.length === 0 &&
    payload.decisions.publicationEnabled && payload.decisions.trackingEnabled &&
    payload.decisions.evaluatedBets.length === 3 &&
    payload.decisions.evaluatedBets.every((decision) =>
      decision.stage === "t60_locked" &&
      decision.lockedAt === payload.capturedAt &&
      decision.evaluatedAt === payload.capturedAt &&
      Date.parse(decision.evaluatedQuote.observedAt) <= sourceCapturedAt
    );
}

export type CfbForwardStoredEvidence = {
  id: string;
  providerGameId: string;
  stage: CfbForwardEvidenceStage;
  capturedAt: string;
  gameStartAt: string;
  payloadSha256: string;
  payload: CfbForwardEvidencePayload;
};

/**
 * Compact market-only history used to render same-book movement. The scheduled
 * writer intentionally avoids reloading every historical forecast payload, but
 * the member reader still needs the chronological price and split fields.
 */
export type CfbForwardMarketHistoryEvidence = Pick<
  CfbForwardStoredEvidence,
  "id" | "providerGameId" | "stage" | "capturedAt" | "gameStartAt" | "payloadSha256"
> & {
  payload: {
    schemaRelease?: CfbForwardEvidencePayload["schemaRelease"];
    market: Pick<
      CfbForwardEvidencePayload["market"],
      "current" | "currentBooks" | "displayBooks" | "providerOpening" | "operationalOpening" | "playbookSplits" | "sharpApiSplits"
    >;
    requestBudget?: Pick<
      CfbForwardEvidencePayload["requestBudget"],
      "theOddsApi" | "theOddsApiCurrent" | "theOddsApiCurrentAttemptedAt" | "theOddsApiHistorical" | "theOddsApiHistoricalAttemptedAt" | "theOddsApiCredits" | "theOddsApiCurrentCredits" | "theOddsApiHistoricalCredits" | "theOddsApiRemainingCredits"
    >;
    contextualEvidenceCapture?: {
      markets: {
        moneyline: Pick<CfbForwardContextCapture["markets"]["moneyline"], "families" | "targetExcludedFamilies">;
        spread: Pick<CfbForwardContextCapture["markets"]["spread"], "families" | "targetExcludedFamilies">;
        total: Pick<CfbForwardContextCapture["markets"]["total"], "families" | "targetExcludedFamilies">;
      };
    };
  };
};

export type CfbForwardCapturePlan = {
  game: NcaafGame;
  stage: CfbForwardEvidenceStage;
  captureTiming: "on_time" | "late_first_observation";
  cutoffAt: string | null;
  t60LagMinutes: number | null;
};

const T60_MS = 60 * 60_000;
function unlockedCadenceMinutes(_startsAt: number, _now: number): 60 {
  // Market lines, prices, and splits can become available at any point after
  // the weekly slate opens. The former six-hour early-week cadence let the member
  // snapshot lag a provider that had already published a usable quote. Keep
  // the existing single writer and provider budgets, but require one complete
  // observation at least hourly for every unlocked game.
  return 60;
}

export function planCfbForwardEvidenceCaptures(args: {
  games: NcaafGame[];
  existing: CfbForwardStoredEvidence[];
  capturedAt: string;
  unlockedCadenceMinutesOverride?: number;
}): CfbForwardCapturePlan[] {
  const now = timestamp(args.capturedAt, "capturedAt");
  const byGame = groupByGame(args.existing);
  const plans: CfbForwardCapturePlan[] = [];
  for (const game of args.games) {
    const startsAt = timestamp(game.scheduledStart, `game ${game.providerGameId} start`);
    if (now >= startsAt) continue;
    const cutoff = startsAt - T60_MS;
    const existing = byGame.get(game.providerGameId) ?? [];
    const hasOpening = existing.some((row) => row.stage === "opening");
    const hasT60 = existing.some((row) => row.stage === "t60");
    if (!hasOpening) plans.push({ game, stage: "opening", captureTiming: now >= cutoff ? "late_first_observation" : "on_time", cutoffAt: null, t60LagMinutes: null });
    if (now >= cutoff && !hasT60) {
      plans.push({ game, stage: "t60", captureTiming: "on_time", cutoffAt: new Date(cutoff).toISOString(), t60LagMinutes: Math.max(0, (now - cutoff) / 60_000) });
      continue;
    }
    if (!hasOpening || now >= cutoff) continue;
    const latest = Math.max(...existing.map((row) => timestamp(row.capturedAt, "stored capturedAt")));
    const cadenceMinutes = args.unlockedCadenceMinutesOverride ?? unlockedCadenceMinutes(startsAt, now);
    if (now - latest >= cadenceMinutes * 60_000) {
      plans.push({ game, stage: "unlocked", captureTiming: "on_time", cutoffAt: new Date(cutoff).toISOString(), t60LagMinutes: null });
    }
  }
  return plans;
}

export function determineCfbForwardCollectionNeed(args: {
  existing: CfbForwardStoredEvidence[];
  now: string;
}): { collect: boolean; reason: string; cadenceMinutes: number | null } {
  const now = timestamp(args.now, "now");
  if (args.existing.length === 0) return { collect: true, reason: "opening_seed", cadenceMinutes: null };
  const byGame = groupByGame(args.existing);
  const expected = Math.max(...args.existing.map((row) => row.payload.slateGameCount));
  const upcoming: Array<{ startsAt: number; latest: number; cadenceMinutes: 60 }> = [];
  for (const rows of byGame.values()) {
    const latest = [...rows].sort((a, b) => Date.parse(b.capturedAt) - Date.parse(a.capturedAt))[0]!;
    const startsAt = timestamp(latest.gameStartAt, "stored gameStartAt");
    if (startsAt <= now) continue;
    const cutoff = startsAt - T60_MS;
    if (now >= cutoff && !rows.some((row) => row.stage === "t60")) return { collect: true, reason: "t60_due", cadenceMinutes: null };
    if (now < cutoff) upcoming.push({
      startsAt,
      latest: timestamp(latest.capturedAt, "stored capturedAt"),
      cadenceMinutes: unlockedCadenceMinutes(startsAt, now),
    });
  }
  // A due T-60 is an immutable publication boundary. Never let incomplete
  // opening/reference enrichment for another game delay that boundary.
  if (new Set(args.existing.filter((row) => row.stage === "opening").map((row) => row.providerGameId)).size < expected) {
    return { collect: true, reason: "opening_incomplete", cadenceMinutes: null };
  }
  if (upcoming.length === 0) return { collect: false, reason: "no_unlocked_games_due", cadenceMinutes: null };
  const due = upcoming.filter((row) => now - row.latest >= row.cadenceMinutes * 60_000);
  if (due.length > 0) return { collect: true, reason: "unlocked_refresh_due", cadenceMinutes: Math.min(...due.map((row) => row.cadenceMinutes)) };
  const next = [...upcoming].sort((first, second) => first.startsAt - second.startsAt)[0]!;
  return { collect: false, reason: "cadence_not_due", cadenceMinutes: next.cadenceMinutes };
}

export function hashCfbForwardEvidencePayload(payload: CfbForwardEvidencePayload): string {
  return createHash("sha256").update(stableJson(payload)).digest("hex");
}

/**
 * The r7 writer hashed optional object properties with an `undefined` value as
 * JSON `null`, while Postgres JSONB correctly omitted those properties. Keep a
 * narrowly release-scoped verifier so the immutable r7 transition wave remains
 * readable; r8 hashes the exact JSON-serializable shape.
 */
export function matchesCfbForwardEvidencePayloadHash(
  payload: CfbForwardEvidencePayload,
  expected: string,
): boolean {
  if (hashCfbForwardEvidencePayload(payload) === expected) return true;
  if (String(payload.schemaRelease) !== CFB_FORWARD_PRE_DIRECTIONAL_EVIDENCE_SCHEMA_RELEASE) return false;
  const legacyPayload = Object.hasOwn(payload, "outcomeMarketOutlooks")
    ? payload
    : { ...payload, outcomeMarketOutlooks: undefined };
  return createHash("sha256").update(legacyStableJson(legacyPayload)).digest("hex") === expected;
}

export function buildCfbForwardMarketOutlooks(args: {
  forecast: CfbV1Forecast;
  playbookLine: CfbForwardPlaybookLine | null;
  namedBookLine?: NcaafBookOdds | null;
  namedBookLines?: Partial<Record<"spread" | "total", NcaafBookOdds | null>>;
  espnReferenceLine?: CfbEspnReferenceLine | null;
}): Record<CfbV1Market, CfbForwardMarketOutlook | null> {
  const moneylineProbabilities = normalizedDirectionalProbabilities(
    args.forecast.homeWinProbability,
    1 - args.forecast.homeWinProbability,
  );
  const moneyline = moneylineProbabilities.first >= moneylineProbabilities.second
    ? outlook("moneyline", "home", null, moneylineProbabilities.first, "authoritative_pmf", null)
    : outlook("moneyline", "away", null, moneylineProbabilities.second, "authoritative_pmf", null);
  const hasPlaybookSpread = args.playbookLine?.homeSpread !== null && args.playbookLine?.homeSpread !== undefined;
  const hasPlaybookTotal = args.playbookLine?.total !== null && args.playbookLine?.total !== undefined;
  const namedSpreadBook = args.namedBookLines?.spread ?? args.namedBookLine ?? null;
  const namedTotalBook = args.namedBookLines?.total ?? args.namedBookLine ?? null;
  const namedSpread = namedSpreadBook?.spread ?? null;
  const namedTotal = namedTotalBook?.total ?? null;
  const namedSpreadQuote = latestMainLineQuote(namedSpreadBook, "spread");
  const namedTotalQuote = latestMainLineQuote(namedTotalBook, "total");
  const namedHomeSpread = namedSpread?.homeLine ?? (namedSpreadQuote?.line == null
    ? null
    : namedSpreadQuote.side === "home" ? namedSpreadQuote.line : -namedSpreadQuote.line);
  const namedTotalLine = namedTotal?.line ?? namedTotalQuote?.line ?? null;
  const homeSpread = hasPlaybookSpread
    ? args.playbookLine!.homeSpread
    : namedHomeSpread ?? args.espnReferenceLine?.homeSpread ?? null;
  const totalLine = hasPlaybookTotal
    ? args.playbookLine!.total
    : namedTotalLine ?? args.espnReferenceLine?.total ?? null;
  const spreadObservedAt = hasPlaybookSpread
    ? args.playbookLine!.capturedAt
    : namedSpread || namedSpreadQuote
      ? namedSpreadQuote?.observedAt ?? namedSpreadBook?.marketObservedAt?.spread ?? namedSpreadBook!.observedAt
      : args.espnReferenceLine?.capturedAt ?? null;
  const totalObservedAt = hasPlaybookTotal
    ? args.playbookLine!.capturedAt
    : namedTotal || namedTotalQuote
      ? namedTotalQuote?.observedAt ?? namedTotalBook?.marketObservedAt?.total ?? namedTotalBook!.observedAt
      : args.espnReferenceLine?.capturedAt ?? null;
  const spreadSource = hasPlaybookSpread
    ? "authoritative_pmf_at_playbook_line" as const
    : namedSpread || namedSpreadQuote
      ? "authoritative_pmf_at_named_book_line" as const
      : "authoritative_pmf_at_espn_opening_line" as const;
  const totalSource = hasPlaybookTotal
    ? "authoritative_pmf_at_playbook_line" as const
    : namedTotal || namedTotalQuote
      ? "authoritative_pmf_at_named_book_line" as const
      : "authoritative_pmf_at_espn_opening_line" as const;
  if (homeSpread === null && totalLine === null) return { moneyline, spread: null, total: null };
  if (homeSpread === null || homeSpread === undefined || totalLine === null || totalLine === undefined) {
    return {
      moneyline,
      spread: homeSpread === null || homeSpread === undefined
        ? null
        : spreadOutlook(args.forecast, homeSpread, spreadObservedAt!, spreadSource),
      total: totalLine === null || totalLine === undefined
        ? null
        : totalOutlook(args.forecast, totalLine, totalObservedAt!, totalSource),
    };
  }
  const probabilities = cfbV1LineProbabilities({ forecast: args.forecast, homeSpread, totalLine });
  const spread = normalizedDirectionalProbabilities(probabilities.spread.home, probabilities.spread.away);
  const total = normalizedDirectionalProbabilities(probabilities.total.over, probabilities.total.under);
  return {
    moneyline,
    spread: spread.first >= spread.second
      ? outlook("spread", "home", homeSpread, spread.first, spreadSource, spreadObservedAt)
      : outlook("spread", "away", -homeSpread, spread.second, spreadSource, spreadObservedAt),
    total: total.first >= total.second
      ? outlook("total", "over", totalLine, total.first, totalSource, totalObservedAt)
      : outlook("total", "under", totalLine, total.second, totalSource, totalObservedAt),
  };
}

function latestMainLineQuote(
  book: NcaafBookOdds | null,
  market: "spread" | "total",
): NonNullable<NcaafBookOdds["marketQuotes"]>[number] | null {
  return [...(book?.marketQuotes ?? [])]
    .filter((quote) => quote.market === market && quote.marketSelection === "main_line" && quote.line !== null && Number.isFinite(quote.line))
    .sort((first, second) => Date.parse(second.observedAt) - Date.parse(first.observedAt))[0] ?? null;
}

function spreadOutlook(forecast: CfbV1Forecast, homeSpread: number, observedAt: string, source: CfbForwardMarketOutlook["source"] = "authoritative_pmf_at_playbook_line"): CfbForwardMarketOutlook {
  const probabilities = cfbV1LineProbabilities({ forecast, homeSpread, totalLine: forecast.expectedTotal });
  const spread = normalizedDirectionalProbabilities(probabilities.spread.home, probabilities.spread.away);
  return spread.first >= spread.second
    ? outlook("spread", "home", homeSpread, spread.first, source, observedAt)
    : outlook("spread", "away", -homeSpread, spread.second, source, observedAt);
}

function totalOutlook(forecast: CfbV1Forecast, totalLine: number, observedAt: string, source: CfbForwardMarketOutlook["source"] = "authoritative_pmf_at_playbook_line"): CfbForwardMarketOutlook {
  const probabilities = cfbV1LineProbabilities({ forecast, homeSpread: 0, totalLine });
  const total = normalizedDirectionalProbabilities(probabilities.total.over, probabilities.total.under);
  return total.first >= total.second
    ? outlook("total", "over", totalLine, total.first, source, observedAt)
    : outlook("total", "under", totalLine, total.second, source, observedAt);
}

function normalizedDirectionalProbabilities(first: number, second: number): { first: number; second: number } {
  if (Math.max(first, second) >= 0.5) return { first, second };
  const mass = first + second;
  if (!Number.isFinite(mass) || mass <= 0) return { first, second };
  return { first: first / mass, second: second / mass };
}

function outlook(
  market: CfbV1Market,
  side: CfbForwardMarketOutlook["side"],
  line: number | null,
  independentProbability: number,
  source: CfbForwardMarketOutlook["source"],
  contextObservedAt: string | null,
): CfbForwardMarketOutlook {
  if (!Number.isFinite(independentProbability) || independentProbability < 0.5 || independentProbability > 1) {
    throw new Error(`CFB ${market} independent outlook probability is invalid.`);
  }
  return { market, side, line, independentProbability, source, contextObservedAt };
}

function groupByGame(rows: CfbForwardStoredEvidence[]): Map<string, CfbForwardStoredEvidence[]> {
  const result = new Map<string, CfbForwardStoredEvidence[]>();
  for (const row of rows) result.set(row.providerGameId, [...(result.get(row.providerGameId) ?? []), row]);
  return result;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value as Record<string, unknown>).filter(([, item]) => item !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

function legacyStableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(legacyStableJson).join(",")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => `${JSON.stringify(key)}:${legacyStableJson(item)}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}

function timestamp(value: string, label: string): number {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a valid timestamp.`);
  return parsed;
}
