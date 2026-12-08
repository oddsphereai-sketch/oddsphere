/**
 * Push 4c — Prediction grading service.
 *
 * Encapsulates the grading flow so both the operator (grade-predictions.ts)
 * AND the tracking-refresh cron call the same code. Pure-ish: takes a
 * supabase client, loads records + games + existing grades, computes
 * grades via gradePrediction, upserts new/changed grades.
 *
 * Idempotent on prediction_record_id (1:1 with prediction_grades).
 * Never writes to game_predictions. Never modifies prediction_records.
 *
 * Skip rules (avoid regressing finalized grades):
 *   - If existing grade row is non-pending AND new grade is pending,
 *     SKIP the upsert. We never flip a graded record back to pending
 *     just because the score data temporarily disappeared.
 *
 * Launch-day handling:
 *   - launch_day records ARE graded (so admin can see today's outcomes)
 *   - launch_day records are EXCLUDED from member-facing fresh-tracking
 *     aggregates by the tracking aggregate service, not here.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { gradePrediction } from "./predictionGrader";
import {
  selectClosingLine,
  buildClosingLineValue,
  type ClosingLineHistoryRow,
} from "./closingLineCapture";
import type {
  PredictionGradeRow,
  PredictionRecordRow,
  TrackedSport,
} from "../types/domain/Tracking";
import { computeSlateDate } from "../dates/slateDate";
import { filterCompleteUclLockManifestCohorts } from "./ucl/uclLockManifest";
import { uclFrozenTrackingForecastSide } from "./ucl/uclTrackingForecastContinuity";
import { approvedCbbResultCorrectionFinal } from "./cbb/cbbPublishedResultCorrection";
import {PREDICTION_GRADE_PERSISTENCE_RELEASE,PREDICTION_GRADE_BATCH_SIZE,predictionGradeColumnShape,isUnchangedSettledPredictionGrade,persistPredictionGradeBatch} from './predictionGradePersistence';

function staleWnbaSlateVoidGrade(
  record: PredictionRecordRow,
  source: PredictionGradeRow["grade_source"],
  expectedSlate: string,
): PredictionGradeRow {
  return {
    prediction_record_id: record.id!,
    game_id: record.game_id,
    market: record.market,
    result: "void",
    push: false,
    win: false,
    loss: false,
    void: true,
    pending: false,
    actual_home_score: null,
    actual_away_score: null,
    actual_total: null,
    actual_first_inning_runs: null,
    winning_team: null,
    grade_source: source,
    grade_notes: `WNBA slate mismatch: game ET slate ${expectedSlate}, record slate ${record.slate_date}`,
  };
}

function staleWnbaPostStartVoidGrade(
  record: PredictionRecordRow,
  source: PredictionGradeRow["grade_source"],
  gameDate: string,
): PredictionGradeRow {
  return {
    prediction_record_id: record.id!,
    game_id: record.game_id,
    market: record.market,
    result: "void",
    push: false,
    win: false,
    loss: false,
    void: true,
    pending: false,
    actual_home_score: null,
    actual_away_score: null,
    actual_total: null,
    actual_first_inning_runs: null,
    winning_team: null,
    grade_source: source,
    grade_notes: `WNBA post-start unlocked record: published_at ${record.published_at ?? "null"} after game_date ${gameDate}`,
  };
}

function isUnlockedWnbaRecordPublishedAfterStart(
  record: PredictionRecordRow,
  gameDate: string | null,
): gameDate is string {
  if (record.sport !== "wnba") return false;
  if (record.locked_at !== null) return false;
  if (record.published_at === null || gameDate === null) return false;
  const publishedMs = Date.parse(record.published_at);
  const startMs = Date.parse(gameDate);
  return Number.isFinite(publishedMs) && Number.isFinite(startMs) && publishedMs > startMs;
}

export type GradingResult = {
  persistenceRelease: typeof PREDICTION_GRADE_PERSISTENCE_RELEASE;
  sport: TrackedSport;
  slateDate: string;
  recordsLoaded: number;
  computed: {
    wins: number;
    losses: number;
    pushes: number;
    voids: number;
    pending: number;
  };
  upsertedCount: number;
  /** Fully recomputed settled payloads already identical in the database. */
  unchangedCount: number;
  skippedPendingDowngrade: number;
  /** Settle-time CLV/closing-line captures written to snapshot_json (MLB ml/total). */
  clvCaptured: number;
  errors: Array<{ prediction_record_id: number | undefined; reason: string }>;
};

