import {NFL_STARTER_RECONCILIATION_RELEASES} from "./nflStarterReconciliationReleases";
import { createHash } from "node:crypto";
import type { DailyEdgeGameAvailability } from "@/lib/services/dailyEdge/gameAvailability";
import type { WeatherForecastRecord } from "@/lib/providers/interfaces/IWeatherProvider";
import type {
  NflPreviewBookOdds,
  NflPreviewGame,
} from "./balldontlieNflPreviewSlate";
import type {
  NflRegularEvaluatedBetDecision,
  NflRegularOutcomeConfidence,
} from "./nflRegularDecisionEvidence";
import type { NflR6ShadowMoneylineDecision } from "./nflR6MoneylineShadow";
import type { NflRegularSharpSplitSet } from "./sharpApiNflSplits";
import type { NflV1WeekOneOutcomeForecast } from "./nflV1WeekOneOutcome";
import type { NflForwardContextCapture } from "./nflForwardEvidenceCapture";
import type { NflPaidProjectionShadow } from "./balldontlieNflWeeklyProjectionShadow";
import type { NflExactProviderIndependentScore } from "./nflExactProviderScoreRuntime";
import type { NflAvailabilityArbitrationShadow } from "./nflAvailabilityArbitrationShadow";
import type { NflOutcomeBaseAuthorityReceipt } from "./nflOutcomeBaseAuthority";
import type { NflMarketBrainCaptureResult } from "./nflMarketBrainShadow";
import type { FootballRawPriceResponseManifest } from "./footballRawPriceManifest";
import { NFL_T60_MAX_CAPTURE_LAG_MINUTES } from "./nflRegularDecisionEvidence";

export const NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE =
  "nfl_forward_evidence_snapshot_2026_09_01_r6_forecast_value_separation" as const;
export const NFL_FORWARD_EVIDENCE_PREVIOUS_SCHEMA_RELEASE =
  "nfl_forward_evidence_snapshot_2026_08_31_r4_weekly_market_injury" as const;
export const NFL_FORWARD_EVIDENCE_PRIOR_SCHEMA_RELEASE =
  "nfl_forward_evidence_snapshot_2026_08_23_r3_member" as const;
export const NFL_FORWARD_EVIDENCE_LEGACY_SCHEMA_RELEASE =
  "nfl_forward_evidence_snapshot_2026_08_22_r2_multibook" as const;
export const NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE = NFL_STARTER_RECONCILIATION_RELEASES.collector;

export type NflForwardEvidenceStage = "opening" | "unlocked" | "t60";

export type NflForwardRosterPlayer = {
  playerId: string | null;
  name: string;
  position: string | null;
  depth: string | null;
  depthRank: number | null;
  injuryStatus: string | null;
  explicitStarter: boolean;
};

export type NflForwardTeamDepthSnapshot = {
  provider: "balldontlie";
  team: string;
  capturedAt: string;
  sourceSnapshotId: string | null;
  starterStatus: "confirmed" | "projected" | "unknown";
  expectedStartingQuarterback: NflForwardRosterPlayer | null;
  quarterbackDepth: NflForwardRosterPlayer[];
  roster: NflForwardRosterPlayer[];
};

export type NflForwardPlaybookLine = {
  provider: "playbook";
  capturedAt: string;
  sourceTier: string | null;
  homeMoneyline: number | null;
  awayMoneyline: number | null;
  homeSpread: number | null;
  awaySpread: number | null;
  total: number | null;
};

