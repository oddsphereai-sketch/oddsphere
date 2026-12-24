import { NBA_JOINT_EVIDENCE_ENABLED } from "../../automodel/nba/nbaJointEvidence";
import { NbaJointEvidenceNumericalError } from "../../automodel/nba/nbaJointEvidenceNumerics";
import { authorNbaJointEvidence, sealNbaJointEvidenceAudit, NbaJointEvidenceSourceError } from "./nbaJointEvidenceAuthor";
import { isDeepStrictEqual } from "node:util";
import { authorNbaTotalReliability, NbaTotalReliabilitySourceError } from "./nbaTotalReliabilityAuthor";
import { resolveNbaConsequencePosture } from "./nbaNamedBookPosture";
import type { NbaNativeTotalAudit } from "../../automodel/nba/nbaNativeTotal";
import { NbaTotalReliabilityCoherenceError } from "../../automodel/nba/nbaTotalReliabilityNumerics";
import { resolveNbaForecastLifecycle, NBA_FORECAST_LIFECYCLE_RELEASE } from "./nbaForecastLifecycle";
import {NBA_INDEPENDENT_INPUT_RELEASE} from '../../automodel/nba/nbaChampionRuntime';
import {nbaConditionalMarginRetainsOtherContracts, nbaNativeMarginRetainsTotalContract} from './nbaConditionalMarginContinuation';
import {createNbaRequestRosterLoader} from "./nbaRequestRoster";
import {markNbaReaderBuildFailure, type NbaReaderBuildPhase} from "./nbaReaderBuildPhase";
import {readNbaSplitEvidence} from "./nbaSplitEvidenceRead";
import {readNbaSplitHighWater} from "./nbaSplitHighWater";
import {assertNbaReaderEvidenceComplete,nbaEvidenceHighWaterError,NBA_READER_PUBLICATION_RELEASE} from "./nbaReaderPublication";
/**
 * Phase 7G (launch prep) — NBA → adapted Daily Edge response builder.
 *
 * Single shared service that runs the full NBA pipeline and returns a
 * `DailyEdgeResponse` shaped exactly like MLB's /api/lab/daily-edge
 * payload. Called by:
 *
 *   • /api/lab/daily-edge?sport=nba  — member-safe route (launch path)
 *   • /api/admin/nba-as-daily-edge   — admin debug route (kept for ops)
 *
 * Pipeline:
 *   1. Build NBA feature snapshots (DB-only) for the ET slate window
 *   2. Resolve injuries via ESPN (best-effort)
 *   3. Run the independent-first NBA model per game
 *   4. Pull persisted lines and provider-separated market evidence. The
 *      retired SharpAPI request-time split/opportunity lane is never called.
 *   5. Compose per-game NbaDailyEdgeGameDto
 *   6. Adapt to MLB-shaped DailyEdgeResponse
 *
 * Read-only. No DB writes. No prediction_records. No cron.
 *
 * Member-safe: no admin headers required, no preview-branch bypass.
 * Hosting auth gates (middleware beta cookie etc.) sit in front of
 * the calling routes and are unaffected by this helper.
 */

import { publicSplitsSupported } from "../../config/publicSplitsCapability";
import {
  buildNbaFeatureSnapshotsWithProvenance,
  type InjuryResolver,
  type NbaTeamRatingsRow,
} from "./featureSnapshot";
import { createEspnNbaGameInjuryResolver } from "./espnNbaInjuries";
import { runNbaAutoModelV2 } from "../../automodel/nba/nbaAutoModelV2";
import type { NbaPortableModelArtifact } from "../../automodel/nba/nbaPortableScoreModel";
import { scoreNbaPortableModel } from "../../automodel/nba/nbaPortableScoreModel";
import {
  applyNbaRosterRegime,
  fetchNbaLiveRosterSnapshot,
  type NbaLiveRosterSnapshot,
} from "../../automodel/nba/nbaRosterRegime";
import {
  assertNbaChampionRuntime,
  NBA_MARKET_MARRIAGE_RELEASE,
  NBA_MODEL_RELEASE,
  NBA_TOTAL_RELIABILITY_MODEL_RELEASE,
} from "../../automodel/nba/nbaChampionRuntime";
import {
  buildNbaProfessionalRuntimeFeatures,
  NBA_PROFESSIONAL_MODEL_ARTIFACT,
  selectNbaProfessionalPortableFeatures,
} from "../../automodel/nba/nbaProfessionalRuntimeArtifacts";
import { etSlateDateToUtcWindow } from "./etSlateDate";
import {
  buildNbaDailyEdgeGameDto,
  type NbaDailyEdgeDto,
  type NbaDailyEdgeGameDto,
} from "./buildNbaDailyEdgeDto";
import {
  matchSplitsRow,
  type NbaSplitsRow,
} from "./nbaSplitsClient";

assertNbaChampionRuntime();
import {
  matchOpportunitiesForGame,
  type NbaOpportunity,
} from "./nbaOpportunitiesClient";
import { selectBestNbaExecutableOffer, type NbaLineRow } from "./nbaMarketIntelligence";
import {
  buildNbaMovementHistoryFromCanonicalPrices,
  selectNbaComparableOpening,
  type NbaMovementMarket,
} from "./nbaSameBookMovement";
import {
  adaptNbaToDailyEdgeResponse,
  type NbaPickSideOpenPrices,
} from "./adaptNbaToDailyEdgeResponse";
import { supabase } from "../../db/supabase";
import { readMarketPriceHighWater } from "../marketPriceHighWater";
import { readNbaPriceEvidence } from "./nbaPriceEvidenceRead";
import { prepareNbaAttestedPriceFrames } from "./nbaMarketConsequence";
import { loadCompleteCurrentGameLines } from "../currentGameLineReader";
import {
  selectNbaConsumerExecutionBoard,
  selectNbaCurrentLineBoard,
} from "./nbaCurrentLineBoard";
import type { DailyEdgeGameDto, DailyEdgeResponse } from "../../../app/lab/lib/labTypes";
import { currentDailyEdgeBoardDate } from "../../dates/slateDate";
import {
  loadNbaRollingSchedule,
  nbaMemberAnalysisEligible,
  nbaHasResolvedOpponents,
  nbaRollingAnalysisDates,
  nbaMissingAnalyzedGames,
  type NbaRollingSchedule,
} from "./nbaRollingSchedule";
import {
  applyNbaProfessionalCandidate,
  buildNbaProfessionalCandidate,
} from "./nbaProfessionalCandidate";
import { loadNbaProfessionalCurrentState } from "./nbaProfessionalGameInputs";
import {
  applyNbaLockedMemberSnapshotPrecedence,
  applyNbaRetainedPregameSnapshotPrecedence,
  readNbaLockedUnresolvedScheduleCards,
  resolveApprovedNbaLegacyLockedEvidenceRecovery,
  type NbaLockedMemberRecord,
} from "./nbaLockedMemberSnapshot";
import {
  buildNbaProfessionalMarketReader,
  type NbaReaderPriceRow,
  type NbaReaderSplitRow,
} from "./nbaProfessionalMarketReader";
import {
  buildApprovedNbaLegacyLockedMemberGameEvidence,
  buildNbaMemberGameEvidence,
  type NbaMemberGameEvidence,
} from "./nbaMemberMarketEvidence";
import { buildNbaSpreadReaderStats } from "./nbaSpreadReaderStats";
import { isNbaAuthoritativeSportsbook } from "./nbaMarketSourceEligibility";
import { loadNbaConsumerMemberLineHistory } from "./nbaConsumerMemberLineHistory";
import { nbaIndependentInputFingerprint } from "./nbaIndependentKnowledge";
import { loadNbaMarketKnowledgeStates } from "./nbaMarketKnowledgeStore";
import type{NbaPaceOvertimeTotalContext}from"./nbaPaceOvertimeTotalFeedback";
import {loadNbaNativeTotalContext as loadNbaTotalCalibrationContext,type NbaNativeTotalContext}from"./nbaNativeTotalFeedback";
import { scoreNbaPaceOvertimeSource } from "../../automodel/nba/nbaPaceOvertimeSource";
import type { NbaTotalCalibrationContext as NbaLegacyTotalCalibrationContext } from "./nbaTotalResidualFeedback";
type NbaTotalCalibrationContext = NbaNativeTotalContext|NbaPaceOvertimeTotalContext | NbaLegacyTotalCalibrationContext;
import { selectNbaTotalCalibrationReference } from "./nbaTotalCalibrationReference";
import { NBA_NATIVE_TOTAL_RELEASE as NBA_TOTAL_CALIBRATION_RELEASE } from "../../automodel/nba/nbaNativeTotal";
import { loadNbaMarginCalibrationContext, type NbaMarginCalibrationContext } from "./nbaMarginResidualFeedback";
import { selectNbaMarginCalibrationReference } from "./nbaMarginCalibrationReference";
import { NBA_MARGIN_CALIBRATION_RELEASE } from "../../automodel/nba/nbaMarginResidualState";
import { nbaNativeMarginFeedback } from "../../automodel/nba/nbaNativeMarginEnsemble";
import type { NbaPrelockCaptureReceipt } from "./nbaPrelockMarketCapture";
import { resolveNbaExecutionFixedPoint, type NbaExecutionExclusions } from "./nbaMarketExecution";


