/** Complete frozen winner-conditioned native Margin family. No IO or grading. */
import {createHash} from 'node:crypto';
import frozen from './modelArtifacts/nbaConditionalMarginR1';
export const NBA_CONDITIONAL_MARGIN_RELEASE='nba_conditional_margin_2026_12_04_r1_source_disagreement' as const;
export const NBA_CONDITIONAL_MARGIN_OBJECT_SHA256='e294907bee6b0e848611f3e51879a67562a5b1063859fa3137a890110e61da53' as const;
if(createHash('sha256').update(JSON.stringify(frozen)).digest('hex')!==NBA_CONDITIONAL_MARGIN_OBJECT_SHA256)throw Error('NBA conditional Margin artifact differs');
type FrozenHead={release:string;scientificHeadSha256:string;availableBy:string;parentHeadSha256:string;parameters:number[];covariance:number[][];points:number[][];calibrationIds:number[]};
const artifact=frozen as FrozenHead;
export const NBA_CONDITIONAL_MARGIN_HEAD=Object.freeze({...artifact,parameters:Object.freeze([...artifact.parameters]),covariance:Object.freeze(artifact.covariance.map(p=>Object.freeze([...p]))),calibrationIds:Object.freeze([...artifact.calibrationIds]),points:Object.freeze(artifact.points.map(p=>Object.freeze([...p])))});
export type NbaConditionalMarginReceipt={release:typeof NBA_CONDITIONAL_MARGIN_RELEASE;objectSha256:string;parentMean:number;parentVariance:number;referenceMean:number;homeWinProbability:number;coreSigmaMultiplier:number;tailSigmaMultiplier:number;tailWeight:number};
const LOG2=Math.log(2),LOG_GAMMA_HALF=.5723649429247001;
function logTail(x:number):number{
 if(x<0)return Math.log1p(-Math.exp(logTail(-x)));
 if(x===Infinity)return -Infinity;if(x===0)return-LOG2;
 const z=x*x/2,base=-z+.5*Math.log(z)-LOG_GAMMA_HALF;
 if(z<1.5){let term=2,sum=term,ap=.5;for(let n=1;n<=256;n++){ap++;term*=z/ap;sum+=term;if(Math.abs(term)<=Math.abs(sum)*2e-16)return-LOG2+Math.log1p(-sum*Math.exp(base));}}
 else{let b=z+.5,c=1e300,d=1/b,h=d;for(let i=1;i<=256;i++){const an=-i*(i-.5);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const delta=d*c;h*=delta;if(Math.abs(delta-1)<4e-16)return-LOG2+base+Math.log(h);}}
 throw Error('NBA native Normal tail unresolved');
}
function logSum(values:readonly number[]){const max=Math.max(...values);return max===-Infinity?max:max+Math.log(values.reduce((s,v)=>s+Math.exp(v-max),0));}
// The new prospective complete-mixture law uses the identical stable kernel.
// Keep all legacy R1 calculations and receipt semantics unchanged.
export {logTail as nbaConditionalMarginLogNormalTail};
export function createNbaConditionalMarginLaw(receipt:NbaConditionalMarginReceipt){
 const r={...receipt};
 if(r.coreSigmaMultiplier!==.85||r.tailSigmaMultiplier!==2.5||r.tailWeight!==.15||r.release!==NBA_CONDITIONAL_MARGIN_RELEASE||r.objectSha256!==NBA_CONDITIONAL_MARGIN_OBJECT_SHA256||![r.parentMean,r.parentVariance,r.referenceMean,r.homeWinProbability,r.coreSigmaMultiplier,r.tailSigmaMultiplier,r.tailWeight].every(Number.isFinite)||!(r.parentVariance>0&&r.coreSigmaMultiplier>0&&r.tailSigmaMultiplier>0&&r.tailWeight>0&&r.tailWeight<1&&r.homeWinProbability>0&&r.homeWinProbability<1))throw Error('NBA conditional native family receipt invalid');
 const weights=[1-r.tailWeight,r.tailWeight],ratios=[r.coreSigmaMultiplier,r.tailSigmaMultiplier],norm=weights.reduce((s,w,j)=>s+w*ratios[j]**2,0),win=r.homeWinProbability;
 const components=(NBA_CONDITIONAL_MARGIN_HEAD.points as readonly (readonly number[])[]).map(([b,g,t])=>{
  const mean=r.parentMean+5*b+g*(r.parentMean-r.referenceMean),scales=ratios.map(x=>Math.sqrt(r.parentVariance/norm)*x*Math.exp(t));
  const logNegative=logSum(weights.map((w,j)=>Math.log(w)+logTail(mean/scales[j]))),logPositive=logSum(weights.map((w,j)=>Math.log(w)+logTail(-mean/scales[j])));
  let firstNegative=0,firstPositive=0,secondNegative=0,secondPositive=0;
  for(let j=0;j<weights.length;j++){
   const sd=scales[j],z=mean/sd,phi=Math.exp(-.5*z*z)/Math.sqrt(2*Math.PI),negative=Math.exp(logTail(z)),positive=Math.exp(logTail(-z)),w=weights[j];
   firstNegative+=w*(mean*negative-sd*phi);firstPositive+=w*(mean*positive+sd*phi);
   secondNegative+=w*((mean*mean+sd*sd)*negative-mean*sd*phi);secondPositive+=w*((mean*mean+sd*sd)*positive+mean*sd*phi);
  }
  const expectation=(1-win)*firstNegative/Math.exp(logNegative)+win*firstPositive/Math.exp(logPositive),secondMoment=(1-win)*secondNegative/Math.exp(logNegative)+win*secondPositive/Math.exp(logPositive);
  return Object.freeze({mean,scales:Object.freeze(scales),logNegative,logPositive,expectation,secondMoment});
 });
 const mean=components.reduce((s,c)=>s+c.expectation,0)/components.length,secondMoment=components.reduce((s,c)=>s+c.secondMoment,0)/components.length,variance=secondMoment-mean*mean;
 if(!Number.isFinite(mean)||!Number.isFinite(variance)||variance<=0)throw Error('NBA conditional native moments unresolved');
 const meanWinnerCoherent=(mean>=0)===(win>=.5);
 function survival(threshold:number){
  if(!Number.isFinite(threshold))throw Error('NBA native contract requires a finite threshold');
  if(threshold===0)return win;
  const value=components.reduce((s,c)=>{
   const numerator=logSum(weights.map((w,j)=>Math.log(w)+logTail(threshold>0?(threshold-c.mean)/c.scales[j]:(c.mean-threshold)/c.scales[j])));
   return s+(threshold>0?win*Math.exp(numerator-c.logPositive):1-(1-win)*Math.exp(numerator-c.logNegative));
  },0)/components.length;
  if(!Number.isFinite(value)||value<0||value>1)throw Error('NBA conditional native probability unresolved');return value;
 }
 return {receipt:Object.freeze(r),mean,variance,meanWinnerCoherent,survival,cdf:(threshold:number)=>1-survival(threshold),components:Object.freeze(components)};
}
