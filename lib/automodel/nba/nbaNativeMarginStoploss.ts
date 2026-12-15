import {createNbaNativeMarginEnsembleLaw,type NbaNativeMarginReceipt}from"./nbaNativeMarginEnsemble";
import {decodeNbaFloat64,nbaNativeLogSum}from"./nbaNativeMarginCodec";
import {NBA_NATIVE_MARGIN_HEAD}from"./nbaNativeMarginState";
import {NBA_CONDITIONAL_MARGIN_HEAD,nbaConditionalMarginLogNormalTail}from"./nbaConditionalMargin";
import{nbaNormalCdf}from"./nbaNormalProbability";

const NORM=.85*.85**2+.15*2.5**2,INV_SQRT_2PI=1/Math.sqrt(2*Math.PI);
const phi=(z:number)=>INV_SQRT_2PI*Math.exp(-.5*z*z);
const cdf=(z:number)=>Math.exp(nbaConditionalMarginLogNormalTail(-z));
function cdfDifference(high:number,low:number):number{
 return low>0?Math.exp(nbaConditionalMarginLogNormalTail(low))-Math.exp(nbaConditionalMarginLogNormalTail(high)):cdf(high)-cdf(low);
}
type Component={mean:number;core:number;tail:number;weight:number;negativeFactor:number;positiveFactor:number};
function stoploss(components:readonly Component[],y:number):number{
 if(!Number.isFinite(y))throw Error("NBA native stoploss threshold is not finite");let sum=0;
 for(const c of components){let value=0;
  for(const[w,sd]of[[.85,c.core],[.15,c.tail]]){
   const z=(c.mean-y)/sd;
   if(y>=0)value+=w*c.positiveFactor*((c.mean-y)*cdf(z)+sd*phi(z));
   else{
    const z0=-c.mean/sd,zy=(y-c.mean)/sd;
    const negative=(c.mean-y)*cdfDifference(z0,zy)+sd*(phi(zy)-phi(z0));
    const positive=(c.mean-y)*cdf(-z0)+sd*phi(z0);
    value+=w*(c.negativeFactor*negative+c.positiveFactor*positive);
   }
  }
  sum+=c.weight*value;
 }
 if(!Number.isFinite(sum)||sum< -1e-7)throw Error("NBA native stoploss is unresolved");
 return Math.max(0,sum);
}
function kernel(args:{means:ArrayLike<number>;weights:ArrayLike<number>;sigma:number;reference:number;conditional:boolean;winner?:number}):Component[]{
 const result:Component[]=[];
 for(let i=0;i<args.means.length;i++){
  const parent=args.means[i],q=args.winner??(.85*nbaNormalCdf(parent/(.85*args.sigma))+.15*nbaNormalCdf(parent/(2.5*args.sigma)));
  const points=args.conditional?NBA_CONDITIONAL_MARGIN_HEAD.points:[[0,0,0]];
  for(const[b,g,t]of points){
   const mean=parent+5*b+g*(parent-args.reference),core=args.sigma*.85*Math.exp(t),tail=args.sigma*2.5*Math.exp(t);
   const negative=.85*cdf(-mean/core)+.15*cdf(-mean/tail),positive=.85*cdf(mean/core)+.15*cdf(mean/tail);
   if(!(negative>0&&positive>0))throw Error("NBA native stoploss support is unresolved");
   result.push({mean,core,tail,weight:args.weights[i]/points.length,negativeFactor:args.conditional?(1-q)/negative:1,positiveFactor:args.conditional?q/positive:1});
  }
 }
 return result;
}
const cache=new WeakMap<NbaNativeMarginReceipt,{value:(threshold:number)=>number;bound:number}>();
/** Full native expectation E[(Margin-threshold)+], including every retained
 * positive component and winner-conditioned shape. It does not author a lock. */
export function nbaNativeMarginStoplossLaw(receipt:NbaNativeMarginReceipt):{value:(threshold:number)=>number;bound:number}{
 const law=createNbaNativeMarginEnsembleLaw(receipt),r=law.receipt,old=cache.get(r);if(old)return old;
 const control=kernel({means:[r.control.parentMean],weights:[1],sigma:Math.sqrt(r.control.parentVariance/NORM),reference:r.control.referenceMean,conditional:r.control.kind==="winner_conditioned",winner:r.control.homeWinProbability});
 const count=NBA_NATIVE_MARGIN_HEAD.positivePoints.length,means=decodeNbaFloat64(r.positive.means,[count]),logs=decodeNbaFloat64(r.positive.logWeights,[count]),normalizer=nbaNativeLogSum(logs),weights=Float64Array.from(logs,v=>Math.exp(v-normalizer));
 const positive=kernel({means,weights,sigma:r.positive.sigmaBase,reference:r.positive.referenceMean,conditional:law.positiveConditionalApplied});
 const weight=law.effectivePositiveWeight;
 const boundOf=(values:readonly Component[])=>values.reduce((max,c)=>Math.max(max,Math.abs(c.mean)),0)+12*values.reduce((max,c)=>Math.max(max,c.core,c.tail),0);
 const result=Object.freeze({value:(threshold:number)=>(1-weight)*stoploss(control,threshold)+weight*stoploss(positive,threshold),bound:Math.max(boundOf(control),boundOf(positive))});cache.set(r,result);return result;
}