/**
 * Pure helper: should we upsert this new grade row?
 *
 *   - If no existing grade → yes
 *   - If existing was pending and new is anything → yes
 *   - If existing was a final result and new is pending → NO (avoid regression)
 *   - If existing was final and new is also final (same result) → yes (no-op)
 */
export function shouldUpsertGrade(args: {
  existingResult: string | null | undefined;
  existingNotes?: string | null | undefined;
  newResult: string;
  record?: PredictionRecordRow;
}): boolean {
  const existing = args.existingResult;
  if (existing === null || existing === undefined) return true;
  if (existing === "pending") return true;
  if (
    existing === "void" &&
    args.newResult === "pending" &&
    args.record?.market === "first_inning" &&
    args.record.no_bet !== true &&
    args.record.side !== null &&
    /non-actionable:\s*toss-up/i.test(args.existingNotes ?? "")
  ) {
    return true;
  }
  if (args.newResult === "pending") return false;
  return true;
}

/**
 * Grade a locked first-inning pick from the immutable member-facing lock
 * substrate when a later mutable-row write contradicts it. This is narrowly
 * scoped to NRFI/YRFI: genuine locked Toss-Ups remain non-actionable.
 */
export function resolveRecordForGrading(record: PredictionRecordRow): PredictionRecordRow {
  if (record.market !== "first_inning" || record.locked_at === null) return record;
  const locked = record.snapshot_json?.member_facing_at_lock;
  if (typeof locked !== "object" || locked === null || Array.isArray(locked)) return record;
  const snapshot = locked as Record<string, unknown>;
  const pick = snapshot.pick;
  const side = snapshot.side;
  const actionableSnapshot =
    (pick === "NRFI" || pick === "YRFI") &&
    (side === "under" || side === "over") &&
    snapshot.no_bet !== true;
  const contradictoryRow =
    record.prediction_type === "toss_up" ||
    record.side === null ||
    record.no_bet === true ||
    record.held === true;
  if (!actionableSnapshot || !contradictoryRow) return record;

  return {
    ...record,
    pick,
    side,
    prediction_type: null,
    no_bet: false,
    held: false,
    play_grade: typeof snapshot.play_grade === "string"
      ? snapshot.play_grade as PredictionRecordRow["play_grade"]
      : record.play_grade,
    best_angle: typeof snapshot.play_grade === "string"
      ? snapshot.play_grade === "best_angle"
      : record.best_angle,
    confidence: typeof snapshot.confidence === "number" ? snapshot.confidence : record.confidence,
    line_value: typeof snapshot.line_value === "number" ? snapshot.line_value : record.line_value,
    odds_american: typeof snapshot.odds_american === "number" ? snapshot.odds_american : record.odds_american,
  };
}

/** Shared pure settlement policy for the writer and read-only audits. */
export function gradeStoredTrackingRecord(
  record: PredictionRecordRow,
  game: { status: string | null; game_date: string | null; home_score: number | null; away_score: number | null; first_inning_runs: number | null },
  source: PredictionGradeRow["grade_source"] = "auto_score_ingest",
): PredictionGradeRow {
  const correctionFinal = approvedCbbResultCorrectionFinal(record);
  if (correctionFinal && (Date.parse(game.game_date ?? "") !== Date.parse(record.game_date ?? "")
    || game.status !== "STATUS_POSTPONED" && !(game.status === "STATUS_FINAL"
      && game.home_score === correctionFinal.home_score && game.away_score === correctionFinal.away_score))) {
    throw new Error("CBB approved result correction canonical identity/final changed");
  }
  const expectedSlate = record.sport === "wnba" && game.game_date !== null
    ? computeSlateDate("wnba", game.game_date) : null;
  if (isUnlockedWnbaRecordPublishedAfterStart(record, game.game_date)) return staleWnbaPostStartVoidGrade(record, source, game.game_date);
  if (expectedSlate !== null && expectedSlate !== record.slate_date) return staleWnbaSlateVoidGrade(record, source, expectedSlate);
  return gradePrediction({ record: resolveRecordForGrading(record), game: {
    status: correctionFinal?.status ?? game.status ?? "unknown", home_score: correctionFinal?.home_score ?? game.home_score,
    away_score: correctionFinal?.away_score ?? game.away_score, first_inning_runs: game.first_inning_runs,
  }, source });
}

