import { createHash } from "node:crypto";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_CONDITIONAL_TOTAL_RELEASE, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256, CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, CFB_TOTAL_LEARNING_RELEASE, CFB_TOTAL_R4_FAMILY } from "./cfbConditionalTotalVersion";
import type { NcaafBookOdds } from "./balldontlieNcaafSlate";
import type { CfbV1Forecast } from "./cfbV1Decision";
import { summarizePmf } from "./cfbMarketSharpAwareShadow";
import { cfbTotalLearningFeatures, predictCfbSequentialTotal, type CfbTotalLearningContext, type CfbTotalLearningPrediction } from "./cfbTotalSequentialLearning";

export { CFB_CONDITIONAL_TOTAL_RELEASE, CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE, CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256 } from "./cfbConditionalTotalVersion";
const nativeTemperature = 1;
const runtimeHead = createHash("sha256").update(JSON.stringify({release: CFB_CONDITIONAL_TOTAL_RELEASE, scientificHeadSha256: CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, learningRelease: CFB_TOTAL_LEARNING_RELEASE, nativeTemperature})).digest("hex");
if (runtimeHead !== CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256) throw new Error("CFB conditional Total artifact identity mismatch");
type Cell = CfbV1Forecast["pmf"][number];
type Marginal = { total: number; mass: number }[];
export type CfbConditionalTotalReceipt = {
  release: typeof CFB_CONDITIONAL_TOTAL_RELEASE | typeof CFB_TOTAL_R4_FAMILY.conditional;
  calibrationRelease: typeof CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE | typeof CFB_TOTAL_R4_FAMILY.calibration;
  scientificHeadSha256: string;
  runtimeHeadSha256: string;
  applied: boolean;
  disposition: string;
  asOf: string;
  providerGameId: string;
  executionExcluded: string | null;
  line: number | null;
  referenceMean: number | null;
  independentConditionalOver: number | null;
  readerConditionalOver?: number | null;
  marketConditionalOver: number | null;
  targetConditionalOver: number | null;
  lambdaTotal: number | null;
  totalShiftPoints: number;
  learning?: CfbTotalLearningPrediction;
  finalContract?: { line: number; overProbability: number; underProbability: number; pushProbability: number; expectedTotal: number; pmfSha256: string };
  families: { family: string; sourceClass: "named" | "retail"; observedAt: string; line: number; overPrice: number; underPrice: number; fairOver: number; nativeMean: number }[];
};
const canonical = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const implied = (p: number) => p < 0 ? -p / (100 - p) : 100 / (100 + p);
function marginal(pmf: Cell[]): Marginal {
  const mass = new Map<number, number>();
  for (const c of pmf) mass.set(c.home + c.away, (mass.get(c.home + c.away) ?? 0) + c.probability);
  return [...mass].sort((a,b) => a[0]-b[0]).map(([total,mass]) => ({total,mass}));
}
function marginalAt(m: Marginal, lambda: number, line: number) {
  const logs = m.map(c => Math.log(c.mass) + lambda * c.total);
  const max = Math.max(...logs);
  let mass=0, mean=0, win=0, loss=0;
  for(let i=0;i<m.length;i++) { const w=Math.exp(logs[i]-max), t=m[i].total; mass+=w; mean+=w*t; if(t>line)win+=w;else if(t<line)loss+=w; }
  return { mean: mean/mass, conditional: win/(win+loss) };
}
function inverse(m: Marginal, line: number, target: number, coordinate: "mean" | "conditional") {
  let lo=-8, hi=8;
  const low=marginalAt(m,lo,line)[coordinate], high=marginalAt(m,hi,line)[coordinate];
  if(!finite(target)||!finite(low)||!finite(high)||target<low||target>high)return null;
  for(let i=0;i<72;i++){const mid=(lo+hi)/2;if(marginalAt(m,mid,line)[coordinate]<target)lo=mid;else hi=mid;}
  const result=marginalAt(m,(lo+hi)/2,line);
  return Math.abs(result[coordinate]-target)<=1e-9 ? result : null;
}
function validPmf(pmf: Cell[]) {
  if(!Array.isArray(pmf)||!pmf.length||pmf.length>50_000)return false;
  let mass=0;const seen=new Set<string>();
  for(const c of pmf){const key=`${c.home}:${c.away}`;if(!Number.isInteger(c.home)||!Number.isInteger(c.away)||c.home<0||c.away<0||!finite(c.probability)||c.probability<=0||seen.has(key))return false;seen.add(key);mass+=c.probability;}
  return Math.abs(mass-1)<1e-9;
}
/** Pure final Total head. No I/O, state, provider request, or grade thresholds.
 * The incumbent final Margin marginal is invariant. Missing inputs preserve the
 * complete incumbent forecast; nothing is demoted to manufacture coverage.
 */
