import { loadCfbTeamMarginContext } from "./cfbTeamMarginContext";
import { applyCfbTeamMarginReader } from "./cfbTeamMarginForecast";
import { CFB_TOTAL_R4_FAMILY, CFB_TOTAL_R5_FAMILY, CFB_TOTAL_R65_FAMILY } from "./cfbConditionalTotalVersion";
import { cfbPrimaryPriceIntegrityReceipt, trustedCfbSourceBooks, trustedCfbSourceBook, trustedCfbOperationalOpening, trustedCfbSourceHistory } from "./cfbPrimaryPriceIntegrity";
import { bindCfbConditionalTotalContract } from "./cfbConditionalTotal";
import { buildCfbConditionalTotalDecision } from "./cfbConditionalTotalDecision";
import { CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE } from "./cfbV1Decision";
import { CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE } from "./cfbMarketSharpAwareShadow";
import { writeApprovedCfbTrackingCorrections } from "./cfbPublishedTrackingCorrection";
import { readCfbExistingTrackingRecords } from "./cfbTrackingRecordStore";
import {qualifyMoneylinePrice} from "../dailyEdge/moneylinePricePolicy";
import {CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE} from "./cfbV1Decision";
import {CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE} from "./cfbMarketSharpAwareShadow";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import type { IWeatherProvider } from "@/lib/providers/interfaces/IWeatherProvider";
import { SharpApiAbortError, SharpApiClientError } from "@/lib/providers/real_api/_sharpApiClient";
import { computeSlateDate } from "@/lib/dates/slateDate";
import type { DailyEdgeGameAvailability } from "@/lib/services/dailyEdge/gameAvailability";
import { isPublicallyTracked } from "@/lib/config/officialTrackingStart";
import { assertOfficialTrackingMarket } from "@/lib/config/officialTrackingMarkets";
import type { PredictionRecordRow } from "@/lib/types/domain/Tracking";
import { PlaybookReadBroker } from "@/lib/providers/playbook/playbookReadBroker";
import { fetchBalldontlieNcaafResultsForDates, fetchBalldontlieNcaafSlate, type NcaafBookOdds, type NcaafGame } from "./balldontlieNcaafSlate";
import { fetchBalldontlieNcaafQuarterbacks } from "./balldontlieNcaafQuarterbacks";
import { normalizeCfbPlaybookLine, normalizeCfbPlaybookSplits, resolveCfbPlaybookEvidence } from "./cfbPlaybookEvidence";
import {
  CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MEMBER_RELEASE,
  CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
  isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload,
  isCfbPublishedT60AccuracyLockPayload,
  isCfbPreT60PublishedPayloadRecovery,
  CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE,
  hashCfbForwardEvidencePayload,
  buildCfbForwardMarketOutlooks,
  determineCfbForwardCollectionNeed,
  planCfbForwardEvidenceCaptures,
  type CfbForwardCapturePlan,
  type CfbForwardEvidencePayload,
  type CfbForwardMarketHistoryEvidence,
  type CfbForwardOperationalOpening,
  type CfbForwardPublishedDecisionBundle,
  type CfbForwardPlaybookSplit,
  type CfbForwardStoredEvidence,
  type CfbForwardTeamQuarterbacks,
} from "./cfbForwardEvidence";
import { appendCfbForwardEvidence, CFB_FORWARD_MARKET_HISTORY_CONTINUITY_HOURS, readCfbForwardMarketHistory, readCfbForwardWriterEvidence, type CfbForwardEvidenceMetadata } from "./cfbForwardEvidenceStore";
import { buildCfbV1DecisionBundle, CFB_T60_MAX_CAPTURE_LAG_MINUTES, CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE, CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE, CFB_V1_DECISION_RELEASE, CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE, CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE, CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE, CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE, CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE, CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE, CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE, CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE, CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE, CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE, CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE, CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE, getCfbV1ForecastForGame, type CfbV1DecisionBundle, type CfbV1Forecast, type CfbV1Market } from "./cfbV1Decision";
import { CFB_V1_WEEKLY_RUNTIME_RELEASE, cfbV1WeeklyGameProfileCoverage, getCfbV1WeeklyForecasts } from "./cfbV1WeeklyForecast";
import { loadCfbCurrentAdvancedState } from "./cfbCurrentAdvancedState";
import { resolveCfbCanonicalMarketAnchor } from "./cfbMarketInformedOutcome";
import {
  applyCfbIndependentPriceCorroborationLane,
  applyCfbMarketSharpAwareGrades,
  applyCfbSelectiveParlayLeanProfile,
  buildCfbMarketSharpAwareForecast,
  CFB_MARKET_SHADOW_WEIGHT,
  CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
  CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_COMPLETE_READER_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_FCS_PRICE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRICE_QB_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
  CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE,
  CFB_SHARP_MAX_AGE_MINUTES,
  type CfbMarketSharpAwareForecast,
} from "./cfbMarketSharpAwareShadow";
import {
  buildCfbOfficialTrackingRecords,
  buildCfbDisplayedBookLineRecoveryRecords,
  buildCfbEspnOpeningRecoveryRecords,
  buildCfbNamedBookLineRecoveryRecords,
  buildCfbPublishedPregameRecoveryRecords,
  cfbPublishedPregameRecoveryMarkets,
  cfbProviderIntegerId,
  cfbTrackingMarketsForPayload,
  cfbDisplayedLineRecoveryBook,
  isEligibleCfbOfficialTrackingPayload,
} from "./cfbOfficialTrackingRecord";
import {
  CFB_ESPN_REFERENCE_LINE_RELEASE,
  CFB_ESPN_REFERENCE_MAX_GAMES_PER_RUN,
  CFB_ESPN_REFERENCE_MAX_REQUESTS,
  fetchCfbEspnReferenceLines,
  type CfbEspnReferenceResult,
} from "./cfbEspnReferenceLine";
import {
  CFB_COLLEGE_FOOTBALL_DATA_REFRESH_MINUTES,
  fetchCfbCollegeFootballDataLines,
  type CfbCollegeFootballDataLinesResult,
} from "./cfbCollegeFootballDataLines";
import {
  CFB_THE_ODDS_API_CREDITS_PER_PULL,
  CFB_THE_ODDS_API_FAR_REFRESH_MINUTES,
  CFB_THE_ODDS_API_HISTORICAL_CREDITS_PER_PULL,
  CFB_THE_ODDS_API_NEAR_REFRESH_MINUTES,
  fetchCfbTheOddsApiFallback,
  fetchCfbTheOddsApiHistoricalOpenings,
  shouldFetchCfbTheOddsApiFallback,
  shouldFetchCfbTheOddsApiHistoricalOpening,
  type CfbTheOddsApiFallbackResult,
  type CfbTheOddsApiHistoricalOpeningResult,
} from "./cfbTheOddsApiFallback";
import {
  CFB_ESPN_CURRENT_ODDS_MAX_GAMES_PER_RUN,
  fetchCfbEspnCurrentOdds,
} from "./cfbEspnCurrentOdds";
import { buildCfbGameAvailability, latestVerifiedCfbGameAvailabilityByGame } from "./cfbGameAvailability";
import {
  CFB_OFFICIAL_CONFERENCE_AVAILABILITY_PREGAME_REFRESH_MINUTES,
  CFB_OFFICIAL_CONFERENCE_AVAILABILITY_PREGAME_WINDOW_MINUTES,
  CFB_OFFICIAL_CONFERENCE_AVAILABILITY_REFRESH_MINUTES,
  fetchCfbOfficialConferenceAvailability,
  type CfbOfficialConferenceAvailabilityResult,
} from "./cfbOfficialConferenceAvailability";
import {
  fetchCfbEspnInjuryNewsAvailability,
  type CfbEspnInjuryNewsAvailabilityResult,
} from "./cfbEspnInjuryNewsAvailability";
import {
  fetchCfbSportsDataIoAvailability,
  type CfbSportsDataIoAvailabilityResult,
} from "./cfbSportsDataIoAvailability";
import { activeCfbWeeklyWindow, eligibleCfbWeeklyGames, isGameInCfbWeeklyWindow, resolveCfbVisibleWindows, type CfbWeeklyWindow } from "./cfbWeeklyWindow";
import {
  CFB_SHARP_API_ODDS_RELEASE,
  CFB_SHARP_FALLBACK_MAX_REQUESTS,
  buildCfbNamedBookPriceHierarchy,
  cfbBooksNeedSharpFallback,
  fetchSharpApiNcaafOddsFallback,
  preferredCfbTargetBook,
  retainLatestCfbNamedBookMarkets,
  type CfbSharpApiOddsResult,
} from "./cfbSharpApiOdds";
import { collectCfbKickoffWeather, type CfbKickoffWeatherSnapshot } from "./cfbKickoffWeather";
import { buildMarketScopedFootballTrackingPlan } from "./footballMarketScopedTracking";
import {
  assertFootballCrossMarketCoherence,
  CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS,
} from "./footballCrossMarketCoherence";
import {
  buildCfbForwardContextCapture,
  buildCfbForwardMarketReaderObservation,
  CFB_FORWARD_CONTEXT_CAPTURE_RELEASE,
  cfbForwardContextSharpHistoryBooks,
} from "./cfbForwardEvidenceCapture";
import {
  applyCfbCompleteMarketReader,
  CFB_COMPLETE_MARKET_READER_ARTIFACT_RELEASE,
  CFB_COMPLETE_MARKET_READER_RELEASE,
} from "./cfbCompleteMarketReader";
import {
  applyCfbFinalWinnerCoordinator,
  CFB_FINAL_WINNER_COORDINATOR_ARTIFACT_RELEASE,
  CFB_FINAL_WINNER_COORDINATOR_BOUNDARY_RELEASE,
  CFB_FINAL_WINNER_COORDINATOR_RELEASE,
  reconcileCfbNearTiePmfWinnerCoherence,
} from "./cfbFinalWinnerCoordinator";
import {
  captureBooksWithSharpBooks,
} from "./sharpApiFootballSharpOdds";
import { buildCfbMemberFixture } from "./cfbMemberFixture";
import {
  buildCfbForwardMemberSnapshot,
  writeCfbForwardMemberSnapshot,
} from "./cfbForwardMemberSnapshotStore";
import {
  applyCfbVerifiedAvailabilityGradeCap,
  applyVerifiedCfbQuarterbackAvailability,
  playbookCfbQuarterbackAvailability,
  reportedCfbQuarterbackAvailability,
  type CfbVerifiedQuarterbackAvailability,
} from "./cfbVerifiedAvailability";
import type { PlaybookInjuryTeamRow } from "@/lib/providers/playbook/types";
import { refreshDailyEdgeSplitFallbackSources } from "@/lib/providers/draftkings/draftKingsNetworkSplits";
import { loadCfbTotalLearningContext } from "./cfbTotalLearningContext";
import { fetchCfbOwlsProvider } from "./cfbOwlsProvider";
import type { CfbSharpApiSplitRecord } from "./cfbSharpApiSplits";

export const CFB_FORWARD_WRITER_RELEASE =
  "cfb_forward_evidence_writer_2026_12_21_r164_team_margin" as const;
export const CFB_FORWARD_MAX_QB_TEAMS_PER_RUN = 24 as const;
export const CFB_FORWARD_MAX_SHARP_FALLBACK_GAMES_PER_RUN = 32 as const;
export const CFB_FORWARD_MAX_ESPN_PROSPECTIVE_GAMES_PER_RUN = 32 as const;
export const CFB_FORWARD_MAX_ESPN_CURRENT_ODDS_GAMES_PER_RUN = CFB_ESPN_CURRENT_ODDS_MAX_GAMES_PER_RUN;
export const CFB_FORWARD_RESULTS_BATCH_SIZE = 100 as const;
// The board includes FBS and FCS. A complete season exceeds 1,200 games before
// Thanksgiving; the old cap prevented every subsequent refresh. Keep a
// finite full-season ceiling without changing the 100-ID/three-date read units.
export const CFB_FORWARD_MAX_PRIOR_GAME_IDS = 2400 as const;
type CfbForwardCollectionNeed = ReturnType<typeof determineCfbForwardCollectionNeed>;

export function resolveCfbForwardCollectionNeed(args: {
  ordinaryNeed: CfbForwardCollectionNeed;
  releaseNeed: CfbForwardCollectionNeed | null;
}): CfbForwardCollectionNeed {
  return args.ordinaryNeed.reason === "t60_due"
    ? args.ordinaryNeed
    : args.releaseNeed ?? args.ordinaryNeed;
}

export function filterCfbForwardCapturePlansForNeed(args: {
  plans: CfbForwardCapturePlan[];
  ordinaryDueGameIds: ReadonlySet<string>;
  needReason: string;
  latestByGame: ReadonlyMap<string, CfbForwardStoredEvidence>;
  now: string;
  auditForceUnlocked?: boolean;
}): CfbForwardCapturePlan[] {
  if (args.auditForceUnlocked) return args.plans;
  if (args.needReason === "reference_line_completion_due") {
    return args.plans.filter((plan) =>
      plan.stage === "t60" ||
      args.ordinaryDueGameIds.has(plan.game.providerGameId) ||
      cfbReferenceCompletionNeeded(args.latestByGame.get(plan.game.providerGameId), args.now));
  }
  if (args.needReason === "provider_seed_due") {
    return args.plans.filter((plan) =>
      plan.stage === "t60" ||
      args.ordinaryDueGameIds.has(plan.game.providerGameId) ||
      cfbTheOddsApiProviderSeedNeeded(args.latestByGame.get(plan.game.providerGameId), args.now));
  }
  return args.plans;
}

export type CfbForwardWriterResult = {
  writerRelease: typeof CFB_FORWARD_WRITER_RELEASE;
  collected: boolean;
  collectionReason: string;
  proposed: number;
  inserted: number;
  games: number;
  stages: Record<"opening" | "unlocked" | "t60", number>;
  publishedEvaluations: number;
  publishedBestAngles: number;
  publishedLeans: number;
  publishedWatchlists: number;
  publishedNoPlays: number;
  heldMarkets: number;
  apiCallsMaximum: number;
  healthHolds: string[];
  providerErrors: {
    playbookLines: string | null;
    playbookSplits: string | null;
    playbookInjuries: string | null;
    sharpApiSplits: string | null;
    owlsCapture?: string | null;
    espnInjuryNews: string | null;
    sportsDataIoAvailability: string | null;
  };
  captureFailures: CfbForwardCaptureFailure[];
  publicationAttempted: boolean;
  memberSnapshotAttempted: boolean;
  memberSnapshotUpdated: boolean;
  memberSnapshotKey: string | null;
  memberSnapshotError: string | null;
  trackingAttempted: boolean;
  trackingRecordsProposed: number;
  trackingRecordsInserted: number;
  trackingRecordsExisting: number;
  trackingError: string | null;
  trackingProviderRequests: number;
};

export type CfbForwardCaptureFailure = {
  providerGameId: string;
  stage: CfbForwardCapturePlan["stage"];
  error: string;
};

export type CfbForwardAuditForecast = {
  providerGameId: string;
  payload: CfbForwardEvidencePayload;
  decisionBundle: CfbV1DecisionBundle;
};

/**
 * Audit-only dependency injection for an exact predecessor replay. Production
 * never imports or selects an alternate implementation; the operator supplies
 * functions loaded from the immutable predecessor commit and `apply=true`
 * rejects the option before any read or provider request.
 */
export type CfbCausalReaderAuditImplementation = {
  label: string;
  modelSharpSplits: (rows: readonly CfbSharpApiSplitRecord[], context: {
    providerGameId: string;
    kickoffAt: string;
    evaluatedAt: string;
  }) => CfbSharpApiSplitRecord[];
  buildMarketForecast: typeof buildCfbMarketSharpAwareForecast;
  applyCompleteReader: typeof applyCfbCompleteMarketReader;
  applyMarketGrades: typeof applyCfbMarketSharpAwareGrades;
};

export type CfbCausalReaderSameInputComparison = {
  providerGameId: string;
  inputSha256: string;
  incumbentLabel: string;
  candidateLabel: string;
  incumbent: CfbV1DecisionBundle;
  candidate: CfbV1DecisionBundle;
};

/**
 * Movement is evidence only when the opening and current quote come from the
 * same sportsbook. The execution quote remains independently price-shopped.
 */
export function currentCfbMovementContextBook(
  books: NcaafBookOdds[],
  operationalOpening: CfbForwardOperationalOpening | null,
): NcaafBookOdds | null {
  const openingBook = operationalOpening?.quote.sportsbook.trim().toLowerCase() ?? "";
  if (!openingBook) return null;
  return books
    .filter((book) => book.marketReadingEligible !== false && book.sportsbook.trim().toLowerCase() === openingBook)
    .sort((first, second) => Date.parse(second.observedAt) - Date.parse(first.observedAt))[0] ?? null;
}

type CfbForwardWindowState = {
  window: CfbWeeklyWindow;
  existing: CfbForwardStoredEvidence[];
  lockPlanningExisting: CfbForwardStoredEvidence[];
  need: { collect: boolean; reason: string; cadenceMinutes: number | null };
};

export function selectCfbForwardCollectionWindow<T extends Pick<CfbForwardWindowState, "need">>(
  states: T[],
): T | null {
  const priority = (reason: string): number => {
    if (reason === "t60_due") return 0;
    if (reason === "release_refresh_due") return 1;
    if (reason === "reference_line_completion_due") return 2;
    // During the Sunday/Monday overlap, a terminal current window can remain
    // `opening_incomplete` forever when a game was first captured at T-60 (or
    // later) and therefore has no separate opening-stage row. Seed the empty
    // adjacent window first so that terminal bookkeeping cannot starve the
    // next slate. A still-actionable current T-60 or release repair remains
    // higher priority, and the following cycle can resume current-window
    // completion after the one-time next-window seed.
    if (reason === "opening_seed") return 3;
    if (reason === "opening_incomplete") return 4;
    if (reason === "unlocked_refresh_due") return 5;
    return 6;
  };
  return states
    .map((state, index) => ({ state, index }))
    .filter(({ state }) => state.need.collect)
    .sort((first, second) => priority(first.state.need.reason) - priority(second.state.need.reason) || first.index - second.index)[0]?.state ?? null;
}

/**
 * Isolate synchronous game-specific validation/calculation failures so one
 * malformed matchup cannot prevent otherwise-due immutable T-60 captures.
 * Shared provider, storage, lease, and append failures remain fail-closed
 * outside this boundary.
 */
