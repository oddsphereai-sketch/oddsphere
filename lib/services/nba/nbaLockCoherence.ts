import { assertNbaJointEvidenceMember } from "./nbaJointEvidenceMember";
import { assertNbaNativeMarginMember } from "./nbaNativeMarginMember";
import type { NbaJointEvidenceAudit } from "./nbaJointEvidenceAuthor";
import { createNbaTotalReliabilityLaw, type NbaTotalReliabilityAudit } from "../../automodel/nba/nbaTotalReliability";
import { NBA_PREDICTION_RECORD_RELEASE, NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from "../../automodel/nba/nbaChampionRuntime";
import { createNbaConditionalMarginLaw, type NbaConditionalMarginReceipt } from "../../automodel/nba/nbaConditionalMargin";
import { createNbaCompleteNativeMarginLaw, type NbaCompleteNativeMarginReceipt } from "../../automodel/nba/nbaCompleteNativeMargin";
import{createNbaNativeTotalLaw,NBA_NATIVE_TOTAL_RELEASE,type NbaNativeTotalReceipt}from"../../automodel/nba/nbaNativeTotal";
import{assertNbaNativeTotalMember}from"./nbaNativeTotalMember";
import { assertNbaConditionalMarginMember } from "./nbaConditionalMarginMember";
import type { NbaDailyEdgeGameDto } from "./buildNbaDailyEdgeDto";

export const NBA_LOCK_COHERENCE_RELEASE =
  "nba_lock_coherence_2026_12_22_r8_joint_source_preserving" as const;

export type NbaLockRow = {
  game_id: number;
  market: string;
  pick: string;
  line_value: number | null;
  model_version: string;
  odds_american?:number|null;
  model_probability?:number|null;
  locked_at: string | null;
  snapshot_json: unknown;
};

type NbaLockSnapshot = {
  model_version?:string;
  predicted_home_score?: number;
  predicted_away_score?: number;
  predicted_total?: number;
  predicted_spread_home?: number;
  nba_game_dto_at_capture?: NbaDailyEdgeGameDto;
  nba_grounding_audit?: { model_release?:string; joint_evidence_context?:{status?:string};total_reliability_context?:{status?:string}; joint_evidence?:NbaJointEvidenceAudit; total_reliability?: NbaTotalReliabilityAudit; conditional_margin_calibration?: {
    status?: string; receipt?: NbaConditionalMarginReceipt;
  }; native_margin_ensemble?: {status?:string;receipt?:NbaCompleteNativeMarginReceipt};total_calibration?:{status?:string;release?:string;receipt?:NbaNativeTotalReceipt} };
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
function hasNativeTotal(snapshot:NbaLockSnapshot|null):boolean{
 const a=snapshot?.nba_grounding_audit?.total_calibration,b=snapshot?.nba_game_dto_at_capture?.grounding_audit?.total_calibration as{release?:string;receipt?:{schema?:string}}|undefined;
 return a?.release===NBA_NATIVE_TOTAL_RELEASE||a?.receipt?.schema==="nba-native-total-receipt-r6"||b?.release===NBA_NATIVE_TOTAL_RELEASE||b?.receipt?.schema==="nba-native-total-receipt-r6";
}
function nativeTotalsCoherent(decoded:{row:NbaLockRow;snapshot:NbaLockSnapshot|null}[]):boolean{
 const first=decoded[0].snapshot,a=first?.nba_grounding_audit?.total_calibration;
 if(a?.status!=="applied"||!a.receipt)return false;const reliability=first?.nba_grounding_audit?.total_reliability;const law=reliability?createNbaTotalReliabilityLaw(reliability.receipt):createNbaNativeTotalLaw(a.receipt);
 return decoded.every(({row,snapshot})=>{const dto=snapshot?.nba_game_dto_at_capture;if(!snapshot||!dto||!same(snapshot.nba_grounding_audit?.total_reliability,reliability)||!same(dto.grounding_audit?.total_reliability,reliability)||!same(snapshot.nba_grounding_audit?.total_calibration,a)||!same(dto.grounding_audit?.total_calibration,a)||!assertNbaNativeTotalMember(dto)||Math.abs(law.mean-snapshot.predicted_total!)>1e-9||Math.abs(dto.projection.home_score-snapshot.predicted_home_score!)>1e-9||Math.abs(dto.projection.away_score-snapshot.predicted_away_score!)>1e-9)return false;
  if(row.market!=="total")return true;const intel=dto.intelligence.total;if(!finite(row.line_value)||row.pick!==intel.pick_side||row.line_value!==intel.consensus_line||(row.pick!=="over"&&row.pick!=="under"))return false;const p=law.survival(row.line_value),selected=row.pick==="over"?p:1-p;return selected>=.5-1e-12&&finite(intel.model_prob_on_pick)&&Math.abs(selected-intel.model_prob_on_pick)<1e-9;
 });
}

/** A conditional mixture's mean is not its median. Admit the exact captured
 * executable contract through its original native CDF, never a replacement
 * Gaussian or a newly recomputed forecast. Malformed native receipts fail closed. */
function nativePicksCoherent(decoded: {row:NbaLockRow;snapshot:NbaLockSnapshot|null}[]): boolean {
  const first = decoded[0].snapshot!, native = nativeReceipt(first);
  if (native?.status !== "applied" || !native.receipt) return false;
  const ensemble='schema'in native.receipt;
  const law = ensemble?createNbaCompleteNativeMarginLaw(native.receipt as NbaCompleteNativeMarginReceipt):createNbaConditionalMarginLaw(native.receipt as NbaConditionalMarginReceipt);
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
    if (market === "total") return hasNativeTotal(snapshot)||row.pick === (row.line_value === null || snapshot.predicted_total! >= row.line_value ? "over" : "under");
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
    const fallbackRelease=rows[0]?.model_version;
    const fallback=fallbackRelease!==NBA_PREDICTION_RECORD_RELEASE&&[NBA_TOTAL_RELIABILITY_MODEL_RELEASE,"nba_professional_unified_2026_12_15_r50_complete_game_learning"].includes(fallbackRelease)&&decoded.every(({snapshot})=>{
      const a=snapshot?.nba_game_dto_at_capture?.grounding_audit;
      return snapshot?.model_version===fallbackRelease&&snapshot.nba_grounding_audit?.model_release===fallbackRelease&&a?.model_release===fallbackRelease&&!a.joint_evidence&&((a.joint_evidence_context as {status?:string}|undefined)?.status==="whole_original_parent"||(a.total_reliability_context as {status?:string}|undefined)?.status==="whole_original_parent");
    });
    const fallbackContractsCoherent=!fallback||decoded.every(({row,snapshot})=>{
      const key=row.market==='moneyline'?'ml':row.market;
      if(key!=='ml'&&key!=='spread'&&key!=='total')return false;
      const intel=snapshot?.nba_game_dto_at_capture?.intelligence[key];
      return intel!==undefined&&row.odds_american===intel.current_price.odds_american&&finite(row.model_probability)&&finite(intel.model_prob_on_pick)&&Math.abs(row.model_probability-intel.model_prob_on_pick)<=1.1e-6;
    });
    const releaseCoherent = identity !== null && fallbackContractsCoherent && decoded.every(({ row, snapshot }) => (
      row.model_version === (fallback?fallbackRelease:NBA_PREDICTION_RECORD_RELEASE) &&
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
    if(decoded.some(({snapshot})=>snapshot?.nba_grounding_audit?.joint_evidence||snapshot?.nba_game_dto_at_capture?.grounding_audit?.joint_evidence)){
      let coherent=true;
      try{
        const joint=first.nba_grounding_audit?.joint_evidence;
        if(!joint)coherent=false;
        for(const {row,snapshot}of decoded){
          const dto=snapshot?.nba_game_dto_at_capture;
          if(!snapshot||!dto||!same(snapshot.nba_grounding_audit?.joint_evidence,joint)||!same(dto.grounding_audit?.joint_evidence,joint)||!assertNbaJointEvidenceMember(dto,assertNbaNativeMarginMember)||!assertNbaJointEvidenceMember(dto,assertNbaNativeTotalMember)) {coherent=false;break;}
          const key=row.market==='moneyline'?'ml':row.market;
          if(key!=='ml'&&key!=='spread'&&key!=='total'){coherent=false;break;}
          const intel=dto.intelligence[key];
          if(row.pick!==intel.pick_side||row.line_value!==(key==='ml'?null:intel.consensus_line)||row.odds_american!==intel.current_price.odds_american||!finite(row.model_probability)||!finite(intel.model_prob_on_pick)||Math.abs(row.model_probability-intel.model_prob_on_pick)>1.1e-6||Math.abs(dto.projection.home_score-snapshot.predicted_home_score!)>1e-9||Math.abs(dto.projection.away_score-snapshot.predicted_away_score!)>1e-9||Math.abs(dto.projection.spread_home-snapshot.predicted_spread_home!)>1e-9||Math.abs(dto.projection.total-snapshot.predicted_total!)>1e-9){coherent=false;break;}
        }
      }catch{coherent=false;}
      if(coherent)coherentGameIds.push(gameId);else{blockedGameIds.push(gameId);errors.push(`game_id=${gameId}: NBA joint evidence contract/receipt is incoherent`);}
      continue;
    }
    if(decoded.some(({snapshot})=>hasNativeTotal(snapshot))){let coherent=false;try{coherent=nativeTotalsCoherent(decoded);}catch{/* Typed source failure remains blocked. */}if(!coherent){blockedGameIds.push(gameId);errors.push(`game_id=${gameId}: NBA native Total contract/receipt is incoherent`);continue;}}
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
      (hasNativeTotal(first)||total.pick === totalExpected) &&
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
