import {CBB_MEASURED_ENTRANT_ADMISSION_RELEASE} from '../../cbb/measuredEntrantAdmission';
import {qualifyCbbReviewedSourceInput,cbbReviewedSourceQuoteConflict,CBB_REVIEWED_SOURCE_OWNERSHIP_RELEASE} from '../../cbb/reviewedSourceOwnership';
import {withCbbNativeAdmissionReuse,CBB_NATIVE_WORK_REUSE_RELEASE} from '../../cbb/contextualSourceReferenceResearch';
import {CBB_CURRENT_QUOTE_ORIENTATION_RELEASE} from '../../cbb/currentQuoteOrientation';
import {withCbbScoreLawGridReuse} from '../../cbb/contextualScoreLawResearch';
import {createHash} from 'node:crypto';
import {CBB_PROVIDER_IDENTITY_RELEASE} from '../../cbb/providerInstitutionIdentity';
import {CBB_SHARP_SPLIT_MAPPING_RELEASE} from '../../cbb/exactSplitIdentity';
import {isKnownCbbR9ObjectSha256,isKnownCbbR9NumericReceipt} from '../../cbb/conditionalMarginNumericReceipt';
import {CBB_TOTAL_OUTCOME_MODEL_RELEASE,CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,CBB_TOTAL_OUTCOME_DECISION_RELEASE,CBB_TOTAL_OUTCOME_GRADE_RELEASE,CBB_TOTAL_OUTCOME_OBJECT_SHA256,CBB_TOTAL_OUTCOME_RELEASE_MANIFEST,applyCbbConditionalTotalOutcome} from '../../cbb/conditionalTotalOutcome';
import {CBB_CONDITIONAL_TOTAL_AVAILABLE_BY} from '../../cbb/conditionalTotalLaw';
/** One pinned contextual law for the existing leased CBB writer. A private
 * training artifact is promoted by this exact release manifest; no refresh,
 * fallback model, provider collection or persistence is introduced here. */
import legacyReleaseManifest from "../../cbb/artifacts/contextual-outcome-r1-manifest.json";
import previousReleaseManifest from "../../cbb/artifacts/contextual-outcome-r7-manifest.json";
import releaseManifest from "../../cbb/artifacts/contextual-outcome-r8-manifest.json";
import {CBB_GROUPED_OUTCOME_RELEASE,validateCbbGroupedOutcomeArtifact,type CbbGroupedOutcomeArtifact} from "../../cbb/groupedOutcomeForecast";
import {CBB_OUTCOME_DECISION_RELEASE,forecastCbbOutcomeDecision} from "../../cbb/contextualOutcomeDecision";
import {buildCbbContextualOutcomeBoard,CBB_CONTEXTUAL_OUTCOME_OWNED_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_OWNED_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_EXECUTION_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PRICE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_RESISTANCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PREVIOUS_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_EXECUTION_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_PRICE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_RESISTANCE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_PREVIOUS_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_DECISION_RELEASE,type CbbOutcomeDecision} from "../../cbb/contextualOutcomeBoard";
import {freezeCbbContextualForecastArtifact,cbbContextualForecastObjectSha256,assertCbbContextualForecastCalibrationBinding} from "../../cbb/contextualForecastCalibrationBinding";
import {CBB_PRIVATE_OUTCOME_ARTIFACT_RELEASE,createCbbPrivateOutcomeArtifactLoader,type decodeCbbPrivateOutcomeArtifact,type CbbPrivateOutcomeManifest} from "./cbbOutcomeArtifactEnvelope";
import {createCbbOutcomeArtifactDownload} from "./cbbOutcomeArtifactStorage";
import {encodeCbbContextualEvidence,decodeCbbContextualEvidence,type CbbContextualEvidenceIdentity} from "./cbbContextualEvidenceCodec";
import type {CbbContextualAssembledInput,assembleCbbContextualReaderInput} from "./cbbContextualReaderInput";
import type {CbbForecast,CbbQuote} from "../../cbb/types";
import {CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE,CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE,CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE,
 CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE,CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE,CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,CBB_CONDITIONAL_OUTCOME_AVAILABLE_BY,
 CBB_CONDITIONAL_OUTCOME_HEAD,CBB_CONDITIONAL_OUTCOME_RELEASE_MANIFEST,applyCbbConditionalMarginOutcome} from "../../cbb/conditionalMarginOutcome";