export function buildCfbForwardPayloadsWithIsolation<T>(
  plans: CfbForwardCapturePlan[],
  build: (plan: CfbForwardCapturePlan) => T,
): { payloads: T[]; captureFailures: CfbForwardCaptureFailure[] } {
  const payloads: T[] = [];
  const captureFailures: CfbForwardCaptureFailure[] = [];
  for (const plan of plans) {
    try {
      payloads.push(build(plan));
    } catch (error) {
      captureFailures.push({
        providerGameId: plan.game.providerGameId,
        stage: plan.stage,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return { payloads, captureFailures };
}

/**
 * Provider migration boundary: Owls is captured for members and research, but
 * the separately governed CFB market reader continues to receive only its
 * incumbent legacy evidence until an explicit model release promotes Owls.
 */
export function cfbModelSharpSplits(
  args: {
    rows: readonly CfbSharpApiSplitRecord[];
    providerGameId: string;
    kickoffAt: string;
    evaluatedAt: string;
  },
): CfbSharpApiSplitRecord[] {
  const evaluatedAt = Date.parse(args.evaluatedAt);
  const kickoffAt = Date.parse(args.kickoffAt);
  return args.rows.filter((row) => {
    const capturedAt = Date.parse(row.capturedAt);
    const ageMinutes = (evaluatedAt - capturedAt) / 60_000;
    return row.provider === "owls" &&
      row.providerGameId === args.providerGameId &&
      row.providerEventId.trim().length > 0 &&
      row.sportsbook === "circa" &&
      row.sourceSemantics === "sharp_adjacent" &&
      Number.isFinite(capturedAt) && Number.isFinite(evaluatedAt) && Number.isFinite(kickoffAt) &&
      capturedAt <= evaluatedAt && capturedAt < kickoffAt &&
      ageMinutes >= 0 && ageMinutes <= CFB_SHARP_MAX_AGE_MINUTES &&
      (row.moneyline !== null || row.spread !== null || row.total !== null);
  });
}

export async function runCfbForwardEvidenceWriter(args: {
  client: SupabaseClient;
  season: number;
  runId: string;
  now: string;
  apply: boolean;
  balldontlieApiKey: string;
  playbookApiKey: string;
  owlsApiKey?: string;
  /** Deprecated compatibility input for read-only operator replays; ignored. */
  sharpApiKey?: string;
  collegeFootballDataApiKey?: string | null;
  theOddsApiKey?: string | null;
  sportsDataIoApiKey?: string | null;
  weatherProvider?: IWeatherProvider | null;
  /** Read-only operator evidence hook. Never used by the production route. */
  auditPayloads?: (payloads: readonly CfbForwardEvidencePayload[]) => void;
  /** Read-only operator hook retaining the in-memory PMF. Never used by the production route. */
  auditForecasts?: (forecasts: readonly CfbForwardAuditForecast[]) => void;
  /** Read-only operator window override. Rejected whenever apply=true. */
  auditWindowStartDate?: string;
  /** Read-only operator cadence override. Rejected whenever apply=true. */
  auditForceUnlocked?: boolean;
  /** Read-only operator scope override. Rejected whenever apply=true. */
  auditProviderGameIds?: readonly string[];
  /** Read-only provider replay override. Rejected whenever apply=true. */
  auditForceTheOddsApi?: boolean;
  /** Read-only rollback comparison. Rejected whenever apply=true. */
  auditDisableIndependentPriceLane?: boolean;
  /** Read-only baseline replay. Rejected whenever apply=true. */
  auditDisableCompleteMarketReader?: boolean;
  /** Read-only rollback comparison for the near-tie PMF invariant. */
  auditDisableNearTiePmfCoherence?: boolean;
  /** Same-input comparison only; prohibited on production-writing jobs. */
  auditOwlsGradeComparison?: (comparison: { providerGameId: string; before: CfbV1DecisionBundle; after: CfbV1DecisionBundle }) => void;
  /** Same-PMF before/after price-context comparison, prohibited on production-writing jobs. */
  auditPriceContextComparison?: (comparison: { providerGameId: string; before: CfbV1DecisionBundle; after: CfbV1DecisionBundle }) => void;
  /** Exact frozen-input predecessor implementation; prohibited on writing jobs. */
  auditIncumbentCausalReader?: CfbCausalReaderAuditImplementation;
  /** Receives exact same-input incumbent/candidate bundles; prohibited on writing jobs. */
  auditCausalReaderComparison?: (comparison: CfbCausalReaderSameInputComparison) => void;
}): Promise<CfbForwardWriterResult> {
  if (args.apply && (args.auditWindowStartDate || args.auditForceUnlocked || args.auditProviderGameIds || args.auditForceTheOddsApi || args.auditDisableIndependentPriceLane || args.auditDisableCompleteMarketReader || args.auditDisableNearTiePmfCoherence || args.auditOwlsGradeComparison || args.auditPriceContextComparison || args.auditIncumbentCausalReader || args.auditCausalReaderComparison)) {
    throw new Error("CFB audit planning overrides are forbidden when apply=true.");
  }
  if ((args.auditIncumbentCausalReader === undefined) !== (args.auditCausalReaderComparison === undefined)) {
    throw new Error("CFB same-input audit requires both the incumbent implementation and comparison callback.");
  }
  const writerEvidence = await readCfbForwardWriterEvidence({ client: args.client, season: args.season, now: args.now });
  if (writerEvidence.quarantined.length > 0) {
    console.error("CFB forward evidence reader quarantined malformed immutable rows", writerEvidence.quarantined);
  }
  const allExisting = writerEvidence.evidence;
  const windows = resolveCfbVisibleWindows({ now: args.now, evidence: allExisting });
  const auditProviderGameIds = args.auditProviderGameIds ? new Set(args.auditProviderGameIds) : null;
  const visibleGameIds = [...new Set(allExisting
    .filter((row) => windows.some((window) => isGameInCfbWeeklyWindow({ scheduledStart: row.gameStartAt }, window)))
    .filter((row) => auditProviderGameIds === null || auditProviderGameIds.has(row.providerGameId))
    .map((row) => row.providerGameId))];
  const marketHistory = await readCfbForwardMarketHistory({
    client: args.client,
    season: args.season,
    providerGameIds: visibleGameIds,
    capturedAfter: new Date(Date.parse(args.now) - CFB_FORWARD_MARKET_HISTORY_CONTINUITY_HOURS * 3_600_000).toISOString(),
  });
  const states: CfbForwardWindowState[] = windows.map((window) => {
    const existing = allExisting.filter((row) => isGameInCfbWeeklyWindow({ scheduledStart: row.gameStartAt }, window));
    const lockPlanningExisting = cfbLockPlanningEvidence(existing);
    const ordinaryNeed = determineCfbForwardCollectionNeed({ existing: lockPlanningExisting, now: args.now });
    const need = resolveCfbForwardCollectionNeed({
      ordinaryNeed,
      releaseNeed: cfbForwardReleaseRefreshNeed(existing, args.now),
    });
    return { window, existing, lockPlanningExisting, need };
  });
  const selected = args.auditWindowStartDate
    ? states.find((state) => state.window.boardStartDate === args.auditWindowStartDate) ?? null
    : selectCfbForwardCollectionWindow(states);
  if (!selected) {
    const memberSnapshot = await refreshCompactMemberSnapshot({ client: args.client, existing: allExisting, marketHistory, payloads: [], season: args.season, now: args.now, apply: args.apply });
    const tracking = await writeOfficialTrackingSafely({
      client: args.client,
      candidates: cfbTrackingCandidatesForRun(allExisting, [], args.now),
      apply: args.apply,
      metadata: writerEvidence.metadata,
      balldontlieApiKey: args.balldontlieApiKey,
      now: args.now,
    });
    return emptyResult(states.map((state) => state.need.reason).join("+"), tracking, memberSnapshot);
  }
  const { window, existing, lockPlanningExisting, need } = selected;
  const slate = await fetchBalldontlieNcaafSlate({ season: args.season, startDate: window.providerQueryStartDate, endDate: window.providerQueryEndDate, apiKey: args.balldontlieApiKey });
  const games = selectCfbModelCoveredWeeklyGames({ games: slate.games, existing, now: args.now, window })
    .filter((game) => auditProviderGameIds === null || auditProviderGameIds.has(game.providerGameId));
  if (games.length === 0) throw new Error(`CFB authoritative weekly window ${window.boardStartDate}..${window.boardEndDate} has no eligible model-covered games.`);
  const latestByGame = latestCfbEvidenceByGame(existing);
  const latestVerifiedInjuryReportByGame = latestVerifiedCfbGameAvailabilityByGame(existing);
  const ordinaryPlannedCaptures = planCfbForwardEvidenceCaptures({
    games,
    existing: lockPlanningExisting,
    capturedAt: args.now,
  });
  const forceUnlockedCapture = args.auditForceUnlocked || need.reason === "release_refresh_due" || need.reason === "reference_line_completion_due" || need.reason === "provider_seed_due";
  const plannedCaptures = forceUnlockedCapture ? planCfbForwardEvidenceCaptures({
    games,
    existing: lockPlanningExisting,
    capturedAt: args.now,
    unlockedCadenceMinutesOverride: 0,
  }) : ordinaryPlannedCaptures;
  const plans = filterCfbForwardCapturePlansForNeed({
    plans: plannedCaptures,
    ordinaryDueGameIds: new Set(ordinaryPlannedCaptures.map((plan) => plan.game.providerGameId)),
    needReason: need.reason,
    latestByGame,
    now: args.now,
    auditForceUnlocked: args.auditForceUnlocked,
  });
  if (plans.length === 0) {
    const memberSnapshot = await refreshCompactMemberSnapshot({ client: args.client, existing: allExisting, marketHistory, payloads: [], season: args.season, now: args.now, apply: args.apply });
    const tracking = await writeOfficialTrackingSafely({
      client: args.client,
      candidates: cfbTrackingCandidatesForRun(allExisting, [], args.now),
      apply: args.apply,
      metadata: writerEvidence.metadata,
      balldontlieApiKey: args.balldontlieApiKey,
      now: args.now,
    });
    return emptyResult("capture_plan_empty", tracking, memberSnapshot);
  }
  const releaseSlateGameCount = cfbForwardReleaseSlateGameCount({ existing, plans });
  const playbook = new PlaybookReadBroker(args.playbookApiKey);
  const priorResults = await fetchPriorCompletedGames({ rows: writerEvidence.metadata, before: window.boardStartDate, apiKey: args.balldontlieApiKey });
  const advancedState = await loadCfbCurrentAdvancedState({
    client: args.client,
    season: args.season,
    now: args.now,
    apply: args.apply,
  });
  const marginLearning = await loadCfbTeamMarginContext({ client: args.client, asOf: args.now, season: args.season, decisionRelease: CFB_V1_DECISION_RELEASE });
  if (marginLearning.refused.length) console.error("CFB Margin learning refused invalid original receipts", marginLearning.refused);
  const totalLearning = await loadCfbTotalLearningContext({ client: args.client, asOf: args.now, season: args.season, decisionRelease: CFB_V1_DECISION_RELEASE });
  if (totalLearning.refused.length) console.error("CFB Total learning refused invalid original receipts", totalLearning.refused);
  const teams = [...new Map(games.flatMap((game) => [[game.away.id, game.away] as const, [game.home.id, game.home] as const])).values()];
  const priorQuarterbacks = latestQuarterbacksByTeam(allExisting);
  const quarterbackTeams = selectQuarterbackTeams({ plans, teams, priorQuarterbacks, maximum: CFB_FORWARD_MAX_QB_TEAMS_PER_RUN, now: args.now });
  const plannedGames = [...new Map(plans.map((plan) => [plan.game.providerGameId, plan.game])).values()];
  const officialAvailabilityDue = shouldFetchCfbOfficialConferenceAvailability({
    games: plannedGames,
    existing: allExisting,
    now: args.now,
    force: need.reason === "release_refresh_due" || need.reason === "opening_seed",
  });
  const officialAvailabilityPromise = officialAvailabilityDue
    ? fetchCfbOfficialConferenceAvailability({ games: plannedGames, capturedAt: args.now })
        .then((result) => ({ result, error: null }))
        .catch((error: unknown) => ({ result: null, error: splitRequestError(error) }))
    : Promise.resolve({ result: null as CfbOfficialConferenceAvailabilityResult | null, error: null as string | null });
  const espnInjuryNewsPromise = officialAvailabilityDue
    ? fetchCfbEspnInjuryNewsAvailability({ games: plannedGames, capturedAt: args.now })
        .then((result) => ({ result, error: null as string | null }))
        .catch((error: unknown) => ({ result: null as CfbEspnInjuryNewsAvailabilityResult | null, error: splitRequestError(error) }))
    : Promise.resolve({ result: null as CfbEspnInjuryNewsAvailabilityResult | null, error: null as string | null });
  // Let the provider catalog prove coverage game by game. Pre-filtering to
  // FBS-vs-FBS silently excluded FBS/FCS and any supported FCS matchup even
  // though the national endpoints cost the same fixed two requests.
  const nationalAvailabilityGames = plannedGames;
  const sportsDataIoAvailabilityPromise = !officialAvailabilityDue || nationalAvailabilityGames.length === 0
    ? Promise.resolve({ result: null as CfbSportsDataIoAvailabilityResult | null, error: null as string | null })
    : args.sportsDataIoApiKey?.trim()
      ? fetchCfbSportsDataIoAvailability({ games: nationalAvailabilityGames, capturedAt: args.now, apiKey: args.sportsDataIoApiKey })
          .then((result) => ({ result, error: null as string | null }))
          .catch((error: unknown) => ({ result: null as CfbSportsDataIoAvailabilityResult | null, error: splitRequestError(error) }))
      : Promise.resolve({ result: null as CfbSportsDataIoAvailabilityResult | null, error: null as string | null });
  const weeklyForecasts = getCfbV1WeeklyForecasts({
    games,
    completedGames: priorResults.games,
    advancedGames: advancedState.state?.games ?? [],
  });
  const paidCurrentBooksByGame = Object.fromEntries(plannedGames.map((game) => [
    game.providerGameId,
    trustedCfbSourceBooks(game, slate.currentOddsComparableBooksByGame[game.providerGameId] ?? []),
  ]));
  // Keep the existing sharp capture and new grade-only pairs separate from
  // forecast/market-reader price authority. Reuse the same two slate requests.
  const owlsAttempt = await fetchCfbOwlsProvider({
    games: plannedGames,
    apiKey: args.owlsApiKey,
  }).then((result) => ({ result, error: null as string | null })).catch((error: unknown) => ({
    result: null,
    error: splitRequestError(error),
  }));
  const owlsReceivedAt = Date.now();
  const collegeFootballDataGames = plannedGames.filter((game) => !game.away.fbs && !game.home.fbs);
  const collegeFootballDataDue = Boolean(args.collegeFootballDataApiKey) && shouldFetchCfbCollegeFootballDataLines({
    games: collegeFootballDataGames,
    existing: allExisting,
    now: args.now,
    force: need.reason === "release_refresh_due" || need.reason === "opening_seed",
  });
  const collegeFootballDataAttempt = collegeFootballDataDue
      ? await fetchCfbCollegeFootballDataLines({
        games: collegeFootballDataGames,
        capturedAt: args.now,
        apiKey: args.collegeFootballDataApiKey!,
      }).then((result) => ({ result, error: null })).catch((error: unknown) => ({
        result: null,
        error: splitRequestError(error),
      }))
    : { result: null as CfbCollegeFootballDataLinesResult | null, error: null as string | null };
  const paidAndSharpBooksByGame = Object.fromEntries(plannedGames.map((game) => [
    game.providerGameId,
    buildCfbNamedBookPriceHierarchy(paidCurrentBooksByGame[game.providerGameId] ?? [], []),
  ]));
  const paidSharpAndCollegeFootballDataBooksByGame = Object.fromEntries(plannedGames.map((game) => [
    game.providerGameId,
    buildCfbNamedBookPriceHierarchy(
      paidAndSharpBooksByGame[game.providerGameId] ?? [],
      collegeFootballDataAttempt.result?.moneylineBooksByGame[game.providerGameId] ?? [],
    ),
  ]));
  const theOddsApiGapGames = plannedGames.filter((game) =>
    !game.away.fbs && !game.home.fbs &&
    cfbBooksNeedSharpFallback(paidSharpAndCollegeFootballDataBooksByGame[game.providerGameId] ?? []));
  const theOddsApiHistoricalOpeningGames = theOddsApiGapGames.filter((game) =>
    shouldFetchCfbTheOddsApiHistoricalOpening({
      game,
      existing,
      attemptHistory: marketHistory,
      evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    }));
  const theOddsApiHistoricalOpeningAttempt = args.theOddsApiKey && theOddsApiHistoricalOpeningGames.length > 0
    ? await fetchCfbTheOddsApiHistoricalOpenings({
        games: theOddsApiHistoricalOpeningGames,
        apiKey: args.theOddsApiKey,
      }).then((result) => ({ result, error: null, requests: result.requests }))
      .catch((error: unknown) => ({
        result: null as CfbTheOddsApiHistoricalOpeningResult | null,
        error: splitRequestError(error),
        requests: 1,
      }))
    : { result: null as CfbTheOddsApiHistoricalOpeningResult | null, error: null as string | null, requests: 0 };
  const theOddsApiNeed = shouldFetchCfbTheOddsApiFallback({
    games: theOddsApiGapGames,
    existing,
    attemptHistory: marketHistory,
    now: args.now,
    forceT60: plans.some((plan) =>
      plan.stage === "t60" && theOddsApiGapGames.some((game) => game.providerGameId === plan.game.providerGameId)),
    forceOpeningSeed: args.auditForceTheOddsApi || theOddsApiGapGames.some((game) =>
      !existing.some((row) =>
        row.providerGameId === game.providerGameId &&
        ((row.payload.requestBudget.theOddsApi ?? 0) > 0 ||
          row.payload.market.currentBooks.some((book) => book.provider === "theoddsapi")))),
  });
  const theOddsApiAttempt = args.theOddsApiKey && theOddsApiNeed.fetch
    ? await fetchCfbTheOddsApiFallback({
        games: theOddsApiGapGames,
        capturedAt: args.now,
        apiKey: args.theOddsApiKey,
      }).then((result) => ({ result, error: null, requests: result.requests }))
        .catch((error: unknown) => ({ result: null as CfbTheOddsApiFallbackResult | null, error: splitRequestError(error), requests: 1 }))
    : { result: null as CfbTheOddsApiFallbackResult | null, error: null as string | null, requests: 0 };
  const paidSharpCollegeFootballDataAndTheOddsApiBooksByGame = Object.fromEntries(plannedGames.map((game) => [
    game.providerGameId,
    buildCfbNamedBookPriceHierarchy(
      paidSharpAndCollegeFootballDataBooksByGame[game.providerGameId] ?? [],
      theOddsApiAttempt.result?.booksByGame[game.providerGameId] ?? [],
    ),
  ]));
  const primaryCurrentBooksByGame = Object.fromEntries(plannedGames.map((game) => [
    game.providerGameId,
    paidSharpCollegeFootballDataAndTheOddsApiBooksByGame[game.providerGameId] ?? [],
  ]));
  const espnCurrentOddsGames = plannedGames.filter((game) =>
    (game.away.fbs || game.home.fbs) &&
    cfbBooksNeedSharpFallback(primaryCurrentBooksByGame[game.providerGameId] ?? []),
  );
  // Playbook's live CFB lines/splits/weather products are available, but its
  // /v1/injuries endpoint returns HTTP 404 for the documented CFB league
  // identity. Do not turn an unsupported product into a recurring partial
  // writer failure. CFB injuries come from the existing official-conference
  // collector, with exact-game last-known continuity below.
  const injuryAttempt = { rows: [] as unknown[], error: null as string | null };
  const [linesAttempt, splitsAttempt, venueWeatherAttempt, quarterbacks, espnCurrentOddsAttempt, officialAvailabilityAttempt, espnInjuryNewsAttempt, sportsDataIoAvailabilityAttempt] = await Promise.all([
    fetchCfbPlaybookRowsAttempt(() => playbook.lines("ncaaf")),
    fetchCfbPlaybookRowsAttempt(() => playbook.splits("ncaaf")),
    playbook.venueWeather("ncaaf")
      .then((result) => ({ rows: result.body.data ?? [], error: null }))
      .catch((error: unknown) => ({ rows: [] as unknown[], error: splitRequestError(error) })),
    fetchBalldontlieNcaafQuarterbacks({ teams: quarterbackTeams.map((team) => ({ id: team.id, abbreviation: team.abbreviation })), previousSeason: args.season - 1, capturedAt: args.now, apiKey: args.balldontlieApiKey }),
    fetchCfbEspnCurrentOdds({
      games: espnCurrentOddsGames,
      capturedAt: args.now,
      maximumGames: CFB_FORWARD_MAX_ESPN_CURRENT_ODDS_GAMES_PER_RUN,
    }).then((result) => ({ result, error: null })).catch((error: unknown) => ({
      result: null,
      error: splitRequestError(error),
    })),
    officialAvailabilityPromise,
    espnInjuryNewsPromise,
    sportsDataIoAvailabilityPromise,
  ]);
  const sharpSplitsAttempt = {
    result: owlsAttempt.result ? { recordsByGame: owlsAttempt.result.splitRecordsByGame } : null,
    error: owlsAttempt.error,
  };
  const circaAttempt = {
    result: owlsAttempt.result ? { booksByGame: owlsAttempt.result.booksByGame } : null,
    requests: owlsAttempt.result?.requests ?? 2,
  };
  const quarterbackContext = retainLatestNonemptyCfbQuarterbacks(priorQuarterbacks, quarterbacks.byTeamId);
  const lines = linesAttempt.rows;
  const splits = splitsAttempt.rows;
  const espnReferenceCandidates = plannedGames.filter((game) => {
    const evidence = resolveCfbPlaybookEvidence({ game, lines, splits });
    const line = evidence ? normalizeCfbPlaybookLine(evidence.lineRow, args.now) : null;
    const primaryMissing = line?.homeSpread === null || line?.homeSpread === undefined || line.total === null || line.total === undefined;
    const previousReference = latestByGame.get(game.providerGameId)?.payload.market.espnReferenceLine ?? null;
    return primaryMissing && previousReference === null;
  });
  const espnReferenceGames = selectCfbEspnReferenceGames({
    games: espnReferenceCandidates,
    latestByGame,
    maximum: CFB_FORWARD_MAX_ESPN_PROSPECTIVE_GAMES_PER_RUN,
  });
  const espnReferenceGameIds = new Set(espnReferenceGames.map((game) => game.providerGameId));
  const espnReferenceAttempt = await fetchCfbEspnReferenceAttempt({
    games: espnReferenceGames,
    capturedAt: args.now,
    maximumGames: CFB_FORWARD_MAX_ESPN_PROSPECTIVE_GAMES_PER_RUN,
  });
  const weatherByGame = new Map<string, { snapshot: CfbKickoffWeatherSnapshot; requests: number }>();
  await mapCfbWithConcurrency([...new Map(plans.map((plan) => [plan.game.providerGameId, plan.game])).values()], 6, async (game) => {
    const gamePlans = plans.filter((plan) => plan.game.providerGameId === game.providerGameId);
    const stage = gamePlans.some((plan) => plan.stage === "t60")
      ? "t60"
      : gamePlans.some((plan) => plan.stage === "opening") ? "opening" : "unlocked";
    const previous = latestByGame.get(game.providerGameId)?.payload.availability?.weather ?? null;
    weatherByGame.set(game.providerGameId, await collectCfbKickoffWeather({
      game,
      stage,
      capturedAt: args.now,
      venueRows: venueWeatherAttempt.rows,
      provider: args.weatherProvider ?? null,
      previous,
    }));
  });
  const weatherRequests = [...weatherByGame.values()].reduce((sum, value) => sum + value.requests, 0);
  const priorOpening = firstOpenings(existing);
  const captureHistoryBooksByGame = new Map<string, NcaafBookOdds[]>();
  const captureHistoryDisplayBooksByGame = new Map<string, NcaafBookOdds[]>();
  const captureHistorySpreadSplitsByGame = new Map<string, CfbForwardPlaybookSplit[]>();
  const marketHistoryByGame = new Map<string, CfbForwardMarketHistoryEvidence[]>();
  const trustedMarketHistory = plannedGames.reduce((rows, game) => trustedCfbSourceHistory(game, rows), marketHistory);
  for (const row of trustedMarketHistory) {
    marketHistoryByGame.set(row.providerGameId, [
      ...(marketHistoryByGame.get(row.providerGameId) ?? []),
      row,
    ]);
    captureHistoryBooksByGame.set(row.providerGameId, [
      ...(captureHistoryBooksByGame.get(row.providerGameId) ?? []),
      ...row.payload.market.currentBooks,
    ]);
    captureHistoryDisplayBooksByGame.set(row.providerGameId, [
      ...(captureHistoryDisplayBooksByGame.get(row.providerGameId) ?? []),
      ...(row.payload.market.displayBooks ?? row.payload.market.currentBooks),
    ]);
    const spread = row.payload.market.playbookSplits?.spread ?? null;
    if (spread) {
      captureHistorySpreadSplitsByGame.set(row.providerGameId, [
        ...(captureHistorySpreadSplitsByGame.get(row.providerGameId) ?? []),
        spread,
      ]);
    }
  }
  for (const row of existing) {
    const game = plannedGames.find(game => game.providerGameId === row.providerGameId);
    const sourceBooks = (books: NcaafBookOdds[]) => game ? trustedCfbSourceBooks(game, books) : books;
    const books = captureHistoryBooksByGame.get(row.providerGameId) ?? [];
    books.push(...sourceBooks(row.payload.market.currentBooks));
    books.push(...sourceBooks(cfbForwardContextSharpHistoryBooks(row.payload.contextualEvidenceCapture)));
    captureHistoryBooksByGame.set(row.providerGameId, books);
    const displayBooks = captureHistoryDisplayBooksByGame.get(row.providerGameId) ?? [];
    displayBooks.push(...sourceBooks(row.payload.market.displayBooks ?? row.payload.market.currentBooks));
    displayBooks.push(...sourceBooks(cfbForwardContextSharpHistoryBooks(row.payload.contextualEvidenceCapture)));
    captureHistoryDisplayBooksByGame.set(row.providerGameId, displayBooks);
  }
  const auditForecasts: CfbForwardAuditForecast[] = [];
  const { payloads, captureFailures } = buildCfbForwardPayloadsWithIsolation(plans, (plan): CfbForwardEvidencePayload => {
    // The former SharpAPI named-book fallback is intentionally retired.
    // Owls prices stay in the capture-only lane below and cannot alter these
    // production current/display arrays.
    const sharpBooks: NcaafBookOdds[] = [];
    const sharpDisplayBooks: NcaafBookOdds[] = [];
    const espnCurrentBooks = espnCurrentOddsAttempt.result?.booksByGame[plan.game.providerGameId] ?? [];
    const freshCurrentBooks = buildCfbNamedBookPriceHierarchy(
      primaryCurrentBooksByGame[plan.game.providerGameId] ?? [],
      espnCurrentBooks,
    );
    const currentBooks = retainLatestCfbNamedBookMarkets(
      freshCurrentBooks,
      captureHistoryBooksByGame.get(plan.game.providerGameId) ?? [],
    );
    const freshDisplayBooks = buildCfbNamedBookPriceHierarchy(
      trustedCfbSourceBooks(plan.game, slate.currentOddsAllBooksByGame[plan.game.providerGameId] ?? []),
      sharpDisplayBooks,
      collegeFootballDataAttempt.result?.moneylineBooksByGame[plan.game.providerGameId] ?? [],
      theOddsApiAttempt.result?.displayBooksByGame[plan.game.providerGameId] ?? [],
      currentBooks,
      espnCurrentBooks,
    );
    const displayBooks = retainLatestCfbNamedBookMarkets(
      freshDisplayBooks,
      captureHistoryDisplayBooksByGame.get(plan.game.providerGameId) ?? [],
    );
    const current = preferredCfbTargetBook(currentBooks);
    const historicalOpening = preferredCfbTargetBook(
      theOddsApiHistoricalOpeningAttempt.result?.booksByGame[plan.game.providerGameId] ?? [],
    );
    const providerOpening = trustedCfbSourceBook(plan.game, slate.openingOddsByGame[plan.game.providerGameId] ?? null);
    const operationalOpening = providerOpening
      ? { provenance: "provider_opening" as const, capturedAt: providerOpening.observedAt, quote: providerOpening }
      : historicalOpening
        ? { provenance: "first_observed" as const, capturedAt: historicalOpening.observedAt, quote: historicalOpening }
        : trustedCfbOperationalOpening(plan.game, priorOpening.get(plan.game.providerGameId) ?? null) ?? (current ? { provenance: "first_observed" as const, capturedAt: current.observedAt, quote: current } : null);
    const movementCurrent = currentCfbMovementContextBook(currentBooks, operationalOpening);
    const baseAwayQuarterbacks = requiredQuarterbacks(quarterbackContext, plan.game.away.id, plan.game.away.abbreviation, args.now);
    const baseHomeQuarterbacks = requiredQuarterbacks(quarterbackContext, plan.game.home.id, plan.game.home.abbreviation, args.now);
    const previousVerifiedAvailability = latestByGame.get(plan.game.providerGameId)?.payload.availability.verifiedQuarterback ?? null;
    const previousInjuryReport = latestVerifiedInjuryReportByGame.get(plan.game.providerGameId) ?? null;
    const injuryReport = buildCfbGameAvailability({
      game: plan.game,
      capturedAt: args.now,
      playbookRows: injuryAttempt.rows as PlaybookInjuryTeamRow[],
      conferenceReport: officialAvailabilityAttempt.result?.reportsByGame[plan.game.providerGameId] ?? null,
      publicNewsReport: espnInjuryNewsAttempt.result?.reportsByGame[plan.game.providerGameId] ?? null,
      nationalReport: sportsDataIoAvailabilityAttempt.result?.reportsByGame[plan.game.providerGameId] ?? null,
      previous: previousInjuryReport,
    });
    const usingLastKnownInjuryReport = previousInjuryReport !== null && injuryReport === previousInjuryReport;
    const freshProviderAvailability = playbookCfbQuarterbackAvailability({
      game: plan.game,
      away: baseAwayQuarterbacks,
      home: baseHomeQuarterbacks,
      injuryRows: injuryAttempt.rows as PlaybookInjuryTeamRow[],
      capturedAt: args.now,
      previousEvidence: previousVerifiedAvailability,
    });
    const freshReportedAvailability = reportedCfbQuarterbackAvailability({
      game: plan.game,
      away: baseAwayQuarterbacks,
      home: baseHomeQuarterbacks,
      // Conference reports provide honest continuity in the existing injury
      // panel, but are not model inputs until a release-pure promotion and
      // demotion replay validates that authority. Paid Playbook evidence keeps
      // the existing production projection and grade behavior.
      report: cfbAvailabilityReportForModel(injuryReport),
      capturedAt: args.now,
      previousEvidence: previousVerifiedAvailability,
    });
    const retainedProviderAvailability = retainCfbVerifiedAvailability(
      freshProviderAvailability ?? freshReportedAvailability,
      previousVerifiedAvailability,
    );
    const quarterbackAvailability = applyVerifiedCfbQuarterbackAvailability({
      game: plan.game,
      away: baseAwayQuarterbacks,
      home: baseHomeQuarterbacks,
      providerEvidence: retainedProviderAvailability,
    });
    const awayQuarterbacks = quarterbackAvailability.away;
    const homeQuarterbacks = quarterbackAvailability.home;
    const weather = weatherByGame.get(plan.game.providerGameId)!.snapshot;
    const playbookEvidence = resolveCfbPlaybookEvidence({ game: plan.game, lines, splits });
    const previousMarket = latestByGame.get(plan.game.providerGameId)?.payload.market ?? null;
    const collegeFootballDataLine = collegeFootballDataAttempt.result?.contextLineByGame[plan.game.providerGameId] ?? null;
    const playbookLine = retainLatestCfbPlaybookObservation(
      playbookEvidence
        ? normalizeCfbPlaybookLine(playbookEvidence.lineRow, args.now)
        : collegeFootballDataLine
          ? { ...collegeFootballDataLine, sourceTier: "named_book_line" }
          : null,
      previousMarket?.playbookLine ?? null,
    );
    const espnReferenceLine = espnReferenceAttempt.result.linesByGame[plan.game.providerGameId] ??
      latestByGame.get(plan.game.providerGameId)?.payload.market.espnReferenceLine ?? null;
    const playbookSplits = retainLatestCfbPlaybookObservation(
      playbookEvidence ? normalizeCfbPlaybookSplits(playbookEvidence.splitRow, args.now) : null,
      previousMarket?.playbookSplits ?? null,
    );
    const priorSpreadSplits = captureHistorySpreadSplitsByGame.get(plan.game.providerGameId) ?? [];
    const freshSharpApiSplits = sharpSplitsAttempt.result?.recordsByGame[plan.game.providerGameId] ?? [];
    // A provider omission must not erase the last verified fallback. Preserve
    // its original timestamp so the existing sport-specific freshness gates
    // can exclude it from forecast arbitration after 120 minutes while the
    // member split section remains continuous until a fresher observation
    // silently replaces it.
    const sharpApiSplits = freshSharpApiSplits.length > 0
      ? freshSharpApiSplits
      : previousMarket?.sharpApiSplits ?? [];
    // The owner separated the market-reader promotion from this provider
    // migration. Preserve every legacy SharpAPI row's incumbent behavior, but
    // keep new Owls rows display/evidence-only until that separate release.
    const modelSharpSplits = cfbModelSharpSplits({
      rows: sharpApiSplits,
      providerGameId: plan.game.providerGameId,
      kickoffAt: plan.game.scheduledStart,
      evaluatedAt: args.now,
    });
    const sharpApiSplitsStatus = sharpSplitsAttempt.result === null
      ? "request_failed" as const
      : freshSharpApiSplits.length > 0
        ? "matched" as const
        : "event_not_published" as const;
    const gradeBooks = (owlsAttempt.result?.gradeBooksByGame[plan.game.providerGameId] ?? [])
      .filter(book => Date.parse(book.observedAt) <= owlsReceivedAt && Date.parse(book.observedAt) < Date.parse(plan.game.scheduledStart));
    const capturedAt = latestCfbPayloadTimestamp({
      runStartedAt: args.now,
      books: [...currentBooks, ...displayBooks, ...gradeBooks],
      sharpApiSplits: modelSharpSplits,
    });
    const effectiveT60LagMinutes = plan.stage === "t60" && plan.cutoffAt
      ? Math.max(0, (Date.parse(capturedAt) - Date.parse(plan.cutoffAt)) / 60_000)
      : plan.t60LagMinutes;
    const weeklyForecast = weeklyForecasts.get(plan.game.providerGameId);
    if (!weeklyForecast) throw new Error(`CFB professional forecast missing for ${plan.game.providerGameId}.`);
    const outcomeAnchor = resolveCfbCanonicalMarketAnchor({
      books: currentBooks,
      contextLines: {
        homeSpread: playbookLine?.homeSpread ?? null,
        totalLine: playbookLine?.total ?? null,
      },
    });
    const forecastWithoutWeather = outcomeAnchor
      ? buildCfbMarketSharpAwareForecast({
          independentForecast: weeklyForecast.forecast,
          anchor: outcomeAnchor,
          current: movementCurrent,
          operationalOpening,
          sharpSplits: modelSharpSplits,
          playbookLine,
          publicSplits: playbookSplits,
          priorSpreadSplits,
          evaluatedAt: capturedAt,
        })
      : weeklyForecast.forecast;
    const baseForecast = outcomeAnchor && weather.independentTotalAdjustmentPoints < 0
      ? buildCfbMarketSharpAwareForecast({
          independentForecast: weeklyForecast.forecast,
          anchor: outcomeAnchor,
          current: movementCurrent,
          operationalOpening,
          sharpSplits: modelSharpSplits,
          playbookLine,
          publicSplits: playbookSplits,
          priorSpreadSplits,
          kickoffWeather: weather,
          evaluatedAt: capturedAt,
        })
      : forecastWithoutWeather;
    const weatherAdjustment = outcomeAnchor
      ? (baseForecast as CfbMarketSharpAwareForecast).weatherAdjustment
      : null;
    const healthHolds = [
      ...(plan.stage === "t60" && (effectiveT60LagMinutes ?? Infinity) > CFB_T60_MAX_CAPTURE_LAG_MINUTES ? ["t60_capture_late"] : []),
      ...(weeklyForecast.featureHealth.awayProfile === "neutral_imputation" ? ["away_model_team_profile_unavailable"] : []),
      ...(weeklyForecast.featureHealth.homeProfile === "neutral_imputation" ? ["home_model_team_profile_unavailable"] : []),
      ...cfbMarketAnchorHealthHolds(outcomeAnchor),
    ];
    const independentPriceLaneEnabled = !args.auditDisableIndependentPriceLane && !outcomeAnchor &&
      healthHolds.every((hold) => hold === "authoritative_market_anchor_unavailable");
    const decisionHealthHolds = independentPriceLaneEnabled
      ? healthHolds.filter((hold) => hold !== "authoritative_market_anchor_unavailable")
      : healthHolds;
    const fixedEvaluatedSportsbookByMarket = outcomeAnchor && weather.independentTotalAdjustmentPoints < 0
      ? Object.fromEntries(applyCfbMarketSharpAwareGrades({
          bundle: buildCfbV1DecisionBundle({
            priceContextPolicy: "legacy_three_book_consensus",
            providerGameId: plan.game.providerGameId,
            awayTeam: plan.game.away.abbreviation,
            homeTeam: plan.game.home.abbreviation,
            gameStartsAt: plan.game.scheduledStart,
            comparableCurrentBooks: currentBooks,
            stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" : "unlocked",
            evaluatedAt: capturedAt,
            lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
            healthHolds: decisionHealthHolds,
            forecast: forecastWithoutWeather,
            contextLines: { homeSpread: playbookLine?.homeSpread ?? null, totalLine: playbookLine?.total ?? null },
          }),
          homeTeam: plan.game.home.abbreviation,
          sharpSplits: modelSharpSplits,
          playbookLine,
          publicSplits: playbookSplits,
          operationalOpening,
          current: movementCurrent,
        }).evaluatedBets.map((decision) => [decision.market, decision.evaluatedQuote.sportsbook]))
      : undefined;
    const readerSeedBundle = buildCfbV1DecisionBundle({
      providerGameId: plan.game.providerGameId,
      awayTeam: plan.game.away.abbreviation,
      homeTeam: plan.game.home.abbreviation,
      gameStartsAt: plan.game.scheduledStart,
      comparableCurrentBooks: currentBooks,
      supplementalGradingBooks: gradeBooks,
      stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" : "unlocked",
      evaluatedAt: capturedAt,
      lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
      healthHolds: decisionHealthHolds,
      forecast: baseForecast,
      contextLines: {
        homeSpread: playbookLine?.homeSpread ?? null,
        totalLine: playbookLine?.total ?? null,
      },
      fixedEvaluatedSportsbookByMarket,
    });
    const readerEvaluatedSportsbookByMarket: Partial<Record<CfbV1Market, string>> = {
      ...fixedEvaluatedSportsbookByMarket,
      ...Object.fromEntries(readerSeedBundle.evaluatedBets.map((decision) =>
        [decision.market, decision.evaluatedQuote.sportsbook])),
    };
    const readerSpreadDecision = readerSeedBundle.evaluatedBets.find((decision) => decision.market === "spread") ?? null;
    const readerSpreadLine = readerSpreadDecision?.evaluatedQuote.line ?? null;
    const readerHomeSpread = readerSpreadLine === null || readerSpreadDecision === null
      ? null
      : readerSpreadDecision.side === plan.game.home.abbreviation ||
          readerSpreadDecision.side.startsWith(`${plan.game.home.abbreviation} `)
        ? readerSpreadLine
        : -readerSpreadLine;
    const readerTotalLine = readerSeedBundle.evaluatedBets.find((decision) => decision.market === "total")
      ?.evaluatedQuote.line ?? null;
    const captureCurrentBooks = captureBooksWithSharpBooks(
      currentBooks,
      circaAttempt.result?.booksByGame[plan.game.providerGameId] ?? [],
    );
    const captureOpeningBooks = [
      ...trustedCfbSourceBooks(plan.game, slate.openingOddsComparableBooksByGame[plan.game.providerGameId] ?? []),
      ...(theOddsApiHistoricalOpeningAttempt.result?.booksByGame[plan.game.providerGameId] ?? []),
      ...(captureHistoryBooksByGame.get(plan.game.providerGameId) ?? []),
    ];
    const marketReaderObservation = buildCfbForwardMarketReaderObservation({
      capturedAt,
      currentBooks: captureCurrentBooks,
      openingBooks: captureOpeningBooks,
      operationalOpening: operationalOpening?.quote ?? null,
      decisions: readerSeedBundle.evaluatedBets,
      homeTeam: plan.game.home.abbreviation,
      playbookSplits,
      sharpApiSplits: modelSharpSplits,
    });
    const marketReader = args.auditDisableCompleteMarketReader ? {
      forecast: baseForecast,
      marginShiftPoints: 0,
      totalShiftPoints: 0,
      totalSideFlipped: false,
      marginEvidenceAvailable: false,
      totalEvidenceAvailable: false,
      namedMarginStatus: "missing" as const,
      namedTotalStatus: "missing" as const,
      marginPressureReactionConflict: false,
      totalPressureReactionConflict: false,
      totalEvidenceRoute: "independent" as const,
      receipt: {
        release: CFB_COMPLETE_MARKET_READER_RELEASE,
        prior: "independent_pmf" as const,
        publicSplitAuthority: 0 as const,
        maximumInnovationsPerAxis: 1 as const,
        targetExcludedSportsbooks: {},
        ledger: [],
        margin: { disposition: "missing" as const, applied: false },
        total: { disposition: "missing" as const, applied: false },
        pressureReactionConflict: { margin: false, total: false },
      },
    } : applyCfbTeamMarginReader({
      context: marginLearning.context,
      asOf: capturedAt,
      homeId: plan.game.home.id,
      awayId: plan.game.away.id,
      forecast: baseForecast,
      independentForecast: weeklyForecast.forecast,
      histories: marketHistoryByGame.get(plan.game.providerGameId) ?? [],
      currentObservation: marketReaderObservation,
      kickoffAt: plan.game.scheduledStart,
      awayFbs: plan.game.away.fbs,
      homeFbs: plan.game.home.fbs,
      awayConferenceId: plan.game.away.conferenceId,
      homeConferenceId: plan.game.home.conferenceId,
      evaluatedLines: {
        homeSpread: readerHomeSpread,
        total: readerTotalLine,
      },
      evaluatedSportsbooks: Object.fromEntries(
        readerSeedBundle.evaluatedBets.map((decision) =>
          [decision.market, decision.evaluatedQuote.sportsbook]),
      ),
    });
    const coherentMarketReader = args.auditDisableNearTiePmfCoherence
      ? { forecast: marketReader.forecast, applied: false as const, reason: "already_coherent" as const }
      : reconcileCfbNearTiePmfWinnerCoherence(marketReader.forecast);
    const conditionalTotal = buildCfbConditionalTotalDecision({
      learningContext: totalLearning.context,
      independentWeather: baseForecast,
      rawIndependent: weeklyForecast.forecast,
      decision: {
        providerGameId: plan.game.providerGameId,
        awayTeam: plan.game.away.abbreviation,
        homeTeam: plan.game.home.abbreviation,
        gameStartsAt: plan.game.scheduledStart,
        comparableCurrentBooks: currentBooks,
        supplementalGradingBooks: gradeBooks,
        stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" : "unlocked",
        evaluatedAt: capturedAt,
        lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
        healthHolds: decisionHealthHolds,
        forecast: coherentMarketReader.forecast,
        contextLines: { homeSpread: playbookLine?.homeSpread ?? null, totalLine: playbookLine?.total ?? null },
        fixedEvaluatedSportsbookByMarket: readerEvaluatedSportsbookByMarket,
      },
    });
    const forecast = conditionalTotal.forecast;
    const decisionBundle = conditionalTotal.bundle;
    const coordinatorEvaluatedSportsbooks: Partial<Record<CfbV1Market, string>> = Object.fromEntries(
      decisionBundle.evaluatedBets.map((decision) => [decision.market, decision.evaluatedQuote.sportsbook]),
    );
    // The r2 coordinator remains visible as a frozen diagnostic. The complete
    // product replay proved that applying it after the current independent
    // model and professional market reader destroys net winner accuracy. Keep
    // the reader forecast authoritative while recording every would-be cross
    // so a replacement can be trained and qualified without hiding evidence.
    const finalWinnerCoordinator = applyCfbFinalWinnerCoordinator({
      forecast,
      game: plan.game,
      completedGames: priorResults.games,
      advancedGames: advancedState.state?.games ?? [],
      currentBooks,
      evaluatedSportsbookByMarket: coordinatorEvaluatedSportsbooks,
      histories: marketHistoryByGame.get(plan.game.providerGameId) ?? [],
      currentObservation: marketReaderObservation,
    });
    const finalizeGrades = (
      bundle: CfbV1DecisionBundle,
      gradeReader: typeof applyCfbMarketSharpAwareGrades = applyCfbMarketSharpAwareGrades,
      gradeSharpSplits: CfbSharpApiSplitRecord[] = modelSharpSplits,
    ) => {
      const marketAwareDecisions = outcomeAnchor || independentPriceLaneEnabled
        ? gradeReader({
            bundle,
            homeTeam: plan.game.home.abbreviation,
            sharpSplits: gradeSharpSplits,
            playbookLine,
            publicSplits: playbookSplits,
            operationalOpening,
            current: movementCurrent,
          })
        : bundle;
      const availabilityAwareDecisionBundle = applyCfbVerifiedAvailabilityGradeCap({
        bundle: marketAwareDecisions,
        availability: quarterbackAvailability.availability,
      });
      const priceLaneDecisionBundle = applyCfbIndependentPriceCorroborationLane({
        bundle: availabilityAwareDecisionBundle,
        enabled: independentPriceLaneEnabled,
      });
      const publishedHealthHolds = independentPriceLaneEnabled && priceLaneDecisionBundle.evaluatedBets.length > 0
        ? decisionHealthHolds
        : healthHolds;
      const fullDecisionBundle = applyCfbSelectiveParlayLeanProfile({
        bundle: priceLaneDecisionBundle,
        verifiedInjuryReport: injuryReport !== null,
        healthHolds: publishedHealthHolds,
      });
      return { fullDecisionBundle:{...fullDecisionBundle,evaluatedBets:fullDecisionBundle.evaluatedBets.map(decision=>({...decision,grade:qualifyMoneylinePrice(decision.market,decision.evaluatedQuote.price,decision.grade)}))}, publishedHealthHolds };
    };
    const { fullDecisionBundle, publishedHealthHolds } = finalizeGrades(decisionBundle);
    if (args.auditIncumbentCausalReader && args.auditCausalReaderComparison) {
      const frozenInput = structuredClone({
        providerGameId: plan.game.providerGameId,
        awayTeam: plan.game.away.abbreviation,
        homeTeam: plan.game.home.abbreviation,
        gameStartsAt: plan.game.scheduledStart,
        awayFbs: plan.game.away.fbs,
        homeFbs: plan.game.home.fbs,
        awayConferenceId: plan.game.away.conferenceId,
        homeConferenceId: plan.game.home.conferenceId,
        stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" as const : "unlocked" as const,
        lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
        evaluatedAt: capturedAt,
        decisionHealthHolds,
        independentForecast: weeklyForecast.forecast,
        outcomeAnchor,
        currentBooks,
        supplementalGradingBooks: gradeBooks,
        movementCurrent,
        operationalOpening,
        playbookLine,
        playbookSplits,
        priorSpreadSplits,
        allSharpSplits: sharpApiSplits,
        weather,
        histories: marketHistoryByGame.get(plan.game.providerGameId) ?? [],
        captureCurrentBooks,
        captureOpeningBooks,
      });
      deepFreezeCfbAuditValue(frozenInput);
      const inputSha256 = createHash("sha256").update(JSON.stringify(frozenInput)).digest("hex");
      const evaluate = (implementation: CfbCausalReaderAuditImplementation): CfbV1DecisionBundle => {
        const auditSharpSplits = implementation.modelSharpSplits(frozenInput.allSharpSplits, {
          providerGameId: frozenInput.providerGameId,
          kickoffAt: frozenInput.gameStartsAt,
          evaluatedAt: frozenInput.evaluatedAt,
        });
        const auditForecastWithoutWeather = frozenInput.outcomeAnchor
          ? implementation.buildMarketForecast({
              independentForecast: frozenInput.independentForecast,
              anchor: frozenInput.outcomeAnchor,
              current: frozenInput.movementCurrent,
              operationalOpening: frozenInput.operationalOpening,
              sharpSplits: auditSharpSplits,
              playbookLine: frozenInput.playbookLine,
              publicSplits: frozenInput.playbookSplits,
              priorSpreadSplits: frozenInput.priorSpreadSplits,
              evaluatedAt: frozenInput.evaluatedAt,
            })
          : frozenInput.independentForecast;
        const auditBaseForecast = frozenInput.outcomeAnchor && frozenInput.weather.independentTotalAdjustmentPoints < 0
          ? implementation.buildMarketForecast({
              independentForecast: frozenInput.independentForecast,
              anchor: frozenInput.outcomeAnchor,
              current: frozenInput.movementCurrent,
              operationalOpening: frozenInput.operationalOpening,
              sharpSplits: auditSharpSplits,
              playbookLine: frozenInput.playbookLine,
              publicSplits: frozenInput.playbookSplits,
              priorSpreadSplits: frozenInput.priorSpreadSplits,
              kickoffWeather: frozenInput.weather,
              evaluatedAt: frozenInput.evaluatedAt,
            })
          : auditForecastWithoutWeather;
        const auditFixedEvaluatedSportsbookByMarket = frozenInput.outcomeAnchor &&
          frozenInput.weather.independentTotalAdjustmentPoints < 0
          ? Object.fromEntries(implementation.applyMarketGrades({
              bundle: buildCfbV1DecisionBundle({
                priceContextPolicy: "legacy_three_book_consensus",
                providerGameId: frozenInput.providerGameId,
                awayTeam: frozenInput.awayTeam,
                homeTeam: frozenInput.homeTeam,
                gameStartsAt: frozenInput.gameStartsAt,
                comparableCurrentBooks: frozenInput.currentBooks,
                stage: frozenInput.stage,
                evaluatedAt: frozenInput.evaluatedAt,
                lockedAt: frozenInput.lockedAt,
                healthHolds: frozenInput.decisionHealthHolds,
                forecast: auditForecastWithoutWeather,
                contextLines: {
                  homeSpread: frozenInput.playbookLine?.homeSpread ?? null,
                  totalLine: frozenInput.playbookLine?.total ?? null,
                },
              }),
              homeTeam: frozenInput.homeTeam,
              sharpSplits: auditSharpSplits,
              playbookLine: frozenInput.playbookLine,
              publicSplits: frozenInput.playbookSplits,
              operationalOpening: frozenInput.operationalOpening,
              current: frozenInput.movementCurrent,
            }).evaluatedBets.map((decision) => [decision.market, decision.evaluatedQuote.sportsbook]))
          : undefined;
        const auditReaderSeedBundle = buildCfbV1DecisionBundle({
          providerGameId: frozenInput.providerGameId,
          awayTeam: frozenInput.awayTeam,
          homeTeam: frozenInput.homeTeam,
          gameStartsAt: frozenInput.gameStartsAt,
          comparableCurrentBooks: frozenInput.currentBooks,
          supplementalGradingBooks: frozenInput.supplementalGradingBooks,
          stage: frozenInput.stage,
          evaluatedAt: frozenInput.evaluatedAt,
          lockedAt: frozenInput.lockedAt,
          healthHolds: frozenInput.decisionHealthHolds,
          forecast: auditBaseForecast,
          contextLines: {
            homeSpread: frozenInput.playbookLine?.homeSpread ?? null,
            totalLine: frozenInput.playbookLine?.total ?? null,
          },
          fixedEvaluatedSportsbookByMarket: auditFixedEvaluatedSportsbookByMarket,
        });
        const auditEvaluatedSportsbookByMarket: Partial<Record<CfbV1Market, string>> = {
          ...auditFixedEvaluatedSportsbookByMarket,
          ...Object.fromEntries(auditReaderSeedBundle.evaluatedBets.map((decision) =>
            [decision.market, decision.evaluatedQuote.sportsbook])),
        };
        const auditSpreadDecision = auditReaderSeedBundle.evaluatedBets.find((decision) => decision.market === "spread") ?? null;
        const auditSpreadLine = auditSpreadDecision?.evaluatedQuote.line ?? null;
        const auditHomeSpread = auditSpreadLine === null || auditSpreadDecision === null
          ? null
          : auditSpreadDecision.side === frozenInput.homeTeam || auditSpreadDecision.side.startsWith(`${frozenInput.homeTeam} `)
            ? auditSpreadLine
            : -auditSpreadLine;
        const auditTotalLine = auditReaderSeedBundle.evaluatedBets.find((decision) => decision.market === "total")
          ?.evaluatedQuote.line ?? null;
        const auditObservation = buildCfbForwardMarketReaderObservation({
          capturedAt: frozenInput.evaluatedAt,
          currentBooks: frozenInput.captureCurrentBooks,
          openingBooks: frozenInput.captureOpeningBooks,
          operationalOpening: frozenInput.operationalOpening?.quote ?? null,
          decisions: auditReaderSeedBundle.evaluatedBets,
          homeTeam: frozenInput.homeTeam,
          playbookSplits: frozenInput.playbookSplits,
          sharpApiSplits: auditSharpSplits,
        });
        const auditMarketReader = implementation.applyCompleteReader({
          forecast: auditBaseForecast,
          independentForecast: frozenInput.independentForecast,
          histories: frozenInput.histories,
          currentObservation: auditObservation,
          kickoffAt: frozenInput.gameStartsAt,
          awayFbs: frozenInput.awayFbs,
          homeFbs: frozenInput.homeFbs,
          awayConferenceId: frozenInput.awayConferenceId,
          homeConferenceId: frozenInput.homeConferenceId,
          evaluatedLines: { homeSpread: auditHomeSpread, total: auditTotalLine },
          evaluatedSportsbooks: auditEvaluatedSportsbookByMarket,
        });
        const auditForecast = reconcileCfbNearTiePmfWinnerCoherence(auditMarketReader.forecast).forecast;
        const auditDecisionBundle = buildCfbConditionalTotalDecision({
          learningContext: totalLearning.context,
          independentWeather: auditBaseForecast,
          rawIndependent: frozenInput.independentForecast,
          decision: {
          providerGameId: frozenInput.providerGameId,
          awayTeam: frozenInput.awayTeam,
          homeTeam: frozenInput.homeTeam,
          gameStartsAt: frozenInput.gameStartsAt,
          comparableCurrentBooks: frozenInput.currentBooks,
          supplementalGradingBooks: frozenInput.supplementalGradingBooks,
          stage: frozenInput.stage,
          evaluatedAt: frozenInput.evaluatedAt,
          lockedAt: frozenInput.lockedAt,
          healthHolds: frozenInput.decisionHealthHolds,
          forecast: auditForecast,
          contextLines: {
            homeSpread: frozenInput.playbookLine?.homeSpread ?? null,
            totalLine: frozenInput.playbookLine?.total ?? null,
          },
          fixedEvaluatedSportsbookByMarket: auditEvaluatedSportsbookByMarket,
          },
        }).bundle;
        return finalizeGrades(auditDecisionBundle, implementation.applyMarketGrades, auditSharpSplits).fullDecisionBundle;
      };
      const candidateReplay = evaluate({
        label: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
        modelSharpSplits: (rows, context) => cfbModelSharpSplits({ rows, ...context }),
        buildMarketForecast: buildCfbMarketSharpAwareForecast,
        applyCompleteReader: applyCfbCompleteMarketReader,
        applyMarketGrades: applyCfbMarketSharpAwareGrades,
      });
      if (JSON.stringify(candidateReplay) !== JSON.stringify(fullDecisionBundle)) {
        throw new Error(`CFB candidate same-input replay diverged from the authoritative writer for ${plan.game.providerGameId}.`);
      }
      args.auditCausalReaderComparison({
        providerGameId: plan.game.providerGameId,
        inputSha256,
        incumbentLabel: args.auditIncumbentCausalReader.label,
        candidateLabel: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
        incumbent: evaluate(args.auditIncumbentCausalReader),
        candidate: candidateReplay,
      });
    }
    if (args.auditOwlsGradeComparison) {
      const baseline = buildCfbV1DecisionBundle({
        providerGameId: plan.game.providerGameId, awayTeam: plan.game.away.abbreviation,
        homeTeam: plan.game.home.abbreviation, gameStartsAt: plan.game.scheduledStart,
        comparableCurrentBooks: currentBooks, forecast, evaluatedAt: capturedAt,
        stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" : "unlocked",
        lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
        healthHolds: decisionHealthHolds,
        contextLines: { homeSpread: playbookLine?.homeSpread ?? null, totalLine: playbookLine?.total ?? null },
        fixedEvaluatedSportsbookByMarket,
      });
      args.auditOwlsGradeComparison({ providerGameId: plan.game.providerGameId, before: finalizeGrades(baseline).fullDecisionBundle, after: fullDecisionBundle });
    }
    if (args.auditPriceContextComparison) {
      const baseline = buildCfbV1DecisionBundle({
        providerGameId: plan.game.providerGameId,
        awayTeam: plan.game.away.abbreviation,
        homeTeam: plan.game.home.abbreviation,
        gameStartsAt: plan.game.scheduledStart,
        comparableCurrentBooks: currentBooks,
        supplementalGradingBooks: gradeBooks,
        forecast,
        evaluatedAt: capturedAt,
        stage: plan.stage === "t60" && decisionHealthHolds.length === 0 ? "t60_locked" : "unlocked",
        lockedAt: plan.stage === "t60" && decisionHealthHolds.length === 0 ? capturedAt : null,
        healthHolds: decisionHealthHolds,
        priceContextPolicy: "legacy_three_book_consensus",
        contextLines: { homeSpread: playbookLine?.homeSpread ?? null, totalLine: playbookLine?.total ?? null },
        fixedEvaluatedSportsbookByMarket,
      });
      args.auditPriceContextComparison({
        providerGameId: plan.game.providerGameId,
        before: finalizeGrades(baseline).fullDecisionBundle,
        after: fullDecisionBundle,
      });
    }
    const decisions = publishCfbForwardDecisionBundle(fullDecisionBundle, playbookLine, espnReferenceLine, {
      spread: preferredCfbContextBook(displayBooks, "spread"),
      total: preferredCfbContextBook(displayBooks, "total"),
    });
    assertFootballCrossMarketCoherence({
      sport: "cfb",
      providerGameId: plan.game.providerGameId,
      awayTeam: plan.game.away.abbreviation,
      homeTeam: plan.game.home.abbreviation,
      forecast: {
        expectedAwayPoints: forecast.expectedAwayPoints,
        expectedHomePoints: forecast.expectedHomePoints,
        representativeScore: forecast.representativeScore,
        awayWinProbability: 1 - forecast.homeWinProbability,
        homeWinProbability: forecast.homeWinProbability,
        pmf: forecast.pmf,
      },
      decisions: decisions.evaluatedBets.map((decision) => ({
        ...decision,
        executionStatus: decision.gradeAdjustment?.executionStatus,
      })),
      unavailableMarkets: decisions.heldMarkets.map((market) => market.market),
      requireDecisionSideFromForecast: true,
      allowPmfVerifiedProbabilityEndpoints: true,
      publicScoreDirectionTolerancePoints: CFB_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS,
      allowForecastSideCalibrationFamilies: [],
      cfbNativeTotalSideAuthority: conditionalTotal.receipt.applied,
    });
    const finalTotalReceipt = bindCfbConditionalTotalContract(conditionalTotal.receipt, forecast,
      decisions.evaluatedBets.find(decision => decision.market === "total")?.evaluatedQuote.line ?? decisions.marketOutlooks?.total?.line ?? null);
    const targetExcludedConsensusReady = decisions.evaluatedBets.length === 3 &&
      decisions.evaluatedBets.every((decision) => decision.consensus.source === "target_excluded_same_line_named_books");
    const payload: CfbForwardEvidencePayload = {
      schemaRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
      collectorRelease: CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
      memberRelease: CFB_FORWARD_MEMBER_RELEASE,
      runId: args.runId,
      season: args.season,
      week: plan.game.providerWeek,
      slateGameCount: releaseSlateGameCount,
      stage: plan.stage,
      captureTiming: plan.captureTiming,
      capturedAt,
      cutoffAt: plan.cutoffAt,
      t60LagMinutes: effectiveT60LagMinutes,
      game: plan.game,
      market: {
        ...(cfbPrimaryPriceIntegrityReceipt(plan.game) ? { primaryPriceIntegrity: cfbPrimaryPriceIntegrityReceipt(plan.game)! } : {}),
        supplementalGradingBooks: gradeBooks,
        current,
        currentBooks,
        displayBooks,
        providerOpening,
        operationalOpening,
        playbookLine,
        espnReferenceLine,
        playbookSplits,
        sharpApiOddsRelease: null,
        sharpApiSplits,
        sharpSplitsProvider: freshSharpApiSplits.some((row) => row.provider === "owls") ? "owls" : "sharpapi",
        sharpApiSplitsStatus,
        sharpApiSplitsError: sharpSplitsAttempt.error,
      },
      quarterbacks: { away: awayQuarterbacks, home: homeQuarterbacks },
      availability: {
        injuryStatus: injuryReport ? "verified_report" : "provider_unavailable",
        report: injuryReport,
        verifiedQuarterback: quarterbackAvailability.availability,
        weatherStatus: weather.status,
        weather,
        note: quarterbackAvailability.availability
          ? `Source-attributed quarterback availability captured by ${quarterbackAvailability.availability.sourceAuthority}.`
          : injuryReport
            ? "A verified matchup injury report is stored; no listed expected-quarterback absence was uniquely matched."
          : venueWeatherAttempt.error
            ? `Timestamped NCAAF injury reports remain unavailable. Kickoff weather venue metadata was unavailable: ${venueWeatherAttempt.error}`
            : "Timestamped NCAAF injury reports remain unavailable. Kickoff weather uses exact Playbook venue identity and the configured game-time forecast provider when available.",
      },
      decisions,
      independentForecast: compactForecast(weeklyForecast.forecast),
      authoritativeForecast: {
        status: outcomeAnchor || fullDecisionBundle.evaluatedBets.length > 0 ? "market_sharp_applied" : "market_anchor_unavailable_hold",
        release: CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE,
        candidateRelease: CFB_MARKET_SHARP_AWARE_CANDIDATE_RELEASE,
        marketWeight: outcomeAnchor ? CFB_MARKET_SHADOW_WEIGHT : 0,
        completeMarketReaderRelease: CFB_COMPLETE_MARKET_READER_RELEASE,
        completeMarketReaderArtifactRelease: CFB_COMPLETE_MARKET_READER_ARTIFACT_RELEASE,
        marketReaderMarginShiftPoints: marketReader.marginShiftPoints,
        marketReaderTotalShiftPoints: marketReader.totalShiftPoints,
        marketReaderTotalSideFlipped: marketReader.totalSideFlipped,
        marketReaderNamedMarginStatus: marketReader.namedMarginStatus,
        marketReaderNamedTotalStatus: marketReader.namedTotalStatus,
        marketReaderTotalEvidenceRoute: marketReader.totalEvidenceRoute,
        marketReaderReceipt: marketReader.receipt,
        conditionalTotalReceipt: finalTotalReceipt,
        teamMarginReceipt: forecast.teamMarginReceipt,
        finalWinnerCoordinatorRelease: CFB_FINAL_WINNER_COORDINATOR_RELEASE,
        finalWinnerCoordinatorArtifactRelease: CFB_FINAL_WINNER_COORDINATOR_ARTIFACT_RELEASE,
        finalWinnerCoordinatorBoundaryRelease: CFB_FINAL_WINNER_COORDINATOR_BOUNDARY_RELEASE,
        finalWinnerCoordinatorApplied: false,
        finalWinnerCoordinatorWouldApply: finalWinnerCoordinator.applied,
        finalWinnerCoordinatorReason: finalWinnerCoordinator.applied
          ? "full_product_compatibility_hold"
          : finalWinnerCoordinator.reason,
        finalWinnerCoordinatorAuthority: finalWinnerCoordinator.authority,
        finalWinnerCoordinatorLearnedHomeWinProbability: finalWinnerCoordinator.learnedHomeWinProbability,
        finalWinnerCoordinatorCombinedHomeWinProbability: finalWinnerCoordinator.combinedHomeWinProbability,
        finalWinnerCoordinatorTargetMarginHome: null,
        finalWinnerCoordinatorFeatureSnapshot: finalWinnerCoordinator.featureSnapshot,
        weatherIndependentTotalAdjustmentPoints: weatherAdjustment?.appliedIndependentTotalShiftPoints ?? 0,
        weatherAuthoritativeTotalAdjustmentPoints: weatherAdjustment?.authoritativeExpectedTotalShiftPoints ?? 0,
      },
      coverage: {
        currentOdds: current !== null,
        comparableCurrentBookCount: currentBooks.length,
        currentOddsProviders: [...new Set(currentBooks.map((book) => book.provider ?? "balldontlie"))].sort(),
        sharpApiOddsFallback: sharpBooks.length > 0,
        owlsSharpCapture: (owlsAttempt.result?.booksByGame[plan.game.providerGameId]?.length ?? 0) > 0 ||
          freshSharpApiSplits.some((row) => row.provider === "owls"),
        targetExcludedConsensusReady,
        operationalOpening: operationalOpening !== null,
        playbookLine: playbookLine !== null,
        espnReferenceLine: espnReferenceLine !== null,
        playbookSplits: playbookSplits !== null,
        sharpApiSplits: sharpApiSplits.length > 0,
        activeQuarterbacks: awayQuarterbacks.activeQuarterbacks.length > 0 && homeQuarterbacks.activeQuarterbacks.length > 0,
        injuries: injuryReport !== null,
        weather: weather.status === "forecast_available" || weather.status === "controlled_indoor",
        healthHolds: publishedHealthHolds,
        availabilityWarnings: [
          ...(owlsAttempt.error ? ["owls_capture_request_failed"] : []),
          "quarterback_starter_projected_not_confirmed",
          ...(injuryReport ? [] : ["injury_feed_unavailable"]),
          ...(usingLastKnownInjuryReport ? [
            injuryAttempt.error
              ? "injury_feed_refresh_failed_using_last_known_report"
              : "injury_feed_omitted_using_last_known_report",
          ] : []),
          ...(weather.status === "forecast_available" || weather.status === "controlled_indoor" ? [] : [`venue_weather_${weather.status}`]),
          ...(sharpApiSplitsStatus === "event_not_published" ? ["owls_splits_event_not_published"] : []),
          ...(theOddsApiAttempt.result?.booksByGame[plan.game.providerGameId]?.length ? ["the_odds_api_named_book_price_fallback"] : []),
          ...(espnReferenceAttempt.result.failuresByGame[plan.game.providerGameId] ? ["espn_reference_line_unavailable"] : []),
          ...(espnReferenceCandidates.some((game) => game.providerGameId === plan.game.providerGameId) && !espnReferenceGameIds.has(plan.game.providerGameId)
            ? ["espn_reference_line_deferred"]
            : []),
        ],
      },
      requestBudget: {
        balldontlieSlate: slate.providerRequests + priorResults.providerRequests,
        balldontlieQuarterbacks: quarterbacks.providerRequests,
        playbook: 3,
        publicReference: 0,
        collegeFootballData: collegeFootballDataAttempt.result?.requests ?? 0,
        theOddsApi: theOddsApiHistoricalOpeningAttempt.requests + theOddsApiAttempt.requests,
        theOddsApiCurrent: theOddsApiAttempt.requests,
        theOddsApiCurrentAttemptedAt: theOddsApiAttempt.requests > 0 ? args.now : null,
        theOddsApiHistorical: theOddsApiHistoricalOpeningAttempt.requests,
        theOddsApiHistoricalAttemptedAt: theOddsApiHistoricalOpeningAttempt.requests > 0 ? args.now : null,
        theOddsApiCredits:
          (theOddsApiHistoricalOpeningAttempt.result?.creditsUsed ??
            (theOddsApiHistoricalOpeningAttempt.requests * CFB_THE_ODDS_API_HISTORICAL_CREDITS_PER_PULL)) +
          (theOddsApiAttempt.result?.creditsUsed ??
            (theOddsApiAttempt.requests * CFB_THE_ODDS_API_CREDITS_PER_PULL)),
        theOddsApiCurrentCredits:
          theOddsApiAttempt.result?.creditsUsed ??
          (theOddsApiAttempt.requests * CFB_THE_ODDS_API_CREDITS_PER_PULL),
        theOddsApiHistoricalCredits:
          theOddsApiHistoricalOpeningAttempt.result?.creditsUsed ??
          (theOddsApiHistoricalOpeningAttempt.requests * CFB_THE_ODDS_API_HISTORICAL_CREDITS_PER_PULL),
        theOddsApiRemainingCredits:
          theOddsApiAttempt.result?.creditsRemaining ??
          theOddsApiHistoricalOpeningAttempt.result?.creditsRemaining ??
          theOddsApiNeed.lastRemainingCredits,
        officialAvailability: officialAvailabilityAttempt.result?.requests ?? 0,
        espnInjuryNews: espnInjuryNewsAttempt.result?.requests ?? 0,
        sportsDataIoAvailability: sportsDataIoAvailabilityAttempt.result?.requests ?? 0,
        espnReference: espnReferenceAttempt.result.requests + (espnCurrentOddsAttempt.result?.requests ?? 0),
        sharpApiOdds: 0,
        sharpApiSplits: 0,
        owls: circaAttempt.requests,
        weather: weatherRequests,
        totalMaximum: slate.providerRequests + priorResults.providerRequests + quarterbacks.providerRequests + circaAttempt.requests + weatherRequests + espnReferenceAttempt.result.requests + (espnCurrentOddsAttempt.result?.requests ?? 0) + (collegeFootballDataAttempt.result?.requests ?? 0) + theOddsApiHistoricalOpeningAttempt.requests + theOddsApiAttempt.requests + (officialAvailabilityAttempt.result?.requests ?? 0) + (espnInjuryNewsAttempt.result?.requests ?? 0) + (sportsDataIoAvailabilityAttempt.result?.requests ?? 0) + advancedState.requests + 4,
      },
    };
    const contextualEvidenceCapture = buildCfbForwardContextCapture({
      payload,
      captureCurrentBooks,
      independentForecast: weeklyForecast.forecast,
      independentRelease: CFB_V1_WEEKLY_RUNTIME_RELEASE,
      authoritativeForecast: forecast,
      openingBooks: captureOpeningBooks,
    });
    const completedPayload = {
      ...payload,
      ...(contextualEvidenceCapture ? { contextualEvidenceCapture } : {}),
    };
    auditForecasts.push({
      providerGameId: plan.game.providerGameId,
      payload: completedPayload,
      decisionBundle: fullDecisionBundle,
    });
    return completedPayload;
  });
  args.auditPayloads?.(payloads);
  args.auditForecasts?.(auditForecasts);
  const write = await appendCfbForwardEvidence({ client: args.client, runId: args.runId, payloads, apply: args.apply });
  const memberSnapshot = await refreshCompactMemberSnapshot({ client: args.client, existing: allExisting, marketHistory, payloads, season: args.season, now: args.now, apply: args.apply });
  const tracking = await writeOfficialTrackingSafely({
    client: args.client,
    candidates: cfbTrackingCandidatesForRun(allExisting, payloads, args.now),
    apply: args.apply,
    metadata: writerEvidence.metadata,
    balldontlieApiKey: args.balldontlieApiKey,
    now: args.now,
    priorGamesByWindow: new Map([[window.boardStartDate, priorResults.games]]),
  });
  const decisions = payloads.flatMap((payload) => payload.decisions.evaluatedBets);
  return {
    writerRelease: CFB_FORWARD_WRITER_RELEASE,
    collected: true,
    collectionReason: need.reason,
    proposed: write.proposed,
    inserted: write.inserted,
    games: games.length,
    stages: stageCounts(payloads),
    publishedEvaluations: decisions.length,
    publishedBestAngles: decisions.filter((row) => row.grade === "Best Angle").length,
    publishedLeans: decisions.filter((row) => row.grade === "Lean").length,
    publishedWatchlists: decisions.filter((row) => row.grade === "Watchlist").length,
    publishedNoPlays: decisions.filter((row) => row.grade === "No Play").length,
    heldMarkets: payloads.reduce((sum, payload) => sum + payload.decisions.heldMarkets.length, 0),
    apiCallsMaximum: slate.providerRequests + priorResults.providerRequests + quarterbacks.providerRequests + circaAttempt.requests + weatherRequests + espnReferenceAttempt.result.requests + (espnCurrentOddsAttempt.result?.requests ?? 0) + (collegeFootballDataAttempt.result?.requests ?? 0) + theOddsApiHistoricalOpeningAttempt.requests + theOddsApiAttempt.requests + (officialAvailabilityAttempt.result?.requests ?? 0) + (espnInjuryNewsAttempt.result?.requests ?? 0) + (sportsDataIoAvailabilityAttempt.result?.requests ?? 0) + advancedState.requests + tracking.trackingProviderRequests + 4,
    healthHolds: [...new Set([
      ...payloads.flatMap((payload) => payload.coverage.healthHolds),
      ...(espnReferenceAttempt.error ? ["espn_reference_line_request_failed"] : []),
      ...(theOddsApiHistoricalOpeningAttempt.error ? ["the_odds_api_historical_opening_request_failed"] : []),
      ...(espnReferenceCandidates.length > espnReferenceGames.length ? ["espn_reference_line_deferred"] : []),
      ...(espnCurrentOddsAttempt.error ? ["espn_current_odds_request_failed"] : []),
      ...(collegeFootballDataAttempt.error ? ["college_football_data_lines_request_failed"] : []),
      ...(theOddsApiAttempt.error ? ["the_odds_api_fcs_fallback_request_failed"] : []),
      ...(linesAttempt.error ? ["playbook_lines_request_failed"] : []),
      ...(splitsAttempt.error ? ["playbook_splits_request_failed"] : []),
      ...(injuryAttempt.error ? ["playbook_injuries_request_failed"] : []),
      ...(espnInjuryNewsAttempt.error ? ["espn_cfb_injury_news_request_failed"] : []),
      ...(sportsDataIoAvailabilityAttempt.error ? ["sportsdataio_cfb_availability_unavailable"] : []),
      ...(advancedState.error ? ["cfb_current_advanced_state_refresh_failed"] : []),
      ...(tracking.trackingError ? ["official_tracking_incomplete"] : []),
      ...(captureFailures.length > 0 ? ["game_capture_failed"] : []),
    ])],
    providerErrors: {
      playbookLines: linesAttempt.error,
      playbookSplits: splitsAttempt.error,
      playbookInjuries: injuryAttempt.error,
      sharpApiSplits: sharpSplitsAttempt.error,
      owlsCapture: owlsAttempt.error,
      espnInjuryNews: espnInjuryNewsAttempt.error,
      sportsDataIoAvailability: sportsDataIoAvailabilityAttempt.error,
    },
    captureFailures,
    publicationAttempted: true,
    ...memberSnapshot,
    ...tracking,
  };
}

function hasCfbContextLine(book: NcaafBookOdds, market: "spread" | "total"): boolean {
  if (book[market] !== null) return true;
  return (book.marketQuotes ?? []).some((quote) =>
    quote.market === market &&
    quote.marketSelection === "main_line" &&
    quote.line !== null &&
    Number.isFinite(quote.line));
}

export function preferredCfbContextBook(
  books: NcaafBookOdds[],
  market: "spread" | "total",
): NcaafBookOdds | null {
  return books.find((book) => hasCfbContextLine(book, market)) ?? null;
}

export async function fetchCfbPlaybookRowsAttempt(
  fetcher: () => Promise<{ body?: { data?: unknown[] | null } }>,
): Promise<{ rows: unknown[]; error: string | null }> {
  try {
    const result = await fetcher();
    return { rows: result.body?.data ?? [], error: null };
  } catch (error) {
    return { rows: [], error: splitRequestError(error) };
  }
}

export function retainLatestCfbPlaybookObservation<T>(fresh: T | null, previous: T | null): T | null {
  return fresh ?? previous;
}

export function trustedCfbSharpEventIdsByGame(rows: CfbForwardStoredEvidence[]): Record<string, string> {
  const observed = new Map<string, Set<string>>();
  for (const row of rows) {
    const ids = observed.get(row.providerGameId) ?? new Set<string>();
    for (const book of [...row.payload.market.currentBooks, ...(row.payload.market.displayBooks ?? [])]) {
      if (book.provider === "sharpapi" && typeof book.providerEventId === "string" && book.providerEventId.length > 0) {
        ids.add(book.providerEventId);
      }
    }
    observed.set(row.providerGameId, ids);
  }
  return Object.fromEntries([...observed.entries()].flatMap(([providerGameId, ids]) =>
    ids.size === 1 ? [[providerGameId, [...ids][0]!] as const] : []
  ));
}

export function selectCfbSharpFallbackGames(args: {
  games: NcaafGame[];
  trustedEventIdsByGame: Readonly<Record<string, string>>;
  latestByGame?: ReadonlyMap<string, CfbForwardStoredEvidence>;
  currentBooksByGame?: Readonly<Record<string, NcaafBookOdds[]>>;
  maximum: number;
}): NcaafGame[] {
  if (!Number.isInteger(args.maximum) || args.maximum < 0) {
    throw new Error("CFB SharpAPI fallback game budget must be a nonnegative integer.");
  }
  const attemptPriority = (game: NcaafGame): number => {
    if (!args.latestByGame) return args.trustedEventIdsByGame[game.providerGameId] ? 1 : 0;
    const payload = args.latestByGame?.get(game.providerGameId)?.payload;
    if (!payload || payload.coverage.availabilityWarnings.includes("sharpapi_odds_fallback_deferred")) return 0;
    if (!args.trustedEventIdsByGame[game.providerGameId]) return 1;
    return 2;
  };
  const pairedMarketCoverage = (game: NcaafGame): number => {
    const books = args.currentBooksByGame?.[game.providerGameId] ?? [];
    return (["moneyline", "spread", "total"] as const)
      .filter((market) => books.some((book) => book[market] !== null)).length;
  };
  return [...new Map(args.games.map((game) => [game.providerGameId, game])).values()]
    .sort((first, second) =>
      pairedMarketCoverage(first) - pairedMarketCoverage(second) ||
      attemptPriority(first) - attemptPriority(second) ||
      Date.parse(first.scheduledStart) - Date.parse(second.scheduledStart) ||
      first.providerGameId.localeCompare(second.providerGameId))
    .slice(0, args.maximum);
}

export function latestCfbPayloadTimestamp(args: {
  runStartedAt: string;
  books: Array<{ observedAt: string }>;
  sharpApiSplits: Array<{ capturedAt: string }>;
}): string {
  const timestamps = [
    args.runStartedAt,
    ...args.books.map((book) => book.observedAt),
    ...args.sharpApiSplits.map((split) => split.capturedAt),
  ].map((value) => {
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed)) throw new Error(`CFB payload timestamp is invalid: ${value}.`);
    return parsed;
  });
  return new Date(Math.max(...timestamps)).toISOString();
}

export function selectCfbModelCoveredWeeklyGames(args: {
  games: NcaafGame[];
  existing: CfbForwardStoredEvidence[];
  now: string;
  window: CfbWeeklyWindow;
}): NcaafGame[] {
  const existingIds = new Set(args.existing.map((row) => row.providerGameId));
  const nowMs = Date.parse(args.now);
  if (!Number.isFinite(nowMs)) throw new Error("CFB model-covered weekly selection requires a valid timestamp.");
  const providerIds = new Set(args.games.map((game) => game.providerGameId));
  const latestStoredGames = new Map<string, { game: NcaafGame; capturedAt: number }>();
  for (const row of args.existing) {
    if (providerIds.has(row.providerGameId)) continue;
    const capturedAt = Date.parse(row.capturedAt);
    const current = latestStoredGames.get(row.providerGameId);
    if (!current || capturedAt > current.capturedAt) {
      latestStoredGames.set(row.providerGameId, { game: row.payload.game, capturedAt });
    }
  }
  const candidates = [...args.games, ...[...latestStoredGames.values()].map((value) => value.game)];
  return eligibleCfbWeeklyGames(candidates, args.window).filter((game) =>
    (Date.parse(game.scheduledStart) > nowMs || existingIds.has(game.providerGameId)) &&
    cfbV1WeeklyGameProfileCoverage(game).supported
  );
}

/**
 * A release wave is complete when every game represented by that release has
 * one latest row. Games retained only for lock/tracking lifecycle (for example,
 * a completed game from the prior night) are not part of a brand-new wave
 * unless they actually have a capture plan. Later partial refreshes retain the
 * already-published release membership and add genuinely new planned games.
 */
export function cfbForwardReleaseSlateGameCount(args: {
  existing: CfbForwardStoredEvidence[];
  plans: Array<Pick<CfbForwardCapturePlan, "game">>;
}): number {
  const gameIds = new Set(
    args.existing
      .filter((row) =>
        row.payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE &&
        row.payload.memberRelease === CFB_FORWARD_MEMBER_RELEASE)
      .map((row) => row.providerGameId),
  );
  for (const plan of args.plans) gameIds.add(plan.game.providerGameId);
  if (gameIds.size === 0) throw new Error("CFB release wave cannot publish an empty slate.");
  return gameIds.size;
}

export function planCfbPriorResultReads(args: {
  rows: Array<Pick<CfbForwardStoredEvidence, "providerGameId" | "gameStartAt" | "capturedAt">>;
  before: string;
}): Array<{ gameIds: string[]; dates: string[] }> {
  const latestById = new Map<string, { date: string; capturedAtMs: number }>();
  for (const row of args.rows) {
    const date = row.gameStartAt.slice(0, 10);
    const capturedAtMs = Date.parse(row.capturedAt);
    if (!Number.isFinite(capturedAtMs)) throw new Error(`CFB prior game ${row.providerGameId} has an invalid capture timestamp.`);
    const existing = latestById.get(row.providerGameId);
    if (!existing || capturedAtMs > existing.capturedAtMs) {
      latestById.set(row.providerGameId, { date, capturedAtMs });
    } else if (capturedAtMs === existing.capturedAtMs && existing.date !== date) {
      throw new Error(`CFB prior game ${row.providerGameId} has conflicting dates at the same capture timestamp.`);
    }
  }
  const dateById = new Map(
    [...latestById.entries()]
      .filter(([, value]) => value.date < args.before)
      .map(([providerGameId, value]) => [providerGameId, value.date] as const),
  );
  if (dateById.size > CFB_FORWARD_MAX_PRIOR_GAME_IDS) throw new Error(`CFB prior-game result coverage exceeds its ${CFB_FORWARD_MAX_PRIOR_GAME_IDS}-ID season budget.`);
  const idsByDate = new Map<string, string[]>();
  for (const [id, date] of dateById) idsByDate.set(date, [...(idsByDate.get(date) ?? []), id]);
  const dates = [...idsByDate.keys()].sort();
  const reads: Array<{ gameIds: string[]; dates: string[] }> = [];
  for (let dateIndex = 0; dateIndex < dates.length; dateIndex += 3) {
    const dateBatch = dates.slice(dateIndex, dateIndex + 3);
    const ids = dateBatch.flatMap((date) => idsByDate.get(date) ?? []).sort();
    for (let idIndex = 0; idIndex < ids.length; idIndex += CFB_FORWARD_RESULTS_BATCH_SIZE) {
      reads.push({ gameIds: ids.slice(idIndex, idIndex + CFB_FORWARD_RESULTS_BATCH_SIZE), dates: dateBatch });
    }
  }
  return reads;
}

async function fetchPriorCompletedGames(args: { rows: CfbForwardEvidenceMetadata[]; before: string; apiKey: string }): Promise<{ games: NcaafGame[]; providerRequests: number }> {
  const games: NcaafGame[] = [];
  let providerRequests = 0;
  for (const read of planCfbPriorResultReads(args)) {
    const result = await fetchBalldontlieNcaafResultsForDates({
      gameIds: read.gameIds,
      dates: read.dates,
      apiKey: args.apiKey,
      pageBudget: 4,
    });
    providerRequests += result.providerRequests;
    games.push(...result.games.filter((game) => game.awayScore !== null && game.homeScore !== null));
  }
  if (new Set(games.map((game) => game.providerGameId)).size !== games.length) throw new Error("CFB prior-game results contain duplicate provider IDs.");
  return { games, providerRequests };
}

function firstOpenings(rows: CfbForwardStoredEvidence[]): Map<string, CfbForwardOperationalOpening> {
  const result = new Map<string, CfbForwardOperationalOpening>();
  for (const row of [...rows].sort((a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt))) {
    if (row.payload.market.operationalOpening && !result.has(row.providerGameId)) result.set(row.providerGameId, row.payload.market.operationalOpening);
  }
  return result;
}

function latestCfbEvidenceByGame(rows: CfbForwardStoredEvidence[]): Map<string, CfbForwardStoredEvidence> {
  const latest = new Map<string, CfbForwardStoredEvidence>();
  for (const row of rows) {
    const current = latest.get(row.providerGameId);
    if (!current || Date.parse(current.capturedAt) < Date.parse(row.capturedAt)) latest.set(row.providerGameId, row);
  }
  return latest;
}

export function selectCfbEspnReferenceGames(args: {
  games: NcaafGame[];
  latestByGame: Map<string, CfbForwardStoredEvidence>;
  maximum: number;
}): NcaafGame[] {
  if (!Number.isInteger(args.maximum) || args.maximum < 0 || args.maximum > CFB_ESPN_REFERENCE_MAX_GAMES_PER_RUN) {
    throw new Error(`CFB ESPN prospective batch must be between 0 and ${CFB_ESPN_REFERENCE_MAX_GAMES_PER_RUN} games.`);
  }
  const attemptPriority = (game: NcaafGame): number => {
    const payload = args.latestByGame.get(game.providerGameId)?.payload;
    if (payload?.market.espnReferenceLine) return 3;
    if (payload?.coverage.availabilityWarnings.includes("espn_reference_line_deferred")) return 0;
    if (payload?.coverage.availabilityWarnings.includes("espn_reference_line_unavailable")) return 2;
    return 1;
  };
  return [...new Map(args.games.map((game) => [game.providerGameId, game])).values()]
    .filter((game) => !args.latestByGame.get(game.providerGameId)?.payload.market.espnReferenceLine)
    .sort((first, second) => attemptPriority(first) - attemptPriority(second) ||
      Date.parse(first.scheduledStart) - Date.parse(second.scheduledStart) ||
      first.providerGameId.localeCompare(second.providerGameId))
    .slice(0, args.maximum);
}

async function mapCfbWithConcurrency<T>(
  values: T[],
  concurrency: number,
  run: (value: T) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const worker = async () => {
    while (cursor < values.length) {
      const value = values[cursor++];
      if (value !== undefined) await run(value);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, values.length) }, worker));
}

