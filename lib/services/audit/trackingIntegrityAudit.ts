import { trackingCorrectionSupersededRecordId } from "../tracking/trackingCorrectionPrecedence";
import { computeSlateDate } from "../../dates/slateDate";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllPredictionRecords, dedupePredictionRecordsForTracking, effectiveTrackingPlayGrade, trackingDisplaySport, isTrackingRecordEligible } from "../trackingAggregateService";
import { gradeStoredTrackingRecord } from "../predictionGradingService";
import type { PredictionRecordRow, PredictionGradeRow } from "../../types/domain/Tracking";
import { hydrateCbbResultCorrectionRecords } from "../cbb/cbbPublishedResultCorrection";

export const TRACKING_INTEGRITY_AUDIT_RELEASE = "tracking_integrity_audit_2026_11_29_r4_approved_cbb_result_sources" as const;
export const TRACKING_CBB_MANIFEST_CLOCK_RELEASE = "tracking_cbb_manifest_clock_2026_11_08_r1_publication_metadata" as const;
const PAGE_SIZE = 200;
const ROLLOUT = "2026-11-08T00:00:00Z";
export type TrackingLockExpectation = { sport: string; externalId: number; market: string; grade: string; lockedAt: string; startsAt: string; source: string; exactGrade?: boolean };
export type TrackingIntegrityFinding = { kind: string; sport: string; game: number; market: string; severity: "error" | "warn"; recordId?: number; detail: string };
export type TrackingIntegrityReport = { release: typeof TRACKING_INTEGRITY_AUDIT_RELEASE; cbbManifestClockRelease: typeof TRACKING_CBB_MANIFEST_CLOCK_RELEASE; checkedAt: string; from: string; records: number; publishedActionableLocks: number; errors: number; warnings: number; findings: TrackingIntegrityFinding[]; sports: Record<string, { records: number; bestAngles: number; leans: number; settled: number; pending: number; publishedActionableLocks: number }> };
const gradeKey = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
export const trackingManifestInSlateWindow = (sport: "nfl" | "cfb", startsAt: string, from: string) => computeSlateDate(sport, startsAt) >= from;
const terminal = (value: string) => ["final", "completed", "status_final", "post", "off", "canceled", "cancelled", "postponed"].includes(value.toLowerCase().replace(/^status[_ -]*/, ""));

/** Presence/price health includes priced passes and Watchlist, not just plays.
 * An execution failure at lock remains an operational finding, never a reason
 * to manufacture missing bets or reinterpret the original public payload. */
export function inspectCbbLockedMarketCoverage(records: PredictionRecordRow[], source: {externalId:number;source:string;rows:ReadonlyArray<{market:string;grade:string;price?:number|null;reason?:string|null}>}): TrackingIntegrityFinding[] {
 const findings:TrackingIntegrityFinding[]=[];
 for(const bet of source.rows){
  const base={sport:"cbb",game:source.externalId,market:bet.market,severity:"error" as const};
  if(gradeKey(bet.grade)==="held"){
   if(bet.reason==="missing_execution_pair"||bet.reason?.startsWith("execution_"))findings.push({...base,kind:"cbb_locked_market_unpriced",detail:`Original lock has incomplete quote evaluation: ${bet.reason} (${source.source}). Preserve it for evidence review.`});
   continue;
  }
  if(!Number.isFinite(bet.price))continue;
  const row=records.find(r=>r.sport==="cbb"&&r.external_id===source.externalId&&r.market===bet.market&&r.locked_at);
  if(!row)findings.push({...base,kind:"cbb_priced_market_missing_tracking",detail:`Saved priced ${bet.grade} market has no immutable tracking record (${source.source}).`});
  else if(row.odds_american===null||row.odds_american===undefined)findings.push({...base,recordId:row.id,kind:"cbb_locked_market_price_missing",detail:`Saved priced market has an unpriced tracking record (${source.source}). Preserve both sources for review.`});
 }return findings;
}

/** A full published slate detects games absent from the lock table itself.
 * Presence only: no source grade is recalculated or retrospectively promoted. */