export function applyCfbConditionalTotal<T extends CfbV1Forecast>(args: {
  incumbent: T;
  independentWeather: CfbV1Forecast;
  rawIndependent: CfbV1Forecast;
  books: NcaafBookOdds[];
  evaluatedSportsbook: string | null;
  line: number | null;
  asOf: string;
  locked?: boolean;
  learningContext?: CfbTotalLearningContext | null;
}): { forecast: T; receipt: CfbConditionalTotalReceipt } {
  const f=args.incumbent, source=args.independentWeather, target=args.evaluatedSportsbook ? canonical(args.evaluatedSportsbook) : null;
  const receipt:CfbConditionalTotalReceipt={release:CFB_CONDITIONAL_TOTAL_RELEASE,calibrationRelease:CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE,scientificHeadSha256:CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256,runtimeHeadSha256:CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256,applied:false,disposition:"missing_priced_contract",asOf:args.asOf,providerGameId:f.providerGameId,executionExcluded:target,line:args.line,referenceMean:null,independentConditionalOver:null,marketConditionalOver:null,targetConditionalOver:null,lambdaTotal:null,totalShiftPoints:0,families:[]};
  const preserve=(reason:string)=>({forecast:f,receipt:{...receipt,disposition:reason,targetConditionalOver:null,lambdaTotal:null,totalShiftPoints:0}});
  if(args.locked)return preserve("locked_payload_preserved");
  const now=Date.parse(args.asOf), kick=Date.parse(f.gameStartsAt), line=args.line;
  if(!finite(now)||!finite(kick)||now>=kick)return preserve("invalid_pregame_clock");
  const context = args.learningContext;
  if (!context || !finite(Date.parse(context.asOf)) || Date.parse(context.asOf) > now || !finite(Date.parse(context.knownAt)) || Date.parse(context.knownAt) >= now) return preserve("learning_context_unavailable");
  if(!target||line===null||!finite(line)||line<=0)return preserve("missing_priced_contract");
  if(source.providerGameId!==f.providerGameId||args.rawIndependent.providerGameId!==f.providerGameId||Date.parse(source.gameStartsAt)!==kick||Date.parse(args.rawIndependent.gameStartsAt)!==kick)return preserve("independent_identity_mismatch");
  if(!finite(args.rawIndependent.expectedMarginHome)||!validPmf(f.pmf)||!validPmf(source.pmf))return preserve("invalid_native_support");
  const srcByCell=new Map(source.pmf.map(c=>[`${c.home}:${c.away}`,c]));
  if(srcByCell.size!==f.pmf.length||f.pmf.some(c=>!srcByCell.has(`${c.home}:${c.away}`)))return preserve("native_cell_support_mismatch");
  const m=marginal(source.pmf), pairs=new Map<string,{fingerprint:string;book:NcaafBookOdds;stamp:string;line:number;over:number;under:number;fair:number}>(), conflicts=new Set<string>();
  if(args.books.length>256)return preserve("book_input_bound");
  for(const b of args.books){
    const family=canonical(b.sportsbook), q=b.total;
    if(!family||family===target||["kalshi","polymarket","sporttrade","prophetx"].includes(family)||b.marketReadingEligible===false||!q||String(b.providerGameId)!==f.providerGameId||(b.marketSelection?.total??"main_line")!=="main_line")continue;
    const stamp=b.marketObservedAt?.total??b.observedAt, at=Date.parse(stamp);
    if(!finite(at)||at>now||now-at>3_600_000||!finite(q.line)||q.line<=0||!finite(q.overPrice)||!finite(q.underPrice)||Math.abs(q.overPrice)<100||Math.abs(q.underPrice)<100)continue;
    const hold=implied(q.overPrice)+implied(q.underPrice);if(hold<1||hold>1.2)continue;
    const fingerprint=JSON.stringify([q.line,q.overPrice,q.underPrice]),old=pairs.get(family);
    if(old&&old.fingerprint!==fingerprint)conflicts.add(family);
    if(!old||at>Date.parse(old.stamp))pairs.set(family,{fingerprint,book:b,stamp,line:q.line,over:q.overPrice,under:q.underPrice,fair:implied(q.overPrice)/hold});
  }
  for(const [family,q]of [...pairs].sort(([a],[b])=>a.localeCompare(b))){if(conflicts.has(family))continue;const ref=inverse(m,q.line,q.fair,"conditional");if(!ref)continue;receipt.families.push({family,sourceClass:["circa","pinnacle","bookmaker"].includes(family)?"named":"retail",observedAt:q.stamp,line:q.line,overPrice:q.over,underPrice:q.under,fairOver:q.fair,nativeMean:ref.mean});}
  if(!receipt.families.length)return preserve("missing_nonexecuting_reference");
  if(receipt.families.length>12)return preserve("reference_family_bound");
  const means=receipt.families.map(q=>q.nativeMean).sort((a,b)=>a-b),n=means.length, referenceMean=n%2?means[(n-1)/2]:(means[n/2-1]+means[n/2])/2;
  const ip=marginalAt(m,0,line).conditional, market=inverse(m,line,referenceMean,"mean"),mp=market?.conditional;
  if(!finite(ip)||ip<=0||ip>=1||!finite(mp)||mp<=0||mp>=1)return preserve("unsupported_contract_probability");
  const readerIp=marginalAt(marginal(f.pmf),0,line).conditional;
  if(!finite(readerIp)||readerIp<=0||readerIp>=1)return preserve("unsupported_reader_probability");
  const features=cfbTotalLearningFeatures({readerConditionalOver:readerIp,marketConditionalOver:mp,independentMargin:args.rawIndependent.expectedMarginHome,referenceMean});
  const learning=predictCfbSequentialTotal(context,features),probability=learning.conditionalOver;
  receipt.referenceMean=referenceMean;receipt.independentConditionalOver=ip;receipt.readerConditionalOver=readerIp;receipt.marketConditionalOver=mp;receipt.targetConditionalOver=probability;receipt.learning=learning;
  const groups=new Map<number,{mass:number;sourceMass:number;cells:Cell[]}>();
  for(const c of f.pmf){const k=c.home-c.away,group=groups.get(k)??{mass:0,sourceMass:0,cells:[]};group.mass+=c.probability;const src=srcByCell.get(`${c.home}:${c.away}`)!;group.sourceMass+=src.probability;group.cells.push(src);groups.set(k,group);}
  const prepared=[...groups.values()].map(g=>({...g,center:g.cells.reduce((s,c)=>s+c.probability*(c.home+c.away),0)/g.sourceMass}));
  function at(lambda:number,includePmf=false){let win=0,loss=0;const pmf:Cell[]=[];for(const g of prepared){const logs=g.cells.map(c=>Math.log(c.probability/g.sourceMass)/nativeTemperature+lambda*(c.home+c.away-g.center)),max=Math.max(...logs),weights=logs.map(v=>Math.exp(v-max)),sum=weights.reduce((s,v)=>s+v,0);for(let i=0;i<g.cells.length;i++){const c=g.cells[i],p=g.mass*weights[i]/sum,t=c.home+c.away;if(t>line!)win+=p;else if(t<line!)loss+=p;if(includePmf)pmf.push({...c,probability:p});}}return{conditional:win/(win+loss),pmf};}
  let lo=-8,hi=8;const pl=at(lo).conditional,ph=at(hi).conditional;
  if(!finite(pl)||!finite(ph)||probability<pl||probability>ph)return preserve("native_probability_unattainable");
  for(let i=0;i<80;i++){const mid=(lo+hi)/2;if(at(mid).conditional<probability)lo=mid;else hi=mid;}
  const lambda=(lo+hi)/2,result=at(lambda,true);if(!finite(result.conditional)||Math.abs(result.conditional-probability)>1e-10)return preserve("native_probability_inverse_failed");
  const byCell=new Map(result.pmf.map(c=>[`${c.home}:${c.away}`,c]));const pmf=f.pmf.map(c=>byCell.get(`${c.home}:${c.away}`)!);
  const summary=summarizePmf(pmf),rh=Math.round(summary.expectedHomePoints*10),ra=Math.round(summary.expectedAwayPoints*10);
  if((f.homeWinProbability>.5&&(summary.expectedMarginHome<=0||rh<=ra))||(f.homeWinProbability<.5&&(summary.expectedMarginHome>=0||rh>=ra)))return preserve("preserve_original_public_score_coherence");
  if (Math.abs(summary.homeWinProbability - f.homeWinProbability) > 1e-10 || Math.abs(summary.expectedMarginHome - f.expectedMarginHome) > 1e-8) return preserve("margin_invariance_failed");
  // These are analytically invariant under within-Margin remassing. Preserve
  // the original floating representation at existing near-tie guard boundaries.
  summary.homeWinProbability = f.homeWinProbability;
  summary.expectedMarginHome = f.expectedMarginHome;
  receipt.applied=true;receipt.disposition="applied";receipt.lambdaTotal=lambda;receipt.totalShiftPoints=summary.expectedTotal-f.expectedTotal;
  return{forecast:{...f,...summary,pmf},receipt};
}

/** Bind the actual final displayed contract to the one final native law. */
export function bindCfbConditionalTotalContract(receipt: CfbConditionalTotalReceipt, forecast: CfbV1Forecast, line: number | null): CfbConditionalTotalReceipt {
  if (!receipt.applied || line === null || !Number.isFinite(line)) return receipt;
  let over=0,under=0,push=0;
  for(const c of forecast.pmf){const t=c.home+c.away;if(t>line)over+=c.probability;else if(t<line)under+=c.probability;else push+=c.probability;}
  return {...receipt,finalContract:{line,overProbability:over+0.5*push,underProbability:under+0.5*push,pushProbability:push,expectedTotal:forecast.expectedTotal,pmfSha256:createHash("sha256").update(JSON.stringify(forecast.pmf)).digest("hex")}};
}