function nbaProviderSeasonForSlate(date: string): number {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(date);
  if (!match) throw new Error(`Invalid NBA slate date: ${date}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 7 ? year : year - 1;
}

function bestExecutionSportsbook(args: {
  lines: readonly NbaLineRow[];
  market: "moneyline" | "spread" | "total";
  side: "home" | "away" | "over" | "under";
  line: number | null;
}): string | null {
  return args.lines
    .filter((row) =>
      row.market_type === args.market && row.side === args.side && row.odds_american !== null &&
      (args.market === "moneyline" || (
        row.line_value !== null && args.line !== null && Math.abs(row.line_value - args.line) < 0.01
      )))
    .sort((left, right) => (right.odds_american ?? -Infinity) - (left.odds_american ?? -Infinity))[0]
    ?.sportsbook ?? null;
}

/**
 * Phase 7H — internal NBA pipeline result. Returned by
 * `buildNbaDailyEdgePipeline` so callers that need the raw NbaDailyEdgeDto
 * (the NBA tracking writer, regression tests) can read it without
 * re-running the pipeline. The adapter consumes `nbaDto` + the
 * `openPricesByGame` map; tracking just needs `nbaDto` (for picks +
 * markets) plus a lookup of NBA external_id → DB game id (for the
 * prediction_records FK).
 */
export type NbaDailyEdgePipelineResult = {
  nbaDto: NbaDailyEdgeDto;
  openPricesByGame: Map<number, NbaPickSideOpenPrices>;
  /** Unlocked-only display evidence. Never overlays an immutable locked DTO. */
  memberEvidenceByGame: Map<number, NbaMemberGameEvidence>;
  /** Exact fully adapted member cards captured by future immutable locks. */
  lockedMemberGamesByExternalId: Map<number, DailyEdgeGameDto>;
  /** Map of NBA game external_id → games.id (DB primary key). */
  dbIdByExternalId: Map<number, number>;
};

/**
 * Phase 7H — extracted pipeline (no adaptation step). The adapter
 * wrapper below stays the canonical entry point for the daily-edge
 * route; tracking + tests use this directly when they need the raw DTO.
 *
 * Pure read-only — no DB writes anywhere in the pipeline.
 */
export async function buildNbaDailyEdgePipeline(
  date: string,
  options: {
    injuryResolver?: InjuryResolver;
    /** Sole writer scope; filter before features, evidence and model execution. */
    externalIdsFilter?: readonly number[];
    /** Read-only same-input audit hook; production callers omit this. */
    professionalArtifact?: NbaPortableModelArtifact;
    /** Read-only same-input audit hook for the superseded injury-count cap. */
    retainLegacyInjuryCap?: boolean;
    /** Read-only same-input ratings audit hook; production callers omit this. */
    teamRatingsOverride?: readonly NbaTeamRatingsRow[];
    /** Read-only same-input audit hook for the superseded price-incoherent grade path. */
    retainLegacyGradeEconomics?: boolean;
    /** Read-only same-input audit hook for the superseded Moneyline Best Angle path. */
    retainLegacyMoneylineEvidenceGrade?: boolean;
    /** Exact prior/current posture comparison on one frozen input. */
    includeR21GradePolicyAudit?: boolean;
    /** Deterministic audit/test hook. Production resolves the active provider roster once per build. */
    rosterRegimeRosterOverride?: NbaLiveRosterSnapshot;
    /** Same request-local authoritative roster for every rolling slate. */
    rosterRegimeRosterLoader?: () => Promise<NbaLiveRosterSnapshot>;
    /** Read-only same-input audit hook for the superseded score path without roster-regime correction. */
    retainLegacyRosterRegime?: boolean;
    /** Read-only same-input audit hook for a proposed complete current-line board. */
    currentLinesOverrideByExternalId?: ReadonlyMap<number, readonly NbaLineRow[]>;
    /** Exact receipt from the existing leased NBA T-60 collector. */
    prelockMarketCapture?: NbaPrelockCaptureReceipt;
    /** Request-local read-only context; null is an explicit incumbent audit. */
    totalCalibrationContextLoader?: () => Promise<NbaTotalCalibrationContext | null>;
    /** Read-only operator comparison; never a separate prediction writer. */
    onTotalReliabilityComparison?: (comparison: {
      externalId: number;
      parent: import("./nbaMarketIntelligence").MarketIntelligence;
      candidate: import("./nbaMarketIntelligence").MarketIntelligence;
      parentProjection: NbaDailyEdgeGameDto["projection"];
      candidateProjection: NbaDailyEdgeGameDto["projection"];
      mlSpreadExact: true;
    }) => void;
    marginCalibrationContextLoader?: () => Promise<NbaMarginCalibrationContext | null>;
    /** Offline incumbent contrast; no production writer supplies this. */
    retainLegacyConditionalMargin?: boolean;
    /** Explicit same-input research controls; the sole writer never sets them. */
    retainLegacyNativeTotal?:boolean;
    retainLegacyNativeLocation?:boolean;
    /** Offline original-source replay only. */
    conditionalMarginMode?: "future"|"shadow_past";
  } = {},
): Promise<NbaDailyEdgePipelineResult> {
  let buildPhase: NbaReaderBuildPhase = "feature_sources";
  try {
  const etWindow = etSlateDateToUtcWindow(date);
  const startUtcDate = etWindow.startISO.slice(0, 10);
  const endUtcDate = etWindow.endISO.slice(0, 10);
  const utcDatesToQuery =
    startUtcDate === endUtcDate ? [startUtcDate] : [startUtcDate, endUtcDate];

  const injuryResolver = options.injuryResolver ?? createEspnNbaGameInjuryResolver();
  const professionalArtifact = options.professionalArtifact ?? NBA_PROFESSIONAL_MODEL_ARTIFACT;

  type SnapshotBuildResult = Awaited<
    ReturnType<typeof buildNbaFeatureSnapshotsWithProvenance>
  >;
  const buildResults: SnapshotBuildResult[] = [];
  for (const d of utcDatesToQuery) {
    buildResults.push(
      await buildNbaFeatureSnapshotsWithProvenance(d, {
        injuryResolver,
        externalIdsFilter: options.externalIdsFilter,
        teamRatingsOverride: options.teamRatingsOverride,
      }),
    );
  }

  const seen = new Set<number>();
  const snapshots: SnapshotBuildResult["snapshots"] = [];
  const unresolvedExternalIds = new Set<number>();
  const provenance: SnapshotBuildResult["provenance"] = [];
  for (const r of buildResults) {
    for (const s of r.snapshots) {
      if (seen.has(s.game_external_id)) continue;
      if (s.game_time_iso !== null) {
        const t = new Date(s.game_time_iso).getTime();
        const lo = new Date(etWindow.startISO).getTime();
        const hi = new Date(etWindow.endISO).getTime();
        if (t < lo || t > hi) continue;
      }
      if (!nbaHasResolvedOpponents(s.away_team.abbreviation, s.home_team.abbreviation)) {
        unresolvedExternalIds.add(s.game_external_id);
        continue;
      }
      seen.add(s.game_external_id);
      snapshots.push(s);
    }
    for (const p of r.provenance) {
      if (!seen.has(p.game_external_id)) continue;
      if (provenance.some((existing) => existing.game_external_id === p.game_external_id)) continue;
      provenance.push(p);
    }
  }
  const provenanceByGame = new Map(provenance.map((p) => [p.game_external_id, p]));
  const providerSeason = nbaProviderSeasonForSlate(date);
  buildPhase = "professional_state";
  const currentState = snapshots.length === 0
    ? { games: [], boxes: [] }
    : await loadNbaProfessionalCurrentState({ supabase, season: providerSeason });
  buildPhase = "professional_features";
  const professionalFeatures = buildNbaProfessionalRuntimeFeatures({
    upcomingGames: snapshots.map((snapshot) => {
      if (snapshot.game_time_iso === null) {
        throw new Error(`NBA professional runtime game ${snapshot.game_external_id} has no tip time.`);
      }
      return {
        gameId: snapshot.game_external_id,
        season: providerSeason,
        startTime: snapshot.game_time_iso,
        homeTeam: snapshot.home_team.abbreviation,
        awayTeam: snapshot.away_team.abbreviation,
      };
    }),
    currentGames: currentState.games,
    currentBoxes: currentState.boxes,
  });
  buildPhase = "active_roster";
  const liveRoster = options.rosterRegimeRosterOverride ?? (
    snapshots.length === 0
      ? await fetchNbaLiveRosterSnapshot({ apiKey: "" })
      : await (options.rosterRegimeRosterLoader ?? fetchNbaLiveRosterSnapshot)()
  );

  // Resolve external_id → games.id so we can pull lines from DB.
  buildPhase = "current_contracts";
  const gameExternalIds = snapshots.map((s) => s.game_external_id);
  const { data: gameRows } =
    gameExternalIds.length > 0
      ? await supabase
          .from("games")
          .select("id, external_id")
          .eq("sport", "nba")
          .in("external_id", gameExternalIds)
      : { data: [] as Array<{ id: number; external_id: number }> };
  const dbIdToExt = new Map<number, number>(
    (gameRows ?? []).map((g: { id: number; external_id: number }) => [g.id, g.external_id]),
  );
  // One bounded read of the sole writer's current unlocked state. It is not
  // a second writer or a reconstruction of old/locked inputs. On failure do
  // not reset epochs and publish a newly seeded board over coherent state.
  buildPhase = "prior_knowledge";
  const priorKnowledgeByExternalId = await loadNbaMarketKnowledgeStates({ client: supabase, slateDate: date,
    modelRelease: NBA_MODEL_RELEASE, externalIdByDbId: dbIdToExt });
  buildPhase = "consumer_history";
  const consumerMemberHistory = await loadNbaConsumerMemberLineHistory({
    client: supabase,
    externalIdByDbId: dbIdToExt,
  });

  // Bulk-pull lines for all games on the slate.
  buildPhase = "current_lines";
  const linesByExtId = new Map<number, NbaLineRow[]>();
  if (options.currentLinesOverrideByExternalId) {
    for (const externalId of gameExternalIds) {
      const rows = options.currentLinesOverrideByExternalId.get(externalId) ?? [];
      linesByExtId.set(
        externalId,
        selectNbaConsumerExecutionBoard(selectNbaCurrentLineBoard(rows)),
      );
    }
  } else if ((gameRows ?? []).length > 0) {
    const dbIds = (gameRows ?? []).map((g) => g.id);
    const lineRows = await loadCompleteCurrentGameLines({
      client: supabase,
      gameIds: dbIds,
      marketTypes: ["moneyline", "spread", "total"],
      context: "buildNbaDailyEdgePipeline",
    });
    for (const l of lineRows) {
      const ext = dbIdToExt.get(l.game_id);
      if (ext === undefined) continue;
      if (!isNbaAuthoritativeSportsbook(l.sportsbook)) continue;
      const arr = linesByExtId.get(ext) ?? [];
      arr.push({
        market_type: l.market_type,
        sportsbook: l.sportsbook,
        side: l.side,
        line_value: l.line_value,
        odds_american: l.odds_american,
        fetched_at: l.fetched_at,
      });
      linesByExtId.set(ext, arr);
    }
    for (const [externalId, rows] of linesByExtId) {
      linesByExtId.set(
        externalId,
        selectNbaConsumerExecutionBoard(selectNbaCurrentLineBoard(rows)),
      );
    }
  }

  // SharpAPI is retired. These legacy adapter slots remain empty; current
  // public consensus and named-book evidence arrive through the persisted,
  // provider-separated Playbook/Owls lanes below.
  const splits: NbaSplitsRow[] = [];
  const opportunities: NbaOpportunity[] = [];

  // Internal decision evidence only. This is deliberately separate from the
  // member-card adapter: the pipeline reads the market; the adapter only
  // renders the forecast that the pipeline has already produced.
  const readerEvidenceErrors: string[] = [];
  const readerReadCoverage={release:NBA_READER_PUBLICATION_RELEASE,prices:{highWater:0,lastRead:0,rows:0},splits:{highWater:0,lastRead:0,rows:0}};
  buildPhase = "split_evidence";
  const readerSplitRowsByGame = new Map<number, NbaReaderSplitRow[]>();
  if (gameExternalIds.length > 0) {
    const splitHighWaterRead = await readNbaSplitHighWater(supabase,gameExternalIds.map(String));
    if (splitHighWaterRead.error) readerEvidenceErrors.push("split_observation_high_water_failed");
    const splitHighWaterId = splitHighWaterRead.id;
    const splitFrontierError=nbaEvidenceHighWaterError("split",splitHighWaterId);
    if(splitFrontierError)readerEvidenceErrors.push(splitFrontierError);
    const splitEvidence = await readNbaSplitEvidence({ client: supabase, eventIds: gameExternalIds.map(String), highWater: splitHighWaterId });
    if (splitEvidence.error) readerEvidenceErrors.push(splitEvidence.error);
    const rows = splitEvidence.rows;
    readerReadCoverage.splits={highWater:splitHighWaterId,lastRead:splitEvidence.lastRead,rows:rows.length};
    for (const row of rows) {
      const externalId = Number(row.canonical_event_id);
      if (!Number.isFinite(externalId) || !["moneyline", "spread", "total"].includes(row.market_type)) continue;
      const gameReaderRows = readerSplitRowsByGame.get(externalId) ?? [];
      gameReaderRows.push({
        provider: row.provider,
        sourceBook: row.source_book,
        sourceType: row.source_type,
        market: row.market_type as NbaMovementMarket,
        selectionKey: row.selection_key,
        betsPct: row.bets_pct,
        moneyPct: row.money_pct,
        marketLine: row.market_line,
        sourceObservedAt: row.source_observed_at,
        fetchedAt: row.fetched_at,
      });
      readerSplitRowsByGame.set(externalId, gameReaderRows);
    }
  }

  buildPhase = "price_evidence";
  const readerPriceRowsByGame = new Map<number, NbaReaderPriceRow[]>();
  if (gameExternalIds.length > 0) {
    const priceHighWaterRead = await readMarketPriceHighWater(supabase, "nba", gameExternalIds.map(String));
    if (priceHighWaterRead.error) readerEvidenceErrors.push("price_observation_high_water_failed");
    const priceHighWaterId = priceHighWaterRead.id;
    const knownPriceHistory=[...priorKnowledgeByExternalId.values()].some(state=>Object.keys(state.anchors).length>0);
    const priceFrontierError=nbaEvidenceHighWaterError("price",priceHighWaterId,knownPriceHistory);
    if(priceFrontierError)readerEvidenceErrors.push(priceFrontierError);
    const priceEvidence = await readNbaPriceEvidence({ client: supabase, eventIds: gameExternalIds.map(String), highWater: priceHighWaterId });
    if (priceEvidence.error) readerEvidenceErrors.push(priceEvidence.error);
    const rows = priceEvidence.rows;
    readerReadCoverage.prices={highWater:priceHighWaterId,lastRead:priceEvidence.lastRead,rows:rows.length};
    for (const row of rows) {
      const externalId = Number(row.canonical_event_id);
      if (
        !Number.isFinite(externalId) ||
        !["moneyline", "spread", "total"].includes(row.market_type) ||
        !isNbaAuthoritativeSportsbook(row.sportsbook)
      ) continue;
      const gameReaderRows = readerPriceRowsByGame.get(externalId) ?? [];
      gameReaderRows.push({
        provider: row.provider,
        providerEventId: row.provider_event_id,
        ingestionRunId: row.ingestion_run_id,
        sportsbook: row.sportsbook,
        sharpBook: row.sharp_book,
        market: row.market_type as NbaMovementMarket,
        selectionKey: row.selection_key,
        americanPrice: row.american_price,
        line: row.line,
        providerTimestamp: row.provider_timestamp,
        fetchedAt: row.fetched_at,
      });
      readerPriceRowsByGame.set(externalId, gameReaderRows);
    }
  }

  // Preserve the prior complete publication/records on a failed evidence read.
  // Successful empty reads remain valid; no supporting-source gate is added.
  assertNbaReaderEvidenceComplete(readerEvidenceErrors);

  // Use the same fully paginated canonical chronology as the professional
  // reader. A direct line_history query silently stopped at 1,000 rows and
  // made later games lose their opening-price and opening-spread evidence.
  const movementHistory = buildNbaMovementHistoryFromCanonicalPrices({
    rowsByExternalGameId: readerPriceRowsByGame,
  });

  const readerEvaluatedAt = new Date().toISOString();
  buildPhase = "total_feedback";
  const totalCalibrationContext = await (options.totalCalibrationContextLoader
    ? options.totalCalibrationContextLoader()
    : loadNbaTotalCalibrationContext({ client: supabase, evaluatedAt: readerEvaluatedAt }));
  buildPhase = "margin_feedback";
  const marginCalibrationContext = await (options.marginCalibrationContextLoader
    ? options.marginCalibrationContextLoader()
    : loadNbaMarginCalibrationContext({ client: supabase, evaluatedAt: readerEvaluatedAt }));

  buildPhase = "locked_snapshot";
  const externalToDbId = new Map<number, number>();
  for (const [dbId, ext] of dbIdToExt.entries()) externalToDbId.set(ext, dbId);
  let lockedRows: NbaLockedMemberRecord[] = [];
  if ((gameRows ?? []).length > 0) {
    const { data, error } = await supabase
      .from("prediction_records")
      .select("game_id,market,locked_at,snapshot_json")
      .eq("sport", "nba")
      .eq("slate_date", date)
      .in("game_id", (gameRows ?? []).map((game) => game.id));
    if (error) throw new Error(`NBA locked member snapshot lookup failed: ${error.message}`);
    lockedRows = (data ?? []) as NbaLockedMemberRecord[];
  }

  buildPhase = "forecast";
  const dynamicGames: NbaDailyEdgeGameDto[] = snapshots.flatMap((s) => {
    const lifecycle = resolveNbaForecastLifecycle({
      externalId: s.game_external_id, tip: s.game_time_iso,
      now: new Date(readerEvaluatedAt), dbIdByExternalId: externalToDbId, rows: lockedRows,
    });
    if (lifecycle.kind === "retained") return [lifecycle.game];
    if (lifecycle.kind === "unavailable") return [];
    const prov = provenanceByGame.get(s.game_external_id);
    if (prov === undefined) return [];
    const lines = linesByExtId.get(s.game_external_id) ?? [];
    const baseline = runNbaAutoModelV2(s, "t60_locked", {
      bookCount: new Set(lines.map((line) => line.sportsbook)).size,
      skipLegacyComparison: true,
    });
    const featureRow = professionalFeatures.get(s.game_external_id);
    if (!featureRow) throw new Error(`Missing NBA professional feature row for ${s.game_external_id}.`);
    const portableFeatureRow = selectNbaProfessionalPortableFeatures(featureRow);
    const rawIndependent = scoreNbaPortableModel(professionalArtifact, portableFeatureRow);
    const totalSource = scoreNbaPaceOvertimeSource(featureRow, rawIndependent.total);
    const rosterRegime = applyNbaRosterRegime({
      independent: rawIndependent,
      providerSeason,
      homeTeam: s.home_team.abbreviation,
      awayTeam: s.away_team.abbreviation,
      homeCurrentGames: Number(featureRow.home_current_games ?? 0),
      awayCurrentGames: Number(featureRow.away_current_games ?? 0),
      homeInjuries: s.home_injuries,
      awayInjuries: s.away_injuries,
      liveRoster,
    });
    const selectedIndependent = options.retainLegacyRosterRegime
      ? rawIndependent
      : rosterRegime.score;
    const readerPriceRows = readerPriceRowsByGame.get(s.game_external_id) ?? [];
    const preparedPriceFrames = prepareNbaAttestedPriceFrames({
      eventId: String(s.game_external_id), evaluatedAt: readerEvaluatedAt, priceRows: readerPriceRows,
    });
    const referenceContext = { eventId: String(s.game_external_id), inputFingerprint: "total-reference-preview",
      evaluatedAt: readerEvaluatedAt, priceRows: readerPriceRows, preparedPriceFrames,
      splitRows: readerSplitRowsByGame.get(s.game_external_id) ?? [], pricesTrusted: true, splitsTrusted: true };
    const totalCalibration = (context: typeof referenceContext & { excludedSportsbooksByMarket?: Record<string, readonly string[]>; disabledMarkets?: readonly ("moneyline" | "spread" | "total")[] }) => {
      if (!totalCalibrationContext) return undefined;
      const distribution = professionalArtifact.distribution!;
      const reference = selectNbaTotalCalibrationReference({ context,
        law: { marginSigma: distribution.marginSigma, totalSigma: distribution.totalSigma } });
      return reference === null ? undefined : { ...totalCalibrationContext,
        evaluatedAt: readerEvaluatedAt, reference, source: totalSource };
    };
    const marginCalibration = (context: Parameters<typeof totalCalibration>[0]) => {
      if (!marginCalibrationContext) return undefined;
      const distribution = professionalArtifact.distribution!, mixture = distribution.marginCalibration;
      const reference = selectNbaMarginCalibrationReference({ context,
        law: { marginSigma: distribution.marginSigma, totalSigma: distribution.totalSigma,
          marginMixture: mixture === undefined ? undefined : { core_sigma_multiplier: mixture.coreSigmaMultiplier,
            tail_weight: mixture.tailWeight, tail_sigma_multiplier: mixture.tailSigmaMultiplier } } });
      return reference === null ? undefined : { head: marginCalibrationContext.head, state: marginCalibrationContext.state,
        evaluatedAt: readerEvaluatedAt, reference, homeTeam: s.home_team.abbreviation, awayTeam: s.away_team.abbreviation };
    };
    const makePreview = (conditionalMarginMode?: "future"|"shadow_past", nativeEnabled = false) => buildNbaProfessionalCandidate({
      conditionalMarginMode,
      nativeMarginState: nativeEnabled ? marginCalibrationContext?.nativeState : undefined,
      nativeMarginLocationState:nativeEnabled&&!options.retainLegacyNativeLocation?marginCalibrationContext?.nativeLocationState:undefined,
      nativeTotalState:!options.retainLegacyNativeTotal&&totalCalibrationContext&&"nativeState"in totalCalibrationContext?totalCalibrationContext.nativeState:undefined,
      artifact: professionalArtifact,
      featureRow: portableFeatureRow,
      lines,
      history: movementHistory,
      externalGameId: s.game_external_id,
      independentOverride: selectedIndependent,
      totalCalibration: totalCalibration(referenceContext),
      marginCalibration: marginCalibration(referenceContext),
    });
    const previewCandidate=makePreview();
    const executionBooks = (c: typeof previewCandidate): NbaExecutionExclusions => {
      const book = (market: "moneyline" | "spread" | "total", side: "home" | "away" | "over" | "under" | null, line: number | null) => {
        if (market !== "moneyline" && side !== null) {
          const pFirst = market === "spread" ? c.probabilities.spread_home_cover_prob : c.probabilities.total_over_prob;
          const probability = pFirst === null ? null : side === "home" || side === "over" ? pFirst : 1 - pFirst;
          const offer = selectBestNbaExecutableOffer({ lines, market, pickSide: side,
            acceptedBooks: market === "spread" ? c.consensus.spreadAcceptedBooks : c.consensus.totalAcceptedBooks,
            consensusPickLine: line, modelProbabilityAtPickLine: () => probability });
          if (offer) return [offer.pick.sportsbook];
        }
        const selected = side === null ? null : bestExecutionSportsbook({ lines, market, side, line });
        return selected ? [selected] : [];
      };
      return { moneyline: book("moneyline", c.picks.moneyline, null),
        spread: book("spread", c.picks.spread, c.consensus.spreadHome === null ? null : c.picks.spread === "home" ? c.consensus.spreadHome : -c.consensus.spreadHome),
        total: book("total", c.picks.total, c.consensus.totalLine) };
    };
    const resolveExecution = (conditionalMarginMode?: "future"|"shadow_past", nativeEnabled = false) => resolveNbaExecutionFixedPoint({ initial: conditionalMarginMode?makePreview(conditionalMarginMode,nativeEnabled):previewCandidate, executionBooks,
      evaluate: (executionExclusions, disabledMarkets) => {
      const reader = buildNbaProfessionalMarketReader({
      evaluatedAt: readerEvaluatedAt,
      priceRows: readerPriceRows,
      splitRows: readerSplitRowsByGame.get(s.game_external_id) ?? [],
      evidenceErrors: readerEvidenceErrors,
      selectedLines: {
        spreadHome: previewCandidate.consensus.spreadHome,
        total: previewCandidate.consensus.totalLine,
      },
      excludedSportsbooksByMarket: executionExclusions,
    });
      return buildNbaProfessionalCandidate({
      conditionalMarginMode,
      nativeMarginState: nativeEnabled ? marginCalibrationContext?.nativeState : undefined,
      nativeMarginLocationState:nativeEnabled&&!options.retainLegacyNativeLocation?marginCalibrationContext?.nativeLocationState:undefined,
      nativeTotalState:!options.retainLegacyNativeTotal&&totalCalibrationContext&&"nativeState"in totalCalibrationContext?totalCalibrationContext.nativeState:undefined,
      artifact: professionalArtifact,
      featureRow: portableFeatureRow,
      lines,
      history: movementHistory,
      externalGameId: s.game_external_id,
      marketReader: reader,
      independentOverride: selectedIndependent,
      totalCalibration: totalCalibration({ ...referenceContext, excludedSportsbooksByMarket: executionExclusions, disabledMarkets }),
      marginCalibration: marginCalibration({ ...referenceContext, excludedSportsbooksByMarket: executionExclusions, disabledMarkets }),
      marketContext: {
        eventId: String(s.game_external_id), evaluatedAt: readerEvaluatedAt,
        inputFingerprint: nbaIndependentInputFingerprint({ modelRelease: NBA_INDEPENDENT_INPUT_RELEASE,
          artifactRelease: professionalArtifact.release, featureRelease: professionalArtifact.featureRelease, rosterRelease: rosterRegime.audit.release,
          features: portableFeatureRow, independentMargin: selectedIndependent.marginHome, independentTotal: selectedIndependent.total,
          residualLaw: previewCandidate.priceLaw,
          injuriesKnown: [s.data_quality.home_injuries_known, s.data_quality.away_injuries_known],
          homeInjuries: s.home_injuries, awayInjuries: s.away_injuries, rosterStatus: rosterRegime.audit.status,
          homeRetained: rosterRegime.audit.homeRetainedMinutesShare, awayRetained: rosterRegime.audit.awayRetainedMinutesShare }),
        previousState: priorKnowledgeByExternalId.get(s.game_external_id),
        priceRows: readerPriceRows, preparedPriceFrames, splitRows: readerSplitRowsByGame.get(s.game_external_id) ?? [],
        pricesTrusted: reader.evidenceFamilies?.prices !== "failed", splitsTrusted: reader.evidenceFamilies?.splits !== "failed",
        excludedSportsbooksByMarket: executionExclusions,
        disabledMarkets,
      },
      });
    } });
    const conditionalMode=options.retainLegacyConditionalMargin?undefined:options.conditionalMarginMode??"future";
    const parentResolution=resolveExecution();
    const proposedResolution=conditionalMode?resolveExecution(conditionalMode):parentResolution;
    const splitsRow = matchSplitsRow(
      splits,
      s.home_team.abbreviation,
      s.away_team.abbreviation,
    );
    const gameOpps = matchOpportunitiesForGame(
      opportunities,
      s.home_team.abbreviation,
      s.away_team.abbreviation,
    );
    const authorDto=(selected:typeof parentResolution.candidate)=>{
      const pred=applyNbaProfessionalCandidate({baseline,candidate:selected,retainLegacyInjuryCap:options.retainLegacyInjuryCap});
      const dto=buildNbaDailyEdgeGameDto({snapshot:s,prediction:pred,provenance:prov,lines,splitsRow,opportunities:gameOpps,
        spreadReaderStats:buildNbaSpreadReaderStats(featureRow),retainLegacyGradeEconomics:options.retainLegacyGradeEconomics,
        retainLegacyMoneylineEvidenceGrade:options.retainLegacyMoneylineEvidenceGrade,includeR21GradePolicyAudit:options.includeR21GradePolicyAudit});
      return {pred,dto};
    };
    const parentAuth=authorDto(parentResolution.candidate);
    const proposedAuth=proposedResolution===parentResolution?parentAuth:authorDto(proposedResolution.candidate);
    // A new execution/reference fixed point cannot silently change the original
    // winner or Total contract. Preserve the whole original family on a change.
    const retained=nbaConditionalMarginRetainsOtherContracts(parentAuth.dto,proposedAuth.dto);
    const controlResolution=retained?proposedResolution:parentResolution;
    const controlAuth=retained?proposedAuth:parentAuth;
    const nativeResolution=conditionalMode&&marginCalibrationContext?.nativeState?resolveExecution(conditionalMode,true):controlResolution;
    const nativeAuth=nativeResolution===controlResolution?controlAuth:authorDto(nativeResolution.candidate);
    // A complete new Margin/winner law may change both ML and Spread, while
    // retaining the entire incumbent Total contract across source selection.
    const nativeRetained=nbaNativeMarginRetainsTotalContract(controlAuth.dto,nativeAuth.dto);
    const resolvedExecution=nativeRetained?nativeResolution:controlResolution;
    const candidate = resolvedExecution.candidate;
    const reader = candidate.marketReader!;
    const {pred,dto}=nativeRetained?nativeAuth:controlAuth;
    const spreadContract=dto.intelligence.spread;
    const finalHomeLine=spreadContract.pick_side===null||spreadContract.consensus_line===null?null:
      spreadContract.pick_side==="home"?spreadContract.consensus_line:-spreadContract.consensus_line;
    dto.grounding_audit = {
      release: NBA_MARKET_MARRIAGE_RELEASE,
      source_read_release: NBA_READER_PUBLICATION_RELEASE,
      forecast_lifecycle_release: NBA_FORECAST_LIFECYCLE_RELEASE,
      total_calibration: candidate.totalCalibration ?? { release: NBA_TOTAL_CALIBRATION_RELEASE,
        status: totalCalibrationContext ? "unavailable_reference" : "incumbent_audit", fallback: "unchanged_base_r7_forecast" },
      margin_calibration: candidate.marginCalibration ?? { release: NBA_MARGIN_CALIBRATION_RELEASE,
        status: marginCalibrationContext ? "unavailable_reference" : "incumbent_audit", fallback: "unchanged_base_r7_forecast" },
      ...(conditionalMode?{conditional_margin_calibration:candidate.conditionalMargin??(retained?null:{status:"incumbent",reason:"original_winner_or_total_contract_changed"})}:{}),
      ...(candidate.nativeMarginLocation?{native_margin_ensemble:{...candidate.nativeMarginLocation,
        baseFeedback:nbaNativeMarginFeedback(candidate.nativeMarginLocation.receipt.base,finalHomeLine)}}:
        candidate.nativeMarginEnsemble?{native_margin_ensemble:{...candidate.nativeMarginEnsemble,
        feedback:nbaNativeMarginFeedback(candidate.nativeMarginEnsemble.receipt,finalHomeLine)}}:{}),
      reader_read_coverage: readerReadCoverage,
      independent_primary: false,
      independent_role: "pristine_forecast_input_to_joint_market_decision",
      ...(options.prelockMarketCapture?.externalIds.includes(s.game_external_id)
        ? { lock_time_market_capture: options.prelockMarketCapture } : {}),
      independent_projection: {
        home_score: candidate.independent.homeScore,
        away_score: candidate.independent.awayScore,
        total: candidate.independent.total,
        margin_home: candidate.independent.marginHome,
      },
      market_reader_knowledge_state: candidate.marketConsequence?.state ?? null,
      market_reader_execution_resolution: { excluded: resolvedExecution.exclusions, iterations: resolvedExecution.iterations, cycleMarkets: resolvedExecution.cycleMarkets },
      market_reader_consequence: candidate.marketConsequence === null ? null : {
        ...candidate.marketConsequence, state: undefined,
        books: candidate.marketConsequence.books.map(book => ({ ...book, proposals: book.proposals.map(p => ({
          market: p.market, provider: p.provider, anchorCaptureAt: p.anchor.captureAt, currentCaptureAt: p.current.captureAt,
          observedLocationDelta: p.observedLocationDelta, probability: p.probability, location: p.location, delta: p.delta, path: p.path,
        })) })),
      },
      roster_regime: {
        ...rosterRegime.audit,
        selected: !options.retainLegacyRosterRegime,
      },
      market_consensus: {
        home_moneyline_probability: candidate.consensus.mlHomeNoVig,
        spread_home: candidate.consensus.spreadHome,
        total: candidate.consensus.totalLine,
        strength: candidate.consensus.consensusStrength,
        accepted_books: {
          moneyline: candidate.consensus.mlAcceptedBooks,
          spread: candidate.consensus.spreadAcceptedBooks,
          total: candidate.consensus.totalAcceptedBooks,
        },
      },
      forecast_correction: {
        applied: candidate.final.marketApplied.margin || candidate.final.marketApplied.total ||
          candidate.marginCalibration !== undefined || candidate.totalCalibration !== undefined,
        release: candidate.marginCalibration || candidate.totalCalibration ? NBA_MARKET_MARRIAGE_RELEASE : candidate.final.release,
        movement_qualified: candidate.final.movementQualified,
        movement_applied: candidate.final.movementApplied,
        opening_spread_home: candidate.openingSpread?.spreadHome ?? null,
        final_projection: {
          home_score: candidate.final.homeScore,
          away_score: candidate.final.awayScore,
          total: candidate.final.total,
          margin_home: candidate.final.marginHome,
        },
        margin_probability_calibration: candidate.nativeMarginLocation||candidate.nativeMarginEnsemble ? {
          ...candidate.probabilityCalibration, native_shape_release: candidate.probabilityCalibration.release,
          release: (candidate.nativeMarginLocation??candidate.nativeMarginEnsemble)!.release, headHash: (candidate.nativeMarginLocation??candidate.nativeMarginEnsemble)!.headHash,
        } : candidate.marginCalibration === undefined ? candidate.probabilityCalibration : {
          ...candidate.probabilityCalibration, native_shape_release: candidate.probabilityCalibration.release,
          release: candidate.marginCalibration.release, headHash: candidate.marginCalibration.headHash,
        },
        final_margin_probabilities: {
          home_win: candidate.probabilities.ml_home_win_prob,
          home_cover: candidate.probabilities.spread_home_cover_prob,
        },
      },
      market_reader: { ...reader, activeDecisionHead: candidate.marketConsequence?.release ?? null, legacyQualificationsAreDiagnostics: true },
      market_reader_price_postures: pred.audit.professional_grade_context?.namedBookPostures,
      market_reader_decision: candidate.readerDecisionAudit,
    };
    const reliability=totalCalibrationContext&&"reliability"in totalCalibrationContext?totalCalibrationContext.reliability:undefined;
    const storedLock=lockedRows.some(row=>row.game_id===externalToDbId.get(s.game_external_id)&&row.locked_at!==null);
    const withJointEvidence=(source:typeof dto,sourcePrediction:typeof pred)=>{
      // A complete older source remains an explicitly older evaluation on fallback.
      source={...source,grounding_audit:{...source.grounding_audit,model_release:NBA_TOTAL_RELIABILITY_MODEL_RELEASE}};
      if(!NBA_JOINT_EVIDENCE_ENABLED||storedLock||Date.parse(readerEvaluatedAt)>=Date.parse(s.game_time_iso??''))return source;
      if(!candidate.marketConsequence)return source;
      try{
        const joint=authorNbaJointEvidence({prediction:sourcePrediction,source,lines,consequence:candidate.marketConsequence});
        const final=buildNbaDailyEdgeGameDto({snapshot:s,prediction:joint.prediction,provenance:prov,lines,splitsRow,opportunities:gameOpps,
          spreadReaderStats:buildNbaSpreadReaderStats(featureRow),retainLegacyGradeEconomics:options.retainLegacyGradeEconomics,
          retainLegacyMoneylineEvidenceGrade:options.retainLegacyMoneylineEvidenceGrade,includeR21GradePolicyAudit:options.includeR21GradePolicyAudit});
        final.grounding_audit={...source.grounding_audit,model_release:NBA_MODEL_RELEASE,joint_evidence:sealNbaJointEvidenceAudit({source,final,receipt:joint.receipt})};
        return final;
      }catch(error){
        if(!(error instanceof NbaJointEvidenceSourceError)&&!(error instanceof NbaJointEvidenceNumericalError))throw error;
        return {...source,grounding_audit:{...source.grounding_audit,joint_evidence_context:{status:'whole_original_parent',reason:error.message}}};
      }
    };
    if(reliability&&!storedLock&&pred.v1_probabilities.native_margin_used&&Date.parse(readerEvaluatedAt)<Date.parse(s.game_time_iso??"")&&candidate.consensus.totalLine!==null){
      const nativeTotal=candidate.totalCalibration as NbaNativeTotalAudit|undefined;
      if(!nativeTotal?.receipt||!candidate.marketConsequence||!dto.intelligence.total.current_price.sportsbook)throw Error("NBA reliability requires a complete original published source family");
      let corrected:ReturnType<typeof authorNbaTotalReliability>;
      try{
        corrected=authorNbaTotalReliability({prediction:pred,parent:nativeTotal.receipt,state:reliability.checkpoint.state,
          lines,acceptedBooks:candidate.consensus.totalAcceptedBooks,initialSportsbook:dto.intelligence.total.current_price.sportsbook,
          resolvePosture:side=>resolveNbaConsequencePosture({consequence:candidate.marketConsequence!,market:"total",pickedSide:side})});
      }catch(error){
        if(!(error instanceof NbaTotalReliabilityCoherenceError)&&!(error instanceof NbaTotalReliabilitySourceError))throw error;
        dto.grounding_audit.model_release="nba_professional_unified_2026_12_15_r50_complete_game_learning";
        dto.grounding_audit.total_reliability_context={status:"whole_original_parent",reason:error instanceof NbaTotalReliabilitySourceError?error.reason:"native_mean_median_boundary"};
        return [dto];
      }
      const finalDto=buildNbaDailyEdgeGameDto({snapshot:s,prediction:corrected.prediction,provenance:prov,lines,splitsRow,opportunities:gameOpps,
        spreadReaderStats:buildNbaSpreadReaderStats(featureRow),retainLegacyGradeEconomics:options.retainLegacyGradeEconomics,
        retainLegacyMoneylineEvidenceGrade:options.retainLegacyMoneylineEvidenceGrade,includeR21GradePolicyAudit:options.includeR21GradePolicyAudit});
      if(!isDeepStrictEqual(finalDto.intelligence.ml,dto.intelligence.ml)||!isDeepStrictEqual(finalDto.intelligence.spread,dto.intelligence.spread))throw Error("NBA Total reliability changed an original ML/Spread contract");
      finalDto.grounding_audit={...dto.grounding_audit,total_reliability:corrected.audit,
        forecast_correction:{...(dto.grounding_audit.forecast_correction as Record<string,unknown>),final_projection:{...finalDto.projection}}};
      options.onTotalReliabilityComparison?.(structuredClone({externalId:s.game_external_id,
        parent:dto.intelligence.total,candidate:finalDto.intelligence.total,
        parentProjection:dto.projection,candidateProjection:finalDto.projection,mlSpreadExact:true as const}));
      return [withJointEvidence(finalDto,corrected.prediction)];
    }
    if(NBA_JOINT_EVIDENCE_ENABLED&&!storedLock){dto.grounding_audit.model_release="nba_professional_unified_2026_12_15_r50_complete_game_learning";dto.grounding_audit.joint_evidence_context={status:"whole_original_parent",reason:"complete_r51_source_family_unavailable"};}
    return [dto];
  });

  buildPhase = "locked_snapshot";
  const lockedMemberSnapshots = applyNbaLockedMemberSnapshotPrecedence({
    games: dynamicGames,
    dbIdByExternalId: externalToDbId,
    rows: lockedRows,
  });
  const retainedPregame = applyNbaRetainedPregameSnapshotPrecedence({
    games: lockedMemberSnapshots.games, dbIdByExternalId: externalToDbId,
    rows: lockedRows, now: new Date(),
  });
  for (const [id, member] of retainedPregame.memberGamesByExternalId) {
    if (!lockedMemberSnapshots.memberGamesByExternalId.has(id)) lockedMemberSnapshots.memberGamesByExternalId.set(id, member);
  }
  const unresolvedLocks = await readNbaLockedUnresolvedScheduleCards({ client: supabase, externalIds: [...unresolvedExternalIds] });
  for (const member of unresolvedLocks.memberGames) lockedMemberSnapshots.memberGamesByExternalId.set(member.external_id, member);
  const games = [...retainedPregame.games, ...unresolvedLocks.games];
  const lockedExternalIds = new Set(lockedRows.flatMap((row) => {
    if (row.locked_at === null) return [];
    const externalId = dbIdToExt.get(row.game_id);
    return externalId === undefined ? [] : [externalId];
  }));
  for (const game of unresolvedLocks.games) lockedExternalIds.add(game.game_external_id);
  const approvedLegacyRecoveryByExternalId = new Map(
    games.flatMap((game) => {
      const gameId = externalToDbId.get(game.game_external_id);
      if (gameId === undefined) return [];
      const recovery = resolveApprovedNbaLegacyLockedEvidenceRecovery({
        game,
        gameId,
        rows: lockedRows,
      });
      return recovery === null ? [] : [[game.game_external_id, recovery] as const];
    }),
  );

  const marketSignalsCapability = publicSplitsSupported("nba")
    ? ("available" as const)
    : ("unavailable_unvalidated_source" as const);

  const nbaDto: NbaDailyEdgeDto = {
    as_of: new Date().toISOString(),
    slate_date_et: date,
    utc_window: etWindow,
    provisional: true,
    // Note: this `notice` field is on the internal NbaDailyEdgeDto only.
    // The MLB-shaped DailyEdgeResponse the adapter returns does NOT
    // carry it — member UI never sees this text.
    notice: "Internal NBA preview data. Member UI ignores this field.",
    injury_ingest_enabled: true,
    market_signals_capability: marketSignalsCapability,
    games,
  };

  // Surface only a comparable same-book, same-line opening price. Missing
  // identity is unavailable—not permission to compare unrelated quotes.
  buildPhase = "member_evidence";
  const openPricesByGame = new Map<number, NbaPickSideOpenPrices>();
  const memberEvidenceByGame = new Map<number, NbaMemberGameEvidence>();
  for (const g of games) {
    const ext = g.game_external_id;
    const intel = g.intelligence;
    const lookup = (
      market: NbaMovementMarket,
      value: typeof intel.ml,
    ): number | null => {
      return selectNbaComparableOpening({
        rows: movementHistory,
        externalGameId: ext,
        market,
        side: value.pick_side,
        sportsbook: value.current_price.sportsbook,
        line: value.consensus_line,
        currentObservedAt: value.current_price.fetched_at,
      })?.americanPrice ?? null;
    };
    openPricesByGame.set(ext, {
      ml: lookup("moneyline", intel.ml),
      total: lookup("total", intel.total),
      spread: lookup("spread", intel.spread),
    });
    const approvedLegacyRecovery = approvedLegacyRecoveryByExternalId.get(ext);
    if (approvedLegacyRecovery !== undefined) {
      memberEvidenceByGame.set(ext, buildApprovedNbaLegacyLockedMemberGameEvidence({
        game: g,
        priceRows: readerPriceRowsByGame.get(ext) ?? [],
        recovery: approvedLegacyRecovery,
      }));
    } else if (!lockedExternalIds.has(ext)) {
      memberEvidenceByGame.set(ext, buildNbaMemberGameEvidence({
        game: g,
        // Display-only consumer chronology is deliberately merged here, after
        // the model and professional reader have finished. It cannot alter a
        // forecast, pick, grade, stake, or immutable locked payload.
        priceRows: [
          ...(readerPriceRowsByGame.get(ext) ?? []),
          ...(consumerMemberHistory.rowsByExternalGameId.get(ext) ?? []),
        ],
        splitRows: readerSplitRowsByGame.get(ext) ?? [],
        evaluatedAt: readerEvaluatedAt,
      }));
    }
  }

  return {
    nbaDto,
    openPricesByGame,
    memberEvidenceByGame,
    lockedMemberGamesByExternalId: lockedMemberSnapshots.memberGamesByExternalId,
    dbIdByExternalId: externalToDbId,
  };
  } catch (error) {
    markNbaReaderBuildFailure(error, buildPhase);
    throw error;
  }
}

/**
 * Adapter wrapper — runs the pipeline and adapts the result to the
 * MLB-shaped DailyEdgeResponse the shared shell consumes. This is the
 * canonical entry point for `/api/lab/daily-edge?sport=nba`.
 */
export async function buildNbaDailyEdgeAdapted(date: string): Promise<DailyEdgeResponse> {
  let buildPhase: NbaReaderBuildPhase = "rolling_schedule";
  try {
  const currentBoardDate = currentDailyEdgeBoardDate("nba");
  const includeRollingSchedule = date >= currentBoardDate;
  const rollingSchedule = includeRollingSchedule
    ? await loadNbaRollingSchedule(currentBoardDate)
    : undefined;

  // The active NBA product is a rolling seven-day analyzed board. The
  // schedule supplies exact event identity and lifecycle state; the same
  // champion pipeline that owns game-day projections supplies every normal
  // Daily Edge card and reader market. Official tracking still begins only at
  // the existing T-60 lock boundary and is not written by this read path.
  if (date === currentBoardDate && rollingSchedule && rollingSchedule.games.length > 0) {
    buildPhase = "adapter";
    return await buildNbaRollingMemberBoard(date, rollingSchedule);
  }

  // Historical official slates and explicit dates inside the active rolling
  // window are analyzed. Preseason/offseason and dates outside that bounded
  // window remain schedule-only and never invoke the model.
  if (!nbaMemberAnalysisEligible(date, currentBoardDate)) {
    return {
      as_of: new Date().toISOString(),
      sport: "nba",
      date,
      requested_date: date,
      fallback_used: false,
      slateState: "no_data",
      slate_status: null,
      last_slate_update_at: null,
      nbaRollingSchedule: rollingSchedule,
      games: [],
    };
  }

  const {
    nbaDto,
    openPricesByGame,
    memberEvidenceByGame,
    lockedMemberGamesByExternalId,
  } = await buildNbaDailyEdgePipeline(date);
  buildPhase = "adapter";
  const response = adaptNbaToDailyEdgeResponse(nbaDto, {
    openPricesByGame,
    memberEvidenceByGame,
    lockedMemberGamesByExternalId,
  });
  if (rollingSchedule) {
    // Preserve the analyzed current-day lifecycle, including completed cards
    // through the normal ET rollover. The schedule layer independently drops
    // finals, and this identity filter prevents a pregame/live duplicate.
    const analyzedGameIds = new Set(response.games.map((game) => game.external_id));
    response.nbaRollingSchedule = {
      ...rollingSchedule,
      games: rollingSchedule.games.filter((game) => !analyzedGameIds.has(game.externalId)),
    };
  }
  return response;
  } catch (error) {
    markNbaReaderBuildFailure(error, buildPhase);
    throw error;
  }
}

const NBA_ROLLING_ANALYSIS_CONCURRENCY = 3;

async function buildNbaRollingMemberBoard(
  anchorDate: string,
  schedule: NbaRollingSchedule,
): Promise<DailyEdgeResponse> {
  const eligibleDates = nbaRollingAnalysisDates(schedule, anchorDate);

  const rosterRegimeRosterLoader = createNbaRequestRosterLoader();
  const totalContextEvaluatedAt = new Date().toISOString();
  let totalContextPromise: Promise<NbaTotalCalibrationContext> | undefined;
  const totalCalibrationContextLoader = () => totalContextPromise ??= loadNbaTotalCalibrationContext({
    client: supabase, evaluatedAt: totalContextEvaluatedAt,
  });
  let marginContextPromise: Promise<NbaMarginCalibrationContext> | undefined;
  const marginCalibrationContextLoader = () => marginContextPromise ??= loadNbaMarginCalibrationContext({
    client: supabase, evaluatedAt: totalContextEvaluatedAt,
  });
  const responses: DailyEdgeResponse[] = [];
  for (let index = 0; index < eligibleDates.length; index += NBA_ROLLING_ANALYSIS_CONCURRENCY) {
    const batch = eligibleDates.slice(index, index + NBA_ROLLING_ANALYSIS_CONCURRENCY);
    responses.push(...await Promise.all(batch.map(async (slateDate) => {
      const {
        nbaDto,
        openPricesByGame,
        memberEvidenceByGame,
        lockedMemberGamesByExternalId,
      } = await buildNbaDailyEdgePipeline(slateDate, { rosterRegimeRosterLoader, totalCalibrationContextLoader, marginCalibrationContextLoader });
      return adaptNbaToDailyEdgeResponse(nbaDto, {
        openPricesByGame,
        memberEvidenceByGame,
        lockedMemberGamesByExternalId,
      });
    })));
  }

  const scheduledIds = new Set(schedule.games.map((game) => game.externalId));
  const unresolvedLocks = await readNbaLockedUnresolvedScheduleCards({ client: supabase,
    externalIds: schedule.games.filter(game => !nbaHasResolvedOpponents(game.awayTeam, game.homeTeam)).map(game => game.externalId) });
  const games = [...responses.flatMap((response) => response.games), ...unresolvedLocks.memberGames]
    .filter((game) => scheduledIds.has(game.external_id))
    .sort((left, right) => {
      const leftStart = left.gameStartAt ? Date.parse(left.gameStartAt) : Number.POSITIVE_INFINITY;
      const rightStart = right.gameStartAt ? Date.parse(right.gameStartAt) : Number.POSITIVE_INFINITY;
      return leftStart - rightStart || left.external_id - right.external_id;
    });
  const analyzedIds = new Set(games.map((game) => game.external_id));
  const missing = nbaMissingAnalyzedGames(schedule, anchorDate, analyzedIds);
  if (missing.length > 0) {
    throw new Error(
      `NBA rolling member board incomplete: ${missing.map((game) => game.externalId).join(",")}`,
    );
  }

  const asOf = responses
    .map((response) => response.as_of)
    .sort()
    .at(-1) ?? new Date().toISOString();
  return {
    as_of: asOf,
    sport: "nba",
    date: anchorDate,
    requested_date: anchorDate,
    fallback_used: false,
    slateState: games.length > 0 ? "today_published" : "no_data",
    slate_status: games.length > 0 ? "published" : null,
    last_slate_update_at: asOf,
    nbaRollingSchedule: {
      ...schedule,
      games: schedule.games.filter((game) => !analyzedIds.has(game.externalId)),
    },
    games,
  };
}
