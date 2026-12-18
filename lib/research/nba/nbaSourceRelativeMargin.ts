/** Offline C11 only; no production writer imports this module. */
import {sourceRelativeHash} from "./nbaSourceRelativeTotal";
export {sourceRelativeHash} from "./nbaSourceRelativeTotal";
export const NBA_SOURCE_RELATIVE_MARGIN_RELEASE="nba_source_relative_margin_2026_11_29_r1_original_pinnacle_residual" as const;
export type SourceRelativeMarginRow={id:number;gameId:number;release:string;slate:string;startAt:string;lockedAt:string;asOf:string;finalAvailableAt:string;
 independentMargin:number;publishedTotal:number;publishedMargin:number;actualMargin:number;sourceMargin:number|null;refusal:string|null;homeSpread:number};
export type SourceRelativeMarginHead={release:typeof NBA_SOURCE_RELATIVE_MARGIN_RELEASE;inputSha256:string;trainingIds:number[];trainingEnd:string;
 n:number;xMean:number;sxx:number;intercept:number;slope:number;residualVariance:number;hash:string};
export function fitSourceRelativeMargin(rows:readonly SourceRelativeMarginRow[],inputSha256:string):SourceRelativeMarginHead{
 const firstEvaluation=rows.filter(r=>r.release==="nba_professional_unified_2026_11_20_r38_event_scoped_split_evidence").map(r=>Date.parse(r.asOf)).sort((a,b)=>a-b)[0];
 if(!Number.isFinite(firstEvaluation))throw Error("missing_first_source_relative_evaluation");
 const train=rows.filter(r=>r.release==="nba_professional_unified_2026_11_04_r36_paid_consumer_book_coverage"&&r.slate>="2026-11-04"&&r.slate<="2026-11-19"&&
  r.sourceMargin!==null&&!r.refusal&&Date.parse(r.finalAvailableAt)<firstEvaluation).sort((a,b)=>a.id-b.id),n=train.length;
 if(n<60||n>256||new Set(train.map(r=>r.gameId)).size!==n||!/^[a-f0-9]{64}$/.test(inputSha256)||train.some(r=>
  ![r.independentMargin,r.sourceMargin,r.actualMargin].every(Number.isFinite)||![r.startAt,r.asOf,r.lockedAt,r.finalAvailableAt].every(v=>Number.isFinite(Date.parse(v)))||Date.parse(r.finalAvailableAt)<=Date.parse(r.startAt)||Date.parse(r.lockedAt)>=Date.parse(r.startAt)||
  Date.parse(r.asOf)>Date.parse(r.lockedAt)||!Number.isFinite(Date.parse(r.lockedAt))||Date.parse(r.startAt)>=Date.parse("2026-11-20T05:00:00Z")))throw Error("invalid_source_relative_training");
 const x=train.map(r=>r.independentMargin-r.sourceMargin!),y=train.map(r=>r.actualMargin-r.sourceMargin!);
 const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length,xMean=mean(x),yMean=mean(y),sxx=x.reduce((s,v)=>s+(v-xMean)**2,0);
 if(!(sxx>0))throw Error("unidentified_source_relative_slope");
 const slope=x.reduce((s,v,i)=>s+(v-xMean)*(y[i]-yMean),0)/sxx,intercept=yMean-slope*xMean;
 const residualVariance=y.reduce((s,v,i)=>s+(v-intercept-slope*x[i])**2,0)/(n-2);
 if(![slope,intercept,residualVariance].every(Number.isFinite)||residualVariance<=0)throw Error("invalid_source_relative_fit");
 const core={release:NBA_SOURCE_RELATIVE_MARGIN_RELEASE,inputSha256,trainingIds:train.map(r=>r.id),trainingEnd:train.map(r=>r.finalAvailableAt).sort((a,b)=>Date.parse(a)-Date.parse(b)).at(-1)!,
  n,xMean,sxx,intercept,slope,residualVariance};return {...core,hash:sourceRelativeHash(core)};
}
export function scoreSourceRelativeMargin(head:SourceRelativeMarginHead,row:SourceRelativeMarginRow){
 const{hash,...core}=head;
 if(hash!==sourceRelativeHash(core)||head.release!==NBA_SOURCE_RELATIVE_MARGIN_RELEASE||head.n!==head.trainingIds.length||head.n<60||
  ![head.intercept,head.slope,head.xMean,head.sxx,head.residualVariance].every(Number.isFinite)||head.sxx<=0||head.residualVariance<=0||
  !Number.isFinite(Date.parse(row.asOf))||!Number.isFinite(Date.parse(head.trainingEnd))||Date.parse(row.asOf)<=Date.parse(head.trainingEnd)||head.trainingIds.includes(row.id))throw Error("invalid_source_relative_head_or_target");
 if(row.sourceMargin===null||row.refusal)return{total:row.publishedTotal,margin:row.publishedMargin,applied:false,predictiveSd:null};
 const x=row.independentMargin-row.sourceMargin,margin=row.sourceMargin+head.intercept+head.slope*x;
 if(!Number.isFinite(margin)||!Number.isFinite(row.publishedTotal)||row.publishedTotal<=Math.abs(margin))throw Error("invalid_source_relative_score_support");
 return {total:row.publishedTotal,margin,applied:true,predictiveSd:Math.sqrt(head.residualVariance*(1+1/head.n+(x-head.xMean)**2/head.sxx))};
}