import {CBB_STORED_RECEIPT_VALIDATION_RELEASE} from "../../cbb/storedConfidenceRiskReceipt";

export const CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE="cbb_contextual_outcome_2026_11_18_r8_grouped_native_residual" as const;
export const CBB_CONTEXTUAL_OUTCOME_R8_CALIBRATION_RELEASE="cbb_contextual_covariance_2026_11_18_r8_disjoint_grouped_native" as const;
export const CBB_CONTEXTUAL_OUTCOME_R8_EVIDENCE_RELEASE="cbb_contextual_outcome_evidence_2026_11_18_r8_grouped_native_residual" as const;
export const CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE='cbb_contextual_outcome_2026_12_04_r11_verified_sources_runtime' as const;
export const CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE='cbb_contextual_outcome_2026_12_08_r12_exact_integral_reuse' as const;
export const CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE='cbb_contextual_outcome_2026_12_08_r13_native_quote_coherence' as const;
export const CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE='cbb_contextual_outcome_2026_12_08_r14_exact_native_work_reuse' as const;
export const CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE='cbb_contextual_outcome_2026_12_15_r15_reviewed_source_ownership' as const;
export const CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE='cbb_contextual_outcome_2026_12_16_r16_measured_d1_entrant' as const;
// Literal R11 receipt remains immutable when future source releases advance.
export const CBB_CONTEXTUAL_R11_SOURCE_MANIFEST=Object.freeze({base:CBB_TOTAL_OUTCOME_OBJECT_SHA256,providerIdentity:'cbb_provider_identity_2026_12_04_r10_verified_grambling',splitMapping:'cbb_sharp_split_mapping_2026_12_04_r9_verified_grambling',runtime:'bounded_exact_native_grid_reuse_r1'});
export const CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R11_SOURCE_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_R12_RUNTIME_MANIFEST=Object.freeze({base:CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256,runtime:'bounded_exact_normalizer_and_threshold_reuse_r1'});
export const CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R12_RUNTIME_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_R13_SOURCE_MANIFEST=Object.freeze({base:CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256,quoteOrientation:'cbb_current_quote_orientation_2026_12_08_r1_native_contract_coherence'});
export const CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R13_SOURCE_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_R14_WORK_MANIFEST=Object.freeze({base:CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256,workReuse:CBB_NATIVE_WORK_REUSE_RELEASE});
export const CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R14_WORK_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_R15_SOURCE_MANIFEST=Object.freeze({base:CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256,ownership:CBB_REVIEWED_SOURCE_OWNERSHIP_RELEASE});
export const CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R15_SOURCE_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_R16_ADMISSION_MANIFEST=Object.freeze({base:CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256,admission:CBB_MEASURED_ENTRANT_ADMISSION_RELEASE});
export const CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256=createHash('sha256').update(JSON.stringify(CBB_CONTEXTUAL_R16_ADMISSION_MANIFEST)).digest('hex');
export const CBB_CONTEXTUAL_OUTCOME_CALIBRATION_RELEASE=CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE;
export const CBB_CONTEXTUAL_OUTCOME_EVIDENCE_RELEASE=CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE;
/** Genuine economic Total and retained Margin component-bound artifact, pinned exactly. */
export const CBB_CONTEXTUAL_OUTCOME_MANIFEST=Object.freeze(releaseManifest as CbbPrivateOutcomeManifest);
function activeManifest():CbbPrivateOutcomeManifest|null{return CBB_CONTEXTUAL_OUTCOME_MANIFEST;}
export function cbbContextualOutcomeReadinessMetadata(){
 const manifest=activeManifest();
 return manifest?{status:"pinned" as const,storedReceiptValidation:CBB_STORED_RECEIPT_VALIDATION_RELEASE,model:CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE,calibration:CBB_CONTEXTUAL_OUTCOME_CALIBRATION_RELEASE,
  engine:manifest.engineRelease,objectSha256:CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256,baseObjectSha256:manifest.modelObjectSha256,conditionalFamily:CBB_TOTAL_OUTCOME_RELEASE_MANIFEST,availableBy:CBB_CONDITIONAL_TOTAL_AVAILABLE_BY}:
 {status:"pending" as const,storedReceiptValidation:CBB_STORED_RECEIPT_VALIDATION_RELEASE,model:CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE,calibration:CBB_CONTEXTUAL_OUTCOME_CALIBRATION_RELEASE,
  engine:CBB_GROUPED_OUTCOME_RELEASE,objectSha256:null,availableBy:null};
}
export const CBB_CONTEXTUAL_OUTCOME_LEGACY_MODEL_RELEASE="cbb_contextual_outcome_2026_11_05_r1" as const;
/** One immutable authority for current and historical contextual identities.
 * Legacy entries decode stored decisions only; they never load or run a model. */
