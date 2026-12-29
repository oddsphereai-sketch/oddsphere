import { NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_MODEL_RELEASE } from "../../automodel/nba/nbaJointEvidence";
import { NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
import { NBA_TOTAL_RELIABILITY_RELEASE } from "../../automodel/nba/nbaTotalReliability";
import { assertNbaPaceOvertimeTotalMember } from "./nbaPaceOvertimeTotalMember";
import { assertNbaPriceAwareTotalMember } from "./nbaPriceAwareTotalMember";
import {assertNbaConditionalMarginMember} from './nbaConditionalMarginMember';
import {NBA_CONDITIONAL_MARGIN_RELEASE} from '../../automodel/nba/nbaConditionalMargin';
import {NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE} from '../../automodel/nba/nbaNativeMarginState';
/**
 * Phase 7H — NBA prediction_records writer.
 *
 * Reads the same NBA pipeline that powers the member-facing Daily
 * Edge (so tracked picks match what users saw) and writes one
 * `prediction_records` row per non-held market.
 *
 * Scope:
 *   • Official markets: moneyline, spread, and total beginning with the
 *     owner-approved 2026-27 regular-season launch.
 *   • No NRFI / YRFI / FI — those are MLB-only concepts.
 *
 * Idempotency:
 *   • Upsert on (game_id, market, model_version, slate_date) — the
 *     same v17 unique key MLB uses. Re-running on the same slate is
 *     a no-op for already-existing rows.
 *   • Locked-row preservation: once a row has `locked_at IS NOT NULL`,
 *     subsequent passes SKIP it. The lock captures the snapshot
 *     members saw at T-60 / tip-off; we never re-mutate it after lock.
 *
 * Authoring boundary:
 *   • Only a genuinely pregame source, committed before scheduled tip, may
 *     create or refresh a forecast. A missed lock cannot authorize a postgame
 *     recomputation or a fabricated late pregame lock.
 *   • Existing locked rows remain opaque. The minute sweep performs the final
 *     T-60 refresh, verifies the captured native contract, and seals that tuple.
 *
 * Sport-safety:
 *   • Never queries / writes MLB rows.
 *   • Writes `sport='nba'` only.
 *   • Stores semantically correct market names (`moneyline`, `total`) —
 *     never `first_inning` for NBA spread.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { buildNbaDailyEdgePipeline } from "./buildNbaDailyEdgeAdapted";
import type { NbaDailyEdgeDto } from "./buildNbaDailyEdgeDto";
import type {
  MarketIntelligence,
} from "./buildNbaDailyEdgeDto";
import type { PredictionRecordRow, TrackedMarketV17 } from "../../types/domain/Tracking";
import type { RecommendationGrade } from "./nbaMarketReview";
import { adaptNbaToDailyEdgeResponse } from "./adaptNbaToDailyEdgeResponse";
import { buildNbaLockedMemberCapture } from "./nbaLockedMemberSnapshot";
import {
  isPublicallyTracked,
  NBA_SPREAD_OFFICIAL_TRACKING_START,
} from "../../config/officialTrackingStart";
import { NBA_PREDICTION_RECORD_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
import type { NbaPrelockCaptureReceipt } from "./nbaPrelockMarketCapture";
import { NBA_PACE_OVERTIME_TOTAL_RELEASE as NBA_TOTAL_CALIBRATION_RELEASE } from "../../automodel/nba/nbaPaceOvertimeTotal";
import { NBA_MARGIN_CALIBRATION_RELEASE } from "../../automodel/nba/nbaMarginResidualState";

/** Within this many minutes of tip-off, the lock seals the snapshot. */
const LOCK_MINUTES_BEFORE_TIP = 60;

import { NBA_PREDICTION_RECORD_WRITER_RELEASE, nbaRecordAuthoringFailure } from "./nbaPredictionRecordAuthoring";

/** Model version tag — must be stable across passes for the unique key
 * to dedupe properly. v0 is the active NBA model (nbaAutoModelV1). */
export const NBA_PREDICTION_RECORD_MODEL_VERSION = NBA_PREDICTION_RECORD_RELEASE;
export const NBA_SNAPSHOT_EVIDENCE_METADATA_RELEASE =
  "nba_snapshot_evidence_metadata_2026_11_04_r1_authoritative_member_capture" as const;

export type CreateNbaRecordsOptions = {
  slateDate: string;
  /** When false → dry-run; no DB writes. */
  apply: boolean;
  /** Used to tag launch-day records the admin UI may want to exclude. */
  launchDay: boolean;
  /** T-60 sweep writes the final tuple first, verifies it, then locks atomically. */
  deferLock?: boolean;
  /** Optional bounded write scope for games entering the lock window. */
  externalIdsFilter?: readonly number[];
  prelockMarketCapture?: NbaPrelockCaptureReceipt;
  supabase: SupabaseClient;
};

export type ProposedNbaRecord = {
  game_id: number;
  external_id: number;
  matchup: string;
  market: "moneyline" | "spread" | "total";
  pick: string;
  side: string;
  line_value: number | null;
  odds_american: number | null;
  confidence: number;
  model_probability: number | null;
  market_probability: number | null;
  edge: number | null;
  play_grade: string;
  best_angle: boolean;
  game_date: string | null;
  locked_at: string | null;
  reason_if_skipped?: string;
  /** True when the row would be a fresh insert; false when already exists. */
  wouldInsert: boolean;
};

export type CreateNbaRecordsResult = {
  slateDate: string;
  apply: boolean;
  scanned: number;
  proposed: ProposedNbaRecord[];
  insertedCount: number;
  updatedCount: number;
  skippedExisting: number;
  skippedHeld: number;
  skippedLocked: number;
  errors: Array<{ game_id: number | null; market: string; reason: string }>;
};

export type ExistingNbaPredictionRecord = {
  id: number;
  game_id: number;
  market: string;
  model_version: string;
  locked_at: string | null;
};

/**
 * Resolve the one mutable/immutable record that owns each game-market slot.
 * A lock from any historical model release always wins. A single unlocked
 * legacy row may be migrated in place to the new release; ambiguous duplicate
 * rows fail closed instead of allowing a second public recommendation.
 */
export function resolveExistingNbaPredictionRecords(
  rows: readonly ExistingNbaPredictionRecord[],
): {
  byKey: Map<string, ExistingNbaPredictionRecord>;
  conflicts: Map<string, string>;
} {
  const grouped = new Map<string, ExistingNbaPredictionRecord[]>();
  for (const row of rows) {
    const key = `${row.game_id}::${row.market}`;
    grouped.set(key, [...(grouped.get(key) ?? []), row]);
  }
  const byKey = new Map<string, ExistingNbaPredictionRecord>();
  const conflicts = new Map<string, string>();
  for (const [key, candidates] of grouped) {
    const locked = candidates.filter((row) => row.locked_at !== null);
    if (locked.length === 1) {
      byKey.set(key, locked[0]!);
      continue;
    }
    if (locked.length > 1) {
      conflicts.set(key, `multiple immutable NBA records occupy ${key}`);
      continue;
    }
    const current = candidates.filter(
      (row) => row.model_version === NBA_PREDICTION_RECORD_MODEL_VERSION,
    );
    if (current.length === 1 && candidates.length === 1) {
      byKey.set(key, current[0]!);
      continue;
    }
    if (current.length === 0 && candidates.length === 1) {
      byKey.set(key, candidates[0]!);
      continue;
    }
    conflicts.set(key, `ambiguous unlocked NBA records occupy ${key}`);
  }
  return { byKey, conflicts };
}

// Translate NBA recommendation grade into the v17 prediction_records
// public play_grade taxonomy. Falls back to "lean" — the safest neutral
// when the source grade doesn't map cleanly.
function gradeToPlayGrade(g: RecommendationGrade): string {
  switch (g) {
    case "best_angle": return "best_angle";
    case "lean":       return "lean";
    case "watch":      return "market_aligned";
    case "caution":    return "market_aligned";
    case "no_play":    return "no_play";
    case "no_market":  return "provisional";
    case "held":       return "provisional";
  }
}

// Public side token the grader expects: "home"|"away" for ML,
// "over"|"under" for totals. Matches gradePrediction()'s switch.
function normalizeSide(rawPickSide: string | null): string | null {
  if (rawPickSide === null) return null;
  const v = rawPickSide.toLowerCase();
  if (v === "home" || v === "away" || v === "over" || v === "under") return v;
  return null;
}

function shouldBeLocked(tipIsoUtc: string | null, now: Date): boolean {
  if (tipIsoUtc === null) return false;
  const tipMs = new Date(tipIsoUtc).getTime();
  if (!Number.isFinite(tipMs)) return false;
  const lockBoundaryMs = tipMs - LOCK_MINUTES_BEFORE_TIP * 60 * 1000;
  return now.getTime() >= lockBoundaryMs && now.getTime() < tipMs;
}

export function buildNbaSnapshotEvidenceMetadata(opts: {
  memberGame: ReturnType<typeof adaptNbaToDailyEdgeResponse>["games"][number];
  market: "moneyline" | "spread" | "total";
  pickSide: MarketIntelligence["pick_side"];
}): {
  release: typeof NBA_SNAPSHOT_EVIDENCE_METADATA_RELEASE;
  public_splits: Record<string, unknown> | null;
  splits_state: "available" | "unavailable";
  current_price: Record<string, unknown>;
  has_splits: boolean;
} {
  const edge = opts.market === "spread"
    ? opts.memberGame.markets.first_inning
    : opts.memberGame.markets[opts.market];
  const publicRows = edge.publicSplits ?? [];
  const picked = opts.pickSide === null
    ? null
    : publicRows.find((row) => row.side === opts.pickSide) ?? null;
  const opposing = picked === null
    ? null
    : publicRows.find((row) => row !== picked) ?? null;
  const professionalRows = edge.sportsbookSplits?.rows ?? [];
  const hasSplits = publicRows.length === 2 || professionalRows.length === 2;
  const oddsStops = edge.oddsTrail?.length ?? 0;
  const lineStops = edge.lineTrail?.length ?? 0;
  const movementState = oddsStops > 1 || lineStops > 1
    ? "tracked"
    : oddsStops === 1 || lineStops === 1
      ? "current_only"
      : "unavailable";
  return {
    release: NBA_SNAPSHOT_EVIDENCE_METADATA_RELEASE,
    public_splits: picked && opposing
      ? {
          picked_side: picked.side,
          picked_handle_pct: picked.moneyPct,
          picked_bets_pct: picked.betsPct,
          opp_handle_pct: opposing.moneyPct,
          opp_bets_pct: opposing.betsPct,
        }
      : null,
    splits_state: hasSplits ? "available" : "unavailable",
    current_price: {
      odds_american: edge.currentPriceAmerican ?? edge.priceAmerican,
      sportsbook: edge.currentPriceSportsbook ?? edge.marketSource,
      observed_at: edge.currentPriceObservedAt ?? null,
      movement_state: movementState,
      odds_trail_stops: oddsStops,
      line_trail_stops: lineStops,
    },
    has_splits: hasSplits,
  };
}

function buildSnapshot(opts: {
  dto: NbaDailyEdgeDto;
  gameDto: NbaDailyEdgeDto["games"][number];
  memberGame: ReturnType<typeof adaptNbaToDailyEdgeResponse>["games"][number];
  matchup: string;
  market: "moneyline" | "spread" | "total";
  intel: MarketIntelligence;
  dataQualityTier: string | null;
  sources: {
    has_lines: boolean;
    has_splits: boolean;
    has_opportunities: boolean;
    limited_book_coverage: boolean;
    book_count: number;
  };
  // 2026-06-10: persist the model's projected scores so they survive
  // the lock and can be audited/calibrated after the game completes.
  // Pre-fix, these existed only in the live DTO and were lost at lock.
  projection: {
    home_score: number;
    away_score: number;
    total: number;
    spread_home: number;
  };
  capturedAt: string;
}): Record<string, unknown> {
  // Compact snapshot — enough context for post-grade audits but no
  // payload bloat. Mirrors MLB writer's namespaced shape so the
  // calibrationReport extractor can read NBA paths consistently.
  //
  // Duplicate audit metadata is derived from the exact member DTO embedded in
  // the same snapshot. It must never disagree with the authoritative capture
  // about split availability or same-book movement coverage.
  const evidenceMetadata = buildNbaSnapshotEvidenceMetadata({
    memberGame: opts.memberGame,
    market: opts.market,
    pickSide: opts.intel.pick_side,
  });
  return {
    sport: "nba",
    model_version: typeof opts.gameDto.grounding_audit?.model_release === "string" ? opts.gameDto.grounding_audit.model_release : NBA_PREDICTION_RECORD_MODEL_VERSION,
    grade_policy_release: opts.gameDto.intelligence.grade_policy_release ?? null,
    as_of: opts.dto.as_of,
    matchup: opts.matchup,
    market: opts.market,
    // Future locked readers can restore the exact member DTO instead of
    // reinterpreting an immutable row through newer model/reader semantics.
    ...buildNbaLockedMemberCapture({
      gameDto: opts.gameDto,
      memberGame: opts.memberGame,
    }),
    pick_label: opts.intel.pick_label,
    rationale: opts.intel.rationale,
    // Predicted scores persisted for audit + calibration. These come
    // from the NBA model's posterior blend (nbaAutoModelV1 →
    // blendPosterior). Tracking + auditor can reconcile against actual.
    predicted_home_score: opts.projection.home_score,
    predicted_away_score: opts.projection.away_score,
    predicted_total: opts.projection.total,
    predicted_spread_home: opts.projection.spread_home,
    snapshot_evidence_metadata_release: evidenceMetadata.release,
    public_splits: evidenceMetadata.public_splits,
    splits_state: evidenceMetadata.splits_state,
    current_price: evidenceMetadata.current_price,
    fair_reference: {
      mode: opts.intel.fair_reference_mode,
      books: opts.intel.fair_reference_books,
      probability: opts.intel.market_no_vig_prob_pick,
    },
    data_integrity: {
      data_quality_tier: opts.dataQualityTier,
      limited_book_coverage: opts.sources.limited_book_coverage,
      book_count: opts.sources.book_count,
      has_lines: opts.sources.has_lines,
      has_splits: evidenceMetadata.has_splits,
      has_opportunities: opts.sources.has_opportunities,
    },
    displayed_context_markets: {},
  };
}

export async function createNbaPredictionRecords(
  opts: CreateNbaRecordsOptions,
): Promise<CreateNbaRecordsResult> {
  const result: CreateNbaRecordsResult = {
    slateDate: opts.slateDate,
    apply: opts.apply,
    scanned: 0,
    proposed: [],
    insertedCount: 0,
    updatedCount: 0,
    skippedExisting: 0,
    skippedHeld: 0,
    skippedLocked: 0,
    errors: [],
  };

  // Keep the sole writer on the same season-eligibility contract as the member
  // tracker. Valid prior-season postseason history stays public, while a cron
  // retry, manual refresh, or stale slate inside the offseason/preseason window
  // cannot create official public-tracking predictions. Game/line ingestion may
  // still run during that window for operational rehearsal.
  if (!isPublicallyTracked("nba", opts.slateDate)) return result;

  // Run the same NBA pipeline that powers the member Daily Edge so
  // tracking matches what users saw. The pipeline is read-only.
  let pipelineResult: Awaited<ReturnType<typeof buildNbaDailyEdgePipeline>>;
  try {
    pipelineResult = await buildNbaDailyEdgePipeline(opts.slateDate, { prelockMarketCapture: opts.prelockMarketCapture, externalIdsFilter: opts.externalIdsFilter });
  } catch (e) {
    result.errors.push({
      game_id: null,
      market: "pipeline",
      reason: `nba pipeline failed: ${e instanceof Error ? e.message : String(e)}`,
    });
    return result;
  }
  const {
    nbaDto,
    dbIdByExternalId,
    openPricesByGame,
    memberEvidenceByGame,
    lockedMemberGamesByExternalId,
  } = pipelineResult;
  const memberGamesByExternalId = new Map(
    adaptNbaToDailyEdgeResponse(nbaDto, {
      openPricesByGame,
      memberEvidenceByGame,
      lockedMemberGamesByExternalId,
    }).games.map((game) => [game.external_id, game]),
  );

  const externalFilter = opts.externalIdsFilter === undefined ? null : new Set(opts.externalIdsFilter);
  const games = externalFilter === null
    ? nbaDto.games
    : nbaDto.games.filter((game) => externalFilter.has(game.game_external_id));
  result.scanned = games.length;
  if (games.length === 0) return result;

  // Pull every release for this slate. Filtering to the current release would
  // make an older immutable lock invisible immediately after a model bump.
  const { data: existingRows, error: exErr } = await opts.supabase
    .from("prediction_records")
    .select("id, game_id, market, model_version, locked_at")
    .eq("sport", "nba")
    .eq("slate_date", opts.slateDate);
  if (exErr) {
    result.errors.push({
      game_id: null,
      market: "lookup",
      reason: `existing-records fetch failed: ${exErr.message}`,
    });
    return result;
  }
  const existingResolution = resolveExistingNbaPredictionRecords(
    (existingRows ?? []) as ExistingNbaPredictionRecord[],
  );
  const existingByKey = existingResolution.byKey;

  const now = new Date();
  const nowIso = now.toISOString();
  const toInsert: PredictionRecordRow[] = [];
  const toUpdate: Array<{ id: number; gameId: number; payload: Partial<PredictionRecordRow> }> = [];

  for (const g of games) {
    const game_id = dbIdByExternalId.get(g.game_external_id);
    if (game_id === undefined) {
      result.errors.push({
        game_id: null,
        market: "game_lookup",
        reason: `external_id=${g.game_external_id} has no games.id row`,
      });
      continue;
    }
    const matchup = `${g.away_abbr}@${g.home_abbr}`;
    const memberGame = memberGamesByExternalId.get(g.game_external_id);
    if (memberGame === undefined) {
      result.errors.push({
        game_id,
        market: "member_snapshot",
        reason: `external_id=${g.game_external_id} has no adapted member card`,
      });
      continue;
    }
    const lockNow = opts.deferLock !== true && shouldBeLocked(g.tip_iso_utc, now);

    const perGameSources = g.intelligence.sources;
    const dataQualityTier = g.data_quality_tier ?? null;

    const officialMarkets = opts.slateDate >= NBA_SPREAD_OFFICIAL_TRACKING_START
      ? (["moneyline", "spread", "total"] as const)
      : (["moneyline", "total"] as const);
    for (const market of officialMarkets) {
      const recordKey = `${game_id}::${market}`;
      const existingConflict = existingResolution.conflicts.get(recordKey);
      if (existingConflict) {
        result.errors.push({ game_id, market, reason: existingConflict });
        continue;
      }
      const intel = market === "moneyline"
        ? g.intelligence.ml
        : market === "spread"
          ? g.intelligence.spread
          : g.intelligence.total;
      if (intel.pick_side === null) {
        result.skippedHeld++;
        continue;
      }
      const sideToken = normalizeSide(intel.pick_side);
      if (sideToken === null) {
        result.errors.push({
          game_id,
          market,
          reason: `unrecognised pick_side="${intel.pick_side}"`,
        });
        continue;
      }
      const existing = existingByKey.get(recordKey);
      if (existing !== undefined && existing.locked_at !== null) {
        result.skippedLocked++;
        result.proposed.push({
          game_id,
          external_id: g.game_external_id,
          matchup,
          market,
          pick: sideToken,
          side: sideToken,
          line_value: market === "moneyline" ? null : intel.consensus_line,
          odds_american: intel.current_price.odds_american,
          confidence: intel.effective_confidence,
          model_probability: intel.model_prob_on_pick,
          market_probability: intel.market_no_vig_prob_pick,
          edge: intel.model_prob_on_pick !== null && intel.market_no_vig_prob_pick !== null
            ? intel.model_prob_on_pick - intel.market_no_vig_prob_pick
            : null,
          play_grade: gradeToPlayGrade(intel.grade),
          best_angle: intel.grade === "best_angle",
          game_date: g.tip_iso_utc,
          locked_at: existing.locked_at,
          reason_if_skipped: "row already locked — preserved",
          wouldInsert: false,
        });
        continue;
      }
      const authoringFailure = nbaRecordAuthoringFailure({
        tip: g.tip_iso_utc, sourceAsOf: nbaDto.as_of, now: new Date(),
      });
      if (authoringFailure) {
        result.errors.push({ game_id, market, reason: `NBA pregame-only writer: ${authoringFailure}` });
        continue;
      }
      // A future member forecast can exist before any sportsbook offers this
      // game. Its native priced calibration is intentionally unavailable.
      // Preserve prior records and retry on the existing scheduled writer;
      // do not fail other games or bypass the pregame/locked-row checks.
      if ((["ml","spread","total"] as const).every(key=>g.intelligence[key].current_price.odds_american===null)) {
        result.skippedHeld++;
        continue;
      }
      const modelRelease=typeof g.grounding_audit?.model_release === "string" ? g.grounding_audit.model_release : NBA_PREDICTION_RECORD_MODEL_VERSION;
      const joint=g.grounding_audit?.joint_evidence as {status?:string}|undefined;
      if(joint&&modelRelease!==NBA_JOINT_EVIDENCE_MODEL_RELEASE)throw Error("NBA joint receipt cannot publish under a parent model identifier");
      if(g.grounding_audit?.joint_evidence_context&&modelRelease===NBA_JOINT_EVIDENCE_MODEL_RELEASE)throw Error("NBA parent fallback cannot masquerade as R52");
      const conditionalMargin=assertNbaConditionalMarginMember(g);
      const nativeMargin=g.grounding_audit?.native_margin_ensemble as {status?:string;release?:string;evaluatedAt?:string}|undefined;
      if(nativeMargin?.status==="applied"&&Date.parse(nativeMargin.evaluatedAt??"")>Date.parse(nbaDto.as_of)){
        throw Error("NBA native Margin evaluation is later than its captured source");
      }
      assertNbaPriceAwareTotalMember(g);
      assertNbaPaceOvertimeTotalMember(g);
      const nativeTotal=g.grounding_audit?.total_calibration as{receipt?:{schema?:string};evaluatedAt?:string}|undefined;
      if(g.grounding_audit?.total_reliability&&![NBA_TOTAL_RELIABILITY_MODEL_RELEASE,NBA_JOINT_EVIDENCE_MODEL_RELEASE].some(v=>v===modelRelease))throw Error("NBA reliability receipt cannot publish under a parent model identifier");
      if(nativeTotal?.receipt?.schema==="nba-native-total-receipt-r6"&&Date.parse(nativeTotal.evaluatedAt??"")>Date.parse(nbaDto.as_of))throw Error("NBA native Total evaluation is later than its captured source");
      // Build the row payload from current pipeline intel. Used for
      // BOTH the insert path (new row) and the update path (pre-lock
      // refresh — keeps cards from going stale through the day).
      const row: PredictionRecordRow = {
        game_prediction_id: null,
        game_id,
        external_id: g.game_external_id,
        sport: "nba",
        slate_date: opts.slateDate,
        game_date: g.tip_iso_utc,
        matchup,
        market: market as TrackedMarketV17,
        pick: sideToken,
        side: sideToken,
        line_value: market === "moneyline" ? null : intel.consensus_line,
        odds_american: intel.current_price.odds_american,
        odds_decimal: null,
        model_used: "nba_professional_unified",
        model_version: modelRelease,
        calibration_version: (g.grounding_audit?.joint_evidence as {status?:string}|undefined)?.status==="applied" ? NBA_JOINT_EVIDENCE_RELEASE : market === "total" && (g.grounding_audit?.total_reliability as {status?:string}|undefined)?.status==="applied" ? NBA_TOTAL_RELIABILITY_RELEASE : market !== "total"&&nativeMargin?.status==="applied"?nativeMargin.release??NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE:market === "spread"&&conditionalMargin?NBA_CONDITIONAL_MARGIN_RELEASE:market === "total" && (g.grounding_audit?.total_calibration as { status?: string } | undefined)?.status === "applied"
          ? (g.grounding_audit?.total_calibration as { release?: string } | undefined)?.release ?? NBA_TOTAL_CALIBRATION_RELEASE
          : market !== "total" && (g.grounding_audit?.margin_calibration as { status?: string } | undefined)?.status === "applied"
            ? NBA_MARGIN_CALIBRATION_RELEASE : null,
        prediction_source: "nba_daily_edge",
        confidence: intel.effective_confidence,
        model_probability: intel.model_prob_on_pick,
        market_probability: intel.market_no_vig_prob_pick,
        edge: intel.model_prob_on_pick !== null && intel.market_no_vig_prob_pick !== null
          ? intel.model_prob_on_pick - intel.market_no_vig_prob_pick
          : null,
        expected_value: intel.opp_ev_percentage_pick !== null
          ? intel.opp_ev_percentage_pick / 100
          : null,
        play_grade: gradeToPlayGrade(intel.grade),
        prediction_type: market === "moneyline"
          ? "game_ml"
          : market === "spread"
            ? "game_spread"
            : "game_total",
        best_angle: intel.grade === "best_angle",
        no_bet: intel.grade === "no_play",
        no_bet_reason: intel.grade === "no_play" ? "moneyline_price_below_owner_actionable_limit" : null,
        market_aligned: intel.grade === "lean" || intel.grade === "best_angle",
        data_quality_tier: dataQualityTier,
        source_quality: perGameSources.has_lines ? "live_book" : null,
        provisional: false,
        held: false,
        hold_reason: null,
        launch_day: opts.launchDay,
        manual_outcome_expected: false,
        locked_at: lockNow ? nowIso : null,
        published_at: nbaDto.as_of,
        snapshot_json: {
          nba_prediction_record_writer_release: NBA_PREDICTION_RECORD_WRITER_RELEASE,
          ...buildSnapshot({
            dto: nbaDto,
            gameDto: g,
            memberGame,
            matchup,
            market,
            intel,
            dataQualityTier,
            sources: perGameSources,
            projection: g.projection,
            capturedAt: nowIso,
          }),
          // NBA-P0 — operator-only grounding audit (raw V2 → clean baseline →
          // grounded → regularized + accepted/rejected books + rationale).
          nba_grounding_audit: g.grounding_audit ?? null,
        },
      };

      if (existing !== undefined) {
        // Pre-lock refresh: row exists and is NOT yet locked. Update
        // with current pipeline output so the card never goes stale
        // between morning ingest and T-60 lock. Frozen-at-insert
        // columns (game_id, sport, market, etc.) are omitted. A sole unlocked
        // row from the prior release is advanced in place so a release bump
        // cannot create two public records for one game-market. Locked legacy
        // rows were returned above and can never reach this path.
        const snapshotWithProvenance = {
          ...(row.snapshot_json as Record<string, unknown>),
          refreshed_from_pipeline_at: nowIso,
          refreshed_from_pipeline_pipeline_as_of: nbaDto.as_of,
          refreshed_from_pipeline_reason: "pre_lock_intel_refresh",
        };
        const updatePayload: Partial<PredictionRecordRow> = {
          ...(existing.model_version === modelRelease
            ? {}
            : { model_version: modelRelease }),
          calibration_version: row.calibration_version,
          pick: row.pick,
          side: row.side,
          line_value: row.line_value,
          odds_american: row.odds_american,
          confidence: row.confidence,
          model_probability: row.model_probability,
          market_probability: row.market_probability,
          edge: row.edge,
          expected_value: row.expected_value,
          play_grade: row.play_grade,
          best_angle: row.best_angle,
          market_aligned: row.market_aligned,
          data_quality_tier: row.data_quality_tier,
          source_quality: row.source_quality,
          provisional: row.provisional,
          held: row.held,
          hold_reason: row.hold_reason,
          no_bet: row.no_bet,
          no_bet_reason: row.no_bet_reason,
          game_date: row.game_date,
          locked_at: row.locked_at,
          published_at: row.published_at,
          snapshot_json: snapshotWithProvenance,
        };
        toUpdate.push({ id: existing.id, gameId: game_id, payload: updatePayload });
        result.proposed.push({
          game_id,
          external_id: g.game_external_id,
          matchup,
          market,
          pick: sideToken,
          side: sideToken,
          line_value: row.line_value,
          odds_american: row.odds_american,
          confidence: row.confidence ?? 0,
          model_probability: row.model_probability,
          market_probability: row.market_probability,
          edge: row.edge,
          play_grade: row.play_grade ?? "lean",
          best_angle: row.best_angle,
          game_date: row.game_date,
          locked_at: row.locked_at,
          reason_if_skipped: lockNow
            ? "row exists; pre-lock refresh + lock event"
            : "row exists; pre-lock refresh",
          wouldInsert: false,
        });
        continue;
      }

      toInsert.push(row);
      result.proposed.push({
        game_id,
        external_id: g.game_external_id,
        matchup,
        market,
        pick: sideToken,
        side: sideToken,
        line_value: row.line_value,
        odds_american: row.odds_american,
        confidence: row.confidence ?? 0,
        model_probability: row.model_probability,
        market_probability: row.market_probability,
        edge: row.edge,
        play_grade: row.play_grade ?? "lean",
        best_angle: row.best_angle,
        game_date: row.game_date,
        locked_at: row.locked_at,
        wouldInsert: true,
      });
    }
  }

  if (!opts.apply || (toInsert.length === 0 && toUpdate.length === 0)) {
    return result;
  }

  // One game is one transaction: a missing/held market or a failed UPDATE
  // cannot leave mixed source clocks that poison later slate/lock reads.
  const gameIds = [...new Set([...toInsert.map(row => row.game_id), ...toUpdate.map(row => row.gameId)])];
  for (const gameId of gameIds) {
    const inserts = toInsert.filter(row => row.game_id === gameId);
    const updates = toUpdate.filter(row => row.gameId === gameId);
    const plans = [...inserts, ...updates.map(row => row.payload)];
    const expectedMarkets = opts.slateDate >= NBA_SPREAD_OFFICIAL_TRACKING_START ? 3 : 2;
    if (plans.length !== expectedMarkets || result.errors.some(error => error.game_id === gameId) ||
        plans.some(row => nbaRecordAuthoringFailure({ tip: row.game_date, sourceAsOf: row.published_at, now: new Date() }))) {
      result.errors.push({ game_id: gameId, market: "commit", reason: "Incomplete NBA game capture; preserve the complete previous tuple" });
      continue;
    }
    const { data, error } = await opts.supabase.rpc("commit_nba_prediction_record_game_v1", {
      p_game_id: gameId,
      p_inserts: inserts,
      p_updates: updates.map(row => ({ id: row.id, payload: row.payload })),
    });
    if (error) {
      result.errors.push({ game_id: gameId, market: "commit", reason: `Atomic NBA capture failed: ${error.message}` });
      continue;
    }
    if (!data || typeof data !== "object" || !("inserted" in data) || !("updated" in data) || !("locked" in data)) {
      result.errors.push({ game_id: gameId, market: "commit", reason: "Atomic NBA capture returned no verified result" });
      continue;
    }
    result.insertedCount += Number(data.inserted);
    result.updatedCount += Number(data.updated);
    result.skippedLocked += Number(data.locked);
  }
  return result;
}
