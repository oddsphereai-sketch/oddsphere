/** R10 adds a native Total calibration after the exact R9 winning-margin law.
 * This module is pure. Old locks stay with their original complete family. */
import {createHash} from 'node:crypto';
import {CBB_CONDITIONAL_OUTCOME_HEAD,cbbConditionalReceiptSha256,type CbbConditionalOutcomeDecision} from './conditionalMarginOutcome';
import {createCbbConditionalTotalLaw,CBB_CONDITIONAL_TOTAL_LAW_RELEASE,CBB_CONDITIONAL_TOTAL_OBJECT_SHA256,CBB_CONDITIONAL_TOTAL_AVAILABLE_BY,CBB_CONDITIONAL_TOTAL_HEAD} from './conditionalTotalLaw';
import {evaluateCbbConditionalTotal} from './conditionalTotalDecision';
import {cbbContextualExecutionProof} from './contextualInterpretedDecision';
import {cbbPathBookFamily} from './marketBehaviorPath';
import {cbbAvailabilityUpperBoundMs} from './marketReceiptTime';
import {stableDownside} from './workingNormalDownside';
import type {CbbContextualFeatureInput} from './contextualForecastFeatures';
import type {CbbQuote} from './types';
export const CBB_TOTAL_OUTCOME_MODEL_RELEASE='cbb_contextual_outcome_2026_12_03_r10_conditional_total' as const;
export const CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE='cbb_contextual_covariance_2026_12_03_r10_conditional_total' as const;
export const CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE='cbb_contextual_outcome_evidence_2026_12_03_r10_conditional_total' as const;
export const CBB_TOTAL_OUTCOME_DECISION_RELEASE='cbb_outcome_decision_2026_12_03_r18_conditional_total' as const;
export const CBB_TOTAL_OUTCOME_GRADE_RELEASE='cbb_contextual_outcome_grade_2026_12_03_r17_conditional_total' as const;
export const CBB_TOTAL_OUTCOME_OBJECT_SHA256=createHash('sha256').update(JSON.stringify({base:'75a40f3022e658641154716b6931093ae48d4a40ff921052973269cc6196bc34',margin:CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256,total:CBB_CONDITIONAL_TOTAL_OBJECT_SHA256})).digest('hex');
export const CBB_TOTAL_OUTCOME_RELEASE_MANIFEST=Object.freeze({modelRelease:CBB_TOTAL_OUTCOME_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,decisionRelease:CBB_TOTAL_OUTCOME_DECISION_RELEASE,gradeRelease:CBB_TOTAL_OUTCOME_GRADE_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,objectSha256:CBB_TOTAL_OUTCOME_OBJECT_SHA256,upstreamHeadSha256:CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256,totalHeadObjectSha256:CBB_CONDITIONAL_TOTAL_OBJECT_SHA256,scientificHeadSha256:CBB_CONDITIONAL_TOTAL_HEAD.hash,familyRelease:CBB_CONDITIONAL_TOTAL_LAW_RELEASE,availableBy:CBB_CONDITIONAL_TOTAL_AVAILABLE_BY});
type Original=CbbConditionalOutcomeDecision;
function normalizeTotal(result:ReturnType<typeof evaluateCbbConditionalTotal>,input:CbbContextualFeatureInput,interpretation:Original["interpretation"]){
 const {selection,target,sourceEconomics}=result,direction=selection==="first"?1:-1,at=Date.parse(input.asOf);
 const family=cbbPathBookFamily;
 const bookPriceActions=interpretation.streams.filter(s=>s.role==="professional"&&family(s.book)!==family(target.sportsbook)&&s.market==="total")
  .flatMap(s=>s.pressureResponses.filter(r=>r.activeCurrent&&r.hadActualMove&&r.continuity!=="conflict"&&r.net?.direction===direction&&r.latest?.direction===direction&&r.pressure.moneyBalance!==null&&r.pressure.moneyBalance!==0&&r.response&&
   cbbAvailabilityUpperBoundMs(r.response.availableBy)<=at&&cbbAvailabilityUpperBoundMs(r.pressure.availableBy)<=at&&at-Date.parse(r.response.nativeAt)<=3_600_000)
   .map(r=>({book:s.book,market:s.market,continuity:r.continuity,relation:r.relation,pressure:r.pressure,response:r.response})));
 const counterevidence={professionalNegativeReference:sourceEconomics.filter(x=>x.reference.targetExpectedValue!==null&&x.reference.targetExpectedValue<0),
  opposingCompositions:interpretation.streams.filter(s=>s.market==="total"&&s.pressures.at(-1)?.moneyBalance!==null&&Math.sign(s.pressures.at(-1)?.moneyBalance??0)===-direction).map(s=>({book:s.book,market:s.market,role:s.role,pressure:s.pressures.at(-1),meaning:"cumulative composition; wagering-price and new-money volume unknown"})),
  opposingPaths:interpretation.streams.filter(s=>s.market==="total"&&(s.net?.direction===-direction||s.latest?.direction===-direction)).map(s=>({book:s.book,market:s.market,role:s.role,net:s.net,latest:s.latest,pathResolution:s.pathResolution,unknowns:s.unknowns}))};
 const implied=(price:number)=>price>0?100/(price+100):-price/(-price+100),g=result.gradingNumerics;
 return {...result,gradingNumerics:{probabilityErrorEstimate:g.probabilityErrorEstimate,valueErrorEstimate:g.numericalValueErrorEstimate,valueSignResolvedPositive:g.valueSignResolvedPositive,
  fairPremium:g.fairPremium,fairPremiumErrorEstimate:g.fairPremiumErrorEstimate,fairPremiumResolvedPositive:g.fairPremiumResolvedPositive},
  marketFairProbability:implied(result.price)/(implied(target.firstPrice)+implied(target.secondPrice)),
  positiveProfessionalValue:sourceEconomics.some(x=>x.reference.targetExpectedValue!==null&&x.reference.targetExpectedValue>0),
  observedProfessionalBookPriceConfirmation:bookPriceActions.length>0,bookPriceActions,counterevidence,
  evidenceDisposition:"Original factual market inference retained. Conditional native Total probabilities, actual offered prices, parameter/location risk and current contract resistance determine this decision."};
}
export type CbbConditionalTotalDecision=ReturnType<typeof normalizeTotal>;
export function assessCbbConditionalTotalConfidenceRisk(risk:NonNullable<CbbConditionalTotalDecision["recommendationRisk"]>,p:number,loss:number){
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

export type CbbConditionalTotalOutcomeDecision=Omit<Original,'release'|'marketDecisions'|'numericalTrace'>&{
 release:typeof CBB_TOTAL_OUTCOME_DECISION_RELEASE;
 marketDecisions:(Original['marketDecisions'][number]|CbbConditionalTotalDecision)[];
 numericalTrace:Original['numericalTrace']&{conditionalTotal:typeof CBB_TOTAL_OUTCOME_RELEASE_MANIFEST};
};
export function applyCbbConditionalTotalOutcome(args:{original:Original;input:CbbContextualFeatureInput;calibrationGames:number;executionCandidates?:readonly (CbbQuote&{orientationVerified?:boolean})[]}):CbbConditionalTotalOutcomeDecision{
 const{original,input}=args;
 if(original.release!=='cbb_outcome_decision_2026_11_30_r17_conditional_margin'||original.gameId!==input.independent.gameId||original.asOf!==input.asOf||original.numericalTrace.conditionalMargin.fitHeadSha256!==CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256||original.mode==='future'&&(Date.parse(input.asOf)<Date.parse(CBB_CONDITIONAL_TOTAL_AVAILABLE_BY)||CBB_CONDITIONAL_TOTAL_HEAD.trainingIds.includes(original.gameId)||CBB_CONDITIONAL_TOTAL_HEAD.calibrationIds.includes(original.gameId)))throw Error('CBB R10 requires original R9 inference, disjoint available frozen head and identical source identity');
 const latent=original.numericalTrace.finalLatentDistribution,law=createCbbConditionalTotalLaw(latent,{marginHead:original.numericalTrace.conditionalMargin.head}),s=law.summary();
 const riskContext={calibrationGames:args.calibrationGames,marginLocationSd:Math.sqrt(original.workingForecast.margin.varianceComponents.sourceLocation+original.workingForecast.margin.varianceComponents.functionPosterior)*Math.exp(original.calibration.parameters.logMarginScale),totalLocationSd:Math.sqrt(original.workingForecast.total.varianceComponents.trendPosterior+original.workingForecast.total.varianceComponents.functionPosterior)*Math.exp(original.calibration.parameters.logTotalScale)};
 const target=original.marketDecisions.find(r=>r.market==='total')?.target;
 const total=target&&!cbbContextualExecutionProof(target,input,original.interpretation).problem?normalizeTotal(evaluateCbbConditionalTotal({input,interpretation:original.interpretation,originalTarget:target,executionCandidates:[...(args.executionCandidates??[]),...(original.numericalTrace.executionSelection?.originalTargets??[])],originalKernel:{latent},upstreamMarginHead:original.numericalTrace.conditionalMargin.head,riskContext}),input,original.interpretation):null;
 return{...original,release:CBB_TOTAL_OUTCOME_DECISION_RELEASE,finalScore:{...original.finalScore,home:s.homeMean,away:s.awayMean,total:s.totalMean},finalUncertainty:{marginSd:s.marginSd,totalSd:s.totalSd,marginTotalCorrelation:s.marginTotalCorrelation},marketDecisions:original.marketDecisions.map(row=>row.market==='total'&&total?total:row),numericalTrace:{...original.numericalTrace,law:s,conditionalTotal:CBB_TOTAL_OUTCOME_RELEASE_MANIFEST},interpretationMeaning:'Original R9 moneyline, Spread and factual inference retained exactly. Conditional native Total rank calibration, coefficient and calibration covariance, actual offered prices, full parameter/location risk and current market resistance determine Total.'};
}
/** Reopen only the explicitly stored R10 family; no prediction/grade rerun. */
export function assertCbbConditionalTotalStoredLaw(decision:CbbConditionalTotalOutcomeDecision){
 if(cbbConditionalReceiptSha256(decision.numericalTrace.conditionalTotal)!==cbbConditionalReceiptSha256(CBB_TOTAL_OUTCOME_RELEASE_MANIFEST))throw Error('CBB R10 complete native family receipt differs');
 const law=createCbbConditionalTotalLaw(decision.numericalTrace.finalLatentDistribution,{marginHead:decision.numericalTrace.conditionalMargin.head}),s=law.summary(),near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10;
 for(const key of ['homeMean','awayMean','marginMean','totalMean','homeWinProbability','marginSd','totalSd','marginTotalCorrelation']as const)if(!near(s[key],decision.numericalTrace.law[key]))throw Error('CBB R10 stored native moments differ');
 for(const row of decision.marketDecisions){if(row.selection===null)continue;const p=law.probabilitiesFast(row.market,row.target.line),stored=row.probabilityNumerics;if(!stored||!(['first','second','push']as const).every(k=>near(p[k],stored[k])))throw Error('CBB R10 stored contract differs from complete native family');}
}