type ContextualRelease={
 readonly modelRelease:typeof CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE|typeof CBB_TOTAL_OUTCOME_MODEL_RELEASE|typeof CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE|"cbb_contextual_outcome_2026_11_06_r7_economic_total_retained_margin"|typeof CBB_CONTEXTUAL_OUTCOME_LEGACY_MODEL_RELEASE;
 readonly calibrationRelease:typeof CBB_CONTEXTUAL_OUTCOME_CALIBRATION_RELEASE|typeof CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R8_CALIBRATION_RELEASE|"cbb_contextual_covariance_2026_11_06_r7_economic_total_retained_margin"|"cbb_contextual_covariance_2026_11_05_r1";
 readonly evidenceRelease:typeof CBB_CONTEXTUAL_OUTCOME_EVIDENCE_RELEASE|typeof CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE|typeof CBB_CONTEXTUAL_OUTCOME_R8_EVIDENCE_RELEASE|"cbb_contextual_outcome_evidence_2026_11_06_r7_economic_total_retained_margin"|"cbb_contextual_outcome_evidence_2026_11_05_r1";
 readonly modelUsed:"cbb_contextual_outcome_r1"|"cbb_contextual_outcome_r7"|"cbb_contextual_outcome_r8"|"cbb_contextual_outcome_r9"|"cbb_contextual_outcome_r10"|"cbb_contextual_outcome_r11"|"cbb_contextual_outcome_r12"|"cbb_contextual_outcome_r13"|"cbb_contextual_outcome_r14"|"cbb_contextual_outcome_r15"|"cbb_contextual_outcome_r16";readonly manifest:CbbPrivateOutcomeManifest;
};
const candidateManifest=activeManifest();
const contextualReleases:readonly ContextualRelease[]=Object.freeze([
 Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_LEGACY_MODEL_RELEASE,
  calibrationRelease:"cbb_contextual_covariance_2026_11_05_r1" as const,
  evidenceRelease:"cbb_contextual_outcome_evidence_2026_11_05_r1" as const,
  modelUsed:"cbb_contextual_outcome_r1" as const,manifest:Object.freeze(legacyReleaseManifest as CbbPrivateOutcomeManifest)}),
 Object.freeze({modelRelease:"cbb_contextual_outcome_2026_11_06_r7_economic_total_retained_margin" as const,
  calibrationRelease:"cbb_contextual_covariance_2026_11_06_r7_economic_total_retained_margin" as const,
  evidenceRelease:"cbb_contextual_outcome_evidence_2026_11_06_r7_economic_total_retained_margin" as const,
  modelUsed:"cbb_contextual_outcome_r7" as const,manifest:Object.freeze(previousReleaseManifest as CbbPrivateOutcomeManifest)}),
 Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE,
  calibrationRelease:CBB_CONTEXTUAL_OUTCOME_R8_CALIBRATION_RELEASE,evidenceRelease:CBB_CONTEXTUAL_OUTCOME_R8_EVIDENCE_RELEASE,
  modelUsed:"cbb_contextual_outcome_r8" as const,manifest:Object.freeze(releaseManifest as CbbPrivateOutcomeManifest)}),
 ...(candidateManifest?[Object.freeze({modelRelease:CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE,calibrationRelease:CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r9" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_TOTAL_OUTCOME_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r10" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r11" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r12" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r13" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r14" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r15" as const,manifest:candidateManifest}),Object.freeze({modelRelease:CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,evidenceRelease:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,modelUsed:"cbb_contextual_outcome_r16" as const,manifest:candidateManifest})]:[]),
]);
export function resolveCbbContextualOutcomeRelease(modelRelease:string|undefined){
 return contextualReleases.find(release=>release.modelRelease===modelRelease)??null;
}

type Coverage=ReturnType<typeof assembleCbbContextualReaderInput>["coverage"];
type Evaluation={input:CbbContextualAssembledInput;independent:CbbForecast;targets:readonly (CbbQuote&{orientationVerified?:boolean})[];executionCandidates?:readonly (CbbQuote&{orientationVerified?:boolean})[];coverage?:Coverage};
type DecisionTrace=Omit<CbbOutcomeDecision,"interpretation"|"finalScore"|"marketDecisions">;
type StoredTrace={release:ContextualRelease["evidenceRelease"];decision:DecisionTrace;independent:CbbForecast;coverage:Coverage|null};
type Loaded=ReturnType<typeof decodeCbbPrivateOutcomeArtifact>;
function same(a:unknown,b:unknown):boolean{if(a===b)return true;if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;
 const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,j)=>k===kb[j]&&same((a as Record<string,unknown>)[k],(b as Record<string,unknown>)[k]));}