export function comparePublishedNflSlate(records:PredictionRecordRow[], games:ReadonlyArray<{externalId:number;startsAt:string;source:string}>,now:string):TrackingIntegrityFinding[]{
 const at=Date.parse(now),findings:TrackingIntegrityFinding[]=[],seen=new Set<string>();
 for(const g of games){const start=Date.parse(g.startsAt);if(!Number.isSafeInteger(g.externalId)||!Number.isFinite(start))throw Error("NFL published tracking manifest identity/clock invalid");
  if(start>at)continue;const key=`${g.externalId}:${start}`;if(seen.has(key))continue;seen.add(key);
  for(const market of ["moneyline","spread","total"]){const row=records.find(r=>r.sport==="nfl"&&r.external_id===g.externalId&&r.market===market&&r.locked_at);
   if(!row)findings.push({kind:"published_nfl_game_missing_tracking",sport:"nfl",game:g.externalId,market,severity:"error",detail:`Published game has started but no immutable ${market} tracking record exists (${g.source}). Preserve original source; do not fabricate a late T-60 capture.`});}
 }return findings;
}

/** Exact saved lock expectations only. No reforecast or retrospective grading changes. */
export function compareTrackingLockExpectations(records: PredictionRecordRow[], expectations: TrackingLockExpectation[]): TrackingIntegrityFinding[] {
  const byKey = new Map(records.map(r => [`${r.sport}:${r.external_id}:${r.market}`, r]));
  const findings: TrackingIntegrityFinding[] = [];
  for (const lock of expectations) {
    const row = byKey.get(`${lock.sport}:${lock.externalId}:${lock.market}`);
    const base = { sport: lock.sport, game: lock.externalId, market: lock.market };
    if (!row || !row.locked_at) {
      findings.push({ ...base, kind: "published_lock_missing_tracking", severity: "error", detail: `Saved ${lock.grade} lock has no locked tracking row (${lock.source}).` });
    } else if (lock.exactGrade !== false && effectiveTrackingPlayGrade(row) !== lock.grade) {
      // An explicitly superseding immutable correction is a different public
      // record, not a lost source grade. Older accuracy-only recoveries require
      // owner review; never manufacture recommendations from them here.
      const projection = row as PredictionRecordRow & { tracking_correction_release?: unknown; supersedes_prediction_record_id?: unknown };
      if (trackingCorrectionSupersededRecordId({ modelVersion: row.model_version, correctionRelease: projection.tracking_correction_release ?? row.snapshot_json?.tracking_correction_release, supersedesPredictionRecordId: projection.supersedes_prediction_record_id ?? row.snapshot_json?.supersedes_prediction_record_id })) continue;
      findings.push({ ...base, recordId: row.id, kind: "published_grade_differs", severity: Date.parse(lock.lockedAt) < Date.parse(ROLLOUT) ? "warn" : "error", detail: `Saved ${lock.grade}; tracked ${effectiveTrackingPlayGrade(row)}. Original records preserved for review.` });
    }
  }
  return findings;
}

export function inspectTrackingSettlements(args: { records: PredictionRecordRow[]; games: Map<number, Parameters<typeof gradeStoredTrackingRecord>[1]>; grades: Map<number, PredictionGradeRow>; now: string }): TrackingIntegrityFinding[] {
  const findings: TrackingIntegrityFinding[] = [];
  const now = Date.parse(args.now);
  for (const row of args.records) {
    if (!isTrackingRecordEligible(row)) continue;
    const game = args.games.get(row.game_id), stored = args.grades.get(row.id!);
    const base = { sport: trackingDisplaySport(row), game: row.external_id!, market: row.market, recordId: row.id };
    if (!game) { findings.push({ ...base, kind: "tracking_game_missing", severity: "error", detail: "Locked record has no canonical game." }); continue; }
    const computed = gradeStoredTrackingRecord(row, { ...game, game_date: game.game_date ?? row.game_date });
    if (!stored || stored.result === "pending") {
      if (computed.result !== "pending" || now - Date.parse(row.game_date ?? "") > 8 * 3_600_000) findings.push({ ...base, kind: "locked_result_overdue", severity: "error", detail: `Stored ${stored?.result ?? "missing"}; game ${game.status}; computed ${computed.result}.` });
    } else if (terminal(String(game.status)) && stored.result !== computed.result) {
      findings.push({ ...base, kind: "settled_result_differs", severity: "error", detail: `Stored ${stored.result}; computed ${computed.result}. Review without overwriting history.` });
    } else if (!terminal(String(game.status)) && now - Date.parse(row.game_date ?? "") > 8 * 3_600_000) {
      findings.push({ ...base, kind: "terminal_grade_source_status_regressed", severity: "warn", detail: `Retained ${stored.result}; canonical game status ${game.status}. No pending downgrade allowed.` });
    }
  }
  return findings;
}