export type NflForwardPlaybookSplit = {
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

export type NflForwardPlaybookSplitSet = Record<
  "moneyline" | "spread" | "total",
  NflForwardPlaybookSplit
>;

export type NflForwardWeatherSnapshot = {
  venueTeam: string;
  venueName: string;
  roofType: "outdoor" | "retractable" | "fixed";
  status:
    | "forecast_available"
    | "controlled_indoor"
    | "outside_forecast_window"
    | "not_captured_for_unlocked"
    | "provider_unavailable";
  capturedAt: string;
  forecast: WeatherForecastRecord | null;
};

export type NflForwardOperationalOpening = {
  provenance: "provider_opening" | "first_observed";
  capturedAt: string;
  quote: NflPreviewBookOdds;
};

export type NflForwardEvidencePayload = {
  schemaRelease: typeof NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE;
  collectorRelease: typeof NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE;
  runId: string;
  season: number;
  week: number;
  slateGameCount: number;
  stage: NflForwardEvidenceStage;
  /** Failed attempts remain immutable evidence, never a completed public lock. */
  captureAttempt?: {
    requestedStage: "t60";
    status: "failed";
    reason: string;
    cutoffAt: string;
  };
  captureTiming: "on_time" | "late_first_observation";
  capturedAt: string;
  cutoffAt: string | null;
  t60LagMinutes: number | null;
  game: NflPreviewGame;
  market: {
    current: NflPreviewBookOdds;
    currentBooks: NflPreviewBookOdds[];
    comparableCurrentBooks: NflPreviewBookOdds[];
    providerOpening: NflPreviewBookOdds | null;
    providerOpeningBooks: NflPreviewBookOdds[];
    comparableProviderOpeningBooks: NflPreviewBookOdds[];
    operationalOpening: NflForwardOperationalOpening;
    playbookLine: NflForwardPlaybookLine | null;
    playbookSplits: NflForwardPlaybookSplitSet | null;
    sharpApiSplits: NflRegularSharpSplitSet | null;
  };
  startersAndDepth: {
    away: NflForwardTeamDepthSnapshot;
    home: NflForwardTeamDepthSnapshot;
  };
  /** Raw provider depth retained for provenance; member readers use `startersAndDepth`. */
  providerStartersAndDepth?: {
    away: NflForwardTeamDepthSnapshot;
    home: NflForwardTeamDepthSnapshot;
  };
  injuries: DailyEdgeGameAvailability | null;
  weather: NflForwardWeatherSnapshot;
  outcomeForecast: NflV1WeekOneOutcomeForecast;
  /** Future-unlocked semantic audit trail; absent on legacy locks, which retain exact stored precedence. */
  fullGameEvidenceInterpretation?: {
    marketInnovation?: import("./nflMarketInnovationRuntime").NflMarketInnovationReceipt;
    runtimeRelease: string;
    targetResolution?: import("./nflFullGameEvidenceRuntime").NflFullGameTargetResolution;
    ledgerRelease: string;
    arbiterRelease: string;
    status: "applied" | "neutral" | "unavailable";
    sideStory: string;
    totalStory: string;
    marketResolutions?: import("./nflFullGameEvidenceArbiter").NflFullGameEvidenceArbitration["marketResolutions"];
    interpretationAccounting: {
      capturedSignals: number;
      interpretedCapturedSignals: number;
      allCapturedInterpreted: boolean;
      usableSignals: number;
      interpretedSignals: number;
      allUsableInterpreted: boolean;
    };
    signalInterpretations: Array<{
      signalId: string;
      market: "moneyline" | "spread" | "total" | "game";
      source: string;
      roles: string[];
      affects: "side_story" | "total_story" | "context_only" | "data_quality";
      stance: "supports_released" | "resists_released" | "non_directional";
      explanation: string;
    }>;
  };
  /** Internal forward evidence only; no member or tracking reader may consume this field. */
  paidProjectionShadow?: NflPaidProjectionShadow;
  /** Exact market-free score before the downstream market reader; internal audit evidence only. */
  exactProviderScoreShadow?: NflExactProviderIndependentScore;
  /** Price-blind authority receipt for the single target-free outcome base. */
  outcomeBaseAuthority?: NflOutcomeBaseAuthorityReceipt;
  /** Prospective injury/player/market agreement diagnostic with zero decision authority. */
  availabilityArbitrationShadow?: NflAvailabilityArbitrationShadow;
  contextualEvidenceCapture?: NflForwardContextCapture;
  /** Internal observable tape only; ignored by production, member, and tracking readers. */
  marketBrainShadow?: NflMarketBrainCaptureResult;
  /** Predeclared manifest attempt identity; distinct from the execution's cron run id. */
  marketBrainCaptureAttemptId?: string;
  /** Research-only exact parser inputs; stripped before every authoritative write. */
  marketBrainRawParserInputs?: NonNullable<FootballRawPriceResponseManifest["rawParserInput"]>[];
  decisions: {
    evaluatedBets: NflRegularEvaluatedBetDecision[];
    outcomeConfidence: NflRegularOutcomeConfidence[];
    shadowEvaluatedBets?: NflR6ShadowMoneylineDecision[];
    modelPromotionStatus:
      | "nfl_v1_member_release_2026_08_23_r2"
      | "nfl_v1_member_release_2026_08_24_r3_grading_tiers"
      | "nfl_v1_member_release_2026_08_24_r4_spread_total_watchlist"
      | "nfl_v1_member_release_2026_08_24_r5_expected_points_primary"
      | "nfl_v1_member_release_2026_08_25_r6_actionable_grades"
      | "nfl_v1_member_release_2026_08_28_r7_event_containment"
      | "nfl_v1_member_release_2026_08_31_r8_weekly_market_injury"
      | "nfl_v1_member_release_2026_08_31_r9_market_split_injury"
      | "nfl_v1_member_release_2026_09_01_r11_forecast_value_separation"
      | "nfl_v1_member_release_2026_09_03_r12_target_excluded_forecast"
      | "nfl_v1_member_release_2026_09_14_r13_prediction_owned_side"
      | "nfl_v1_member_release_2026_09_15_r14_one_point_pmf_boundary"
      | "nfl_v1_member_release_2026_09_16_r15_sharp_league_contract"
      | "nfl_v1_member_release_2026_09_16_r16_injury_pagination"
      | "nfl_v1_member_release_2026_09_20_r17_ml_total_coherence"
      | "nfl_v1_member_release_2026_09_21_r18_opening_market_direction"
      | "nfl_v1_member_release_2026_09_25_r19_marginal_likelihood_score"
      | "nfl_v1_member_release_2026_09_25_r20_current_season_raw_signal"
      | "nfl_v1_member_release_2026_09_27_r21_pressure_direction"
      | "nfl_v1_member_release_2026_09_28_r22_paid_team_score"
      | "nfl_v1_member_release_2026_09_28_r23_market_marriage"
      | "nfl_v1_member_release_2026_09_29_r24_joint_moneyline_coherence"
      | "nfl_v1_member_release_2026_10_02_r25_spread_grade_calibration"
      | "nfl_v1_member_release_2026_10_05_r26_winner_coherence"
      | "nfl_v1_member_release_2026_10_08_r27_named_sequence"
      | "nfl_v1_member_release_2026_10_09_r28_market_state_identity"
      | "nfl_v1_member_release_2026_10_09_r29_professional_market_authority"
      | "nfl_v1_member_release_2026_10_09_r30_provider_feed_continuity"
      | "nfl_v1_member_release_2026_10_15_r31_personnel_evidence_eligibility"
      | "nfl_v1_member_release_2026_10_15_r32_foundational_no_weight_score"
      | "nfl_v1_member_release_2026_10_15_r33_personnel_coverage_repair"
      | "nfl_v1_member_release_2026_10_25_r34_three_state_market_reader"
      | "nfl_v1_member_release_2026_10_25_r35_two_source_flow_boundary"
      | "nfl_v1_member_release_2026_10_25_r36_unified_total_interpreter"
      | "nfl_v1_member_release_2026_10_26_r37_nuanced_market_reader"
      | "nfl_v1_member_release_2026_10_26_r39_joint_side_market_arbitration"
      | "nfl_v1_member_release_2026_10_26_r40_complete_signal_interpretation"
      | "nfl_v1_member_release_2026_10_31_r41_named_price_chronology"
      | "nfl_v1_member_release_2026_10_31_r42_paired_price_score_authority"
      | "nfl_v1_member_release_2026_10_31_r46_flow_and_retail_conflict_precedence"
      | "nfl_v1_member_release_2026_11_01_r47_explicit_episode_resolution"
      | "nfl_v1_member_release_2026_11_01_r48_evaluated_contract_resolution"
      | "nfl_v1_member_release_2026_11_01_r49_source_to_decision_contract"
      | "nfl_v1_member_release_2026_11_01_r50_independent_market_axes"
      | "nfl_v1_member_release_2026_11_01_r51_movement_contract_separation"
      | "nfl_v1_member_release_2026_11_01_r52_relative_market_innovations"
      | "nfl_v1_member_release_2026_11_02_r53_source_qualified_market_read"
      | "nfl_v1_member_release_2026_11_02_r54_market_conviction_grades"
      | "nfl_v1_member_release_2026_11_02_r55_published_rounding_pressure"
      | "nfl_v1_member_release_2026_11_04_r56_unchanged_ml_confirmation"
      | "nfl_v1_member_release_2026_11_04_r57_pmf_mean_direction_diagnostic"
      | "nfl_v1_member_release_2026_11_04_r58_per_market_source_qualification"
      | "nfl_v1_member_release_2026_11_05_r59_conviction_risk_grade_cap"
      | "nfl_v1_member_release_2026_11_05_r60_current_game_starter_authority"
      | "nfl_v1_member_release_2026_11_05_r61_source_reaction_health"
      | "nfl_v1_member_release_2026_11_05_r62_outcome_value_separation"
      | "nfl_v1_member_release_2026_11_06_r63_quarterback_regime_continuity"
      | "nfl_v1_member_release_2026_11_06_r64_exact_player_availability_continuity"
      | "nfl_v1_member_release_2026_11_16_r65_known_starter_prior"
      | "nfl_v1_member_release_2026_12_02_r66_verified_injury_fallback"
      | "nfl_v1_member_release_2026_12_03_r67_complete_total_context"
      | "nfl_v1_member_release_2026_12_17_r68_current_price_receipt"
      | typeof NFL_STARTER_RECONCILIATION_RELEASES.member;
    publicationEnabled: boolean;
    /** True only after the authoritative regular/postseason T-60 boundary validates the complete tuple. */
    trackingEnabled: boolean;
  };
  coverage: {
    currentOdds: boolean;
    currentBookCount: number;
    comparableCurrentBookCount: number;
    multibookConsensusReady: boolean;
    operationalOpening: boolean;
    rosterAndDepth: boolean;
    expectedQuarterbacks: boolean;
    injuries: boolean;
    playbookSplits: boolean;
    sharpApiSplits: boolean;
    /** Captured named-book coverage; absent on legacy rows. */
    owlsSplits?: boolean;
    /** Exact-line, fresh Circa model scopes on future-unlocked rows only. */
    owlsModelQualifiedMarkets?: Array<"moneyline" | "spread" | "total">;
    weather: boolean;
    healthHolds: string[];
    quarterbackHistory?: NflR6ShadowMoneylineDecision["quarterbackContext"];
    forecastTargetExclusion?: NonNullable<NflV1WeekOneOutcomeForecast["targetExclusion"]>;
    paidProjectionShadow?: boolean;
  };
  requestBudget: {
    balldontlieSlate: number;
    balldontlieRoster: number;
    balldontlieInjuriesMaximum: number;
    balldontlieWeeklyProjectionsMaximum?: number;
    playbook: number;
    sharpApi: number;
    /** Present for future rows captured after the SharpAPI retirement. */
    owls?: number;
    weather: number;
    totalMaximum: number;
  };
};

export type NflForwardPreviousEvidencePayload = Omit<
  NflForwardEvidencePayload,
  "schemaRelease" | "collectorRelease" | "decisions"
> & {
  schemaRelease: typeof NFL_FORWARD_EVIDENCE_PREVIOUS_SCHEMA_RELEASE;
  collectorRelease: "nfl_forward_evidence_collector_2026_08_31_r4_weekly_market_injury";
  decisions: Omit<NflForwardEvidencePayload["decisions"], "modelPromotionStatus"> & {
    modelPromotionStatus:
      | "nfl_v1_member_release_2026_08_31_r8_weekly_market_injury"
      | "nfl_v1_member_release_2026_08_31_r9_market_split_injury";
  };
};

export type NflForwardPriorEvidencePayload = Omit<
  NflForwardEvidencePayload,
  "schemaRelease" | "collectorRelease" | "outcomeForecast" | "decisions"
> & {
  schemaRelease: typeof NFL_FORWARD_EVIDENCE_PRIOR_SCHEMA_RELEASE;
  collectorRelease: "nfl_forward_evidence_collector_2026_08_23_r3_member";
  decisions: Omit<NflForwardEvidencePayload["decisions"], "modelPromotionStatus"> & {
    modelPromotionStatus: "nfl_v1_member_release_2026_08_28_r7_event_containment";
  };
};

export type NflForwardLegacyEvidencePayload = Omit<
  NflForwardEvidencePayload,
  "schemaRelease" | "collectorRelease" | "outcomeForecast" | "decisions"
> & {
  schemaRelease: typeof NFL_FORWARD_EVIDENCE_LEGACY_SCHEMA_RELEASE;
  collectorRelease: "nfl_forward_evidence_collector_2026_08_22_r2_multibook";
  decisions: {
    evaluatedBets: NflRegularEvaluatedBetDecision[];
    outcomeConfidence: NflRegularOutcomeConfidence[];
    modelPromotionStatus: "blocked_pending_independent_validation";
    publicationEnabled: false;
    trackingEnabled: false;
  };
};

export type NflForwardAnyEvidencePayload =
  | NflForwardEvidencePayload
  | NflForwardPreviousEvidencePayload
  | NflForwardPriorEvidencePayload
  | NflForwardLegacyEvidencePayload;

export type NflForwardStoredEvidence = {
  id: string;
  providerGameId: string;
  stage: NflForwardEvidenceStage;
  capturedAt: string;
  gameStartAt: string;
  payloadSha256: string;
  payload: NflForwardAnyEvidencePayload;
};

export type NflForwardCapturePlan = {
  game: NflPreviewGame;
  stage: NflForwardEvidenceStage;
  captureTiming: "on_time" | "late_first_observation";
  cutoffAt: string | null;
  t60LagMinutes: number | null;
};

const T60_MS = 60 * 60_000;
export const NFL_OPENING_FOLLOW_UP_CADENCE_MINUTES = 15 as const;

/**
 * A failed T-60 attempt is evidence of an attempt, not an immutable public pick.
 * Any stored locked decision is nevertheless authoritative, including a partial
 * or older-release lock which must not be repaired by regenerating its fields.
 */
export function hasNflStoredLockedDecision(row: NflForwardStoredEvidence): boolean {
  return (row.payload.decisions?.evaluatedBets ?? []).some((decision) =>
    decision.stage === "t60_locked" || decision.lockedAt != null);
}

export function planNflForwardEvidenceCaptures(args: {
  games: NflPreviewGame[];
  existing: NflForwardStoredEvidence[];
  capturedAt: string;
  unlockedCadenceMinutes: number;
}): NflForwardCapturePlan[] {
  const now = validTimestamp(args.capturedAt, "capturedAt");
  const byGame = groupByGame(args.existing);
  const plans: NflForwardCapturePlan[] = [];
  for (const game of args.games) {
    const startsAt = validTimestamp(game.scheduledStart, `game ${game.providerGameId} start`);
    if (now >= startsAt) continue;
    const cutoff = startsAt - T60_MS;
    const lastLegalCapture = cutoff + NFL_T60_MAX_CAPTURE_LAG_MINUTES * 60_000;
    // No new public tuple may be constructed after the existing legal window.
    // A later run cannot turn a failed attempt into a retrospective prediction.
    if (now > lastLegalCapture) continue;
    const existing = byGame.get(game.providerGameId) ?? [];
    const hasOpening = existing.some((row) => row.stage === "opening");
    const hasT60 = existing.some(hasNflStoredLockedDecision);
    if (hasT60) continue;
    if (!hasOpening) {
      plans.push({
        game,
        stage: "opening",
        captureTiming: now >= cutoff ? "late_first_observation" : "on_time",
        cutoffAt: null,
        t60LagMinutes: null,
      });
    }
    if (now >= cutoff && !hasT60) {
      plans.push({
        game,
        stage: "t60",
        captureTiming: "on_time",
        cutoffAt: new Date(cutoff).toISOString(),
        t60LagMinutes: Math.max(0, (now - cutoff) / 60_000),
      });
      continue;
    }
    if (!hasOpening || now >= cutoff) continue;
    const latest = Math.max(...existing.map((row) => validTimestamp(row.capturedAt, "stored capturedAt")));
    if (now - latest >= args.unlockedCadenceMinutes * 60_000) {
      plans.push({
        game,
        stage: "unlocked",
        captureTiming: "on_time",
        cutoffAt: new Date(cutoff).toISOString(),
        t60LagMinutes: null,
      });
    }
  }
  return plans;
}

export function determineNflForwardCollectionNeed(args: {
  existing: NflForwardStoredEvidence[];
  now: string;
  requiredPublicRelease?: {
    memberRelease: string;
    decisionRelease: string;
    evaluatedBetCount: number;
    contextCaptureRelease?: string;
    collectorRelease?: string;
  };
}): { collect: boolean; reason: string; cadenceMinutes: number | null } {
  const now = validTimestamp(args.now, "now");
  if (args.existing.length === 0) return { collect: true, reason: "opening_seed", cadenceMinutes: null };
  const byGame = groupByGame(args.existing);
  const expected = Math.max(...args.existing.map((row) => row.payload.slateGameCount));
  const openings = new Set(args.existing
    .filter((row) => row.stage === "opening" || hasNflStoredLockedDecision(row) ||
      now > validTimestamp(row.gameStartAt, "stored gameStartAt") - T60_MS +
        NFL_T60_MAX_CAPTURE_LAG_MINUTES * 60_000)
    .map((row) => row.providerGameId)).size;
  if (openings < expected) return { collect: true, reason: "opening_incomplete", cadenceMinutes: null };
  const upcomingOutsideT60: number[] = [];
  let publicReleaseRefreshDue = false;
  let contextCaptureReleaseRefreshDue = false;
  let collectorReleaseRefreshDue = false;
  for (const rows of byGame.values()) {
    if (rows.some(hasNflStoredLockedDecision)) continue;
    const latestRow = [...rows].sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0]!;
    const startsAt = validTimestamp(latestRow.gameStartAt, "stored gameStartAt");
    if (startsAt <= now) continue;
    const cutoff = startsAt - T60_MS;
    const lastLegalCapture = cutoff + NFL_T60_MAX_CAPTURE_LAG_MINUTES * 60_000;
    if (now >= cutoff && now <= lastLegalCapture && !rows.some(hasNflStoredLockedDecision)) {
      return { collect: true, reason: "t60_due", cadenceMinutes: 15 };
    }
    if (now < cutoff) {
      upcomingOutsideT60.push(startsAt);
      if (args.requiredPublicRelease) {
        const decisions = latestRow.payload.decisions;
        const evaluatedBets = decisions?.evaluatedBets ?? [];
        if (!decisions ||
            decisions.publicationEnabled !== true ||
            decisions.modelPromotionStatus !== args.requiredPublicRelease.memberRelease ||
            evaluatedBets.length !== args.requiredPublicRelease.evaluatedBetCount ||
            evaluatedBets.some((decision) =>
              decision.decisionRelease !== args.requiredPublicRelease!.decisionRelease)) {
          publicReleaseRefreshDue = true;
        }
        if (args.requiredPublicRelease.contextCaptureRelease &&
            latestRow.payload.contextualEvidenceCapture?.release !==
              args.requiredPublicRelease.contextCaptureRelease) {
          contextCaptureReleaseRefreshDue = true;
        }
        if (args.requiredPublicRelease.collectorRelease &&
            latestRow.payload.collectorRelease !== args.requiredPublicRelease.collectorRelease) {
          collectorReleaseRefreshDue = true;
        }
      }
    }
  }
  if (upcomingOutsideT60.length === 0) return { collect: false, reason: "no_unlocked_games_due", cadenceMinutes: null };
  if (publicReleaseRefreshDue) {
    return { collect: true, reason: "public_release_refresh_due", cadenceMinutes: 0 };
  }
  if (contextCaptureReleaseRefreshDue) {
    return { collect: true, reason: "context_capture_release_refresh_due", cadenceMinutes: 0 };
  }
  if (collectorReleaseRefreshDue) {
    return { collect: true, reason: "collector_release_refresh_due", cadenceMinutes: 0 };
  }
  const latest = Math.max(...args.existing.map((row) => validTimestamp(row.capturedAt, "stored capturedAt")));
  const openingFollowUpIncomplete = [...byGame.values()].some((rows) => {
    const latestRow = [...rows].sort((first, second) => Date.parse(second.capturedAt) - Date.parse(first.capturedAt))[0]!;
    return validTimestamp(latestRow.gameStartAt, "stored gameStartAt") > now && rows.length < 2;
  });
  if (openingFollowUpIncomplete) {
    return now - latest >= NFL_OPENING_FOLLOW_UP_CADENCE_MINUTES * 60_000
      ? { collect: true, reason: "opening_follow_up_due", cadenceMinutes: NFL_OPENING_FOLLOW_UP_CADENCE_MINUTES }
      : { collect: false, reason: "opening_follow_up_wait", cadenceMinutes: NFL_OPENING_FOLLOW_UP_CADENCE_MINUTES };
  }
  const nextStart = Math.min(...upcomingOutsideT60);
  // Lines, prices, and splits can publish well before the 48-hour window.
  // Re-publishing an old source snapshot every 15 minutes hid that gap, so
  // every unlocked slate now receives a real provider collection each hour.
  const cadenceMinutes = 60;
  return now - latest >= cadenceMinutes * 60_000
    ? { collect: true, reason: "unlocked_refresh_due", cadenceMinutes }
    : { collect: false, reason: "cadence_not_due", cadenceMinutes };
}

export function hashNflForwardEvidencePayload(payload: NflForwardAnyEvidencePayload): string {
  // Historical rows written before sidecar isolation retain their exact full
  // payload hash. New authoritative writes are guarded in the store and never
  // contain the sidecar, so the same function preserves both eras without
  // reinterpreting an immutable stored row.
  return createHash("sha256").update(stableJson(payload)).digest("hex");
}

/** New writes and all their downstream references use the exact JSON transport shape. */
export function normalizeNflForwardEvidenceForStorage(payload: NflForwardEvidencePayload): NflForwardEvidencePayload {
  return JSON.parse(JSON.stringify(payload)) as NflForwardEvidencePayload;
}

function groupByGame(rows: NflForwardStoredEvidence[]): Map<string, NflForwardStoredEvidence[]> {
  const byGame = new Map<string, NflForwardStoredEvidence[]>();
  for (const row of rows) byGame.set(row.providerGameId, [...(byGame.get(row.providerGameId) ?? []), row]);
  return byGame;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([first], [second]) => first.localeCompare(second))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function validTimestamp(value: string, label: string): number {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error(`${label} must be a valid timestamp.`);
  return timestamp;
}