export function selectQuarterbackTeams(args: {
  plans: Array<{ game: NcaafGame; stage: "opening" | "unlocked" | "t60" }>;
  teams: NcaafGame["home"][];
  priorQuarterbacks: Map<number, CfbForwardTeamQuarterbacks>;
  maximum: number;
  now: string;
}): NcaafGame["home"][] {
  if (!Number.isInteger(args.maximum) || args.maximum < 0) throw new Error("CFB quarterback team budget must be a nonnegative integer.");
  const nowMs = Date.parse(args.now);
  if (!Number.isFinite(nowMs)) throw new Error("CFB quarterback refresh time must be valid.");
  const byId = new Map(args.teams.map((team) => [team.id, team]));
  const candidates = new Map<number, { team: NcaafGame["home"]; priority: number; startsAt: number; capturedAt: number }>();
  for (const plan of args.plans) {
    for (const team of [plan.game.away, plan.game.home]) {
      const prior = args.priorQuarterbacks.get(team.id);
      const priorCapturedAt = Date.parse(prior?.capturedAt ?? "");
      const priorIsNonempty = (prior?.activeQuarterbacks.length ?? 0) > 0;
      const dueAtT60 = plan.stage === "t60" && (!Number.isFinite(priorCapturedAt) || priorCapturedAt < Date.parse(plan.game.scheduledStart) - 75 * 60_000);
      const dueByAge = !priorIsNonempty || !Number.isFinite(priorCapturedAt) || nowMs - priorCapturedAt >= 24 * 60 * 60_000;
      if (!dueAtT60 && !dueByAge) continue;
      const priority = plan.stage === "t60" ? 0 : plan.stage === "opening" ? 1 : 2;
      const current = candidates.get(team.id);
      const capturedAt = Number.isFinite(priorCapturedAt) ? priorCapturedAt : Number.NEGATIVE_INFINITY;
      if (!current || priority < current.priority || capturedAt < current.capturedAt || Date.parse(plan.game.scheduledStart) < current.startsAt) {
        candidates.set(team.id, { team: byId.get(team.id) ?? team, priority, startsAt: Date.parse(plan.game.scheduledStart), capturedAt });
      }
    }
  }
  return [...candidates.values()].sort((first, second) =>
    first.priority - second.priority || first.capturedAt - second.capturedAt || first.startsAt - second.startsAt || first.team.id - second.team.id,
  ).slice(0, args.maximum).map((value) => value.team);
}