/** One recent-window read-only guard, owned by the existing tracking-refresh
 * schedule. Complete ordered pages and narrow JSON projections keep history
 * growth outside each run's working set. Errors abort; empty failed reads are
 * never treated as healthy. Caller persists a concise error in its cron log. */
export async function runTrackingIntegrityAudit(args: { client: SupabaseClient; now?: string; from?: string }): Promise<TrackingIntegrityReport> {
  const checkedAt = args.now ?? new Date().toISOString();
  const from = args.from ?? new Date(Date.parse(checkedAt) - 8 * 86_400_000).toISOString().slice(0, 10);
  const through = new Date(Date.parse(checkedAt) + 86_400_000).toISOString().slice(0, 10);
  const deadline = AbortSignal.timeout(65_000);
  const db = args.client;
  const read = await fetchAllPredictionRecords(db, { from, to: through, signal: deadline });
  if (read.error) throw new Error(`tracking integrity ledger read failed: ${JSON.stringify(read.error)}`);
  const records = await hydrateCbbResultCorrectionRecords(db, dedupePredictionRecordsForTracking(read.rows), deadline);
  const games = new Map<number, Parameters<typeof gradeStoredTrackingRecord>[1]>(), grades = new Map<number, PredictionGradeRow>();
  const gameIds = [...new Set(records.map(r => r.game_id))], ids = records.map(r => r.id!);
  for (let i = 0; i < gameIds.length; i += PAGE_SIZE) {
    const r = await db.from("games").select("id,status,game_date,home_score,away_score,first_inning_runs").in("id", gameIds.slice(i, i + PAGE_SIZE)).abortSignal(deadline);
    if (r.error) throw new Error(`tracking integrity game read failed: ${r.error.message}`);
    for (const g of r.data ?? []) games.set(g.id, g);
  }
  for (let i = 0; i < ids.length; i += PAGE_SIZE) {
    const r = await db.from("prediction_grades").select("*").in("prediction_record_id", ids.slice(i, i + PAGE_SIZE)).abortSignal(deadline);
    if (r.error) throw new Error(`tracking integrity grade read failed: ${r.error.message}`);
    for (const g of r.data ?? []) grades.set(g.prediction_record_id, g as PredictionGradeRow);
  }
  const expectations: TrackingLockExpectation[] = [];
  for (const sport of ["nfl", "cfb"]) {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const r = await db.from(`${sport}_forward_evidence_snapshots`).select("id,provider_game_id,captured_at,game_start_at,enabled:payload->decisions->>trackingEnabled,published:payload->decisions->>publicationEnabled,bets:payload->decisions->evaluatedBets")
        .eq("stage", "t60").gte("game_start_at", `${from}T00:00:00Z`).lte("game_start_at", new Date(Date.parse(checkedAt) + 3_600_000).toISOString()).order("id").range(offset, offset + PAGE_SIZE - 1).abortSignal(deadline);
      if (r.error) throw new Error(`tracking integrity ${sport} manifest read failed: ${r.error.message}`);
      for (const s of r.data ?? []) {
        if (s.enabled !== "true" || s.published !== "true" || !trackingManifestInSlateWindow(sport as "nfl" | "cfb", s.game_start_at, from)) continue;
        for (const bet of (s.bets ?? []) as Array<{ market: string; grade: string }>) {
          const grade = gradeKey(bet.grade); if (!["best_angle", "lean"].includes(grade)) continue;
          expectations.push({ sport, externalId: Number(s.provider_game_id), market: bet.market, grade, lockedAt: s.captured_at, startsAt: s.game_start_at, source: s.id });
        }
      }
      if ((r.data?.length ?? 0) < PAGE_SIZE) break;
    }
  }
  // A failed final attempt is stored as unlocked, so the successful-T60
  // inventory above cannot establish full NFL coverage by itself.
  const nflPublishedGames:Array<{externalId:number;startsAt:string;source:string}>=[];
  for(let offset=0;;offset+=PAGE_SIZE){
    const r=await db.from("lab_response_snapshots").select("snapshot_key,games:payload->fixture->snapshot->games")
      .like("snapshot_key","nfl::daily-edge::%").gte("generated_at",`${from}T00:00:00Z`)
      .order("snapshot_key").range(offset,offset+PAGE_SIZE-1).abortSignal(deadline);
    if(r.error)throw Error("tracking integrity NFL published-slate read failed: "+r.error.message);
    for(const source of r.data??[]){if(!Array.isArray(source.games))throw Error("tracking integrity NFL published slate is malformed");
      for (const game of source.games as DailyEdgeGameDto[]) {
        if (!game.gameStartAt) throw Error("tracking integrity NFL published fixture clock missing");
        if (computeSlateDate("nfl",game.gameStartAt)<from) continue;
        const externalId = Number(game.external_id);
        nflPublishedGames.push({externalId,startsAt:game.gameStartAt,source:source.snapshot_key});
        if (!game.lockedAt) continue;
        for (const [market,key] of [["moneyline","moneyline"],["spread","first_inning"],["total","total"]] as const) {
          const grade = gradeKey(game.markets[key].verdict?.label);
          if (["best_angle","lean"].includes(grade) && !expectations.some(e=>e.sport==="nfl"&&e.externalId===externalId&&e.market===market))
            expectations.push({sport:"nfl",externalId,market,grade,lockedAt:game.lockedAt,startsAt:game.gameStartAt,source:source.snapshot_key});
        }
      }}
    if((r.data?.length??0)<PAGE_SIZE)break;
  }
  const publishedSlateFindings=comparePublishedNflSlate(records,nflPublishedGames,checkedAt);
  // CBB member-game rows intentionally have slate_date=null. Their sole
  // writer stamps generated_at at the actual lock publication. Bound reads by
  // that relational clock, then validate the original ET fixture date in JS.
  const cbbPublishedFrom = new Date(Date.parse(`${from}T00:00:00Z`) - 86_400_000).toISOString();
  const cbbCoverageFindings:TrackingIntegrityFinding[]=[];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const r = await db.from("lab_response_snapshots").select("snapshot_key,id:payload->snapshot->>gameId,locked:payload->snapshot->>lockedAt,starts:payload->snapshot->>startsAt,rows:payload->snapshot->board->rows")
      .like("snapshot_key", "cbb::member-game::%").gte("generated_at", cbbPublishedFrom).lte("generated_at", `${through}T23:59:59.999Z`).order("snapshot_key").range(offset, offset + PAGE_SIZE - 1).abortSignal(deadline);
    if (r.error) throw new Error(`tracking integrity CBB manifest read failed: ${r.error.message}`);
    for (const s of r.data ?? []) {
      if (!s.locked) continue;
      if (!s.starts || !Number.isFinite(Date.parse(s.starts))) throw new Error("tracking integrity CBB locked fixture clock missing");
      const slate = computeSlateDate("cbb", s.starts);
      if (slate < from || slate > through) continue;
      cbbCoverageFindings.push(...inspectCbbLockedMarketCoverage(records,{externalId:Number(s.id),source:s.snapshot_key,rows:(s.rows??[]) as Array<{market:string;grade:string;price?:number|null;reason?:string|null}>}));
      for (const bet of (s.rows ?? []) as Array<{ market: string; grade: string }>) {
      const grade = gradeKey(bet.grade); if (["best_angle", "lean"].includes(grade)) expectations.push({ sport: "cbb", externalId: Number(s.id), market: bet.market, grade, lockedAt: s.locked, startsAt: s.starts!, source: s.snapshot_key });
    } }
    if ((r.data?.length ?? 0) < PAGE_SIZE) break;
  }
  // NBA and NHL each freeze all three member markets in every lock's
  // capture. One surviving sibling can therefore prove a missing actionable
  // sibling without re-running either model.
  const siblingSources = [...new Map(records.filter(r => ["nba", "nhl"].includes(r.sport) && r.locked_at)
    .map(r => [r.game_id, r])).values()];
  for (let i = 0; i < siblingSources.length; i += PAGE_SIZE) {
    const batch = siblingSources.slice(i, i + PAGE_SIZE), byId = new Map(batch.map(r => [r.id!, r]));
    const r = await db.from("prediction_records").select("id,nba_ml:snapshot_json->nba_daily_edge_game_at_capture->markets->moneyline->verdict->>key,nba_total:snapshot_json->nba_daily_edge_game_at_capture->markets->total->verdict->>key,nba_spread:snapshot_json->nba_daily_edge_game_at_capture->markets->first_inning->verdict->>key,nhl_ml:snapshot_json->model_output->moneyline->>verdict,nhl_total:snapshot_json->model_output->total->>verdict,nhl_spread:snapshot_json->model_output->puck_line->>verdict")
      .in("id", batch.map(r => r.id!)).abortSignal(deadline);
    if (r.error) throw new Error(`tracking integrity sibling manifest read failed: ${r.error.message}`);
    if ((r.data?.length ?? 0) !== batch.length) throw new Error("tracking integrity sibling manifest read incomplete");
    for (const source of r.data ?? []) { const row = byId.get(source.id)!;
      const sourceGrades = row.sport === "nba" ? [source.nba_ml, source.nba_total, source.nba_spread] : [source.nhl_ml, source.nhl_total, source.nhl_spread];
      for (const [index, market] of ["moneyline", "total", "spread"].entries()) {
        const grade = gradeKey(sourceGrades[index]); if (!["best_angle", "lean"].includes(grade)) continue;
        expectations.push({ sport: row.sport, externalId: row.external_id!, market, grade, lockedAt: row.locked_at!, startsAt: row.game_date ?? "", source: `locked_sibling:${row.id}` });
      }
    }
  }
  // Independently locked native predictions catch an entirely absent game,
  // including MLB/WNBA where the public market row is the lock authority.
  // Their final writer may refine a GP grade, so this is presence-only.
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const census = await db.from("games").select("id,external_id,sport,game_date").in("sport", ["mlb", "wnba", "nba", "nhl"])
      .gte("game_date", `${from}T00:00:00Z`).lte("game_date", checkedAt).order("id").range(offset, offset + PAGE_SIZE - 1).abortSignal(deadline);
    if (census.error) throw new Error(`tracking integrity fixture census failed: ${census.error.message}`);
    const batch = census.data ?? [];
    if (batch.length) {
      const gp = await db.from("game_predictions").select("id,game_id,locked_at,ml:sport_specific->>ml_play_grade,total:sport_specific->>ou_play_grade,fi:sport_specific->fi_v2_audit->>fi_play_grade,wnba_ml:sport_specific->moneyline->>grade,wnba_total:sport_specific->total->>grade,wnba_spread:sport_specific->spread->>grade")
        .in("game_id", batch.map(g => g.id)).not("locked_at", "is", null).order("id").abortSignal(deadline);
      if (gp.error) throw new Error(`tracking integrity native manifest read failed: ${gp.error.message}`);
      if ((gp.data?.length ?? 0) >= 1_000) throw new Error("tracking integrity native manifest exceeded bounded fixture scope");
      const map = new Map(batch.map(g => [g.id, g]));
      for (const pred of gp.data ?? []) { const g = map.get(pred.game_id)!;
        const markets = g.sport === "wnba" ? { moneyline: pred.wnba_ml, total: pred.wnba_total, spread: pred.wnba_spread }
          : { moneyline: pred.ml, total: pred.total, first_inning: pred.fi };
        for (const [market, raw] of Object.entries(markets)) { const grade = gradeKey(raw); if (!["best_angle", "lean"].includes(grade)) continue;
          expectations.push({ sport: g.sport, externalId: g.external_id, market, grade, lockedAt: pred.locked_at!, startsAt: g.game_date, source: `native_lock:${pred.id}`, exactGrade: false });
        }
      }
    }
    if (batch.length < PAGE_SIZE) break;
  }
  // The active club-soccer caches retain each complete locked member card.
  const soccer = await db.from("lab_response_snapshots").select("snapshot_key,payload").in("snapshot_key", ["soccer::english_premier_league::current-week", "soccer::uefa_champions_league::current-week"]).abortSignal(deadline);
  if (soccer.error) throw new Error(`tracking integrity soccer member read failed: ${soccer.error.message}`);
  for (const s of soccer.data ?? []) {
    const board = s.payload as { games?: Array<{ external_id: number; lockedAt?: string; gameStartAt: string; markets: Record<string, { verdict?: { key?: string } }>; soccerDoubleChanceMarket?: { verdict?: { key?: string } } }> };
    if (!Array.isArray(board.games)) throw new Error("tracking integrity soccer member manifest missing");
    for (const g of board.games) { if (!g.lockedAt || g.gameStartAt < `${from}T00:00:00Z`) continue;
      const clubMarkets = { match_result: g.markets.moneyline, total: g.markets.total,
        btts: g.markets.first_inning, double_chance: g.soccerDoubleChanceMarket };
      const offset = s.snapshot_key.includes("uefa_champions_league") ? 30_000_000 : 20_000_000;
      const externalId = g.external_id < offset ? offset + g.external_id : g.external_id;
      for (const [market, m] of Object.entries(clubMarkets)) { const grade = gradeKey(m?.verdict?.key); if (!["best_angle", "lean"].includes(grade)) continue;
        expectations.push({ sport: "soccer", externalId, market, grade, lockedAt: g.lockedAt, startsAt: g.gameStartAt, source: s.snapshot_key });
      }
    }
  }
  const cbbSourceKeys = new Set(expectations.filter(lock => lock.sport === "cbb").map(lock => `${lock.externalId}:${lock.market}`));
  const cbbSourceGaps: TrackingIntegrityFinding[] = records.filter(row => row.sport === "cbb" && row.locked_at && isTrackingRecordEligible(row) &&
    ["best_angle", "lean"].includes(effectiveTrackingPlayGrade(row)) && !cbbSourceKeys.has(`${row.external_id}:${row.market}`))
    .map(row => ({ kind: "cbb_published_source_missing", sport: "cbb", game: row.external_id!, market: row.market, recordId: row.id, severity: "error",
      detail: "Locked CBB call has no independently read member lock in the audit window; never treat an empty source read as healthy coverage." }));
  const findings = [...publishedSlateFindings, ...cbbSourceGaps, ...cbbCoverageFindings, ...compareTrackingLockExpectations(records, expectations), ...inspectTrackingSettlements({ records, games, grades, now: checkedAt })];
  const sports: TrackingIntegrityReport["sports"] = {};
  for (const name of ["mlb", "nba", "wnba", "nhl", "nfl", "cfb", "cbb", "soccer", "epl", "ucl"]) sports[name] = { records: 0, bestAngles: 0, leans: 0, settled: 0, pending: 0, publishedActionableLocks: 0 };
  for (const lock of expectations) {
    const name = lock.sport === "soccer" ? lock.source.includes("uefa_champions_league") ? "ucl" : "epl" : lock.sport;
    sports[name].publishedActionableLocks++;
  }
  for (const row of records.filter(isTrackingRecordEligible)) {
    const s = sports[trackingDisplaySport(row)], grade = effectiveTrackingPlayGrade(row);
    s.records++; if (grade === "best_angle") s.bestAngles++; if (grade === "lean") s.leans++;
    if (grades.has(row.id!) && grades.get(row.id!)!.result !== "pending") s.settled++; else s.pending++;
  }
  return { release: TRACKING_INTEGRITY_AUDIT_RELEASE, cbbManifestClockRelease: TRACKING_CBB_MANIFEST_CLOCK_RELEASE, checkedAt, from, records: records.length, publishedActionableLocks: expectations.length,
    errors: findings.filter(f => f.severity === "error").length, warnings: findings.filter(f => f.severity === "warn").length, findings, sports };
}