/** Exported for reproducible offline integration tests. The actual writer uses
 * only loadCbbContextualOutcomeRuntime's immutable checked-in manifest. */
export function createCbbContextualOutcomeRuntime(args:{manifest:CbbPrivateOutcomeManifest;loaded:Loaded;mode?:"future"|"retrospective_development";family?:"r8"|"r9"|"r10"|"r11"|"r12"|"r13"|"r14"|"r15"|"r16"}){
 if((args.family==='r11'||args.family==='r12'||args.family==='r13'||(args.family==='r14'||args.family==='r15'||args.family==='r16'))&&(CBB_PROVIDER_IDENTITY_RELEASE!==CBB_CONTEXTUAL_R11_SOURCE_MANIFEST.providerIdentity||CBB_SHARP_SPLIT_MAPPING_RELEASE!==CBB_CONTEXTUAL_R11_SOURCE_MANIFEST.splitMapping))throw Error('CBB R11 source qualification differs from its pinned release');
 if((args.family==='r14'||args.family==='r15'||args.family==='r16')&&CBB_CURRENT_QUOTE_ORIENTATION_RELEASE!==CBB_CONTEXTUAL_R13_SOURCE_MANIFEST.quoteOrientation)throw Error('CBB R14 source qualification differs from its pinned release');
 const manifest=Object.freeze({...args.manifest}),{loaded}=args,mode=args.mode??"future";
 if(!("models" in loaded.model))throw Error("CBB active runtime requires the pinned grouped native outcome artifact");
 const model=freezeCbbContextualForecastArtifact(loaded.model as CbbGroupedOutcomeArtifact),calibration=structuredClone(loaded.calibration);
 validateCbbGroupedOutcomeArtifact(model);
 if(manifest.envelopeRelease!==CBB_PRIVATE_OUTCOME_ARTIFACT_RELEASE||manifest.runtimeModelRelease!==CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE||model.release!==manifest.engineRelease||model.methodSha256!==manifest.methodSha256||
  cbbContextualForecastObjectSha256(model)!==manifest.modelObjectSha256||calibration.calibrationMethodSha256!==manifest.calibrationMethodSha256||
  loaded.modelJSONSha256!==manifest.modelJSONSha256||loaded.calibrationJSONSha256!==manifest.calibrationJSONSha256||loaded.availableBy!==manifest.availableBy)
  throw Error("CBB released contextual model differs from the pinned manifest");
 assertCbbContextualForecastCalibrationBinding({artifact:model,calibration,asOf:manifest.availableBy,mode:"future"});
 const evaluateUncached=({input,independent,targets,executionCandidates,coverage}:Evaluation)=>{
  const originalDecision=forecastCbbOutcomeDecision({artifact:model,input,calibration,targets,executionCandidates,mode,deferSupersededMarkets:(args.family==='r14'||args.family==='r15'||args.family==='r16'),fixtureIdentity:{homeId:independent.homeId,awayId:independent.awayId}});
  const r9=args.family!=="r8";
  const marginDecision=r9?applyCbbConditionalMarginOutcome({original:originalDecision,input,executionCandidates,calibrationGames:model.calibrationGameIds.length}):originalDecision;
  const r16=args.family==='r16',r15=args.family==='r15'||r16,r14=(args.family==='r14'||r15),r13=args.family==='r13'||r14,r12=args.family==='r12'||r13,r11=args.family==='r11'||r12,r10=args.family==='r10'||r11;
  const decision=r10?applyCbbConditionalTotalOutcome({original:marginDecision as ReturnType<typeof applyCbbConditionalMarginOutcome>,input,executionCandidates,calibrationGames:model.calibrationGameIds.length}):marginDecision;
  if(r14&&decision.marketDecisions.some(row=>row.reason==="native_replacement_pending"))throw Error("CBB native family did not replace deferred predecessor market");
  const modelRelease=r16?CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE:r15?CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE:r14?CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE:r13?CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE:r12?CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE:r11?CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE:r10?CBB_TOTAL_OUTCOME_MODEL_RELEASE:r9?CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE:CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE;
  const calibrationRelease=r10?CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE:r9?CBB_CONDITIONAL_OUTCOME_CALIBRATION_RELEASE:CBB_CONTEXTUAL_OUTCOME_R8_CALIBRATION_RELEASE;
  const evidenceRelease=r10?CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE:r9?CBB_CONDITIONAL_OUTCOME_EVIDENCE_RELEASE:CBB_CONTEXTUAL_OUTCOME_R8_EVIDENCE_RELEASE;
  const board=buildCbbContextualOutcomeBoard({decision,independent}),{contextualOutcomeDecision:stored,...marketContext}=board.marketContext;
  const {interpretation,finalScore,marketDecisions,...trace}=stored;
  const identity:CbbContextualEvidenceIdentity={gameId:board.gameId,asOf:board.asOf,modelRelease,
   gradeRelease:board.gradeRelease,independentRelease:independent.release,artifactObjectSha256:r16?CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256:r15?CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256:r14?CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256:r13?CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256:r12?CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256:r11?CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256:r10?CBB_TOTAL_OUTCOME_OBJECT_SHA256:r9?CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256:manifest.modelObjectSha256};
  const contextualOutcomeEvidence=encodeCbbContextualEvidence({identity,input,interpretation,finalScore,marketDecisions,
   trace:{release:evidenceRelease,decision:trace,independent,coverage:coverage??null} satisfies StoredTrace});
  return {...board,authority:"released_contextual_outcome" as const,modelRelease,
   calibrationRelease,
   marketContext:{...marketContext,contextualOutcomeEvidence,contextualOutcomeSummary:{release:evidenceRelease,
    interpretationRelease:interpretation.release,decisionRelease:decision.release,artifact:decision.artifact,fixtureIdentity:decision.fixtureIdentity,
    independentInputSha256:decision.independentInputSha256,calibrationRelease,
    calibrationMethodSha256:manifest.calibrationMethodSha256,workingForecast:decision.workingForecast,gradePolicy:decision.gradePolicy,
    evidenceBytes:{raw:contextualOutcomeEvidence.uncompressedBytes,gzip:contextualOutcomeEvidence.compressedBytes}}}};
 };
 const evaluateBase=(evaluation:Evaluation)=>args.family==="r11"||args.family==="r12"||args.family==="r13"||(args.family==="r14"||args.family==="r15"||args.family==="r16")?withCbbScoreLawGridReuse(()=>evaluateUncached(evaluation),undefined,{reuseScalarIntegrals:args.family==="r12"||args.family==="r13"||(args.family==="r14"||args.family==="r15"||args.family==="r16")}):evaluateUncached(evaluation);
 const evaluateQualified=(evaluation:Evaluation)=>(args.family==="r14"||args.family==="r15"||args.family==="r16")?withCbbNativeAdmissionReuse(()=>evaluateBase(evaluation)):evaluateBase(evaluation);
 const evaluate=(evaluation:Evaluation)=>{
  if(args.family!=="r15"&&args.family!=="r16")return evaluateQualified(evaluation);
  const {input,independent}=evaluation;
  const keep=(q:CbbQuote)=>!cbbReviewedSourceQuoteConflict(independent.gameId,input.startsAt,q);
  return evaluateQualified({...evaluation,input:qualifyCbbReviewedSourceInput(input),targets:evaluation.targets.filter(keep),executionCandidates:evaluation.executionCandidates?.filter(keep)});
 };
 return {release:args.family==="r16"?CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE:args.family==="r15"?CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE:args.family==="r14"?CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE:args.family==="r13"?CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE:args.family==="r12"?CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE:args.family==="r11"?CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE:args.family==="r10"?CBB_TOTAL_OUTCOME_MODEL_RELEASE:args.family==="r8"?CBB_CONTEXTUAL_OUTCOME_R8_MODEL_RELEASE:CBB_CONDITIONAL_OUTCOME_MODEL_RELEASE,availableBy:args.family==="r10"||args.family==="r11"||args.family==="r12"||args.family==="r13"||(args.family==="r14"||args.family==="r15"||args.family==="r16")?CBB_CONDITIONAL_TOTAL_AVAILABLE_BY:args.family==="r8"?manifest.availableBy:CBB_CONDITIONAL_OUTCOME_AVAILABLE_BY,artifactObjectSha256:args.family==="r16"?CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256:args.family==="r15"?CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256:args.family==="r14"?CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256:args.family==="r13"?CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256:args.family==="r12"?CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256:args.family==="r11"?CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256:args.family==="r10"?CBB_TOTAL_OUTCOME_OBJECT_SHA256:args.family==="r8"?manifest.modelObjectSha256:CBB_CONDITIONAL_OUTCOME_OBJECT_SHA256,evaluate};
}
/** Stored family boards retain their own immutable released identities. */
type ActiveOutcomeBoard=ReturnType<ReturnType<typeof createCbbContextualOutcomeRuntime>["evaluate"]>;
type StoredOutcomeSummary=Omit<ActiveOutcomeBoard["marketContext"]["contextualOutcomeSummary"],"release"|"calibrationRelease"|"decisionRelease">&{
 release:ContextualRelease["evidenceRelease"];calibrationRelease:ContextualRelease["calibrationRelease"];decisionRelease:CbbOutcomeDecision["release"]};
