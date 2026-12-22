import artifact from"./modelArtifacts/nbaNativeMarginLocationR2.json";
import{decodeNbaNativeFrozen,decodeNbaFloat64,encodeNbaFloat64,nbaNativeLogSum,type NbaFloat64Block}from"./nbaNativeMarginCodec";
import{createNbaNativeMarginEnsembleLaw,type NbaNativeMarginReceipt}from"./nbaNativeMarginEnsemble";
import{NBA_NATIVE_MARGIN_HEAD,nbaNativeSigmoid}from"./nbaNativeMarginState";
import{nbaNativeMarginStoplossLaw}from"./nbaNativeMarginStoploss";
export const NBA_NATIVE_MARGIN_LOCATION_RELEASE="nba_native_margin_2026_12_15_r2_independent_location"as const;
type Head={release:typeof NBA_NATIVE_MARGIN_LOCATION_RELEASE;family:string;availableBy:string;baseRelease:string;baseHeadHash:string;contextEpoch:string;baselineEpochs:string[];lossScale:number;points:number[][];priorLogWeights:number[];quadrature:Record<string,{points:number[];weights:number[]}>;coefficientTolerance:number;trainingOriginals:number};
function freeze<T>(value:T):T{if(value&&typeof value==="object"&&!Object.isFrozen(value)){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
export const NBA_NATIVE_MARGIN_LOCATION_HEAD=freeze({...decodeNbaNativeFrozen<Head>(artifact),hash:artifact.sha256});
const HEAD=NBA_NATIVE_MARGIN_LOCATION_HEAD,N=HEAD.points.length;
if(HEAD.release!==NBA_NATIVE_MARGIN_LOCATION_RELEASE||HEAD.family!=="complete_native_source_conditioned_location_mixture"||HEAD.baseHeadHash!==NBA_NATIVE_MARGIN_HEAD.hash||HEAD.baseRelease!==NBA_NATIVE_MARGIN_HEAD.release||N!==1089||HEAD.priorLogWeights.length!==N||HEAD.trainingOriginals!==108||HEAD.lossScale<=0||!Number.isFinite(Date.parse(HEAD.availableBy))||Math.abs(nbaNativeLogSum(HEAD.priorLogWeights))>1e-10)throw Error("NBA native location head differs");
export type NbaNativeLocationState={at:number;observations:number;logWeights:Float64Array};
export type NbaEncodedNativeLocationState={at:number;observations:number;logWeights:NbaFloat64Block};
export function assertNbaNativeLocationState(s:NbaNativeLocationState):void{if(!s||!Number.isFinite(s.at)||!Number.isSafeInteger(s.observations)||s.observations<0||!(s.logWeights instanceof Float64Array)||s.logWeights.length!==N||s.logWeights.some(v=>!Number.isFinite(v))||Math.abs(nbaNativeLogSum(s.logWeights))>1e-9)throw Error("Invalid NBA location posterior");}
export function decodeNbaNativeLocationState(s:NbaEncodedNativeLocationState):NbaNativeLocationState{const v={at:s.at,observations:s.observations,logWeights:decodeNbaFloat64(s.logWeights,[N])};assertNbaNativeLocationState(v);return v;}
export function encodeNbaNativeLocationState(s:NbaNativeLocationState):NbaEncodedNativeLocationState{assertNbaNativeLocationState(s);return{at:s.at,observations:s.observations,logWeights:encodeNbaFloat64(s.logWeights,[N])};}
function marker(epoch:string):number{if(epoch===HEAD.contextEpoch)return 1;if(HEAD.baselineEpochs.includes(epoch))return 0;throw Error("Unknown NBA location source semantics");}
export function nbaNativeLocationWeight(s:NbaNativeLocationState,epoch:string):{weight:number;variance:number}{assertNbaNativeLocationState(s);const m=marker(epoch);let mean=0,second=0;for(let i=0;i<N;i++){const p=Math.exp(s.logWeights[i]),v=nbaNativeSigmoid(HEAD.points[i][0]+m*HEAD.points[i][1]);mean+=p*v;second+=p*v*v;}return{weight:mean,variance:Math.max(0,second-mean*mean)};}
/** Sufficient proper-score difference, one genuine game observation. */
export function advanceNbaNativeLocationState(args:{state:NbaNativeLocationState;sourceEpoch:string;D:number;E:number;availableAt:string}):NbaNativeLocationState{
 assertNbaNativeLocationState(args.state);const at=Date.parse(args.availableAt)/1000,m=marker(args.sourceEpoch);
 if(![at,args.D,args.E].every(Number.isFinite)||at<args.state.at||args.E<0)throw Error("Invalid NBA location feedback");
 const logWeights=Float64Array.from(args.state.logWeights,(value,i)=>{const w=nbaNativeSigmoid(HEAD.points[i][0]+m*HEAD.points[i][1]);return value-(2*w*args.D+w*w*args.E)/HEAD.lossScale;});const z=nbaNativeLogSum(logWeights);for(let i=0;i<N;i++)logWeights[i]-=z;const next={at,observations:args.state.observations+1,logWeights};assertNbaNativeLocationState(next);return next;
}
export type NbaLocationGeometry={shift:number;crossIntegral:number;squaredDifferenceIntegral:number;quadratureNodes:number;coefficientError:number};
function boundedProbability(value:number):number{if(!Number.isFinite(value)||value< -1e-12||value>1+1e-12)throw Error("NBA complete location probability is unresolved");return Math.min(1,Math.max(0,value));}
/** R1's finite positive posterior can sum a few ulps above one in its far
 * tails. Correct that numerical range only inside the NEW R2 law; neither
 * the R1 evaluator nor any stored legacy value is changed. */
function baseSurvival(base:ReturnType<typeof createNbaNativeMarginEnsembleLaw>,threshold:number):number{return boundedProbability((1-base.effectivePositiveWeight)*base.control.survival(threshold)+base.effectivePositiveWeight*base.positive.survival(threshold));}
/** Deterministic complete-CDF integral. No fitted line, favorite/dog quota or
 * Gaussian substitution. The shift identity avoids a second noisy integral. */
export function nbaNativeLocationGeometry(baseReceipt:NbaNativeMarginReceipt,independentMargin:number):NbaLocationGeometry{
 const base=createNbaNativeMarginEnsembleLaw(baseReceipt),shift=independentMargin-base.mean;
 if(!Number.isFinite(shift))throw Error("Invalid NBA independent location");if(shift===0)return{shift:0,crossIntegral:0,squaredDifferenceIntegral:0,quadratureNodes:0,coefficientError:0};
 const bound=nbaNativeMarginStoplossLaw(base.receipt).bound+Math.abs(shift),breaks=new Set([-bound,0,shift,bound]);
 for(const offset of[0,shift])for(const sign of[-1,1])for(const f of[1,2,4,8]){const v=offset+sign*HEAD.lossScale*f;if(v> -bound&&v<bound)breaks.add(v);}
 const edges=[...breaks].sort((a,b)=>a-b),memo=new Map<number,number>();const cdf=(v:number)=>{const old=memo.get(v);if(old!==undefined)return old;const p=1-baseSurvival(base,v);memo.set(v,p);return p;};let previous:number|undefined,lastError=Infinity;
 for(const n of[17,33,65,129]){const q=HEAD.quadrature[String(n)];let E=0;
  for(let j=0;j<edges.length-1;j++){const lo=edges[j],hi=edges[j+1],half=(hi-lo)/2,mid=(lo+hi)/2;for(let i=0;i<n;i++){const v=mid+q.points[i]*half,d=cdf(v-shift)-cdf(v);E+=q.weights[i]*half*d*d;}}
  if(previous!==undefined){lastError=Math.abs(E-previous);if(lastError<=HEAD.coefficientTolerance)return{shift,crossIntegral:-(shift+E)/2,squaredDifferenceIntegral:E,quadratureNodes:n,coefficientError:lastError};}previous=E;
 }
 throw Error(`NBA complete native location integral did not converge: ${lastError}`);
}
export type NbaNativeLocationReceipt={schema:"nba-native-margin-location-r2";release:typeof NBA_NATIVE_MARGIN_LOCATION_RELEASE;headHash:string;evaluatedAt:string;stateAvailableAt:string;sourceEpoch:string;eventId:number;total:number;base:NbaNativeMarginReceipt;independent:{margin:number;total:number};posteriorWeight:number;weight:number;weightVariance:number;wholeBaseFallback:boolean;shift:number};
export type NbaNativeLocationAudit={status:"applied";release:typeof NBA_NATIVE_MARGIN_LOCATION_RELEASE;headHash:string;evaluatedAt:string;receipt:NbaNativeLocationReceipt;mean:number;variance:number};
type LocationLaw={receipt:NbaNativeLocationReceipt;mean:number;variance:number;survival:(threshold:number)=>number;base:ReturnType<typeof createNbaNativeMarginEnsembleLaw>};
const cache=new WeakMap<NbaNativeLocationReceipt,LocationLaw>();
export function createNbaNativeLocationLaw(receipt:NbaNativeLocationReceipt):LocationLaw{
 const old=cache.get(receipt);if(old)return old;const r=structuredClone(receipt),at=Date.parse(r.evaluatedAt),available=Date.parse(r.stateAvailableAt);marker(r.sourceEpoch);
 if(r.schema!=="nba-native-margin-location-r2"||r.release!==NBA_NATIVE_MARGIN_LOCATION_RELEASE||r.headHash!==HEAD.hash||!Number.isFinite(at)||at<Date.parse(HEAD.availableBy)||!Number.isFinite(available)||available>at||!Number.isSafeInteger(r.eventId)||r.eventId<=0||![r.total,r.independent?.margin,r.independent?.total,r.posteriorWeight,r.weightVariance,r.shift].every(Number.isFinite)||r.total<120||r.total>350||Math.abs(r.independent.margin)>=r.independent.total||r.independent.total<120||r.independent.total>350||r.posteriorWeight<=0||r.posteriorWeight>=1||r.weightVariance<0||r.weightVariance>.25)throw Error("Invalid NBA complete native location receipt");
 const base=createNbaNativeMarginEnsembleLaw(r.base);r.base=base.receipt;
 // The stored shift remains authoritative. Independent subtraction can differ
 // by a few floating-point units between the deployed and audit runtimes.
 // Validate that arithmetic identity without reconstructing or changing it.
 const shiftRoundoff=4*Number.EPSILON*Math.max(1,Math.abs(r.independent.margin),Math.abs(base.mean),Math.abs(r.shift));
 if(r.base.eventId!==r.eventId||r.base.evaluatedAt!==r.evaluatedAt||r.base.total!==r.total||Date.parse(r.base.stateAvailableAt)>available||Math.abs(r.shift-(r.independent.margin-base.mean))>shiftRoundoff)throw Error("NBA location source binding differs");
 const shift=r.shift,rawMean=base.mean+r.posteriorWeight*shift,rawWin=(1-r.posteriorWeight)*baseSurvival(base,0)+r.posteriorWeight*baseSurvival(base,-shift),fallback=(rawMean>=0)!==(rawWin>=.5)||Math.abs(rawMean)>=r.total;
 if(r.wholeBaseFallback!==fallback||r.weight!==(fallback?0:r.posteriorWeight))throw Error("NBA complete location fallback differs");
 const mean=base.mean+r.weight*shift,variance=base.variance+r.weight*(1-r.weight)*shift**2;freeze(r);const memo=new Map<number,number>();
 const law=Object.freeze({receipt:r,mean,variance,base,survival:(threshold:number)=>{if(!Number.isFinite(threshold))throw Error("NBA location threshold is not finite");const old=memo.get(threshold);if(old!==undefined)return old;const value=boundedProbability((1-r.weight)*baseSurvival(base,threshold)+r.weight*baseSurvival(base,threshold-shift));if(memo.size<256)memo.set(threshold,value);return value;}});cache.set(r,law);return law;
}
export function buildNbaNativeLocationReceipt(args:{state:NbaNativeLocationState;sourceEpoch:string;base:NbaNativeMarginReceipt;independent:{margin:number;total:number}}):NbaNativeLocationReceipt{
 const base=createNbaNativeMarginEnsembleLaw(args.base),shift=args.independent.margin-base.mean,moments=nbaNativeLocationWeight(args.state,args.sourceEpoch),mean=base.mean+moments.weight*shift,win=(1-moments.weight)*baseSurvival(base,0)+moments.weight*baseSurvival(base,-shift),fallback=(mean>=0)!==(win>=.5)||Math.abs(mean)>=base.receipt.total;
 const r:NbaNativeLocationReceipt={schema:"nba-native-margin-location-r2",release:NBA_NATIVE_MARGIN_LOCATION_RELEASE,headHash:HEAD.hash,evaluatedAt:base.receipt.evaluatedAt,stateAvailableAt:new Date(Math.max(args.state.at*1000,Date.parse(base.receipt.stateAvailableAt))).toISOString(),sourceEpoch:args.sourceEpoch,eventId:base.receipt.eventId,total:base.receipt.total,base:base.receipt,independent:args.independent,posteriorWeight:moments.weight,weight:fallback?0:moments.weight,weightVariance:moments.variance,wholeBaseFallback:fallback,shift};return createNbaNativeLocationLaw(r).receipt;
}
export function nbaNativeLocationFeedbackScore(receipt:NbaNativeLocationReceipt,actualMargin:number):{D:number;E:number}{
 const law=createNbaNativeLocationLaw(receipt);if(!Number.isInteger(actualMargin)||Math.abs(actualMargin)>600)throw Error("Invalid NBA location actual margin");
 // Learning-only work runs after a genuine final, from the original stored
 // native law. Nothing is added to or changed in that locked public payload.
 const stoploss=nbaNativeMarginStoplossLaw(law.receipt.base),g=nbaNativeLocationGeometry(law.receipt.base,law.receipt.independent.margin);return{D:g.crossIntegral-(stoploss.value(actualMargin)-stoploss.value(actualMargin-g.shift)),E:g.squaredDifferenceIntegral};
}
