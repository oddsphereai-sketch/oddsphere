import { assertNbaJointEvidenceMember } from "./nbaJointEvidenceMember";
import { createNbaTotalReliabilityLaw, assertNbaTotalReliabilityParent, type NbaTotalReliabilityAudit } from "../../automodel/nba/nbaTotalReliability";
import{isDeepStrictEqual}from"node:util";
import type{NbaDailyEdgeGameDto}from"./buildNbaDailyEdgeDto";
import{NBA_NATIVE_TOTAL_RELEASE,createNbaNativeTotalLaw,type NbaNativeTotalAudit}from"../../automodel/nba/nbaNativeTotal";
const near=(a:unknown,b:number)=>typeof a==="number"&&Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
/** New R6 authoring only. Never migrate or reinterpret an existing lock. */
export function assertNbaNativeTotalMember(game:NbaDailyEdgeGameDto):boolean{
 if(game.grounding_audit?.joint_evidence)return assertNbaJointEvidenceMember(game,assertNbaNativeTotalMember);
 const a=game.grounding_audit?.total_calibration as NbaNativeTotalAudit|undefined;if(!a)return false;if(a.release!==NBA_NATIVE_TOTAL_RELEASE){if((a.receipt as{schema?:string}|undefined)?.schema==="nba-native-total-receipt-r6")throw Error("NBA native Total release differs");return false;}
 if(a.status!=="applied"||!a.receipt)throw Error("NBA native Total authoring status differs");const law=createNbaNativeTotalLaw(a.receipt),r=law.receipt;
 if(r.eventId!==game.game_external_id||Date.parse(r.tip)!==Date.parse(game.tip_iso_utc??"")||a.headHash!==r.headHash||a.evaluatedAt!==r.evaluatedAt||a.stateAvailableAt!==r.stateAvailableAt||!isDeepStrictEqual(a.parent,r.parent)||!near(a.mean,law.mean)||!near(a.variance,law.variance)||!near(a.sigma**2,law.variance))throw Error("NBA native Total member identity/receipt differs");
 const i=game.grounding_audit?.independent_projection as{margin_home?:number;total?:number}|undefined,k=game.grounding_audit?.market_reader_knowledge_state as{independentInput?:{margin?:number;total?:number;totalSigma?:number}}|undefined;
 if(!near(i?.margin_home,r.independent.margin)||!near(i?.total,r.independent.total)||!near(k?.independentInput?.margin,r.independent.margin)||!near(k?.independentInput?.total,r.independent.total)||k?.independentInput?.totalSigma!==r.independent.totalSigma)throw Error("NBA native Total pristine source differs");
 const reliability=game.grounding_audit?.total_reliability as NbaTotalReliabilityAudit|undefined;
 let actualLaw: {mean:number;survival:(line:number)=>number}=law;
 if(reliability){
  if(reliability.status!=="applied"||!reliability.receipt)throw Error("NBA reliability Total status differs");
  const current=createNbaTotalReliabilityLaw(reliability.receipt);assertNbaTotalReliabilityParent(reliability.receipt,r);
  const quote=game.intelligence.total.current_price,side=game.intelligence.total.pick_side;
  if(reliability.parentProjection.spread_home!==reliability.receipt.input.sourceMargin)throw Error("NBA reliability original Margin source differs");
  if(quote.sportsbook!==reliability.receipt.sportsbook||game.intelligence.total.consensus_line!==reliability.receipt.input.line||quote.odds_american!==(side==='over'?reliability.receipt.input.overPrice:reliability.receipt.input.underPrice))throw Error("NBA reliability exact offered price differs from its confidence input");
  const resolution=game.grounding_audit?.market_reader_execution_resolution as {excluded?:{total?:string[]}}|undefined;
  if(resolution?.excluded?.total&&!resolution.excluded.total.includes(reliability.receipt.parentExecutionSportsbook))throw Error("NBA reliability original forecast execution-book binding differs");
  if(reliability.release!==current.receipt.release||reliability.headHash!==current.receipt.headHash||reliability.evaluatedAt!==current.receipt.evaluatedAt||reliability.stateAvailableAt!==current.receipt.stateAvailableAt||!near(reliability.mean,current.mean)||!near(reliability.variance,current.variance))throw Error("NBA reliability Total member audit differs");
  actualLaw=current;
 }
 const p=game.projection;if(!near(p.total,actualLaw.mean)||!near(p.home_score+p.away_score,actualLaw.mean)||p.home_score<=0||p.away_score<=0)throw Error("NBA native Total member scores differ");
 const row=game.intelligence.total;if(row.pick_side===null)return true;if(row.pick_side!=="over"&&row.pick_side!=="under")throw Error("NBA native Total member side differs");
 if(row.consensus_line===null){if(row.current_price.odds_american===null&&row.grade==="no_market")return true;throw Error("NBA native Total executable contract lacks a line");}
 const over=actualLaw.survival(row.consensus_line),selected=row.pick_side==="over"?over:1-over;if(selected<.5-1e-12||!near(row.model_prob_on_pick,selected))throw Error("NBA native Total member probability differs");return true;
}