export async function gradePredictionsForSlate(args: {
  sport: TrackedSport;
  slateDate: string;
  apply: boolean;
  supabase: SupabaseClient;
  source: PredictionGradeRow["grade_source"];
  /** Narrow an explicit recovery to its own immutable records. Normal slate jobs omit this. */
  recordIds?: readonly number[];
  /** Exact soccer competition scope. Additive callers use this rather than
   * changing the legacy World Cup/EPL selection contract. */
  competition?: "english_premier_league" | "uefa_champions_league";
  /** Legacy generic soccer can exclude a launched competition whose exact
   * pass enforces locked-only eligibility. */
  excludeCompetition?: "english_premier_league" | "uefa_champions_league";
}): Promise<GradingResult> {
  const { sport, slateDate, apply, supabase, source } = args;
  const result: GradingResult = {
    persistenceRelease: PREDICTION_GRADE_PERSISTENCE_RELEASE,
    sport,
    slateDate,
    recordsLoaded: 0,
    computed: { wins: 0, losses: 0, pushes: 0, voids: 0, pending: 0 },
    upsertedCount: 0,
    unchangedCount: 0,
    skippedPendingDowngrade: 0,
    clvCaptured: 0,
    errors: [],
  };

  // Load records
  if (args.recordIds !== undefined) {
    if (args.recordIds.length === 0) return result;
    if (args.recordIds.length > 1000 || args.recordIds.some(id => !Number.isSafeInteger(id) || id <= 0)) {
      throw new Error("Scoped grading requires at most 1000 positive record IDs.");
    }
  }
  let recordsQuery = supabase
    .from("prediction_records")
    .select("*")
    .eq("sport", sport)
    .eq("slate_date", slateDate);
  if (args.recordIds !== undefined) recordsQuery = recordsQuery.in("id", [...new Set(args.recordIds)]);
  // MLB and EPL public records are defined at the persisted lock boundary.
  // If a pregame sweep is missed, an unlocked mutable prediction must never
  // be settled into the official member record. EPL is also competition-
  // scoped so historical World Cup rows cannot enter an active EPL cycle.
  if (sport === "mlb") recordsQuery = recordsQuery.not("locked_at", "is", null);
  if (sport === "nfl" || sport === "cfb") recordsQuery = recordsQuery.not("locked_at", "is", null);
  if (sport === "soccer" && args.competition) {
    recordsQuery = recordsQuery
      .contains("snapshot_json", { competition: args.competition })
      .not("locked_at", "is", null);
  } else if (sport === "soccer" && process.env.EPL_PIPELINE_ENABLED === "true") {
    recordsQuery = recordsQuery
      .contains("snapshot_json", { competition: "english_premier_league" })
      .not("locked_at", "is", null);
  }
  const { data: recRows, error: recErr } = await recordsQuery;
  if (recErr) {
    result.errors.push({ prediction_record_id: undefined, reason: `records fetch: ${recErr.message}` });
    return result;
  }
  const competitionFiltered = ((recRows ?? []) as PredictionRecordRow[]).filter((record) => {
    const competition = record.competition ?? record.snapshot_json?.competition;
    if (args.excludeCompetition !== undefined && competition === args.excludeCompetition) return false;
    return true;
  });
  // Establish the exact four-market immutable UCL manifest before excluding
  // held rows. A held row is grading-eligible only when its own immutable
  // member payload retained the exact displayed forecast; null odds still
  // keep that record outside price ROI.
  const records = filterCompleteUclLockManifestCohorts(competitionFiltered).filter((record) => {
    const competition = record.competition ?? record.snapshot_json?.competition;
    return competition !== "uefa_champions_league"
      || record.held !== true
      || uclFrozenTrackingForecastSide(record) !== null;
  });
  result.recordsLoaded = records.length;
  if (records.length === 0) return result;

  // Load games + first_inning_runs
  const gameIds = Array.from(new Set(records.map((r) => r.game_id)));
  const { data: gameRows, error: gErr } = await supabase
    .from("games")
    .select("id, status, home_score, away_score, first_inning_runs, game_date")
    .in("id", gameIds);
  if (gErr) {
    result.errors.push({ prediction_record_id: undefined, reason: `games fetch: ${gErr.message}` });
    return result;
  }
  const gameById = new Map<number, {
    id: number;
    status: string | null;
    home_score: number | null;
    away_score: number | null;
    first_inning_runs: number | null;
    game_date: string | null;
  }>(
    ((gameRows ?? []) as Array<{
      id: number;
      status: string | null;
      home_score: number | null;
      away_score: number | null;
      first_inning_runs: number | null;
      game_date: string | null;
    }>).map((g) => [g.id, g]),
  );

  // 2026-06-22 — Settle-time CLV/closing-line capture (MLB ml/total only;
  // line_history does not carry first_inning). Reconstruct the closing line
  // from line_history and stamp a closing_line_value audit blob into
  // prediction_records.snapshot_json. Only fetch history for games that still
  // have an uncaptured ml/total record. Additive audit — never touches grades
  // or any decision field; idempotent (skips rows already captured).
  const closingHistByGame = new Map<number, ClosingLineHistoryRow[]>();
  if (apply && sport === "mlb") {
    const gamesNeedingClv = new Set<number>();
    for (const rec of records) {
      if (rec.market !== "moneyline" && rec.market !== "total") continue;
      if (rec.side === null) continue;
      const existing = (rec.snapshot_json?.closing_line_value ?? null) as
        | { closing_odds_american?: number | null }
        | null;
      if (existing === null || existing.closing_odds_american == null) {
        gamesNeedingClv.add(rec.game_id);
      }
    }
    const histResults = await Promise.all(
      Array.from(gamesNeedingClv).map(async (gid) => {
        const g = gameById.get(gid);
        if (!g?.game_date) return [gid, [] as ClosingLineHistoryRow[]] as const;
        const { data } = await supabase
          .from("line_history")
          .select("market_type, side, sportsbook, odds_american, line_value, recorded_at")
          .eq("game_id", gid)
          .in("market_type", ["moneyline", "total"])
          .is("player_id", null)
          .lte("recorded_at", g.game_date)
          .order("recorded_at", { ascending: false })
          .limit(150);
        return [gid, (data ?? []) as ClosingLineHistoryRow[]] as const;
      }),
    );
    for (const [gid, rows] of histResults) closingHistByGame.set(gid, rows);
  }

  // Existing grades — to decide skip-vs-upsert
  const recordIds = records
    .map((r) => r.id)
    .filter((x): x is number => x !== undefined);
  const { data: existingGrades, error: existingGradesError } = await supabase
    .from("prediction_grades")
    .select("*")
    .in("prediction_record_id", recordIds);
  if(existingGradesError){
    result.errors.push({prediction_record_id:undefined,reason:`existing grades fetch: ${existingGradesError.message}`});
    return result;
  }
  const existingByRecordId = new Map<number, PredictionGradeRow>(
    ((existingGrades ?? []) as PredictionGradeRow[]).map(g=>[g.prediction_record_id,g]),
  );

  const nowISO = new Date().toISOString();
  const pendingGrades:PredictionGradeRow[]=[];
  const flushGrades=async()=>{
    const rows=pendingGrades.splice(0);
    const persisted=await persistPredictionGradeBatch(supabase,rows);
    result.upsertedCount+=persisted.written;result.errors.push(...persisted.errors);
  };
  try {
  for (const rec of records) {
    const gradingRecord = resolveRecordForGrading(rec);
    const game = gameById.get(rec.game_id);
    if (game === undefined || rec.id === undefined) continue;
    const grade = gradeStoredTrackingRecord(rec, game, source);
    if (grade.win) result.computed.wins++;
    else if (grade.loss) result.computed.losses++;
    else if (grade.push) result.computed.pushes++;
    else if (grade.void) result.computed.voids++;
    else result.computed.pending++;

    // Settle-time CLV capture (MLB ml/total). Runs once per record on/after the
    // first settled result, independent of the grade upsert skip logic, so a
    // capture that previously failed is retried. Skips gracefully when no
    // closing line exists (e.g. first_inning, or no pre-start history).
    if (
      apply &&
      sport === "mlb" &&
      grade.result !== "pending" &&
      (rec.market === "moneyline" || rec.market === "total") &&
      rec.side !== null &&
      game.game_date !== null
    ) {
      const existing = (rec.snapshot_json?.closing_line_value ?? null) as
        | { closing_odds_american?: number | null }
        | null;
      const alreadyCaptured = existing !== null && existing.closing_odds_american != null;
      if (!alreadyCaptured) {
        const histRows: ClosingLineHistoryRow[] = closingHistByGame.get(rec.game_id) ?? [];
        const selection = selectClosingLine(histRows, rec.market, rec.side, game.game_date);
        if (selection !== null) {
          const closingLineValue = buildClosingLineValue({
            market: rec.market,
            side: rec.side,
            betOddsAmerican: rec.odds_american,
            selection,
            gameDateISO: game.game_date,
            nowISO,
          });
          const mergedSnapshot = { ...(rec.snapshot_json ?? {}), closing_line_value: closingLineValue };
          const { error: clvErr } = await supabase
            .from("prediction_records")
            .update({ snapshot_json: mergedSnapshot })
            .eq("id", rec.id);
          if (clvErr) {
            result.errors.push({ prediction_record_id: rec.id, reason: `clv capture: ${clvErr.message}` });
          } else {
            result.clvCaptured++;
          }
        }
      }
    }

    const existingGrade = existingByRecordId.get(rec.id);
    const existingResult = existingGrade?.result;
    const shouldWrite = shouldUpsertGrade({
      existingResult,
      existingNotes: existingGrade?.grade_notes,
      newResult: grade.result,
      record: gradingRecord,
    });
    if (!shouldWrite) {
      result.skippedPendingDowngrade++;
      continue;
    }
    if(isUnchangedSettledPredictionGrade(existingGrade,grade)){
      result.unchangedCount++;
      continue;
    }
    if (!apply) {
      // dry-run mode — count but don't write
      result.upsertedCount++;
      continue;
    }

    // Phase 6B.21 — stamp graded_at = NOW when a row transitions from
    // pending (or first insert) to a settled result. Postgres UPDATE
    // doesn't bump the DB DEFAULT now() on conflict, so without this
    // explicit stamp a row that was first INSERTed as pending then
    // UPSERTed to win/loss keeps the original pending-time timestamp —
    // which would mis-order the "Latest Results" feed. We do NOT bump
    // graded_at on settled→settled idempotent re-upserts (would cause
    // historical rows to perpetually float to the top of the feed).
    const isFirstSettle =
      grade.result !== "pending" &&
      (existingResult === undefined ||
        existingResult === null ||
        existingResult === "pending");
    const payload = isFirstSettle
      ? { ...grade, graded_at: new Date().toISOString() }
      : grade;
    if(pendingGrades.length&&predictionGradeColumnShape(pendingGrades[0])!==predictionGradeColumnShape(payload))await flushGrades();
    pendingGrades.push(payload);
    if(pendingGrades.length>=PREDICTION_GRADE_BATCH_SIZE)await flushGrades();
  }
  } finally {
    // Earlier valid rows still persist if a later record fails computation.
    await flushGrades();
  }

  return result;
}
