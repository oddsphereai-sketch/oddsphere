import artifact from "./modelArtifacts/nbaNativeTotalR6.json";
import { decodeNbaFloat64, encodeNbaFloat64, decodeNbaNativeFrozen, nbaNativeLogSum, type NbaFloat64Block } from "./nbaNativeMarginCodec";
import { nbaNormalCdf } from "./nbaNormalProbability";
import { assertNbaPaceOvertimeSourceReceipt, type NbaPaceOvertimeSourceReceipt } from "./nbaPaceOvertimeSource";
import { nbaTotalPriceQuantile } from "./nbaPriceAwareTotal";

export const NBA_NATIVE_TOTAL_RELEASE = "nba_native_total_2026_12_15_r6_forecast_path_learning" as const;
type Triple = [number, number, number];
export type NbaNativeTotalHead = {
  release: typeof NBA_NATIVE_TOTAL_RELEASE; family: "native_three_path_total_mixture"; availableBy: string;
  parentRelease: string; parentHeadHash: string; sourceHeadHash: string; independentRelease: string; independentTotalSigma: number;
  points: number[][]; priorLogWeights: number[]; trainingOriginals: number; evaluationStatus: string;
};
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
export const NBA_NATIVE_TOTAL_HEAD = deepFreeze({ ...decodeNbaNativeFrozen<NbaNativeTotalHead>(artifact), hash: artifact.sha256 });
const HEAD = NBA_NATIVE_TOTAL_HEAD, N = HEAD.points.length;
if (HEAD.release !== NBA_NATIVE_TOTAL_RELEASE || HEAD.family !== "native_three_path_total_mixture" || N !== 1089 ||
    HEAD.priorLogWeights.length !== N || !Number.isFinite(Date.parse(HEAD.availableBy)) ||
    !(HEAD.independentTotalSigma > 0) || HEAD.trainingOriginals !== 259 ||
    HEAD.points.some(p => p.length !== 3 || p.some(v => !Number.isFinite(v) || v <= 0 || v >= 1) || Math.abs(p.reduce((a,b) => a+b,0)-1)>1e-12) ||
    Math.abs(nbaNativeLogSum(HEAD.priorLogWeights)) > 1e-10) throw new Error("NBA native Total head differs");

export type NbaNativeTotalState = { at: number; observations: number; logWeights: Float64Array };
export type NbaEncodedNativeTotalState = { at: number; observations: number; logWeights: NbaFloat64Block };
export function assertNbaNativeTotalState(state: NbaNativeTotalState): void {
  if (!state || !Number.isFinite(state.at) || !Number.isSafeInteger(state.observations) || state.observations < 0 ||
      !(state.logWeights instanceof Float64Array) || state.logWeights.length !== N || state.logWeights.some(v => !Number.isFinite(v)) ||
      Math.abs(nbaNativeLogSum(state.logWeights)) > 1e-9) throw new Error("Invalid NBA native Total posterior");
}
export function decodeNbaNativeTotalState(state: NbaEncodedNativeTotalState): NbaNativeTotalState {
  const result = { at: state.at, observations: state.observations, logWeights: decodeNbaFloat64(state.logWeights,[N]) };
  assertNbaNativeTotalState(result); return result;
}
export function encodeNbaNativeTotalState(state: NbaNativeTotalState): NbaEncodedNativeTotalState {
  assertNbaNativeTotalState(state);
  return { at: state.at, observations: state.observations, logWeights: encodeNbaFloat64(state.logWeights,[N]) };
}
function assertComponents(means: readonly number[], sigmas: readonly number[]): void {
  if (means.length !== 3 || sigmas.length !== 3 || means.some(v => !Number.isFinite(v) || v < 120 || v > 350) ||
      sigmas.some(v => !Number.isFinite(v) || v <= 0 || v > 100)) throw new Error("Invalid NBA native Total components");
}
/** One actual game Total teaches all three hypotheses once; not three wager labels. */
export function advanceNbaNativeTotalState(args: {
  state: NbaNativeTotalState; means: Triple; sigmas: Triple; actualTotal: number; availableAt: string;
}): NbaNativeTotalState {
  assertNbaNativeTotalState(args.state); assertComponents(args.means,args.sigmas);
  const at = Date.parse(args.availableAt)/1000;
  if (!Number.isFinite(at) || at < args.state.at || !Number.isInteger(args.actualTotal) || args.actualTotal <= 0 || args.actualTotal > 600) {
    throw new Error("Invalid NBA native Total observation clock or score");
  }
  const density = args.means.map((mean,i) => -.5*((args.actualTotal-mean)/args.sigmas[i])**2-Math.log(args.sigmas[i])-.5*Math.log(2*Math.PI));
  const max = Math.max(...density), relative = density.map(value => Math.exp(value-max));
  const logWeights = Float64Array.from(args.state.logWeights,(value,i) => value+max+Math.log(HEAD.points[i].reduce((sum,p,j) => sum+p*relative[j],0)));
  const normalizer = nbaNativeLogSum(logWeights);
  for (let i=0;i<N;i++) logWeights[i]-=normalizer;
  const next = { at, observations: args.state.observations+1, logWeights }; assertNbaNativeTotalState(next); return next;
}
export function nbaNativeTotalWeights(state: NbaNativeTotalState): Triple {
  assertNbaNativeTotalState(state); const weights: Triple=[0,0,0];
  for(let i=0;i<N;i++){const p=Math.exp(state.logWeights[i]);for(let j=0;j<3;j++)weights[j]+=p*HEAD.points[i][j];}
  return weights;
}