export function retainLatestNonemptyCfbQuarterbacks(
  previous: Map<number, CfbForwardTeamQuarterbacks>,
  fresh: Map<number, CfbForwardTeamQuarterbacks>,
): Map<number, CfbForwardTeamQuarterbacks> {
  const retained = new Map(previous);
  for (const [teamId, value] of fresh) {
    if (value.activeQuarterbacks.length > 0 || !retained.has(teamId)) retained.set(teamId, value);
  }
  return retained;
}

export function retainCfbVerifiedAvailability(
  fresh: CfbVerifiedQuarterbackAvailability | null,
  previous: CfbVerifiedQuarterbackAvailability | null,
): CfbVerifiedQuarterbackAvailability | null {
  if (!fresh) return previous;
  if (!previous) return fresh;
  if (fresh.sourceAuthority === "official_provider") return fresh;
  if (previous.sourceAuthority === "official_provider") return previous;
  return Date.parse(fresh.observedAt) >= Date.parse(previous.observedAt) ? fresh : previous;
}

function latestQuarterbacksByTeam(rows: CfbForwardStoredEvidence[]): Map<number, CfbForwardTeamQuarterbacks> {
  const result = new Map<number, CfbForwardTeamQuarterbacks>();
  for (const row of [...rows].sort((first, second) => Date.parse(first.capturedAt) - Date.parse(second.capturedAt))) {
    for (const value of [row.payload.quarterbacks.away, row.payload.quarterbacks.home]) {
      if (value.activeQuarterbacks.length > 0) result.set(value.teamId, value);
    }
  }
  return result;
}

