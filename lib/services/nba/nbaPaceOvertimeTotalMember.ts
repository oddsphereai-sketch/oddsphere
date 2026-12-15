import { nbaTotalPriceQuantile } from "../../automodel/nba/nbaPriceAwareTotal";
import { assertNbaPaceOvertimeSourceReceipt, type NbaPaceOvertimeSourceReceipt } from "../../automodel/nba/nbaPaceOvertimeSource";
import { computeNbaMarketProbabilities } from "../../automodel/nba/nbaDistribution";
import { NBA_PACE_OVERTIME_TOTAL_RELEASE } from "../../automodel/nba/nbaPaceOvertimeTotal";
import { NBA_PACE_OVERTIME_TOTAL_HEAD } from "./nbaPaceOvertimeTotalFeedback";
import type { NbaDailyEdgeGameDto } from "./buildNbaDailyEdgeDto";
import{assertNbaNativeTotalMember}from"./nbaNativeTotalMember";
import{NBA_NATIVE_TOTAL_RELEASE}from"../../automodel/nba/nbaNativeTotal";

/** New authoring only, after locked-row precedence. Never migrate a lock. */
export function assertNbaPaceOvertimeTotalMember(game: NbaDailyEdgeGameDto): boolean {
  const active=game.grounding_audit?.total_calibration as{release?:string;receipt?:{schema?:string}}|undefined;
  if(active?.release===NBA_NATIVE_TOTAL_RELEASE||active?.receipt?.schema==="nba-native-total-receipt-r6")return assertNbaNativeTotalMember(game);
  const c = game.grounding_audit?.total_calibration as {
    status?: string; release?: string; headHash?: string; evaluatedAt?: string;
    stateAvailableAt?: string; mean?: number; variance?: number; sigma?: number;
    source: NbaPaceOvertimeSourceReceipt; baseTotal: number; baseReaderTotal: number; effectiveTotalInput: number; priceCoordinate?: number; reference?: { fairOver?: number; capturedAt?: string };
  } | undefined;
  if (c?.status !== "applied" || c.release !== NBA_PACE_OVERTIME_TOTAL_RELEASE) return false;
  assertNbaPaceOvertimeSourceReceipt(c.source,c.evaluatedAt ?? "");
  if (![c.baseTotal,c.baseReaderTotal,c.effectiveTotalInput].every(Number.isFinite) || c.baseTotal !== c.baseReaderTotal || Math.abs(c.effectiveTotalInput-c.baseTotal-c.source.sourceDelta)>1e-10) throw new Error("NBA pace/overtime member source differs");
  const at = Date.parse(c.evaluatedAt ?? ""), stateAt = Date.parse(c.stateAvailableAt ?? ""),
    captured = Date.parse(c.reference?.capturedAt ?? ""), start = Date.parse(game.tip_iso_utc ?? "");
  if (c.source.gameId !== game.game_external_id || Date.parse(c.source.featureCutoff) !== start) throw new Error("NBA pace/overtime source belongs to a different game");
  if (c.headHash !== NBA_PACE_OVERTIME_TOTAL_HEAD.hash || ![at,stateAt,captured,start,c.mean,c.variance,c.sigma,c.priceCoordinate].every(Number.isFinite) ||
      captured > at || stateAt > at || at < Date.parse(NBA_PACE_OVERTIME_TOTAL_HEAD.availableBy) || at >= start || !(c.variance! > 0) || !(c.sigma! > 0) ||
      c.reference?.fairOver === undefined || Math.abs(nbaTotalPriceQuantile(c.reference.fairOver)-c.priceCoordinate!) > 1e-10) throw new Error("NBA joint Total authoring receipt differs");
  const near = (a: number,b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b) <= 1e-9;
  if (!near(c.mean!,game.projection.total) || !near(c.sigma!**2,c.variance!) ||
      !near(game.projection.home_score+game.projection.away_score,c.mean!)) throw new Error("NBA joint Total member moments differ");
  const row = game.intelligence.total;
  if (row.pick_side === null) return true;
  if (row.consensus_line === null || !Number.isFinite(row.consensus_line)) throw new Error("NBA joint Total member contract lacks a line");
  const p = computeNbaMarketProbabilities({projected_home_margin:0,projected_total:c.mean!,market_spread_home:null,
    market_total:row.consensus_line,margin_sd_base:1,total_sd_base:c.sigma!}).total_over_prob!;
  if (row.model_prob_on_pick === null || !near(row.model_prob_on_pick,row.pick_side === "over" ? p : 1-p)) throw new Error("NBA joint Total member probability differs");
  return true;
}
