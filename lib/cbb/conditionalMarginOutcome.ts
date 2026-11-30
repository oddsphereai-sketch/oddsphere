/** R9 keeps the original R8 inference, then calibrates the complete native
 * winning-margin shape. Total/winner joint mass and their decisions are exact.
 * The Gaussian coordinates below describe ONLY the unchanged base kernel. */
import {createHash} from "node:crypto";
import frozen from "./artifacts/conditional-margin-r9.json";
import baseManifest from "./artifacts/contextual-outcome-r8-manifest.json";
import {createCbbContextualScoreLaw} from "./contextualScoreLawResearch";
import {CBB_CONDITIONAL_MARGIN_LAW_RELEASE,createCbbConditionalMarginLaw,type CbbConditionalMarginHead} from "./conditionalMarginLaw";
import {evaluateCbbConditionalMarginSpread} from "./conditionalMarginDecision";
import {cbbContextualExecutionProof} from "./contextualInterpretedDecision";
import {cbbPathBookFamily} from "./marketBehaviorPath";
import {cbbAvailabilityUpperBoundMs} from "./marketReceiptTime";
import type {forecastCbbOutcomeDecision} from "./contextualOutcomeDecision";
import type {CbbContextualFeatureInput} from "./contextualForecastFeatures";
import type {CbbQuote} from "./types";
import {stableDownside} from "./workingNormalDownside";

export const CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE="cbb_contextual_outcome_2026_11_30_r9_conditional_margin" as const;
export const CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE="cbb_contextual_covariance_2026_11_30_r9_conditional_margin" as const;
export const CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE="cbb_contextual_outcome_evidence_2026_11_30_r9_conditional_margin" as const;
export const CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE="cbb_outcome_decision_2026_11_30_r17_conditional_margin" as const;
export const CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE="cbb_contextual_outcome_grade_2026_11_30_r16_conditional_margin" as const;
export const CBB_CONDITIONAL_OUTCOME_AVAILABLE_BY=frozen.availableBy;
export const CBB_CONDITIONAL_OUTCOME_HEAD: CbbConditionalMarginHead=Object.freeze({...frozen.head,
 coefficients:Object.freeze([...frozen.head.coefficients]),covariance:Object.freeze(frozen.head.covariance.map(r=>Object.freeze([...r]))),
 release:"cbb_conditional_winning_margin_2026_11_30_r1_native_strata"});
function canonical(x:unknown):unknown{return Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):x;}
export function cbbConditionalReceiptSha256(x:unknown){return createHash("sha256").update(JSON.stringify(canonical(x))).digest("hex");}
export const CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256=cbbConditionalReceiptSha256({baseManifest,conditional:frozen});
export const CBB_CONDITIONAL_OUTCOME_RELEASE_MANIFEST=Object.freeze({modelRelease:CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE,
 calibrationRelease:CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE,decisionRelease:CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE,
 gradeRelease:CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE,evidenceRelease:CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE,
 objectSha256:CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,baseArtifactObjectSha256:baseManifest.modelObjectSha256,
 conditionalHeadSha256:CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256,familyRelease:CBB_CONDITIONAL_MARGIN_LAW_RELEASE,availableBy:frozen.availableBy});
type Original=ReturnType<typeof forecastCbbOutcomeDecision>;