export function shouldFetchCfbOfficialConferenceAvailability(args: {
  games: NcaafGame[];
  existing: CfbForwardStoredEvidence[];
  now: string;
  force?: boolean;
}): boolean {
  if (args.games.length === 0) return false;
  if (args.force) return true;
  const nowMs = Date.parse(args.now);
  if (!Number.isFinite(nowMs)) return false;
  const requestedGameIds = new Set(args.games.map((game) => game.providerGameId));
  const latestFetchByGame = new Map<string, number>();
  for (const row of args.existing) {
    if (!requestedGameIds.has(row.providerGameId) ||
      row.payload.collectorRelease !== CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE ||
      (row.payload.requestBudget.officialAvailability ?? 0) <= 0) continue;
    const capturedAt = Date.parse(row.capturedAt);
    if (!Number.isFinite(capturedAt)) continue;
    latestFetchByGame.set(row.providerGameId, Math.max(latestFetchByGame.get(row.providerGameId) ?? 0, capturedAt));
  }
  return args.games.some((game) => {
    const untilStart = Date.parse(game.scheduledStart) - nowMs;
    const minimumMinutes = untilStart > 0 && untilStart <= CFB_OFFICIAL_CONFERENCE_AVAILABILITY_PREGAME_WINDOW_MINUTES * 60_000
      ? CFB_OFFICIAL_CONFERENCE_AVAILABILITY_PREGAME_REFRESH_MINUTES
      : CFB_OFFICIAL_CONFERENCE_AVAILABILITY_REFRESH_MINUTES;
    const lastFetch = latestFetchByGame.get(game.providerGameId) ?? 0;
    return lastFetch === 0 || nowMs - lastFetch >= minimumMinutes * 60_000;
  });
}

