/**
 * WNBA Phase 2 — Stage 1c: DB-backed model run (2026-06-23).
 *
 * Reads scheduled WNBA games + odds FROM THE DB (written by seedWnbaGames +
 * refreshWnbaLines), runs the single-sourced validated model (computeWnbaPrediction
 * — Elo+Platt independent, market as calibrator, sharp-preferred decision layer,
 * modal displayed line, cold-start), and upserts `game_predictions` (ML/O/U + spread
 * in sport_specific, full audit). Locked rows (locked_at != null) are NEVER
 * overwritten; pre-lock rows update. Elo comes from getModel (BDL history, cached).
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { addDaysToSlate, currentSlateDate } from "../../dates/slateDate";
import { getModel, computeWnbaPrediction, SHARP_BOOKS, type OddRow, type WnbaPublicMarketSignals } from "./buildWnbaDailyEdgePreview";
import { resolveWnbaMoneylineSide } from "./wnbaTeams";
import {
  assertWnbaChampionRuntime,
  EXPECTED_WNBA_DISTRIBUTION_VERSION,
  EXPECTED_WNBA_GRADE_POLICY_VERSION,
  EXPECTED_WNBA_MODEL_VERSION,
} from "../../automodel/wnbaChampionRuntime";
import { WNBA_PREDICTION_RECORD_CONTRACT_VERSION } from "./buildWnbaPredictionRecords";
import {
  buildWnbaDecisionTuple,
  retainCompatibleWnbaDecisionTuple,
  WNBA_DECISION_TUPLE_CONTRACT_VERSION,
  type WnbaDecisionPriceRow,
  type WnbaDecisionTuple,
} from "./wnbaDecisionTuple";
import {
  buildWnbaForwardEvidenceCapture,
  WNBA_FORWARD_EVIDENCE_CAPTURE_KEY,
  type WnbaForwardEvidenceLineRow,
  type WnbaForwardEvidencePublicSignalRow,
  type WnbaForwardEvidenceSourceSplitRow,
  type WnbaIndependentModelEvidence,
} from "./wnbaForwardEvidenceCapture";

// DB market_type → the SharpAPI-style key computeWnbaPrediction expects.
const MKT_TO_MODEL: Record<string, string> = { moneyline: "moneyline", spread: "point_spread", total: "total_points" };
const LOCK_WINDOW_MS = 60 * 60 * 1000;

function isBeforeLockWindow(gameDate: unknown, nowMs: number): boolean {
  if (typeof gameDate !== "string") return false;
  const startMs = Date.parse(gameDate);
  return Number.isFinite(startMs) && startMs - nowMs > LOCK_WINDOW_MS;
}

type PageError = { message: string };

async function readPaginatedRows<T>(args: {
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: PageError | null }>;
  maxRows: number;
  pageSize?: number;
}): Promise<{ rows: T[]; truncated: boolean; error: string | null }> {
  const pageSize = args.pageSize ?? 1000;
  const rows: T[] = [];
  for (let from = 0; from < args.maxRows; from += pageSize) {
    const result = await args.page(from, from + pageSize - 1);
    if (result.error) return { rows, truncated: false, error: result.error.message };
    const pageRows = result.data ?? [];
    rows.push(...pageRows);
    if (pageRows.length < pageSize) return { rows, truncated: false, error: null };
  }
  return { rows, truncated: true, error: null };
}

export type RunWnbaModelResult = {
  apply: boolean;
  gamesScheduled: number;
  gamesWithOdds: number;
  gamesPredicted: number;
  skippedLocked: number;
  written: number;
  missingMarkets: Array<{ matchup: string; missing: string[] }>;
  predictions: Array<{
    matchup: string; ml: string; ou: string | null; spread: string | null;
    grades: string; books: number; trusted: number; consensus: string;
    proj: string; coldStart: boolean; flags: string[];
  }>;
  errors: string[];
};

export async function runWnbaModel(opts: {
  supabase: SupabaseClient;
  apply: boolean;
  windowDays?: number;
  logger?: (m: string) => void;
}): Promise<RunWnbaModelResult> {
  const { supabase, apply, windowDays = 3, logger = () => {} } = opts;
  if (apply) assertWnbaChampionRuntime();
  const errors: string[] = [];

  const today = currentSlateDate("wnba");
  const end = addDaysToSlate(today, windowDays);
  const { data: gameRows, error: gamesError } = await supabase
    .from("games")
    .select("id, external_id, slate_date, game_date, home_team_id, away_team_id")
    .eq("sport", "wnba").eq("status", "scheduled").gte("slate_date", today).lte("slate_date", end);
  if (gamesError) throw new Error(`WNBA scheduled games read failed: ${gamesError.message}`);
  const nowMs = Date.now();
  const games = (gameRows ?? []).filter((g) => isBeforeLockWindow(g.game_date, nowMs));
  // An authoritative empty slate needs no historical model/provider load.
  // Read failures above must never masquerade as a healthy off-day.
  if (games.length === 0) {
    return {
      apply, gamesScheduled: 0, gamesWithOdds: 0, gamesPredicted: 0, skippedLocked: 0,
      written: 0, missingMarkets: [], predictions: [], errors,
    };
  }
  const M = await getModel();

  const { data: teamRows } = await supabase.from("teams").select("id, external_id").eq("sport", "wnba");
  const bdlByTeamId = new Map<number, number>();
  for (const t of teamRows ?? []) bdlByTeamId.set(t.id as number, t.external_id as number);

  const gameIds = games.map((g) => g.id as number);
  const { data: lineRows } = gameIds.length
    ? await supabase.from("lines").select("game_id, market_type, side, sportsbook, line_value, odds_american, fetched_at").in("game_id", gameIds).is("player_id", null)
    : { data: [] as Record<string, unknown>[] };
  const historyRead = gameIds.length
    ? await readPaginatedRows<Record<string, unknown>>({
        maxRows: 100_000,
        page: (from, to) => supabase
          .from("line_history")
          .select("game_id, market_type, side, sportsbook, line_value, odds_american, recorded_at, is_opener")
          .in("game_id", gameIds)
          .in("market_type", ["moneyline", "total", "spread"])
          .not("odds_american", "is", null)
          .order("recorded_at", { ascending: false })
          .order("game_id", { ascending: true })
          .range(from, to),
      })
    : { rows: [] as Record<string, unknown>[], truncated: false, error: null };
  if (historyRead.error) errors.push(`line_history read: ${historyRead.error}`);
  const historyRows = historyRead.rows;
  const { data: publicSignalRows } = gameIds.length
    ? await supabase
        .from("sharp_signals")
        .select("game_id, market_type, side, public_betting_pct, public_money_pct, computed_at")
        .in("game_id", gameIds)
        .in("market_type", ["moneyline", "total", "spread"])
    : { data: [] as Record<string, unknown>[] };
  const externalIds = [...new Set(games
    .map((game) => game.external_id)
    .filter((value): value is string | number => typeof value === "string" || typeof value === "number")
    .map(String))];
  const sourceAwareRead = externalIds.length
    ? await readPaginatedRows<WnbaForwardEvidenceSourceSplitRow>({
        maxRows: 50_000,
        page: (from, to) => supabase
          .from("market_split_observations_v2")
          .select("canonical_event_id, canonical_market_id, market_type, selection_key, provider, source_book, source_type, bets_pct, money_pct, market_line, market_price, split_line_basis, books_used, provider_event_id, source_observed_at, fetched_at, source_timestamp_verified, minutes_to_start, ingestion_run_id")
          .eq("league", "wnba")
          .in("canonical_event_id", externalIds)
          .in("market_type", ["moneyline", "total", "spread"])
          .order("fetched_at", { ascending: false })
          .order("canonical_event_id", { ascending: true })
          .range(from, to),
      })
    : { rows: [] as WnbaForwardEvidenceSourceSplitRow[], truncated: false, error: null };
  if (sourceAwareRead.error) errors.push(`market_split_observations_v2 read: ${sourceAwareRead.error}`);

  const linesByGame = new Map<number, Record<string, unknown>[]>();
  for (const l of lineRows ?? []) {
    const gid = l.game_id as number;
    if (!linesByGame.has(gid)) linesByGame.set(gid, []);
    linesByGame.get(gid)!.push(l);
  }
  // Reuse the incumbent history result set verbatim. Capture never expands the
  // query/load surface; if the server-capped result is incomplete, opener and
  // movement fields stay absent rather than being reconstructed.
  const historyByGame = new Map<number, Record<string, unknown>[]>();
  const captureHistoryByGame = new Map<number, WnbaForwardEvidenceLineRow[]>();
  const seenHistory = new Set<string>();
  for (const h of historyRows) {
    const gid = h.game_id as number;
    const captureRows = captureHistoryByGame.get(gid) ?? [];
    captureRows.push(h as WnbaForwardEvidenceLineRow);
    captureHistoryByGame.set(gid, captureRows);
    const key = `${gid}::${h.market_type}::${h.side}::${h.line_value ?? ""}::${h.sportsbook ?? ""}`;
    if (seenHistory.has(key)) continue;
    seenHistory.add(key);
    if (!historyByGame.has(gid)) historyByGame.set(gid, []);
    historyByGame.get(gid)!.push(h);
  }

  const sourceAwareByExternalId = new Map<string, WnbaForwardEvidenceSourceSplitRow[]>();
  for (const row of sourceAwareRead.rows) {
    const externalId = String(row.canonical_event_id ?? "");
    if (!externalId) continue;
    const rows = sourceAwareByExternalId.get(externalId) ?? [];
    rows.push(row);
    sourceAwareByExternalId.set(externalId, rows);
  }

  const hydrateLineOnlyRows = (gid: number, currentRows: Record<string, unknown>[]): Record<string, unknown>[] => {
    const hydrated = [...currentRows];
    const hasPricedExact = new Set(
      currentRows
        .filter((r) => r.odds_american !== null && r.odds_american !== undefined)
        .map((r) => `${r.market_type}::${r.side}::${r.line_value ?? ""}`)
    );
    const needsPrice = new Set(
      currentRows
        .filter((r) => r.odds_american === null || r.odds_american === undefined)
        .map((r) => `${r.market_type}::${r.side}::${r.line_value ?? ""}`)
    );
    for (const h of historyByGame.get(gid) ?? []) {
      const k = `${h.market_type}::${h.side}::${h.line_value ?? ""}`;
      if (!needsPrice.has(k) || hasPricedExact.has(k)) continue;
      hydrated.push(h);
    }
    return hydrated;
  };

  const publicByGame = new Map<number, WnbaPublicMarketSignals>();
  const publicSignalRowsByGame = new Map<number, WnbaForwardEvidencePublicSignalRow[]>();
  for (const s of publicSignalRows ?? []) {
    const gid = s.game_id as number;
    const market = s.market_type as "moneyline" | "total" | "spread";
    const side = s.side as string;
    if (!publicByGame.has(gid)) publicByGame.set(gid, {});
    const byMarket = publicByGame.get(gid)!;
    byMarket[market] = {
      ...(byMarket[market] ?? {}),
      [side]: {
        public_betting_pct: s.public_betting_pct as number | null,
        public_money_pct: s.public_money_pct as number | null,
      },
    };
    const auditRows = publicSignalRowsByGame.get(gid) ?? [];
    auditRows.push(s as WnbaForwardEvidencePublicSignalRow);
    publicSignalRowsByGame.set(gid, auditRows);
  }
  // Locked-row guard: never overwrite a game_predictions row that's already locked.
  const { data: lockedRows } = gameIds.length
    ? await supabase.from("game_predictions").select("game_id, locked_at, sport_specific").in("game_id", gameIds)
    : { data: [] as Record<string, unknown>[] };
  const lockedSet = new Set((lockedRows ?? []).filter((r) => r.locked_at != null).map((r) => r.game_id as number));
  const priorSportSpecificByGame = new Map(
    (lockedRows ?? []).map((r) => [r.game_id as number, r.sport_specific as Record<string, unknown> | null]),
  );

  const computedAt = new Date().toISOString();
  const payloads: Record<string, unknown>[] = [];
  const result: RunWnbaModelResult = {
    apply, gamesScheduled: games.length, gamesWithOdds: 0, gamesPredicted: 0, skippedLocked: 0,
    written: 0, missingMarkets: [], predictions: [], errors,
  };

  for (const g of games) {
    const homeBdl = bdlByTeamId.get(g.home_team_id as number), awayBdl = bdlByTeamId.get(g.away_team_id as number);
    if (!homeBdl || !awayBdl) continue;
    const dbLines = hydrateLineOnlyRows(g.id as number, linesByGame.get(g.id as number) ?? []);
    if (!dbLines.length) continue;
    result.gamesWithOdds++;

    const oddRows: OddRow[] = dbLines.map((l) => ({
      book: l.sportsbook as string, sharp: SHARP_BOOKS.has(l.sportsbook as string),
      mkt: MKT_TO_MODEL[l.market_type as string] ?? (l.market_type as string), selType: l.side as string,
      odds: l.odds_american as number | null, line: l.line_value as number | null,
      date: g.slate_date as string,
      observedAt: (l.fetched_at ?? l.recorded_at ?? null) as string | null,
      startsAt: typeof g.game_date === "string" ? g.game_date : null,
      h: homeBdl, a: awayBdl,
    }));
    const independentEvidence: { value: WnbaIndependentModelEvidence | null } = { value: null };
    const p = computeWnbaPrediction(
      M,
      { id: g.id as number, date: g.slate_date as string, h: homeBdl, a: awayBdl },
      oddRows,
      publicByGame.get(g.id as number) ?? {},
      undefined,
      (evidence) => { independentEvidence.value = evidence; },
      {
        decisionAt: computedAt,
        startsAt: g.game_date as string,
        marketRows: oddRows,
      },
    );
    result.gamesPredicted++;
    const matchup = `${p.away_abbr}@${p.home_abbr}`;
    const mlSide = p.home_abbr && p.away_abbr
      ? resolveWnbaMoneylineSide(p.moneyline.side, p.home_abbr, p.away_abbr)
      : null;

    const missing: string[] = [];
    if (!p.moneyline.side || mlSide === null) missing.push("ml");
    if (!p.total.side) missing.push("total");
    if (!p.spread.side) missing.push("spread");
    if (missing.length) result.missingMarkets.push({ matchup, missing });

    result.predictions.push({
      matchup,
      ml: `${p.moneyline.side} ${p.moneyline.confidence}% (${p.moneyline.grade})`,
      ou: p.total.side ? `${p.total.side} ${p.total.confidence}% (${p.total.grade})` : null,
      spread: p.spread.side ? `${p.spread.side} ${p.spread.confidence}% (${p.spread.grade})` : null,
      grades: `${p.moneyline.grade}/${p.total.grade ?? "—"}/${p.spread.grade ?? "—"}`,
      books: p.data_quality.ml_books, trusted: p.data_quality.trusted_books, consensus: p.consensus_source,
      proj: `${p.projected_score.away}-${p.projected_score.home}`, coldStart: !!p.cold_start, flags: p.data_quality.flags,
    });

    if (mlSide === null) {
      errors.push(`${matchup}: unresolved ML team identity (${p.moneyline.side}) — prediction withheld`);
      continue;
    }
    if (lockedSet.has(g.id as number)) { result.skippedLocked++; continue; }

    const tupleRows = oddRows.flatMap<WnbaDecisionPriceRow>((row) => {
      const market = row.mkt === "moneyline"
        ? "moneyline"
        : row.mkt === "total_points"
          ? "total"
          : row.mkt === "point_spread"
            ? "spread"
            : null;
      const rawSide = row.selType === "home" || row.selType === "away" || row.selType === "over" || row.selType === "under"
        ? row.selType
        : null;
      const side = rawSide === "over" || rawSide === "under"
        ? rawSide
        : rawSide === "home" || rawSide === "away"
          ? ((rawSide === "home") === (row.h === homeBdl) ? "home" : "away")
          : null;
      if (market === null || side === null || row.odds === null) return [];
      return [{
        market,
        side,
        sportsbook: row.book,
        line: row.line,
        priceAmerican: row.odds,
        observedAt: row.observedAt ?? null,
      }];
    });
    const probabilityComponents = p.model.components as typeof p.model.components & {
      moneyline_picked_probability?: number | null;
      moneyline_market_picked_probability?: number | null;
      total_picked_probability?: number | null;
      spread_picked_probability?: number | null;
    };
    const targetExcluded = p.target_excluded_market_decision;
    const explicitEvaluatedRow = (
      market: "moneyline" | "total" | "spread",
    ): WnbaDecisionPriceRow | null => {
      const row = targetExcluded[market].evaluated;
      if (!row) return null;
      return {
        market,
        side: row.side,
        sportsbook: row.sportsbook,
        line: row.line,
        priceAmerican: row.priceAmerican,
        observedAt: row.observedAt,
      };
    };
    const totalSide = p.total.side?.startsWith("Over") ? "over" : p.total.side?.startsWith("Under") ? "under" : null;
    const spreadSide = p.spread.side?.startsWith(p.home_abbr ?? "") ? "home" : p.spread.side?.startsWith(p.away_abbr ?? "") ? "away" : null;
    const spreadLine = spreadSide === "home"
      ? p.spread.line
      : spreadSide === "away" && p.spread.line !== null
        ? -p.spread.line
        : null;
    const decisionTuples: Partial<Record<"moneyline" | "total" | "spread", WnbaDecisionTuple>> = {};
    const priorDecisionTuples = priorSportSpecificByGame.get(g.id as number)?.decision_tuples;
    const priorTupleFor = (market: "moneyline" | "total" | "spread"): unknown =>
      priorDecisionTuples && typeof priorDecisionTuples === "object"
        ? (priorDecisionTuples as Record<string, unknown>)[market]
        : null;
    const moneylineTuple = buildWnbaDecisionTuple({
      rows: tupleRows,
      market: "moneyline",
      side: mlSide,
      line: null,
      modelProbability: probabilityComponents.moneyline_picked_probability ?? p.moneyline.confidence / 100,
      marketFairProbability: probabilityComponents.moneyline_market_picked_probability ?? null,
      marketFairProbabilitySource: probabilityComponents.moneyline_market_picked_probability == null
        ? null
        : "target_excluded_complete_pairs",
      marketFairProbabilityBookCount: probabilityComponents.moneyline_market_picked_probability == null
        ? 0
        : targetExcluded.moneyline.target_excluded_book_count,
      evaluatedPriceRow: explicitEvaluatedRow("moneyline"),
      outcomeConfidence: probabilityComponents.moneyline_picked_probability ?? p.moneyline.confidence / 100,
      betGrade: p.moneyline.grade,
      decisionAt: computedAt,
    });
    const retainedMoneylineTuple = moneylineTuple ?? retainCompatibleWnbaDecisionTuple(
      priorTupleFor("moneyline"),
      {
        market: "moneyline",
        side: mlSide,
        line: null,
        modelProbability: probabilityComponents.moneyline_picked_probability ?? p.moneyline.confidence / 100,
        outcomeConfidence: probabilityComponents.moneyline_picked_probability ?? p.moneyline.confidence / 100,
        betGrade: p.moneyline.grade,
        decisionAt: computedAt,
      },
    );
    if (retainedMoneylineTuple) decisionTuples.moneyline = retainedMoneylineTuple;
    if (totalSide !== null && p.total.line !== null && p.total.confidence !== null && p.total.grade !== null) {
      const totalTuple = buildWnbaDecisionTuple({
        rows: tupleRows,
        market: "total",
        side: totalSide,
        line: p.total.line,
        modelProbability: probabilityComponents.total_picked_probability ?? p.total.confidence / 100,
        marketFairProbability: targetExcluded.total.target_excluded_fair_probability,
        marketFairProbabilitySource: targetExcluded.total.target_excluded_fair_probability === null
          ? null
          : "target_excluded_complete_pairs",
        marketFairProbabilityBookCount: targetExcluded.total.target_excluded_fair_probability === null
          ? 0
          : targetExcluded.total.target_excluded_book_count,
        evaluatedPriceRow: explicitEvaluatedRow("total"),
        outcomeConfidence: probabilityComponents.total_picked_probability ?? p.total.confidence / 100,
        betGrade: p.total.grade,
        decisionAt: computedAt,
      });
      const retainedTotalTuple = totalTuple ?? retainCompatibleWnbaDecisionTuple(
        priorTupleFor("total"),
        {
          market: "total",
          side: totalSide,
          line: p.total.line,
          modelProbability: probabilityComponents.total_picked_probability ?? p.total.confidence / 100,
          outcomeConfidence: probabilityComponents.total_picked_probability ?? p.total.confidence / 100,
          betGrade: p.total.grade,
          decisionAt: computedAt,
        },
      );
      if (retainedTotalTuple) decisionTuples.total = retainedTotalTuple;
    }
    if (spreadSide !== null && spreadLine !== null && p.spread.confidence !== null && p.spread.grade !== null) {
      const spreadTuple = buildWnbaDecisionTuple({
        rows: tupleRows,
        market: "spread",
        side: spreadSide,
        line: spreadLine,
        modelProbability: probabilityComponents.spread_picked_probability ?? p.spread.confidence / 100,
        marketFairProbability: targetExcluded.spread.target_excluded_fair_probability,
        marketFairProbabilitySource: targetExcluded.spread.target_excluded_fair_probability === null
          ? null
          : "target_excluded_complete_pairs",
        marketFairProbabilityBookCount: targetExcluded.spread.target_excluded_fair_probability === null
          ? 0
          : targetExcluded.spread.target_excluded_book_count,
        evaluatedPriceRow: explicitEvaluatedRow("spread"),
        outcomeConfidence: probabilityComponents.spread_picked_probability ?? p.spread.confidence / 100,
        betGrade: p.spread.grade,
        decisionAt: computedAt,
      });
      const retainedSpreadTuple = spreadTuple ?? retainCompatibleWnbaDecisionTuple(
        priorTupleFor("spread"),
        {
          market: "spread",
          side: spreadSide,
          line: spreadLine,
          modelProbability: probabilityComponents.spread_picked_probability ?? p.spread.confidence / 100,
          outcomeConfidence: probabilityComponents.spread_picked_probability ?? p.spread.confidence / 100,
          betGrade: p.spread.grade,
          decisionAt: computedAt,
        },
      );
      if (retainedSpreadTuple) decisionTuples.spread = retainedSpreadTuple;
    }

    const forwardEvidenceCapture = independentEvidence.value === null
      ? null
      : buildWnbaForwardEvidenceCapture({
          game: {
            gameId: g.id as number,
            externalId:
              typeof g.external_id === "string" || typeof g.external_id === "number"
                ? g.external_id
                : null,
            slateDate: g.slate_date as string,
            startsAt: typeof g.game_date === "string" ? g.game_date : null,
          },
          capturedAt: computedAt,
          decisionAt: computedAt,
          releases: {
            model_version: EXPECTED_WNBA_MODEL_VERSION,
            distribution_version: EXPECTED_WNBA_DISTRIBUTION_VERSION,
            grade_policy_version: EXPECTED_WNBA_GRADE_POLICY_VERSION,
            decision_tuple_contract_version: WNBA_DECISION_TUPLE_CONTRACT_VERSION,
            prediction_record_contract_version: WNBA_PREDICTION_RECORD_CONTRACT_VERSION,
          },
          trustedBooks: SHARP_BOOKS,
          currentRows: (linesByGame.get(g.id as number) ?? []) as WnbaForwardEvidenceLineRow[],
          historyRows: captureHistoryByGame.get(g.id as number) ?? [],
          historyRowsTruncated: historyRead.truncated,
          publicSignalRows: publicSignalRowsByGame.get(g.id as number) ?? [],
          sourceAwareSplitRows: sourceAwareByExternalId.get(String(g.external_id ?? "")) ?? [],
          sourceAwareRowsTruncated: sourceAwareRead.truncated,
          sourceAwareUnavailableReason: sourceAwareRead.error
            ? "source_aware_split_query_failed"
            : (sourceAwareByExternalId.get(String(g.external_id ?? "")) ?? []).length === 0
              ? "no_source_aware_split_rows_for_game"
              : null,
          decisionTuples,
          independentModel: independentEvidence.value,
          championOutput: {
            projected_score: p.projected_score,
            model: p.model,
            market: p.market,
            trusted: p.trusted,
            sharp: p.sharp,
            consensus_source: p.consensus_source,
            dynamic_market_weight: p.dynamic_market_weight,
            outcomes: {
              moneyline: {
                side: mlSide,
                line: null,
                confidence: p.moneyline.confidence,
                grade: p.moneyline.grade,
                price: p.moneyline.price,
              },
              total: {
                side: totalSide,
                line: p.total.line,
                confidence: p.total.confidence,
                grade: p.total.grade,
              },
              spread: {
                side: spreadSide,
                line: spreadLine,
                confidence: p.spread.confidence,
                grade: p.spread.grade,
              },
            },
          },
        });

    payloads.push({
      game_id: g.id, prediction_source: "auto_v1_wnba", source_type: "real_api", is_override: false,
      model_version: EXPECTED_WNBA_MODEL_VERSION, computed_at: computedAt,
      predicted_ml_winner: mlSide,
      ml_confidence: p.moneyline.confidence,
      predicted_ou_side: p.total.side ? (p.total.side.startsWith("Over") ? "over" : "under") : null,
      ou_confidence: p.total.confidence,
      predicted_home_score: p.projected_score.home, predicted_away_score: p.projected_score.away, predicted_total: p.projected_score.home + p.projected_score.away,
      // Grades live in sport_specific (avoid any CHECK constraint on the MLB-shaped grade columns).
      sport_specific: {
        model_version: EXPECTED_WNBA_MODEL_VERSION,
        distribution_version: EXPECTED_WNBA_DISTRIBUTION_VERSION,
        grade_policy_version: p.grade_policy_version,
        spread_grade_policy: p.spread_grade_policy,
        model: p.model, market: p.market, trusted: p.trusted, sharp: p.sharp,
        consensus_source: p.consensus_source, dynamic_market_weight: p.dynamic_market_weight,
        cold_start: p.cold_start, data_quality: p.data_quality,
        wnba_core_model_calibration: p.wnba_core_model_calibration,
        public_market_context: p.public_market_context,
        target_excluded_market_decision: p.target_excluded_market_decision,
        decision_tuple_contract_version: WNBA_DECISION_TUPLE_CONTRACT_VERSION,
        decision_tuples: decisionTuples,
        moneyline: { side: p.moneyline.side, confidence: p.moneyline.confidence, grade: p.moneyline.grade, price: p.moneyline.price },
        total: { side: p.total.side, line: p.total.line, confidence: p.total.confidence, grade: p.total.grade },
        spread: { side: p.spread.side, line: p.spread.line, confidence: p.spread.confidence, grade: p.spread.grade },
        projected_score: p.projected_score,
        ...(forwardEvidenceCapture === null
          ? {}
          : { [WNBA_FORWARD_EVIDENCE_CAPTURE_KEY]: forwardEvidenceCapture }),
      },
    });
  }

  if (!apply) {
    logger(`runWnbaModel DRY-RUN: ${result.gamesPredicted} predicted, ${result.skippedLocked} locked-skipped, ${payloads.length} would write`);
    return result;
  }

  if (payloads.length) {
    const { error } = await supabase.from("game_predictions").upsert(payloads, { onConflict: "game_id" });
    if (error) errors.push(`game_predictions upsert: ${error.message}`);
    else result.written = payloads.length;
  }
  logger(`runWnbaModel APPLY: ${result.written} written, ${result.skippedLocked} locked-skipped`);
  return result;
}
