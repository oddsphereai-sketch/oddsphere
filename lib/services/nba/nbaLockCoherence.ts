import { NBA_PREDICTION_RECORD_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
import { createNbaConditionalMarginLaw, type NbaConditionalMarginReceipt } from "../../automodel/nba/nbaConditionalMargin";
import { createNbaNativeMarginEnsembleLaw, type NbaNativeMarginReceipt } from "../../automodel/nba/nbaNativeMarginEnsemble";
import { assertNbaConditionalMarginMember } from "./nbaConditionalMarginMember";
import type { NbaDailyEdgeGameDto } from "./buildNbaDailyEdgeDto";

export const NBA_LOCK_COHERENCE_RELEASE =
  "nba_lock_coherence_2026_12_15_r5_complete_native_margin" as const;

export type NbaLockRow = {
  game_id: number;
  market: string;
  pick: string;
  line_value: number | null;
  model_version: string;
  locked_at: string | null;
  snapshot_json: unknown;
};

type NbaLockSnapshot = {
  predicted_home_score?: number;
  predicted_away_score?: number;
  predicted_total?: number;
  predicted_spread_home?: number;
  nba_game_dto_at_capture?: NbaDailyEdgeGameDto;
  nba_grounding_audit?: { conditional_margin_calibration?: {
    status?: string; receipt?: NbaConditionalMarginReceipt;
  }; native_margin_ensemble?: {status?:string;receipt?:NbaNativeMarginReceipt} };
  displayed_context_markets?: {
    spread?: {
      displayed_at_lock?: boolean;
      side?: "home" | "away" | null;
      line?: number | null;
      pick?: string | null;
    };
  };
};

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

const canonical = (v: unknown): unknown => Array.isArray(v) ? v.map(canonical) : v && typeof v === "object"
  ? Object.fromEntries(Object.entries(v).sort(([a],[b]) => a.localeCompare(b)).map(([k,x]) => [k,canonical(x)])) : v;
const same = (a: unknown,b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
function nativeReceipt(snapshot: NbaLockSnapshot | null) {
  return snapshot?.nba_grounding_audit?.native_margin_ensemble ?? snapshot?.nba_grounding_audit?.conditional_margin_calibration;
}
function hasNativeMargin(snapshot: NbaLockSnapshot | null) {
  const audit=snapshot?.nba_game_dto_at_capture?.grounding_audit;
  const raw = nativeReceipt(snapshot), dto = (audit?.native_margin_ensemble??audit?.conditional_margin_calibration) as {status?:string;receipt?:unknown} | undefined;
  return raw?.status === "applied" || raw?.receipt !== undefined || dto?.status === "applied" || dto?.receipt !== undefined;
}

/** A conditional mixture's mean is not its median. Admit the exact captured
 * executable contract through its original native CDF, never a replacement
 * Gaussian or a newly recomputed forecast. Malformed native receipts fail closed. */
function nativePicksCoherent(decoded: {row:NbaLockRow;snapshot:NbaLockSnapshot|null}[]): boolean {
  const first = decoded[0].snapshot!, native = nativeReceipt(first);
  if (native?.status !== "applied" || !native.receipt) return false;
  const ensemble='schema'in native.receipt;
  const law = ensemble?createNbaNativeMarginEnsembleLaw(native.receipt as NbaNativeMarginReceipt):createNbaConditionalMarginLaw(native.receipt as NbaConditionalMarginReceipt);
  if ('meanWinnerCoherent'in law&&!law.meanWinnerCoherent) return false;
  return decoded.every(({row,snapshot}) => {
    const dto = snapshot?.nba_game_dto_at_capture;
    if (!snapshot || !dto || !same(nativeReceipt(snapshot),native) ||
        !same(ensemble?dto.grounding_audit?.native_margin_ensemble:dto.grounding_audit?.conditional_margin_calibration,native) || !assertNbaConditionalMarginMember(dto) ||
        Math.abs(dto.projection.home_score-snapshot.predicted_home_score!) > 1e-9 ||
        Math.abs(dto.projection.away_score-snapshot.predicted_away_score!) > 1e-9 ||
        Math.abs(dto.projection.total-snapshot.predicted_total!) > 1e-9 ||
        Math.abs(law.mean-snapshot.predicted_spread_home!) > 1e-9 ||
        Math.abs(law.mean-(snapshot.predicted_home_score!-snapshot.predicted_away_score!)) > 1e-9) return false;
    const market = row.market === "moneyline" ? "ml" : row.market;
    if (market !== "ml" && market !== "spread" && market !== "total") return false;
    const contract = dto.intelligence[market];
    if (row.pick !== contract.pick_side || row.line_value !== (market === "ml" ? null : contract.consensus_line)) return false;
    if (market === "total") return row.pick === (row.line_value === null || snapshot.predicted_total! >= row.line_value ? "over" : "under");
    if (row.pick !== "home" && row.pick !== "away") return false;
    if (market === "spread" && !finite(row.line_value)) return false;
    const home = law.survival(market === "ml" ? 0 : row.pick === "home" ? -row.line_value! : row.line_value!);
    return (row.pick === "home" ? home : 1-home) >= .5;
  });
}

export function assessNbaLockCoherence(opts: {
  gameIds: number[];
  rows: NbaLockRow[];
}): {
  checked: number;
  coherentGameIds: number[];
  blockedGameIds: number[];
  errors: string[];
} {
  const coherentGameIds: number[] = [];
  const blockedGameIds: number[] = [];
  const errors: string[] = [];
  const requiredMarkets = ["moneyline", "spread", "total"];

  for (const gameId of opts.gameIds) {
    const rows = opts.rows.filter((row) => row.game_id === gameId);
    const byMarket = new Map(rows.map((row) => [row.market, row]));
    const missing = requiredMarkets.filter((market) => !byMarket.has(market));
    if (rows.length !== 3 || missing.length > 0) {
      blockedGameIds.push(gameId);
      errors.push(`game_id=${gameId}: incomplete current NBA tuple (${rows.length}/3; missing=${missing.join(",") || "none"})`);
      continue;
    }
    const decoded = rows.map((row) => ({ row, snapshot: row.snapshot_json as NbaLockSnapshot | null }));
    const first = decoded[0]?.snapshot;
    const identity = first && finite(first.predicted_home_score) && finite(first.predicted_away_score) &&
        finite(first.predicted_total) && finite(first.predicted_spread_home)
      ? JSON.stringify({
          home: first.predicted_home_score,
          away: first.predicted_away_score,
          total: first.predicted_total,
          margin: first.predicted_spread_home,
        })
      : null;
    const releaseCoherent = identity !== null && decoded.every(({ row, snapshot }) => (
      row.model_version === NBA_PREDICTION_RECORD_RELEASE &&
      row.locked_at === null &&
      snapshot !== null &&
      JSON.stringify({
        home: snapshot.predicted_home_score,
        away: snapshot.predicted_away_score,
        total: snapshot.predicted_total,
        margin: snapshot.predicted_spread_home,
      }) === identity
    ));
    if (!releaseCoherent || !first) {
      blockedGameIds.push(gameId);
      errors.push(`game_id=${gameId}: NBA score/release tuple is incoherent`);
      continue;
    }
    if (decoded.some(({snapshot}) => hasNativeMargin(snapshot))) {
      let coherent = false;
      try { coherent = nativePicksCoherent(decoded); } catch { /* Invalid original native evidence stays blocked. */ }
      if (coherent) coherentGameIds.push(gameId);
      else {
        blockedGameIds.push(gameId);
        errors.push(`game_id=${gameId}: NBA native Margin contract/receipt is incoherent`);
      }
      continue;
    }
    const margin = first.predicted_home_score! - first.predicted_away_score!;
    const ml = byMarket.get("moneyline")!;
    const spreadRow = byMarket.get("spread")!;
    const total = byMarket.get("total")!;
    const mlExpected = margin >= 0 ? "home" : "away";
    const totalExpected = total.line_value === null || first.predicted_total! >= total.line_value ? "over" : "under";
    const spreadEdge = spreadRow.line_value === null
      ? null
      : spreadRow.pick === "home"
        ? margin + spreadRow.line_value
        : spreadRow.pick === "away"
          ? -margin + spreadRow.line_value
          : Number.NEGATIVE_INFINITY;
    const spreadCoherent = spreadEdge === null || spreadEdge >= 0;
    const picksCoherent = ml.pick === mlExpected &&
      total.pick === totalExpected &&
      spreadCoherent;
    if (!picksCoherent) {
      blockedGameIds.push(gameId);
      errors.push(`game_id=${gameId}: NBA score and market picks contradict`);
      continue;
    }
    coherentGameIds.push(gameId);
  }

  return { checked: opts.gameIds.length, coherentGameIds, blockedGameIds, errors };
}
