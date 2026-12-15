import {computeNbaMarketProbabilities} from '../../automodel/nba/nbaDistribution';
import {createNbaConditionalMarginLaw,NBA_CONDITIONAL_MARGIN_HEAD,NBA_CONDITIONAL_MARGIN_RELEASE,type NbaConditionalMarginReceipt} from '../../automodel/nba/nbaConditionalMargin';
import type {NbaDailyEdgeGameDto} from './buildNbaDailyEdgeDto';
import {isSupportedNbaMarginParent} from '../../automodel/nba/nbaMarginReceiptLineage';
import {assertNbaNativeMarginMember} from './nbaNativeMarginMember';
/** New authoring only, after original locked-record precedence. Never call on
 * legacy locks to reinterpret their projection or grade. */
export function assertNbaConditionalMarginMember(game:NbaDailyEdgeGameDto){
 if(assertNbaNativeMarginMember(game))return true;
 const a=game.grounding_audit?.conditional_margin_calibration as {status?:string;release?:string;receipt?:NbaConditionalMarginReceipt;mean?:number;variance?:number;evaluatedAt?:string;parentHeadHash?:string}|undefined;
 if(a?.status!=='applied')return false;
 if(!game.tip_iso_utc||!Number.isFinite(Date.parse(game.tip_iso_utc))||Date.parse(a.evaluatedAt??'')>=Date.parse(game.tip_iso_utc))throw Error('NBA conditional Margin authoring requires a pregame clock');
 if(a.release!==NBA_CONDITIONAL_MARGIN_RELEASE||!a.receipt||!Number.isFinite(Date.parse(a.evaluatedAt??''))||Date.parse(a.evaluatedAt!)<Date.parse(NBA_CONDITIONAL_MARGIN_HEAD.availableBy))throw Error('NBA conditional Margin authoring receipt/clock differs');
 const parent=game.grounding_audit?.margin_calibration as {status?:string;release?:string;headHash?:string;mean?:number;variance?:number;referenceMean?:number;sigmaBase?:number;evaluatedAt?:string}|undefined;
 if(parent?.status!=='applied'||!isSupportedNbaMarginParent(parent.release,parent.headHash,parent.evaluatedAt)||a.parentHeadHash!==parent.headHash||parent.evaluatedAt!==a.evaluatedAt||
   parent.mean!==a.receipt.parentMean||parent.variance!==a.receipt.parentVariance||parent.referenceMean!==a.receipt.referenceMean||!Number.isFinite(parent.sigmaBase))throw Error('NBA conditional Margin original parent binding differs');
 const total=game.projection.total,sourceMean=((total+parent.mean!)/2)-((total-parent.mean!)/2),source=computeNbaMarketProbabilities({projected_home_margin:sourceMean,projected_total:total,market_spread_home:null,market_total:null,margin_sd_base:parent.sigmaBase!,total_sd_base:1,
  margin_residual_mixture:{core_sigma_multiplier:.85,tail_sigma_multiplier:2.5,tail_weight:.15}});
 if(a.receipt.homeWinProbability!==source.ml_home_win_prob)throw Error('NBA conditional Margin original winner mass differs');
 const law=createNbaConditionalMarginLaw(a.receipt),p=game.projection;
 const near=(x:number,y:number)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-9;
 if(!(p.total>Math.abs(law.mean))||!law.meanWinnerCoherent||!near(p.spread_home,law.mean)||!near(p.home_score-p.away_score,law.mean)||!near(p.home_score+p.away_score,p.total)||!near(a.mean??NaN,law.mean)||!near(a.variance??NaN,law.variance))throw Error('NBA conditional Margin native member moments differ');
 for(const market of['ml','spread']as const){const row=game.intelligence[market];if(row.pick_side===null)continue;
  const line=row.consensus_line;
  if(market==='spread'&&(line===null||!Number.isFinite(line)))throw Error('NBA conditional Margin member contract lacks a line');
  const home=law.survival(market==='ml'?0:row.pick_side==='home'?-line!:line!),selected=row.pick_side==='home'?home:1-home;
  if(row.model_prob_on_pick===null||!near(row.model_prob_on_pick,selected))throw Error('NBA conditional Margin native contract probability differs');
 }
 return true;
}