export function shouldFetchCfbCollegeFootballDataLines(args: {
  games: NcaafGame[];
  existing: CfbForwardStoredEvidence[];
  now: string;
  force?: boolean;
}): boolean {
  if (args.games.length === 0) return false;
  if (args.force) return true;
  const nowMs = Date.parse(args.now);
  if (!Number.isFinite(nowMs)) return false;
  const lastFetch = args.existing
    .filter((row) => (row.payload.requestBudget.collegeFootballData ?? 0) > 0)
    .reduce((latest, row) => Math.max(latest, Date.parse(row.capturedAt) || 0), 0);
  return lastFetch === 0 || nowMs - lastFetch >= CFB_COLLEGE_FOOTBALL_DATA_REFRESH_MINUTES * 60_000;
}

export function cfbForwardReleaseRefreshNeed(rows: CfbForwardStoredEvidence[], now: string): { collect: true; reason: string; cadenceMinutes: number } | null {
  const timestamp = Date.parse(now);
  const latest = new Map<string, CfbForwardStoredEvidence>();
  for (const row of rows) {
    const current = latest.get(row.providerGameId);
    if (!current || Date.parse(row.capturedAt) > Date.parse(current.capturedAt)) latest.set(row.providerGameId, row);
  }
  const staleUpcoming = [...latest.values()].some((row) =>
    timestamp < Date.parse(row.gameStartAt) - 60 * 60_000 &&
    (row.payload.schemaRelease !== CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE ||
      row.payload.collectorRelease !== CFB_FORWARD_EVIDENCE_COLLECTOR_RELEASE ||
      row.payload.memberRelease !== CFB_FORWARD_MEMBER_RELEASE ||
      row.payload.decisions.decisionRelease !== CFB_V1_DECISION_RELEASE ||
      row.payload.authoritativeForecast?.release !== CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE ||
      row.payload.contextualEvidenceCapture?.release !== CFB_FORWARD_CONTEXT_CAPTURE_RELEASE ||
      row.payload.decisions.evaluatedBets.length + row.payload.decisions.heldMarkets.length !== 3)
  );
  if (staleUpcoming) return { collect: true, reason: "release_refresh_due", cadenceMinutes: 0 };
  if ([...latest.values()].some((row) => cfbTheOddsApiProviderSeedNeeded(row, now))) {
    return { collect: true, reason: "provider_seed_due", cadenceMinutes: 0 };
  }
  return [...latest.values()].some((row) => cfbReferenceCompletionNeeded(row, now))
    ? { collect: true, reason: "reference_line_completion_due", cadenceMinutes: 0 }
    : null;
}