export type CbbReleasedOutcomeBoard=Omit<ActiveOutcomeBoard,"modelRelease"|"calibrationRelease"|"marketContext">&{
 modelRelease:ContextualRelease["modelRelease"];calibrationRelease:ContextualRelease["calibrationRelease"];
 marketContext:Omit<ActiveOutcomeBoard["marketContext"],"contextualOutcomeSummary">&{contextualOutcomeSummary:StoredOutcomeSummary}};
export type CbbContextualOutcomeRuntime=Omit<ReturnType<typeof createCbbContextualOutcomeRuntime>,"evaluate">&{evaluate:(args:Evaluation)=>CbbReleasedOutcomeBoard};
let defaultRuntime:Promise<CbbContextualOutcomeRuntime>|undefined;
export function loadCbbContextualOutcomeRuntime(){
 const manifest=activeManifest();
 if(!manifest)return Promise.reject(new Error("CBB direct contextual candidate manifest pending"));
 if(!defaultRuntime){
  const download=createCbbOutcomeArtifactDownload({supabaseURL:process.env.NEXT_PUBLIC_SUPABASE_URL??"",serviceRoleKey:process.env.SUPABASE_SERVICE_ROLE_KEY??""});
  const load=createCbbPrivateOutcomeArtifactLoader(manifest,download);
  const pending=load().then(loaded=>createCbbContextualOutcomeRuntime({manifest,loaded,family:"r16"}));
  defaultRuntime=pending;pending.catch(()=>{if(defaultRuntime===pending)defaultRuntime=undefined;});
 }
 return defaultRuntime;
}