export type NbaNativeTotalParent = {
  status: "applied"; release: string; headHash: string; evaluatedAt: string; stateAvailableAt: string;
  mean: number; variance: number; sigma: number; baseTotal: number; baseReaderTotal: number; effectiveTotalInput: number;
  priceCoordinate: number; referenceMean: number; reference: { capturedAt: string; fairOver: number; sportsbook?: string };
  source: NbaPaceOvertimeSourceReceipt;
};
export type NbaNativeTotalReceipt = {
  schema: "nba-native-total-receipt-r6"; release: typeof NBA_NATIVE_TOTAL_RELEASE; headHash: string;
  evaluatedAt: string; stateAvailableAt: string; eventId: number; tip: string; evaluatedLine: number;
  independent: { margin: number; total: number; totalSigma: number };
  means: Triple; sigmas: Triple; posteriorWeights: Triple; weights: Triple; wholeParentFallback: boolean;
  parent: NbaNativeTotalParent;
};
export type NbaNativeTotalAudit = {
  status: "applied"; release: typeof NBA_NATIVE_TOTAL_RELEASE; headHash: string; evaluatedAt: string;
  stateAvailableAt: string; mean: number; variance: number; sigma: number;
  receipt: NbaNativeTotalReceipt; parent: NbaNativeTotalParent;
  readerTotalContribution: number;
};
type NumericLaw = { mean: number; variance: number; survival: (threshold: number) => number };
type NativeLaw = NumericLaw & { receipt: NbaNativeTotalReceipt };
const cache = new WeakMap<NbaNativeTotalReceipt,NativeLaw>();
function numericLaw(means: Triple,sigmas: Triple,weights: Triple): NumericLaw {
  assertComponents(means,sigmas);
  if(weights.length!==3||weights.some(v=>!Number.isFinite(v)||v<0||v>1)||Math.abs(weights.reduce((a,b)=>a+b,0)-1)>1e-10)throw new Error("Invalid NBA native Total mass");
  const mass=weights.reduce((sum,v)=>sum+v,0);
  const mean=means.reduce((sum,v,i)=>sum+weights[i]*v,0)/mass,variance=means.reduce((sum,v,i)=>sum+weights[i]*(sigmas[i]**2+v*v),0)/mass-mean*mean;
  if(!Number.isFinite(mean)||!Number.isFinite(variance)||variance<=0)throw new Error("Invalid NBA native Total moments");
  return Object.freeze({mean,variance,survival:(threshold:number)=>{
    if(!Number.isFinite(threshold))throw new Error("NBA native Total threshold is not finite");
    const p=means.reduce((sum,mean,i)=>sum+weights[i]*nbaNormalCdf((mean-threshold)/sigmas[i]),0)/mass;
    if(!Number.isFinite(p)||p<0||p>1)throw new Error("NBA native Total CDF is unresolved");return p;
  }});
}
export function assertNbaNativeTotalParent(parent: NbaNativeTotalParent,eventId:number,tip:string,evaluatedAt:string): void {
  const at=Date.parse(evaluatedAt),state=Date.parse(parent.stateAvailableAt),captured=Date.parse(parent.reference?.capturedAt??"");
  if(parent.status!=="applied"||parent.release!==HEAD.parentRelease||parent.headHash!==HEAD.parentHeadHash||parent.evaluatedAt!==evaluatedAt||
      ![at,state,captured,parent.mean,parent.variance,parent.sigma,parent.baseTotal,parent.baseReaderTotal,parent.effectiveTotalInput,parent.priceCoordinate,parent.referenceMean].every(Number.isFinite)||
      state>at||captured>at||parent.sigma<=0||Math.abs(parent.sigma**2-parent.variance)>1e-8||parent.baseTotal!==parent.baseReaderTotal||
      typeof parent.reference?.fairOver!=="number"||Math.abs(nbaTotalPriceQuantile(parent.reference.fairOver)-parent.priceCoordinate)>1e-10)throw new Error("NBA native Total parent differs");
  assertNbaPaceOvertimeSourceReceipt(parent.source,evaluatedAt);
  if(parent.source.gameId!==eventId||parent.source.headHash!==HEAD.sourceHeadHash||Date.parse(parent.source.featureCutoff)!==Date.parse(tip)||
      Math.abs(parent.baseTotal+parent.source.sourceDelta-parent.effectiveTotalInput)>1e-10)throw new Error("NBA native Total source belongs to a different forecast");
}
export function createNbaNativeTotalLaw(receipt:NbaNativeTotalReceipt): NativeLaw {
  const old=cache.get(receipt);if(old)return old;
  const r=structuredClone(receipt),at=Date.parse(r.evaluatedAt),stateAt=Date.parse(r.stateAvailableAt),tip=Date.parse(r.tip);
  if(r.schema!=="nba-native-total-receipt-r6"||r.release!==NBA_NATIVE_TOTAL_RELEASE||r.headHash!==HEAD.hash||
      ![at,stateAt,tip,r.evaluatedLine,r.independent?.margin,r.independent?.total,r.independent?.totalSigma].every(Number.isFinite)||
      at<Date.parse(HEAD.availableBy)||stateAt>at||at>=tip||!Number.isSafeInteger(r.eventId)||r.eventId<=0||r.evaluatedLine<120||r.evaluatedLine>350||
      r.independent.totalSigma!==HEAD.independentTotalSigma)throw new Error("Invalid NBA native Total receipt");
  assertNbaNativeTotalParent(r.parent,r.eventId,r.tip,r.evaluatedAt);
  if(Date.parse(r.parent.stateAvailableAt)>stateAt)throw new Error("NBA native Total parent knowledge is later than its wrapper");
  if(r.means[0]!==r.parent.mean||r.means[1]!==r.independent.total||r.means[2]!==r.parent.effectiveTotalInput||
      r.sigmas[0]!==r.parent.sigma||r.sigmas[1]!==HEAD.independentTotalSigma||r.sigmas[2]!==HEAD.independentTotalSigma)throw new Error("NBA native Total expert bindings differ");
  const posterior=numericLaw(r.means,r.sigmas,r.posteriorWeights),expectedFallback=(posterior.mean>=r.evaluatedLine)!==(posterior.survival(r.evaluatedLine)>=.5);
  if(r.wholeParentFallback!==expectedFallback||r.weights.some((v,i)=>v!==(expectedFallback?(i===0?1:0):r.posteriorWeights[i])))throw new Error("NBA native Total complete fallback differs");
  const law=numericLaw(r.means,r.sigmas,r.weights);deepFreeze(r);const result=Object.freeze({...law,receipt:r});cache.set(r,result);return result;
}
export function buildNbaNativeTotalReceipt(args:{state:NbaNativeTotalState;parent:NbaNativeTotalParent;independent:{margin:number;total:number;totalSigma:number};eventId:number;tip:string;line:number;evaluatedAt:string}):NbaNativeTotalReceipt{
  assertNbaNativeTotalState(args.state);const weights=nbaNativeTotalWeights(args.state),means:Triple=[args.parent.mean,args.independent.total,args.parent.effectiveTotalInput],sigmas:Triple=[args.parent.sigma,args.independent.totalSigma,args.independent.totalSigma];
  const law=numericLaw(means,sigmas,weights),fallback=(law.mean>=args.line)!==(law.survival(args.line)>=.5);
  const receipt:NbaNativeTotalReceipt={schema:"nba-native-total-receipt-r6",release:NBA_NATIVE_TOTAL_RELEASE,headHash:HEAD.hash,evaluatedAt:args.evaluatedAt,stateAvailableAt:new Date(Math.max(args.state.at*1000,Date.parse(args.parent.stateAvailableAt))).toISOString(),eventId:args.eventId,tip:args.tip,evaluatedLine:args.line,independent:args.independent,means,sigmas,posteriorWeights:weights,weights:fallback?[1,0,0]:weights,wholeParentFallback:fallback,parent:args.parent};
  return createNbaNativeTotalLaw(receipt).receipt;
}
/** Numerical oracle only; does not create a versioned or publishable receipt. */
export const __NBA_NATIVE_TOTAL_TEST__={numericLaw};