function normalizeSpread(result:ReturnType<typeof evaluateCbbConditionalMarginSpread>,input:CbbContextualFeatureInput,interpretation:Original["interpretation"]){
 const {selection,target,sourceEconomics}=result,direction=selection==="first"?1:-1,at=Date.parse(input.asOf);
 const family=cbbPathBookFamily;
 const bookPriceActions=interpretation.streams.filter(s=>s.role==="professional"&&family(s.book)!==family(target.sportsbook)&&s.market!=="total")
  .flatMap(s=>s.pressureResponses.filter(r=>r.activeCurrent&&r.hadActualMove&&r.continuity!=="conflict"&&r.net?.direction===direction&&r.latest?.direction===direction&&r.pressure.moneyBalance!==null&&r.pressure.moneyBalance!==0&&r.response&&
   cbbAvailabilityUpperBoundMs(r.response.availableBy)<=at&&cbbAvailabilityUpperBoundMs(r.pressure.availableBy)<=at&&at-Date.parse(r.response.nativeAt)<=3_600_000)
   .map(r=>({book:s.book,market:s.market,continuity:r.continuity,relation:r.relation,pressure:r.pressure,response:r.response})));
 const counterevidence={professionalNegativeReference:sourceEconomics.filter(x=>x.reference.targetExpectedValue!==null&&x.reference.targetExpectedValue<0),
  opposingCompositions:interpretation.streams.filter(s=>s.market!=="total"&&s.pressures.at(-1)?.moneyBalance!==null&&Math.sign(s.pressures.at(-1)?.moneyBalance??0)===-direction).map(s=>({book:s.book,market:s.market,role:s.role,pressure:s.pressures.at(-1),meaning:"cumulative composition; wagering-price and new-money volume unknown"})),
  opposingPaths:interpretation.streams.filter(s=>s.market!=="total"&&(s.net?.direction===-direction||s.latest?.direction===-direction)).map(s=>({book:s.book,market:s.market,role:s.role,net:s.net,latest:s.latest,pathResolution:s.pathResolution,unknowns:s.unknowns}))};
 const implied=(price:number)=>price>0?100/(price+100):-price/(-price+100),g=result.gradingNumerics;
 return {...result,gradingNumerics:{probabilityErrorEstimate:g.probabilityErrorEstimate,valueErrorEstimate:g.numericalValueErrorEstimate,valueSignResolvedPositive:g.valueSignResolvedPositive,
  fairPremium:g.fairPremium,fairPremiumErrorEstimate:g.fairPremiumErrorEstimate,fairPremiumResolvedPositive:g.fairPremiumResolvedPositive},
  marketFairProbability:implied(result.price)/(implied(target.firstPrice)+implied(target.secondPrice)),
  positiveProfessionalValue:sourceEconomics.some(x=>x.reference.targetExpectedValue!==null&&x.reference.targetExpectedValue>0),
  observedProfessionalBookPriceConfirmation:bookPriceActions.length>0,bookPriceActions,counterevidence,
  evidenceDisposition:"Original factual market inference retained. Conditional native Margin probabilities, actual offered prices, parameter/location risk and current contract resistance determine this decision."};
}
export type CbbConditionalSpreadDecision=ReturnType<typeof normalizeSpread>;
export function assessCbbConditionalConfidenceRisk(risk:NonNullable<CbbConditionalSpreadDecision["recommendationRisk"]>,p:number,loss:number){
 const nominalNetWinProbability=p-loss;
 const axis=(coordinate:"margin"|"total",sign:1|-1)=>risk.scenarios.find(s=>coordinate==="margin"?
  Math.sign(s.marginShift)===sign&&s.totalShift===0:Math.sign(s.totalShift)===sign&&s.marginShift===0);
 const net=(s:ReturnType<typeof axis>)=>s?s.winProbability-s.loseProbability:nominalNetWinProbability;
 const marginSensitivity=(net(axis("margin",1))-net(axis("margin",-1)))/2,totalSensitivity=(net(axis("total",1))-net(axis("total",-1)))/2;
 const parameterSensitivityScale=risk.parameterNetSensitivity.standardError;
 const workingSensitivityScale=Math.abs(marginSensitivity)+Math.abs(totalSensitivity)+parameterSensitivityScale;
 const expectedDownside=stableDownside(nominalNetWinProbability,workingSensitivityScale),assessedNetWinProbability=nominalNetWinProbability-expectedDownside,N=risk.context.calibrationGames;
 const stressedNetWinProbability=(N*assessedNetWinProbability-(p+loss))/(N+1),numericalErrorEstimate=4*risk.numericalErrorEstimate;
 return {nominalNetWinProbability,marginSensitivity,totalSensitivity,workingSensitivityScale,parameterSensitivityScale,expectedDownside,assessedNetWinProbability,
  stressedNetWinProbability,numericalErrorEstimate,supported:risk.priceCanSupportRecommendation&&stressedNetWinProbability>numericalErrorEstimate,
  basis:"native_family_location_scenarios_plus_Laplace_delta_shape_parameter_working_sensitivity" as const};
}
export type CbbConditionalOutcomeDecision=Omit<Original,"release"|"marketDecisions"|"numericalTrace">&{
 release:typeof CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE;
 marketDecisions:(Original["marketDecisions"][number]|CbbConditionalSpreadDecision)[];
 numericalTrace:Original["numericalTrace"]&{conditionalMargin:{familyRelease:string;fitHeadSha256:string;objectSha256:string;
  baseArtifactObjectSha256:string;baseLatentRole:"unchanged_Gaussian_base_kernel_not_complete_calibrated_law";availableBy:string;head:CbbConditionalMarginHead}};
};
/** Same original inference and target contract; no provider call or writer. */
export function applyCbbConditionalMarginOutcome(args:{original:Original;input:CbbContextualFeatureInput;calibrationGames:number;executionCandidates?:readonly (CbbQuote&{orientationVerified?:boolean})[]}) : CbbConditionalOutcomeDecision {
 const {original,input}=args;
 if(original.artifact.objectSha256!==baseManifest.modelObjectSha256||original.release!=="cbb_outcome_decision_2026_11_18_r16_grouped_native_outcome"||
  input.independent.gameId!==original.gameId||input.asOf!==original.asOf||original.mode==="future"&&
  (Date.parse(input.asOf)<Date.parse(frozen.availableBy)||frozen.trainingIds.includes(original.gameId)))throw Error("CBB R9 requires its original R8 inference and available frozen head with own-game exclusion");
 const kernel=createCbbContextualScoreLaw(original.numericalTrace.finalLatentDistribution),law=createCbbConditionalMarginLaw(kernel,CBB_CONDITIONAL_OUTCOME_HEAD),s=law.summary();
 const riskContext={calibrationGames:args.calibrationGames,
  marginLocationSd:Math.sqrt(original.workingForecast.margin.varianceComponents.sourceLocation+original.workingForecast.margin.varianceComponents.functionPosterior)*Math.exp(original.calibration.parameters.logMarginScale),
  totalLocationSd:Math.sqrt(original.workingForecast.total.varianceComponents.trendPosterior+original.workingForecast.total.varianceComponents.functionPosterior)*Math.exp(original.calibration.parameters.logTotalScale)};
 const originalSpread=original.marketDecisions.find(r=>r.market==="spread");
 const target=originalSpread?.target;
 const spread=target&&!cbbContextualExecutionProof(target,input,original.interpretation).problem?
  normalizeSpread(evaluateCbbConditionalMarginSpread({input,interpretation:original.interpretation,originalTarget:target,
   executionCandidates:args.executionCandidates,originalKernel:kernel,head:CBB_CONDITIONAL_OUTCOME_HEAD,riskContext}),input,original.interpretation):null;
 return {...original,release:CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE,
  finalScore:{home:s.homeMean,away:s.awayMean,margin:s.marginMean,total:s.totalMean,homeWinProbability:s.homeWinProbability},
  finalUncertainty:{marginSd:s.marginSd,totalSd:s.totalSd,marginTotalCorrelation:s.marginTotalCorrelation},
  marketDecisions:original.marketDecisions.map(row=>row.market==="spread"&&spread?spread:row),
  numericalTrace:{...original.numericalTrace,law:s,conditionalMargin:{familyRelease:law.familyRelease,fitHeadSha256:law.fitHeadSha256,
   objectSha256:CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,baseArtifactObjectSha256:original.artifact.objectSha256,
   baseLatentRole:"unchanged_Gaussian_base_kernel_not_complete_calibrated_law",availableBy:frozen.availableBy,head:CBB_CONDITIONAL_OUTCOME_HEAD}},
  interpretationMeaning:"Original R8 factual/market inference with calibrated winning-margin shape conditional on Total and winner. Moneyline and Total decisions copy R8 exactly. Spread prices, native parameter/location uncertainty and resistance are recomputed for its new selected side."};
}