export function cfbTheOddsApiProviderSeedNeeded(row: CfbForwardStoredEvidence | undefined, now: string): boolean {
  if (!row) return false;
  const nowMs = Date.parse(now);
  const capturedAt = Date.parse(row.capturedAt);
  const startsAt = Date.parse(row.gameStartAt);
  if (!Number.isFinite(nowMs) || !Number.isFinite(capturedAt) || !Number.isFinite(startsAt) || nowMs >= startsAt) return false;
  if (row.payload.game.away.fbs || row.payload.game.home.fbs) return false;
  if ((row.payload.requestBudget.theOddsApi ?? 0) > 0) return false;
  const books = [...row.payload.market.currentBooks, ...(row.payload.market.displayBooks ?? [])];
  if (books.some((book) => book.provider === "theoddsapi")) return false;
  if (!cfbBooksNeedSharpFallback(row.payload.market.currentBooks)) return false;
  // A zero-request result means the paid fallback was evaluated but could not
  // run (for example, missing credentials or the credit reserve). Treat the
  // completed full-slate capture as that evaluation boundary so the five-minute
  // T-60 scheduler cannot turn the paid fallback into a hot loop.
  // Opening collection and due T-60 plans are resolved independently and keep
  // their existing priority.
  const retryMinutes = startsAt - nowMs <= 48 * 60 * 60_000
    ? CFB_THE_ODDS_API_NEAR_REFRESH_MINUTES
    : CFB_THE_ODDS_API_FAR_REFRESH_MINUTES;
  return nowMs - capturedAt >= retryMinutes * 60_000;
}

export function cfbReferenceCompletionNeeded(row: CfbForwardStoredEvidence | undefined, now: string): boolean {
  if (!row || row.payload.schemaRelease !== CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE) return false;
  const nowMs = Date.parse(now);
  const cutoffMs = Date.parse(row.gameStartAt) - 60 * 60_000;
  if (!Number.isFinite(nowMs) || !Number.isFinite(cutoffMs) || nowMs >= cutoffMs) return false;
  const primaryIncomplete = row.payload.market.playbookLine?.homeSpread == null || row.payload.market.playbookLine?.total == null;
  return primaryIncomplete && row.payload.market.espnReferenceLine == null &&
    row.payload.coverage.availabilityWarnings.includes("espn_reference_line_deferred");
}

export function cfbMarketAnchorHealthHolds(
  outcomeAnchor: ReturnType<typeof resolveCfbCanonicalMarketAnchor>,
): string[] {
  return outcomeAnchor ? [] : ["authoritative_market_anchor_unavailable"];
}

export function publishCfbForwardDecisionBundle(
  bundle: ReturnType<typeof buildCfbV1DecisionBundle>,
  playbookLine: CfbForwardEvidencePayload["market"]["playbookLine"],
  espnReferenceLine: CfbForwardEvidencePayload["market"]["espnReferenceLine"] = null,
  namedBookLines: Partial<Record<"spread" | "total", NcaafBookOdds | null>> = {},
): CfbForwardPublishedDecisionBundle {
  const { pmf: _pmf, conditionalTotalReceipt: _conditionalTotalReceipt, teamMarginReceipt: _teamMarginReceipt, ...forecast } = bundle.forecast;
  void _pmf;
  void _teamMarginReceipt;
  void _conditionalTotalReceipt; // Retained once in authoritativeForecast, never duplicate the source ledger.
  return {
    ...bundle,
    forecast,
    marketOutlooks: buildCfbForwardMarketOutlooks({ forecast: bundle.forecast, playbookLine, namedBookLines, espnReferenceLine }),
  };
}

export async function fetchCfbEspnReferenceAttempt(
  args: Parameters<typeof fetchCfbEspnReferenceLines>[0],
  fetcher: typeof fetchCfbEspnReferenceLines = fetchCfbEspnReferenceLines,
): Promise<{ result: CfbEspnReferenceResult; error: string | null }> {
  try {
    return { result: await fetcher(args), error: null };
  } catch (error) {
    return {
      result: {
        release: CFB_ESPN_REFERENCE_LINE_RELEASE,
        requests: args.games.length > 0 ? CFB_ESPN_REFERENCE_MAX_REQUESTS : 0,
        attemptedGames: args.games.length,
        matchedGames: 0,
        linesByGame: {},
        failuresByGame: Object.fromEntries(args.games.map((game) => [game.providerGameId, "provider_request_failed"])),
      },
      error: splitRequestError(error),
    };
  }
}

function compactForecast(
  forecast: ReturnType<typeof getCfbV1ForecastForGame>["forecast"],
): CfbForwardEvidencePayload["decisions"]["forecast"] {
  const { pmf: _pmf, ...published } = forecast;
  void _pmf;
  return published;
}

function splitRequestError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\s+/g, " ").trim().slice(0, 240) || "unknown provider request failure";
}

export async function fetchCfbSharpOddsFallbackAttempt(
  args: Parameters<typeof fetchSharpApiNcaafOddsFallback>[0],
  fetcher: typeof fetchSharpApiNcaafOddsFallback = fetchSharpApiNcaafOddsFallback,
): Promise<{ result: CfbSharpApiOddsResult; error: string | null }> {
  try {
    const result = await fetcher(args);
    const failures = Object.entries(result.failuresByGame ?? {});
    return {
      result,
      error: failures.length > 0
        ? failures.slice(0, 4).map(([gameId, reason]) => `${gameId}:${reason}`).join(" | ")
        : null,
    };
  } catch (error) {
    const message = splitRequestError(error);
    const optionalProviderRejection = error instanceof SharpApiAbortError || error instanceof SharpApiClientError
      && (error.status === 400 || error.status === 404);
    if (!optionalProviderRejection && !/sharpapi network error|fetch failed/i.test(message)) throw error;
    return {
      result: {
        release: CFB_SHARP_API_ODDS_RELEASE,
        requests: args.games.length > 0 ? CFB_SHARP_FALLBACK_MAX_REQUESTS : 0,
        attemptedGames: args.games.length,
        matchedGames: 0,
        booksByGame: {},
        displayBooksByGame: {},
        eventIdsByGame: {},
        eventDiscoveryStatusByGame: {},
        failuresByGame: {},
      },
      error: message,
    };
  }
}

function requiredQuarterbacks(map: Map<number, CfbForwardTeamQuarterbacks>, id: number, abbreviation: string, capturedAt: string): CfbForwardTeamQuarterbacks {
  return map.get(id) ?? { provider: "balldontlie", teamId: id, team: abbreviation, capturedAt, starterStatus: "unknown", projectionMethod: "no_active_quarterback", expectedStartingQuarterback: null, activeQuarterbacks: [] };
}

function stageCounts(payloads: CfbForwardEvidencePayload[]): Record<"opening" | "unlocked" | "t60", number> {
  return { opening: payloads.filter((row) => row.stage === "opening").length, unlocked: payloads.filter((row) => row.stage === "unlocked").length, t60: payloads.filter((row) => row.stage === "t60").length };
}

export type CfbTrackingCandidate = {
  payload: CfbForwardEvidencePayload;
  mode: "official_t60" | "published_t60_accuracy_lock" | "published_pregame_accuracy_recovery";
  publishedPregamePayload: CfbForwardEvidencePayload | null;
};

export function cfbTrackingCandidatesForRun(
  existing: CfbForwardStoredEvidence[],
  newlyCaptured: CfbForwardEvidencePayload[],
  now: string,
): CfbTrackingCandidate[] {
  const nowMs = Date.parse(now);
  if (!Number.isFinite(nowMs)) throw new Error("CFB tracking candidate selection requires a valid timestamp.");
  const byGame = new Map<string, CfbForwardEvidencePayload[]>();
  for (const payload of [...existing.map((row) => row.payload), ...newlyCaptured]) {
    const rows = byGame.get(payload.game.providerGameId) ?? [];
    rows.push(payload);
    byGame.set(payload.game.providerGameId, rows);
  }
  const selected: CfbTrackingCandidate[] = [];
  for (const rows of byGame.values()) {
    const official = rows.filter(isEligibleOfficialTrackingPayload).sort(latestPayloadFirst)[0];
    const accuracyLock = rows.filter((payload) =>
      isCfbPublishedT60AccuracyLockPayload(payload) ||
      isCfbCoordinatorIntegrationPreviousT60AccuracyLockPayload(payload)
    ).sort(latestPayloadFirst)[0];
    // An opening packet may retain an expired placeholder kickoff while a
    // newer fixture is still pregame. Freezing it early would block real T-60
    // prices. Existing official/public T-60 locks retain their authority.
    const known = rows.filter((payload) => Number.isFinite(Date.parse(payload.capturedAt)) && Date.parse(payload.capturedAt) <= nowMs)
      .sort(latestPayloadFirst);
    const fixture = known[0];
    const sameFixture = (payload: CfbForwardEvidencePayload) => Boolean(fixture) &&
      Number.isFinite(Date.parse(fixture.game.scheduledStart)) &&
      Date.parse(payload.game.scheduledStart) === Date.parse(fixture.game.scheduledStart) &&
      payload.game.home.id === fixture.game.home.id && payload.game.away.id === fixture.game.away.id;
    const unambiguousFixture = fixture && known.filter((payload) => Date.parse(payload.capturedAt) === Date.parse(fixture.capturedAt)).every(sameFixture);
    const recovery = rows.filter((payload) => {
      const gameStart = Date.parse(payload.game.scheduledStart);
      const capturedAt = Date.parse(payload.capturedAt);
      return unambiguousFixture && sameFixture(payload) && isEligiblePublishedPregameRecoveryPayload(payload) &&
        Number.isFinite(gameStart) &&
        Number.isFinite(capturedAt) &&
        gameStart <= nowMs &&
        capturedAt < gameStart;
    }).sort(latestPayloadFirst)[0];
    if (official) selected.push({ payload: official, mode: "official_t60", publishedPregamePayload: recovery ?? null });
    else if (accuracyLock) selected.push({ payload: accuracyLock, mode: "published_t60_accuracy_lock", publishedPregamePayload: accuracyLock });
    else if (recovery) selected.push({ payload: recovery, mode: "published_pregame_accuracy_recovery", publishedPregamePayload: recovery });
  }
  return selected.sort((first, second) =>
    Date.parse(first.payload.game.scheduledStart) - Date.parse(second.payload.game.scheduledStart) ||
    first.payload.game.providerGameId.localeCompare(second.payload.game.providerGameId));
}

function latestPayloadFirst(first: CfbForwardEvidencePayload, second: CfbForwardEvidencePayload): number {
  return Date.parse(second.capturedAt) - Date.parse(first.capturedAt) || second.runId.localeCompare(first.runId);
}

function isEligibleOfficialTrackingPayload(payload: CfbForwardEvidencePayload): boolean {
  return isEligibleCfbOfficialTrackingPayload(payload);
}

function isEligiblePublishedPregameRecoveryPayload(payload: CfbForwardEvidencePayload): boolean {
  const release = payload.authoritativeForecast?.release as string | undefined;
  return ((String(payload.schemaRelease) === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_FINAL_WINNER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_FINAL_WINNER_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_COMPLETE_READER_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_GAP_FALLBACK_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_RELEASE_WAVE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_RELEASE_WAVE_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_FCS_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_FCS_PRICE_PREVIOUS_MEMBER_RELEASE) ||
    (String(payload.schemaRelease) === CFB_FORWARD_PRICE_PREVIOUS_EVIDENCE_SCHEMA_RELEASE && String(payload.memberRelease) === CFB_FORWARD_PRICE_PREVIOUS_MEMBER_RELEASE)) &&
    (payload.decisions.decisionRelease === CFB_V1_DECISION_RELEASE || String(payload.decisions.decisionRelease) === CFB_TOTAL_R4_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R5_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_TOTAL_R65_FAMILY.decision || String(payload.decisions.decisionRelease) === CFB_V1_DECISION_CONDITIONAL_TOTAL_PREVIOUS_RELEASE || String(payload.decisions.decisionRelease)===CFB_V1_PRICE_BOUNDARY_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_PRESSURE_REACTION_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_RESISTANCE_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_MARKET_EVIDENCE_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_PRICE_CONTEXT_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_NORMALIZED_PMF_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_OWLS_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_PMF_COHERENCE_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_PARLAY_LEAN_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_COORDINATOR_INTEGRATION_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_FINAL_WINNER_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_EXACT_PRICE_ACTIONABILITY_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_COMPLETE_READER_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_GAP_FALLBACK_PREVIOUS_DECISION_RELEASE || payload.decisions.decisionRelease === CFB_V1_FCS_PRICE_PREVIOUS_DECISION_RELEASE) &&
    payload.decisions.publicationEnabled &&
    (release === CFB_MARKET_SHARP_AWARE_PRODUCTION_RELEASE || release === CFB_TOTAL_R4_FAMILY.production || release === CFB_TOTAL_R5_FAMILY.production || release === CFB_TOTAL_R65_FAMILY.production || release === CFB_MARKET_SHARP_AWARE_CONDITIONAL_TOTAL_PREVIOUS_PRODUCTION_RELEASE || release===CFB_MARKET_SHARP_AWARE_PRICE_BOUNDARY_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_PRESSURE_REACTION_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_PMF_COHERENCE_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_COORDINATOR_INTEGRATION_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_FINAL_WINNER_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_EXACT_PRICE_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_COMPLETE_READER_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_GAP_FALLBACK_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_FCS_PRICE_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_PRICE_QB_PREVIOUS_PRODUCTION_RELEASE || release === CFB_MARKET_SHARP_AWARE_PREVIOUS_PRODUCTION_RELEASE) &&
    Boolean(payload.decisions.marketOutlooks);
}

export function cfbLockPlanningEvidence(rows: CfbForwardStoredEvidence[]): CfbForwardStoredEvidence[] {
  const currentReleaseT60Games = new Set(rows
    .filter((row) => row.stage === "t60" && row.payload.schemaRelease === CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE)
    .map((row) => row.providerGameId));
  return rows.filter((row) =>
    row.stage !== "t60" ||
    currentReleaseT60Games.has(row.providerGameId) ||
    isValidImmutableT60(row.payload)
  );
}

export function isValidImmutableT60(payload: CfbForwardEvidencePayload): boolean {
  if (isCfbPreT60PublishedPayloadRecovery(payload)) return true;
  const lag = payload.t60LagMinutes ?? Infinity;
  return payload.stage === "t60" &&
    payload.captureTiming === "on_time" &&
    lag >= 0 &&
    lag <= CFB_T60_MAX_CAPTURE_LAG_MINUTES &&
    payload.coverage.healthHolds.length === 0 &&
    payload.decisions.trackingEnabled &&
    payload.decisions.evaluatedBets.length > 0 &&
    payload.decisions.evaluatedBets.every((decision) =>
      decision.stage === "t60_locked" &&
      decision.lockedAt === payload.capturedAt
    );
}

export type TrackingResult = { trackingAttempted: boolean; trackingRecordsProposed: number; trackingRecordsInserted: number; trackingRecordsExisting: number; trackingError: string | null; trackingProviderRequests: number };
type MemberSnapshotResult = Pick<CfbForwardWriterResult, "memberSnapshotAttempted" | "memberSnapshotUpdated" | "memberSnapshotKey" | "memberSnapshotError">;

export async function runCfbOfficialTrackingSafely(
  operation: () => Promise<TrackingResult>,
): Promise<TrackingResult> {
  try {
    return await operation();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      trackingAttempted: true,
      trackingRecordsProposed: 0,
      trackingRecordsInserted: 0,
      trackingRecordsExisting: 0,
      trackingError: `official_tracking_failed:${message.replace(/\s+/g, " ").trim().slice(0, 240) || "unknown"}`,
      trackingProviderRequests: 0,
    };
  }
}

async function refreshCompactMemberSnapshot(args: {
  client: SupabaseClient;
  existing: CfbForwardStoredEvidence[];
  marketHistory: CfbForwardMarketHistoryEvidence[];
  payloads: CfbForwardEvidencePayload[];
  season: number;
  now: string;
  apply: boolean;
}): Promise<MemberSnapshotResult> {
  if (!args.apply) return { memberSnapshotAttempted: false, memberSnapshotUpdated: false, memberSnapshotKey: null, memberSnapshotError: null };
  const rows = [...args.existing, ...args.payloads.map(storedEvidenceForPayload)];
  if (rows.length === 0) return { memberSnapshotAttempted: false, memberSnapshotUpdated: false, memberSnapshotKey: null, memberSnapshotError: null };
  try {
    const marketHistory = [...args.marketHistory, ...args.payloads.map(marketHistoryForPayload)];
    // Keep provider refreshes on the sole scheduled writer path. Member page
    // requests consume the durable rows only and never wait on provider I/O.
    await refreshDailyEdgeSplitFallbackSources("cfb");
    const fixture = buildCfbMemberFixture(rows, args.now, marketHistory);
    const snapshot = buildCfbForwardMemberSnapshot({ fixture, season: args.season, publishedAt: args.now });
    const write = await writeCfbForwardMemberSnapshot({ client: args.client, snapshot });
    return { memberSnapshotAttempted: true, memberSnapshotUpdated: write.ok, memberSnapshotKey: write.snapshotKey, memberSnapshotError: write.ok ? null : write.error };
  } catch (error) {
    return { memberSnapshotAttempted: true, memberSnapshotUpdated: false, memberSnapshotKey: null, memberSnapshotError: error instanceof Error ? error.message : String(error) };
  }
}

