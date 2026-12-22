import type{NbaDailyEdgeGameDto}from"./buildNbaDailyEdgeDto";
import{createNbaNativeLocationLaw,NBA_NATIVE_MARGIN_LOCATION_RELEASE,type NbaNativeLocationAudit}from"../../automodel/nba/nbaNativeMarginLocation";
import{nbaNativeMarginFeedback}from"../../automodel/nba/nbaNativeMarginEnsemble";
import{NBA_NATIVE_MARGIN_HEAD,validateNbaNativeGateFeedback,nbaNativeGateMatchesRecomputedLaw,type NbaNativeGateFeedback}from"../../automodel/nba/nbaNativeMarginState";
import{computeNbaMarketProbabilities}from"../../automodel/nba/nbaDistribution";
import{createNbaConditionalMarginLaw,type NbaConditionalMarginReceipt}from"../../automodel/nba/nbaConditionalMargin";
import{isSupportedNbaMarginParent}from"../../automodel/nba/nbaMarginReceiptLineage";
const near=(a:unknown,b:number)=>typeof a==="number"&&Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
/** New R2 authoring only. Locked snapshot precedence must run first. */
export function assertNbaNativeLocationMember(game:NbaDailyEdgeGameDto):boolean{
 const a=game.grounding_audit?.native_margin_ensemble as(NbaNativeLocationAudit&{baseFeedback?:NbaNativeGateFeedback})|undefined;
 if(!a)return false;
 if(a.release!==NBA_NATIVE_MARGIN_LOCATION_RELEASE){if((a.receipt as{schema?:string}|undefined)?.schema==="nba-native-margin-location-r2")throw Error("NBA complete location release differs");return false;}
 if(a.status!=="applied"||!a.receipt)throw Error("NBA complete location authoring status differs");
 const law=createNbaNativeLocationLaw(a.receipt),r=law.receipt,base=law.base.receipt,at=Date.parse(a.evaluatedAt),tip=Date.parse(game.tip_iso_utc??"");
 if(!Number.isFinite(at)||!Number.isFinite(tip)||at>=tip||r.eventId!==game.game_external_id||r.evaluatedAt!==a.evaluatedAt||a.headHash!==r.headHash||!near(a.mean,law.mean)||!near(a.variance,law.variance))throw Error("NBA complete location identity/clock differs");
 const parent=game.grounding_audit?.margin_calibration as{status?:string;release?:string;headHash?:string;evaluatedAt?:string;stateAvailableAt?:string;mean?:number;variance?:number;sigmaBase?:number;referenceMean?:number;baseReaderRelease?:string}|undefined;
 if(parent?.status!=="applied"||!isSupportedNbaMarginParent(parent.release,parent.headHash,parent.evaluatedAt)||parent.headHash!==NBA_NATIVE_MARGIN_HEAD.controlParentHeadHash||base.control.parentHeadHash!==parent.headHash||parent.evaluatedAt!==r.evaluatedAt||parent.mean!==base.control.parentMean||parent.variance!==base.control.parentVariance||parent.referenceMean!==base.control.referenceMean||!Number.isFinite(parent.sigmaBase)||Date.parse(parent.stateAvailableAt??"")!==Date.parse(base.stateAvailableAt)||parent.baseReaderRelease!==r.sourceEpoch)throw Error("NBA complete location original parent differs");
 const independent=game.grounding_audit?.independent_projection as{margin_home?:number;total?:number}|undefined;
 const knowledge=game.grounding_audit?.market_reader_knowledge_state as{independentInput?:{margin?:number;total?:number}}|undefined;
 if(!near(independent?.margin_home,r.independent.margin)||!near(independent?.total,r.independent.total)||!near(knowledge?.independentInput?.margin,r.independent.margin)||!near(knowledge?.independentInput?.total,r.independent.total))throw Error("NBA complete location pristine input differs");
 const p=game.projection,sourceMean=(p.total+parent.mean!)/2-(p.total-parent.mean!)/2;
 const source=computeNbaMarketProbabilities({projected_home_margin:sourceMean,projected_total:p.total,market_spread_home:null,market_total:null,margin_sd_base:parent.sigmaBase!,total_sd_base:1,margin_residual_mixture:{core_sigma_multiplier:.85,tail_sigma_multiplier:2.5,tail_weight:.15}});
 if(!near(base.control.homeWinProbability,source.ml_home_win_prob))throw Error("NBA complete location parent winner mass differs");
 const conditional=game.grounding_audit?.conditional_margin_calibration as{status?:string;receipt?:NbaConditionalMarginReceipt;evaluatedAt?:string;parentHeadHash?:string;mean?:number;variance?:number}|undefined;
 if((base.control.kind==="winner_conditioned")!==(conditional?.status==="applied"))throw Error("NBA complete location control family differs");
 if(base.control.kind==="winner_conditioned"){
  const c=conditional?.receipt;if(!c||conditional!.evaluatedAt!==r.evaluatedAt||conditional!.parentHeadHash!==parent.headHash||c.parentMean!==base.control.parentMean||c.parentVariance!==base.control.parentVariance||c.referenceMean!==base.control.referenceMean||c.homeWinProbability!==base.control.homeWinProbability)throw Error("NBA complete location conditional parent differs");
  const control=createNbaConditionalMarginLaw(c);if(!near(control.mean,law.base.control.mean)||!near(control.variance,law.base.control.variance)||!near(conditional!.mean,control.mean)||!near(conditional!.variance,control.variance))throw Error("NBA complete location control moments differ");
 }
 if(r.total!==p.total||Math.abs(law.mean)>=p.total||!near(p.spread_home,law.mean)||!near(p.home_score-p.away_score,law.mean)||!near(p.home_score+p.away_score,p.total))throw Error("NBA complete location member scores differ");
 let homeLine:number|null=null;
 for(const market of["ml","spread"]as const){const row=game.intelligence[market];if(row.pick_side===null)continue;if(row.pick_side!=="home"&&row.pick_side!=="away")throw Error("NBA complete location side differs");
  if(market==="spread"){if(row.consensus_line===null){if(row.current_price.odds_american===null&&row.grade==="no_market")continue;throw Error("NBA complete location executable spread lacks a line");}if(!Number.isFinite(row.consensus_line))throw Error("NBA complete location spread is not finite");homeLine=row.pick_side==="home"?row.consensus_line:-row.consensus_line;}
  const q=law.survival(market==="ml"?0:-homeLine!),selected=row.pick_side==="home"?q:1-q;if(selected<.5-1e-12||!near(row.model_prob_on_pick,selected))throw Error("NBA complete location contract probability differs");
 }
 if(!a.baseFeedback)throw Error("NBA complete location parent feedback is absent");validateNbaNativeGateFeedback(a.baseFeedback);if(!nbaNativeGateMatchesRecomputedLaw(a.baseFeedback,nbaNativeMarginFeedback(base,homeLine)))throw Error("NBA complete location original feedback contract differs");return true;
}