/** New R9 lock validation only: reopen its declared complete score family,
 * never fit/infer/regrade or replace a stored value. Legacy locks bypass this. */
export function assertCbbConditionalStoredLaw(decision:CbbConditionalOutcomeDecision){
 const c=decision.numericalTrace.conditionalMargin;
 if(c.familyRelease!==CBB_CONDITIONAL_MARGIN_LAW_RELEASE||c.fitHeadSha256!==CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256||
  c.objectSha256!==CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256||cbbConditionalReceiptSha256(c.head)!==cbbConditionalReceiptSha256(CBB_CONDITIONAL_OUTCOME_HEAD))throw Error("CBB R9 complete native family differs from frozen method");
 const base=createCbbContextualScoreLaw(decision.numericalTrace.finalLatentDistribution),law=createCbbConditionalMarginLaw(base,CBB_CONDITIONAL_OUTCOME_HEAD),s=law.summary();
 const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10;
 const stored=decision.numericalTrace.law;
 for(const key of ["homeMean","awayMean","marginMean","totalMean","homeWinProbability","marginSd","totalSd","marginTotalCorrelation"] as const)
  if(!near(stored[key],s[key]))throw Error("CBB R9 stored complete native moments differ");
 for(const row of decision.marketDecisions){if(row.selection===null)continue;
  const p=law.probabilitiesFast(row.market,row.target.line),actual=row.probabilityNumerics;
  if(!actual||!["first","second","push"].every(k=>near(p[k as "first"],actual[k as "first"])))throw Error("CBB R9 stored contract differs from complete native family");
 }
}