type StoredBoard={modelRelease?:string;calibrationRelease?:string;gradeRelease?:string;gameId:number;asOf:string;score:unknown;gameForecast?:unknown;rows:readonly unknown[];
 marketContext:object};
/** Call only after locked DTO precedence. Every contextual receipt is checked
 * against its own immutable manifest; no current model is run on legacy data. */
export function readCbbContextualOutcomeEvidence(board:StoredBoard){
 const release=resolveCbbContextualOutcomeRelease(board.modelRelease);if(!release)return null;
 const manifest=release.manifest;
 if(board.calibrationRelease!==release.calibrationRelease)throw Error("CBB contextual evidence calibration release differs");
 const storedGrade=board.gradeRelease;
 if(!storedGrade||![CBB_TOTAL_OUTCOME_GRADE_RELEASE,CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_OWNED_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_OWNED_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_EXECUTION_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PRICE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_RESISTANCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PREVIOUS_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_GRADE_RELEASE].includes(storedGrade as typeof CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE))throw Error("CBB contextual evidence grade release differs");
 const context=board.marketContext as {originalIndependent?:unknown;contextualOutcomeEvidence?:unknown};
 const original=context.originalIndependent as CbbForecast|undefined;
 if(!original)throw Error("CBB contextual evidence lacks original independent identity");
 const declaredObject=(context as {contextualOutcomeEvidence?:{identity?:{artifactObjectSha256?:unknown}}}).contextualOutcomeEvidence?.identity?.artifactObjectSha256;
 if(release.modelUsed==='cbb_contextual_outcome_r9'&&!isKnownCbbR9ObjectSha256(declaredObject))throw Error('CBB R9 original object identity unknown');
 const identity:CbbContextualEvidenceIdentity={gameId:board.gameId,asOf:board.asOf,modelRelease:release.modelRelease,gradeRelease:storedGrade,
  independentRelease:original.release,artifactObjectSha256:release.modelUsed==="cbb_contextual_outcome_r16"?CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r15"?CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r14"?CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r13"?CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r12"?CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r11"?CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r10"?CBB_TOTAL_OUTCOME_OBJECT_SHA256:release.modelUsed==="cbb_contextual_outcome_r9"?declaredObject as string:manifest.modelObjectSha256};
 const decoded=decodeCbbContextualEvidence(context.contextualOutcomeEvidence,identity).evidence,trace=decoded.trace as StoredTrace;
 if(trace.release!==release.evidenceRelease||!same(trace.independent,original)||!same(decoded.finalScore,board.score))throw Error("CBB contextual stored evidence differs from the public score or original input");
 const decision={...trace.decision,interpretation:decoded.interpretation,finalScore:decoded.finalScore,marketDecisions:decoded.marketDecisions} as CbbOutcomeDecision;
 const allowedDecisions:readonly string[]=release.modelRelease===CBB_CONTEXTUAL_OUTCOME_LEGACY_MODEL_RELEASE?
  [CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_DECISION_RELEASE]:release.modelUsed==="cbb_contextual_outcome_r10"||release.modelUsed==="cbb_contextual_outcome_r11"||release.modelUsed==="cbb_contextual_outcome_r12"||release.modelUsed==="cbb_contextual_outcome_r13"||release.modelUsed==="cbb_contextual_outcome_r14"||release.modelUsed==="cbb_contextual_outcome_r15"||release.modelUsed==="cbb_contextual_outcome_r16"?[CBB_TOTAL_OUTCOME_DECISION_RELEASE]:release.modelUsed==="cbb_contextual_outcome_r9"?[CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE]:release.modelUsed==="cbb_contextual_outcome_r8"?[CBB_OUTCOME_DECISION_RELEASE]:[CBB_CONTEXTUAL_OUTCOME_OWNED_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_EXECUTION_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_PRICE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_RESISTANCE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_DECISION_RELEASE,CBB_CONTEXTUAL_OUTCOME_PREVIOUS_DECISION_RELEASE];
 if(!allowedDecisions.includes(decision.release))throw Error("CBB contextual stored decision does not belong to its model release");
 if(decision.artifact.objectSha256!==manifest.modelObjectSha256||decision.artifact.release!==manifest.engineRelease||
  decision.artifact.methodSha256!==manifest.methodSha256||decision.calibration.forecastArtifactObjectSha256!==manifest.modelObjectSha256||
  decision.calibration.calibrationMethodSha256!==manifest.calibrationMethodSha256)throw Error("CBB contextual stored artifact or calibration differs from the release manifest");
 if(release.modelUsed==="cbb_contextual_outcome_r9"||release.modelUsed==="cbb_contextual_outcome_r10"||release.modelUsed==="cbb_contextual_outcome_r11"||release.modelUsed==="cbb_contextual_outcome_r12"||release.modelUsed==="cbb_contextual_outcome_r13"||release.modelUsed==="cbb_contextual_outcome_r14"||release.modelUsed==="cbb_contextual_outcome_r15"||release.modelUsed==="cbb_contextual_outcome_r16"){
  if(decision.release!==CBB_CONDITIONAL_OUTCOME_DECISION_RELEASE&&decision.release!==CBB_TOTAL_OUTCOME_DECISION_RELEASE)throw Error("CBB conditional decision family mismatch");
  if(decision.release===CBB_TOTAL_OUTCOME_DECISION_RELEASE&&(!same(decision.numericalTrace.conditionalTotal,CBB_TOTAL_OUTCOME_RELEASE_MANIFEST)||decision.mode==="future"&&Date.parse(decision.asOf)<Date.parse(CBB_CONDITIONAL_TOTAL_AVAILABLE_BY)))throw Error("CBB R10 Total family receipt differs");
  const c=decision.numericalTrace.conditionalMargin;
  if(!c||c.familyRelease!==CBB_CONDITIONAL_OUTCOME_RELEASE_MANIFEST.familyRelease||!isKnownCbbR9NumericReceipt(c)||c.baseArtifactObjectSha256!==manifest.modelObjectSha256||
   c.fitHeadSha256!==CBB_CONDITIONAL_OUTCOME_HEAD.fitHeadSha256||c.availableBy!==CBB_CONDITIONAL_OUTCOME_AVAILABLE_BY||
   c.baseLatentRole!=="unchanged_Gaussian_base_kernel_not_complete_calibrated_law"||decision.mode==="future"&&Date.parse(decision.asOf)<Date.parse(c.availableBy))throw Error("CBB R9 complete native family receipt differs");
 }
 const mapped=buildCbbContextualOutcomeBoard({decision,independent:original,storedReceiptValidation:CBB_STORED_RECEIPT_VALIDATION_RELEASE});
 if(board.gradeRelease!==mapped.gradeRelease||!same(board.rows,mapped.rows)||!same(board.gameForecast,mapped.gameForecast))throw Error("CBB contextual stored market or game outcome differs from its exact decision");
 return {input:decoded.input as CbbContextualAssembledInput,decision,independent:trace.independent,coverage:trace.coverage};
}