function storedEvidenceForPayload(payload: CfbForwardEvidencePayload): CfbForwardStoredEvidence {
  return {
    id: `pending:${payload.runId}:${payload.game.providerGameId}:${payload.stage}`,
    providerGameId: payload.game.providerGameId,
    stage: payload.stage,
    capturedAt: payload.capturedAt,
    gameStartAt: payload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(payload),
    payload,
  };
}

function marketHistoryForPayload(payload: CfbForwardEvidencePayload): CfbForwardMarketHistoryEvidence {
  return {
    id: `pending:${payload.runId}:${payload.game.providerGameId}:${payload.stage}`,
    providerGameId: payload.game.providerGameId,
    stage: payload.stage,
    capturedAt: payload.capturedAt,
    gameStartAt: payload.game.scheduledStart,
    payloadSha256: hashCfbForwardEvidencePayload(payload),
    payload: {
      market: {
        current: payload.market.current,
        currentBooks: payload.market.currentBooks,
        providerOpening: payload.market.providerOpening,
        operationalOpening: payload.market.operationalOpening,
        playbookSplits: payload.market.playbookSplits,
        sharpApiSplits: payload.market.sharpApiSplits?.filter((row) => row.provider !== "owls") ?? null,
      },
      requestBudget: {
        theOddsApi: payload.requestBudget.theOddsApi,
        theOddsApiCurrent: payload.requestBudget.theOddsApiCurrent,
        theOddsApiCurrentAttemptedAt: payload.requestBudget.theOddsApiCurrentAttemptedAt,
        theOddsApiHistorical: payload.requestBudget.theOddsApiHistorical,
        theOddsApiHistoricalAttemptedAt: payload.requestBudget.theOddsApiHistoricalAttemptedAt,
        theOddsApiCredits: payload.requestBudget.theOddsApiCredits,
        theOddsApiCurrentCredits: payload.requestBudget.theOddsApiCurrentCredits,
        theOddsApiHistoricalCredits: payload.requestBudget.theOddsApiHistoricalCredits,
        theOddsApiRemainingCredits: payload.requestBudget.theOddsApiRemainingCredits,
      },
    },
  };
}

export async function writeCfbOfficialTracking(args: {
  client: SupabaseClient;
  candidates: CfbTrackingCandidate[];
  apply: boolean;
  metadata: CfbForwardEvidenceMetadata[];
  balldontlieApiKey: string;
  now: string;
  priorGamesByWindow?: Map<string, NcaafGame[]>;
}): Promise<TrackingResult> {
  let eligible = args.candidates.filter(({ payload }) =>
    isPublicallyTracked("cfb", computeSlateDate("cfb", payload.game.scheduledStart))
  );
  const trackingGames = eligible.map((candidate) => ({
    externalId: cfbProviderIntegerId(candidate.payload.game.providerGameId, "game"),
    decisions: candidateTrackingMarkets(candidate).map((market) => ({ market })),
  }));
  const proposed = trackingGames.length === 0 ? 0 : buildMarketScopedFootballTrackingPlan(trackingGames).proposed;
  if (!args.apply || proposed === 0) return { trackingAttempted: false, trackingRecordsProposed: proposed, trackingRecordsInserted: 0, trackingRecordsExisting: 0, trackingError: null, trackingProviderRequests: 0 };
  for (const decision of eligible.flatMap(({ payload }) => payload.decisions.evaluatedBets)) assertOfficialTrackingMarket("cfb", decision.market);
  const externalIds = eligible.map(({ payload }) => cfbProviderIntegerId(payload.game.providerGameId, "game"));
  const existingRows = await readCfbExistingTrackingRecords(args.client, externalIds);
  const existingKeys = buildMarketScopedFootballTrackingPlan(trackingGames, (existingRows ?? []) as Array<{ external_id: number; market: string }>).existingKeys;
  if (existingKeys.size === proposed) return { trackingAttempted: true, trackingRecordsProposed: proposed, trackingRecordsInserted: 0, trackingRecordsExisting: existingKeys.size, trackingError: null, trackingProviderRequests: 0 };

  eligible = eligible.filter((candidate) => candidateTrackingMarkets(candidate).some((market) =>
    !existingKeys.has(`${candidate.payload.game.providerGameId}:${market}`)));
  const payloads = eligible.map(({ payload }) => payload);
  const teamIds = await upsertTeams(args.client, payloads);
  const gameIds = await upsertGames(args.client, payloads, teamIds);
  const standardRecords = eligible.flatMap((candidate) => {
    const gameId = gameIds.get(candidate.payload.game.providerGameId)!;
    const primary = candidate.mode === "official_t60"
      ? buildCfbOfficialTrackingRecords({ payload: candidate.payload, gameId })
      : buildCfbPublishedPregameRecoveryRecords({ payload: candidate.payload, gameId });
    const recovery = candidate.publishedPregamePayload && candidate.publishedPregamePayload !== candidate.payload
      ? buildCfbPublishedPregameRecoveryRecords({ payload: candidate.publishedPregamePayload, gameId })
      : [];
    return uniqueRecordsByMarket([...primary, ...recovery]);
  });
  const availableKeys = new Set([...existingKeys, ...standardRecords.map((record) => `${record.external_id}:${record.market}`)]);
  const supplementalCandidates = eligible.filter((candidate) => {
    const externalId = cfbProviderIntegerId(candidate.payload.game.providerGameId, "game");
    const planned = new Set(candidateTrackingMarkets(candidate));
    return candidate.publishedPregamePayload !== null && (["spread", "total"] as const)
      .some((market) => planned.has(market) && !availableKeys.has(`${externalId}:${market}`));
  });
  const namedBookRecords: PredictionRecordRow[] = [];
  const displayedBookRecords: PredictionRecordRow[] = [];
  const espnRecords: PredictionRecordRow[] = [];
  let trackingProviderRequests = 0;
  const replayForecasts = new Map<string, CfbV1Forecast>();
  const priorByWindow = new Map(args.priorGamesByWindow ?? []);
  for (const candidate of supplementalCandidates) {
    const payload = candidate.publishedPregamePayload!;
    const before = activeCfbWeeklyWindow(payload.capturedAt).boardStartDate;
    if (!priorByWindow.has(before)) {
      const prior = await fetchPriorCompletedGames({
        rows: args.metadata,
        before,
        apiKey: args.balldontlieApiKey,
      });
      trackingProviderRequests += prior.providerRequests;
      priorByWindow.set(before, prior.games);
    }
    const replayForecast = getCfbV1ForecastForGame({ game: payload.game, completedGames: priorByWindow.get(before)! }).forecast;
    replayForecasts.set(payload.game.providerGameId, replayForecast);
    const gameId = gameIds.get(payload.game.providerGameId)!;
    namedBookRecords.push(...buildCfbNamedBookLineRecoveryRecords({ payload, gameId, replayForecast }));
    displayedBookRecords.push(...buildCfbDisplayedBookLineRecoveryRecords({ payload, gameId, replayForecast }));
  }
  const availableAfterNamed = new Set([
    ...availableKeys,
    ...namedBookRecords.map((record) => `${record.external_id}:${record.market}`),
    ...displayedBookRecords.map((record) => `${record.external_id}:${record.market}`),
  ]);
  const espnCandidates = supplementalCandidates.filter((candidate) => {
    const externalId = cfbProviderIntegerId(candidate.payload.game.providerGameId, "game");
    const planned = new Set(candidateTrackingMarkets(candidate));
    return (["spread", "total"] as const)
      .some((market) => planned.has(market) && !availableAfterNamed.has(`${externalId}:${market}`));
  });
  if (espnCandidates.length > 0) {
    const attempt = await fetchCfbEspnReferenceAttempt({
      games: espnCandidates.map((candidate) => candidate.publishedPregamePayload!.game),
      capturedAt: args.now,
      maximumGames: CFB_ESPN_REFERENCE_MAX_GAMES_PER_RUN,
    });
    trackingProviderRequests += attempt.result.requests;
    for (const candidate of espnCandidates) {
      const payload = candidate.publishedPregamePayload!;
      const referenceLine = attempt.result.linesByGame[payload.game.providerGameId] ?? null;
      if (!referenceLine) continue;
      const replayForecast = replayForecasts.get(payload.game.providerGameId)!;
      const gameId = gameIds.get(payload.game.providerGameId)!;
      espnRecords.push(...buildCfbEspnOpeningRecoveryRecords({ payload, gameId, referenceLine, replayForecast }));
    }
  }
  const { records, missing } = planCfbTrackingRecordInsert({
    trackingGames,
    existingKeys,
    candidateRecords: [...standardRecords, ...namedBookRecords, ...displayedBookRecords, ...espnRecords],
  });
  if (records.length > 0) {
    const { data, error } = await args.client.from("prediction_records").insert(records as unknown as Record<string, unknown>[]).select("id");
    if (error) throw new Error(`CFB tracking record insert failed: ${error.message}`);
    if ((data?.length ?? records.length) !== records.length) throw new Error("CFB tracking record insert count mismatch.");
  }
  return {
    trackingAttempted: true,
    trackingRecordsProposed: proposed,
    trackingRecordsInserted: records.length,
    trackingRecordsExisting: existingKeys.size,
    trackingError: missing.length > 0
      ? `complete_tracking_recovery_unavailable:${missing.slice(0, 12).join(",")}`
      : null,
    trackingProviderRequests,
  };
}

async function writeOfficialTrackingSafely(
  args: Parameters<typeof writeCfbOfficialTracking>[0],
): Promise<TrackingResult> {
  return runCfbOfficialTrackingSafely(async () => {
    const corrections = args.apply ? await writeApprovedCfbTrackingCorrections(args.client) : 0;
    const result = await writeCfbOfficialTracking(args);
    return { ...result, trackingAttempted: result.trackingAttempted || corrections > 0,
      trackingRecordsInserted: result.trackingRecordsInserted + corrections };
  });
}

export function planCfbTrackingRecordInsert(args: {
  trackingGames: Array<{ externalId: number; decisions: Array<{ market: CfbV1Market }> }>;
  existingKeys: ReadonlySet<string>;
  candidateRecords: PredictionRecordRow[];
}): { records: PredictionRecordRow[]; missing: string[] } {
  const plannedKeys = new Set(args.trackingGames.flatMap((game) => game.decisions
    .map((decision) => `${game.externalId}:${decision.market}`)));
  const candidates = uniqueRecordsByMarket(args.candidateRecords)
    .filter((record) => plannedKeys.has(`${record.external_id}:${record.market}`))
    .filter((record) => !args.existingKeys.has(`${record.external_id}:${record.market}`));
  const candidateKeys = new Set(candidates.map((record) => `${record.external_id}:${record.market}`));
  const completeGames = new Set(args.trackingGames
    .filter((game) => game.decisions.every((decision) => {
      const key = `${game.externalId}:${decision.market}`;
      return args.existingKeys.has(key) || candidateKeys.has(key);
    }))
    .map((game) => game.externalId));
  const records = candidates.filter((record) => completeGames.has(record.external_id));
  const finalKeys = new Set([...args.existingKeys, ...records.map((record) => `${record.external_id}:${record.market}`)]);
  const missing = args.trackingGames.flatMap((game) => game.decisions
    .filter((decision) => !finalKeys.has(`${game.externalId}:${decision.market}`))
    .map((decision) => `${game.externalId}:${decision.market}`));
  return { records, missing };
}

export function candidateTrackingMarkets(candidate: CfbTrackingCandidate): CfbV1Market[] {
  const markets = new Set<CfbV1Market>(candidate.mode === "official_t60"
    ? cfbTrackingMarketsForPayload(candidate.payload)
    : recoverableMarkets(candidate.payload));
  if (candidate.publishedPregamePayload) {
    for (const market of recoverableMarkets(candidate.publishedPregamePayload)) markets.add(market);
    const payload = candidate.publishedPregamePayload;
    if (payload.authoritativeForecast?.status === "market_anchor_unavailable_hold" &&
      payload.contextualEvidenceCapture?.prior.outcome.pmf.sha256) {
      if (payload.market.current?.spread) markets.add("spread");
      if (payload.market.current?.total) markets.add("total");
      if (cfbDisplayedLineRecoveryBook(payload, "spread")) markets.add("spread");
      if (cfbDisplayedLineRecoveryBook(payload, "total")) markets.add("total");
    }
  }
  return (["moneyline", "spread", "total"] as const).filter((market) => markets.has(market));
}

function recoverableMarkets(payload: CfbForwardEvidencePayload): CfbV1Market[] {
  return cfbPublishedPregameRecoveryMarkets(payload);
}

function uniqueRecordsByMarket(records: PredictionRecordRow[]): PredictionRecordRow[] {
  const output = new Map<string, PredictionRecordRow>();
  for (const record of records) {
    const key = `${record.external_id}:${record.market}`;
    if (!output.has(key)) output.set(key, record);
  }
  return [...output.values()];
}

async function upsertTeams(client: SupabaseClient, payloads: CfbForwardEvidencePayload[]): Promise<Map<number, number>> {
  const teams = [...new Map(payloads.flatMap((payload) => [[payload.game.away.id, payload.game.away] as const, [payload.game.home.id, payload.game.home] as const])).values()];
  const rows = teams.map((team) => ({ external_id: team.id, sport: "cfb", slug: `cfb-${team.abbreviation.toLowerCase()}`, abbreviation: team.abbreviation, display_name: team.name, short_display_name: team.abbreviation, name: team.name, location: team.name.split(" ").slice(0, -1).join(" ") || team.name, league: "NCAAF", division: null, logo_url: null, primary_color: null, provider_ids: { balldontlie_ncaaf: { id: String(team.id) } } }));
  const { data, error } = await client.from("teams").upsert(rows, { onConflict: "sport,external_id" }).select("id,external_id");
  if (error) throw new Error(`CFB tracking team upsert failed: ${error.message}`);
  return new Map(((data ?? []) as Array<{ id: number; external_id: number }>).map((row) => [row.external_id, row.id]));
}

async function upsertGames(client: SupabaseClient, payloads: CfbForwardEvidencePayload[], teamIds: Map<number, number>): Promise<Map<string, number>> {
  const externalIds = payloads.map((payload) => cfbProviderIntegerId(payload.game.providerGameId, "game"));
  const { data: existingRows, error: existingError } = await client.from("games")
    .select("external_id,status")
    .eq("sport", "cfb")
    .in("external_id", externalIds);
  if (existingError) throw new Error(`CFB tracking game status read failed: ${existingError.message}`);
  const existingStatusByExternalId = new Map(
    ((existingRows ?? []) as Array<{ external_id: number; status: string | null }>)
      .map((row) => [row.external_id, row.status]),
  );
  const rows = payloads.map((payload) => {
    const externalId = cfbProviderIntegerId(payload.game.providerGameId, "game");
    return {
      external_id: externalId,
      sport: "cfb",
      home_team_id: teamIds.get(payload.game.home.id)!,
      away_team_id: teamIds.get(payload.game.away.id)!,
      game_date: payload.game.scheduledStart,
      slate_date: computeSlateDate("cfb", payload.game.scheduledStart),
      season: payload.season,
      season_type: "regular",
      postseason: false,
      status: resolveCfbGameUpsertStatus({
        existingStatus: existingStatusByExternalId.get(externalId) ?? null,
        incomingStatus: payload.game.status,
      }),
      venue: null,
      provider_ids: { balldontlie_ncaaf: { id: payload.game.providerGameId, season: payload.season, week: payload.week } },
    };
  });
  const { data, error } = await client.from("games").upsert(rows, { onConflict: "sport,external_id" }).select("id,external_id");
  if (error) throw new Error(`CFB tracking game upsert failed: ${error.message}`);
  const providerByExternal = new Map(payloads.map((payload) => [cfbProviderIntegerId(payload.game.providerGameId, "game"), payload.game.providerGameId]));
  return new Map(((data ?? []) as Array<{ id: number; external_id: number }>).map((row) => [providerByExternal.get(row.external_id)!, row.id]));
}

function normalizeStatus(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/^status[_\s-]*/, "");
  if (["final", "completed", "post"].includes(normalized)) return "final";
  if (["in_progress", "in progress", "inprogress", "live"].includes(normalized)) return "in_progress";
  if (normalized === "postponed") return "postponed";
  if (["canceled", "cancelled"].includes(normalized)) return "canceled";
  return "scheduled";
}

export function resolveCfbGameUpsertStatus(args: {
  existingStatus: string | null;
  incomingStatus: string;
}): string {
  const incoming = normalizeStatus(args.incomingStatus);
  const existing = args.existingStatus === null ? null : normalizeStatus(args.existingStatus);
  if (existing === "final" && incoming !== "final") return "final";
  if (existing === "in_progress" && incoming === "scheduled") return "in_progress";
  return incoming;
}

export function cfbAvailabilityReportForModel(
  report: DailyEdgeGameAvailability | null,
): DailyEdgeGameAvailability | null {
  return report?.source === "Playbook" ? report : null;
}

function deepFreezeCfbAuditValue(value: unknown): void {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return;
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) deepFreezeCfbAuditValue(child);
}

function emptyResult(reason: string, tracking: TrackingResult, memberSnapshot: MemberSnapshotResult): CfbForwardWriterResult {
  return { writerRelease: CFB_FORWARD_WRITER_RELEASE, collected: false, collectionReason: reason, proposed: 0, inserted: 0, games: 0, stages: { opening: 0, unlocked: 0, t60: 0 }, publishedEvaluations: 0, publishedBestAngles: 0, publishedLeans: 0, publishedWatchlists: 0, publishedNoPlays: 0, heldMarkets: 0, apiCallsMaximum: tracking.trackingProviderRequests, healthHolds: tracking.trackingError ? ["official_tracking_incomplete"] : [], providerErrors: { playbookLines: null, playbookSplits: null, playbookInjuries: null, sharpApiSplits: null, espnInjuryNews: null, sportsDataIoAvailability: null }, captureFailures: [], publicationAttempted: false, ...memberSnapshot, ...tracking };
}
