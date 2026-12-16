import {CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE as R15_MODEL,CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256 as R15_OBJECT,CBB_CONTEXTUAL_OUTCOME_MODEL_RELEASE as R16_MODEL,CBB_CONTEXTUAL_OUTCOME_OBJECT_SHA256 as R16_OBJECT} from '../lib/services/cbb/cbbContextualOutcomeRuntime';
import {withCbbNativeAdmissionReuse} from '../lib/cbb/contextualSourceReferenceResearch';
import {CBB_CONTEXTUAL_OUTCOME_R11_MODEL_RELEASE as R11_MODEL,CBB_CONTEXTUAL_OUTCOME_R11_OBJECT_SHA256 as R11_OBJECT,CBB_CONTEXTUAL_OUTCOME_R12_MODEL_RELEASE as R12_MODEL,CBB_CONTEXTUAL_OUTCOME_R12_OBJECT_SHA256 as R12_OBJECT,CBB_CONTEXTUAL_OUTCOME_R13_MODEL_RELEASE as R13_MODEL,CBB_CONTEXTUAL_OUTCOME_R13_OBJECT_SHA256 as R13_OBJECT,CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE as R14_MODEL,CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256 as R14_OBJECT} from '../lib/services/cbb/cbbContextualOutcomeRuntime';
import {applyCbbConditionalTotalOutcome,CBB_TOTAL_OUTCOME_MODEL_RELEASE,CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,CBB_TOTAL_OUTCOME_OBJECT_SHA256,assertCbbConditionalTotalStoredLaw} from '../lib/cbb/conditionalTotalOutcome';
/** Synthetic native-law lifecycle. No fitted-model claim, network or real DB. */
import assert from "node:assert/strict";
import {buildCbbInterpretedDecision} from "../lib/cbb/contextualInterpretedDecision";
import {buildCbbContextualMarketInterpretation} from "../lib/cbb/contextualMarketInterpretation";
import {CBB_OUTCOME_DECISION_RELEASE,cbbOutcomeIndependentInputSha256,type forecastCbbOutcomeDecision} from "../lib/cbb/contextualOutcomeDecision";
import {buildCbbContextualOutcomeBoard} from "../lib/cbb/contextualOutcomeBoard";
import {applyCbbConditionalMarginOutcome} from "../lib/cbb/conditionalMarginOutcome";
import {CBB_CONTEXTUAL_OUTCOME_MANIFEST,readCbbContextualOutcomeEvidence,type CbbReleasedOutcomeBoard} from "../lib/services/cbb/cbbContextualOutcomeRuntime";
import {encodeCbbContextualEvidence,decodeCbbContextualEvidence} from "../lib/services/cbb/cbbContextualEvidenceCodec";
import {writeCbbMemberGame,cbbMemberGameForReader,type CbbStoredMemberGame} from "../lib/services/cbb/cbbMemberGameStore";
import {assertCbbContextualLockedRecord,writeLockedCbbTracking,cbbLockedGradeRelease} from "../lib/services/cbb/cbbTrackingWriter";
import {CBB_CONTEXTUAL_READER_INPUT_RELEASE,type CbbContextualAssembledInput} from "../lib/services/cbb/cbbContextualReaderInput";
import type {CbbForecast,CbbGame,CbbMarket,CbbQuote} from "../lib/cbb/types";
const asOf="2026-12-04T19:00:00.000Z",startsAt="2026-12-05T00:00:00.000Z",lock="2026-12-04T23:00:00.000Z";
const team=(id:number)=>({id,name:"Fixture "+id,full_name:"Fixture "+id,abbreviation:String(id),college:"",conference_id:1});
const game:CbbGame={id:9001,date:startsAt,season:2026,status:"pre",period:0,home_score:0,away_score:0,home_team:team(71),visitor_team:team(72)};
const independent:CbbForecast={gameId:9001,homeId:71,awayId:72,asOf,release:"synthetic",inputStatus:"complete",homeScore:76,awayScore:70,
 margin:6,total:146,possessions:70,homeWinProbability:.65,issues:[],uncertainty:{marginSd:11,totalSd:16,marginTotalCorrelation:0,marginCorrection:0,totalCorrection:0,fitThroughSeason:2025,games:100}};
const quote=(market:CbbMarket):CbbQuote&{orientationVerified:true}=>({gameId:9001,market,line:market==="moneyline"?null:market==="spread"?-3.5:146,
 sportsbook:"draftkings",firstPrice:-110,secondPrice:-110,provider:"owls",providerObservedAt:"2026-12-04T18:58:00Z",requestedAt:"2026-12-04T18:59:00Z",fetchedAt:"2026-12-04T18:59:01Z",phase:"current",orientationVerified:true});
const targets=(["moneyline","spread","total"] as const).map(quote),input:CbbContextualAssembledInput={independent,asOf,startsAt,currentQuotes:targets,sourceStateEvidence:{release:CBB_CONTEXTUAL_READER_INPUT_RELEASE,gameId:9001,startsAt,priceQuarantines:[],sourceBaselineQuotes:[]}};
const latent={marginMean:6,totalMean:146,marginSd:11,totalSd:16,correlation:.05},d=buildCbbInterpretedDecision({input,interpretation:buildCbbContextualMarketInterpretation(input),latent,targets,
 recommendationRisk:{calibrationGames:110,marginLocationSd:.4,totalLocationSd:.3}}),m=CBB_CONTEXTUAL_OUTCOME_MANIFEST;
// The synthetic law is explicit. Only manifest metadata is borrowed to exercise
// release dispatch, not to claim the private model emitted these numbers.
const original={release:CBB_OUTCOME_DECISION_RELEASE,authority:"offline_research_only",mode:"future",gameId:9001,asOf,
 fixtureIdentity:{homeId:71,awayId:72},independentInputSha256:cbbOutcomeIndependentInputSha256(independent),
 artifact:{release:m.engineRelease,methodSha256:m.methodSha256,objectSha256:m.modelObjectSha256,availableBy:m.availableBy},
 calibration:{forecastArtifactObjectSha256:m.modelObjectSha256,calibrationMethodSha256:m.calibrationMethodSha256,parameters:{logMarginScale:0,logTotalScale:0,beta:0}},
 workingForecast:{margin:{varianceComponents:{sourceLocation:.16,functionPosterior:0}},total:{varianceComponents:{trendPosterior:.09,functionPosterior:0}}},
 interpretation:d.interpretation,finalScore:d.finalScore,finalUncertainty:d.finalUncertainty,marketDecisions:d.marketDecisions,gradePolicy:d.policy,
 gameOutcome:{selection:d.finalScore.homeWinProbability>=.5?"first":"second",probability:Math.max(d.finalScore.homeWinProbability,1-d.finalScore.homeWinProbability)},
 numericalTrace:{workingLatentLocations:latent,finalLatentDistribution:latent,law:d.lawNumerics,reference:d.sourceReferenceNumerics},interpretationMeaning:"synthetic",limits:"No inference claim"} as unknown as ReturnType<typeof forecastCbbOutcomeDecision>;
const margin=applyCbbConditionalMarginOutcome({original,input,calibrationGames:110});const decision=applyCbbConditionalTotalOutcome({original:margin,input,calibrationGames:110});assertCbbConditionalTotalStoredLaw(decision);
// Exercise the real deferred predecessor -> both native heads, including all
// final risk/source/price/numerical fields. Only discarded work counters differ.
if(process.argv.includes('--r14')){
 const deferred=buildCbbInterpretedDecision({input,interpretation:buildCbbContextualMarketInterpretation(input),latent,targets,deferSupersededMarkets:true,recommendationRisk:{calibrationGames:110,marginLocationSd:.4,totalLocationSd:.3}});
 assert.deepEqual(deferred.marketDecisions[0],d.marketDecisions[0]);
 assert(deferred.marketDecisions.slice(1).every(row=>row.reason==='native_replacement_pending'));
 const pending={...original,marketDecisions:deferred.marketDecisions,numericalTrace:{...original.numericalTrace,reference:deferred.sourceReferenceNumerics}} as typeof original;
 const completed=withCbbNativeAdmissionReuse(()=>applyCbbConditionalTotalOutcome({original:applyCbbConditionalMarginOutcome({original:pending,input,calibrationGames:110}),input,calibrationGames:110}));
 const semantic=(value:typeof decision)=>{const result=structuredClone(value);delete (result.numericalTrace as {reference?:unknown}).reference;return result;};
 assert.deepEqual(semantic(completed),semantic(decision));
 assert(completed.marketDecisions.every(row=>row.reason!=='native_replacement_pending'));
 const invalidTargets=targets.map(q=>({...q,orientationVerified:false}));
 const invalidArgs={input,interpretation:buildCbbContextualMarketInterpretation(input),latent,targets:invalidTargets};
 assert.deepEqual(buildCbbInterpretedDecision({...invalidArgs,deferSupersededMarkets:true}).marketDecisions,buildCbbInterpretedDecision(invalidArgs).marketDecisions);
 assert.deepEqual(buildCbbInterpretedDecision({...invalidArgs,targets:[],deferSupersededMarkets:true}).marketDecisions,buildCbbInterpretedDecision({...invalidArgs,targets:[]}).marketDecisions);
}
for(const market of ['moneyline','spread'])assert.deepEqual(decision.marketDecisions.find(r=>r.market===market),margin.marketDecisions.find(r=>r.market===market));assert.equal(decision.finalScore.margin,margin.finalScore.margin);assert.equal(decision.finalScore.homeWinProbability,margin.finalScore.homeWinProbability);assert.notEqual(decision.finalScore.total,margin.finalScore.total);
// The old side can select another consumer book. Its original candidate
// quotes must survive so the new side still gets the genuinely better offer.
const alternate=structuredClone(margin),totalIndex=alternate.marketDecisions.findIndex(r=>r.market==='total');
const originalPair={...quote('total'),firstPrice:-110,secondPrice:-110};
const selectedPair={...originalPair,sportsbook:'fanduel',firstPrice:-120,secondPrice:-120};
alternate.marketDecisions[totalIndex]={...alternate.marketDecisions[totalIndex],target:selectedPair};
alternate.numericalTrace.executionSelection={...margin.numericalTrace.executionSelection,originalTargets:[originalPair]};
const alternateInput={...input,currentQuotes:[...targets,selectedPair]};alternate.interpretation=buildCbbContextualMarketInterpretation(alternateInput);
const alternateResult=applyCbbConditionalTotalOutcome({original:alternate,input:alternateInput,calibrationGames:110});assert.equal(alternateResult.marketDecisions[totalIndex].target!.sportsbook,'draftkings');assert.equal(alternateResult.marketDecisions[totalIndex].price,-110);
const b=buildCbbContextualOutcomeBoard({decision,independent}),{contextualOutcomeDecision:stored,...context}=b.marketContext,
 {interpretation,finalScore,marketDecisions,...trace}=stored;
const r16=process.argv.includes("--r16"),r15=r16||process.argv.includes("--r15"),r14=r15||process.argv.includes("--r14"),r13=r14||process.argv.includes("--r13"),latest=r13||process.argv.includes("--r12"),current=latest||process.argv.includes("--r11"),modelRelease=r16?R16_MODEL:r15?R15_MODEL:r14?R14_MODEL:r13?R13_MODEL:latest?R12_MODEL:current?R11_MODEL:CBB_TOTAL_OUTCOME_MODEL_RELEASE,objectSha256=r16?R16_OBJECT:r15?R15_OBJECT:r14?R14_OBJECT:r13?R13_OBJECT:latest?R12_OBJECT:current?R11_OBJECT:CBB_TOTAL_OUTCOME_OBJECT_SHA256;
const identity={gameId:9001,asOf,modelRelease,gradeRelease:b.gradeRelease,independentRelease:independent.release,artifactObjectSha256:objectSha256};
const evidence=encodeCbbContextualEvidence({identity,input,interpretation,finalScore,marketDecisions,trace:{release:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,decision:trace,independent,coverage:null}});
const board={...b,authority:"released_contextual_outcome",modelRelease,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,
 marketContext:{...context,contextualOutcomeEvidence:evidence,contextualOutcomeSummary:{release:CBB_TOTAL_OUTCOME_EVIDENCE_RELEASE,interpretationRelease:interpretation.release,decisionRelease:decision.release,
  artifact:decision.artifact,fixtureIdentity:decision.fixtureIdentity,independentInputSha256:decision.independentInputSha256,calibrationRelease:CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE,
  calibrationMethodSha256:m.calibrationMethodSha256,workingForecast:decision.workingForecast,gradePolicy:decision.gradePolicy,evidenceBytes:{raw:evidence.uncompressedBytes,gzip:evidence.compressedBytes}}}} as CbbReleasedOutcomeBoard;
assert(readCbbContextualOutcomeEvidence(board));assert.equal(cbbLockedGradeRelease(board),b.gradeRelease);
let value:CbbStoredMemberGame|null=null,writes=0;const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:value?{payload:value}:null,error:null})})}),upsert:async(row:{payload:CbbStoredMemberGame})=>{value=structuredClone(row.payload);writes++;return{error:null};}})} as unknown as Parameters<typeof writeCbbMemberGame>[1];
const priorFetch=globalThis.fetch;globalThis.fetch=async()=>{throw Error("unexpected network");};
async function main(){try{
 await writeCbbMemberGame({game,candidate:board,homeLogo:null,awayLogo:null,now:asOf,marketQuotes:targets},db);
 const locked=(await writeCbbMemberGame({game,candidate:null,homeLogo:null,awayLogo:null,now:lock},db)).record;
 assert.equal(writes,2);assertCbbContextualLockedRecord(locked);const bytes=JSON.stringify(locked);
 const newer={...board,modelRelease:current?CBB_TOTAL_OUTCOME_MODEL_RELEASE:R11_MODEL,score:{...board.score,home:NaN}};
 assert.equal((await writeCbbMemberGame({game,candidate:newer,homeLogo:null,awayLogo:null,now:"2026-12-04T23:01:00Z"},db)).written,false);
 assert.equal(JSON.stringify(value),bytes);assert.deepEqual(cbbMemberGameForReader(locked,{...game,status:"post",status_state:"final",home_score:80,away_score:70}).markets,locked.memberGame.markets);
 const rows:Record<string,unknown>[]=[],fixture={id:501,external_id:9001,game_date:startsAt,slate_date:"2026-12-04",home_team:{external_id:71,display_name:game.home_team.full_name},away_team:{external_id:72,display_name:game.visitor_team.full_name}};
 const tracking={from:(table:string)=>table==="games"?{select:()=>{const q={eq:()=>q,maybeSingle:async()=>({data:fixture,error:null})};return q;}}:{select:()=>{const q={eq:()=>q,then:(resolve:(r:unknown)=>unknown)=>resolve({data:rows,error:null})};return q;},insert:async(row:Record<string,unknown>)=>{rows.push(structuredClone(row));return{error:null};}}} as unknown as Parameters<typeof writeLockedCbbTracking>[1];
 assert.equal(await writeLockedCbbTracking(locked,tracking),3);assert.equal(await writeLockedCbbTracking(locked,tracking),0);
 assert(rows.every(r=>r.model_version===modelRelease&&r.calibration_version===CBB_TOTAL_OUTCOME_CALIBRATION_RELEASE&&r.model_used===(r16?"cbb_contextual_outcome_r16":r15?"cbb_contextual_outcome_r15":r14?"cbb_contextual_outcome_r14":r13?"cbb_contextual_outcome_r13":latest?"cbb_contextual_outcome_r12":current?"cbb_contextual_outcome_r11":"cbb_contextual_outcome_r10")));assert.equal(JSON.stringify(locked),bytes);
 const tampered=structuredClone(locked),tb=tampered.snapshot.board as CbbReleasedOutcomeBoard,body=structuredClone(decodeCbbContextualEvidence(tb.marketContext.contextualOutcomeEvidence,tb.marketContext.contextualOutcomeEvidence.identity).evidence);
 (body.trace as {decision:{numericalTrace:{conditionalMargin:{fitHeadSha256:string}}}}).decision.numericalTrace.conditionalMargin.fitHeadSha256="0".repeat(64);
 tb.marketContext.contextualOutcomeEvidence=encodeCbbContextualEvidence(body);assert.throws(()=>assertCbbContextualLockedRecord(tampered),/complete native family receipt/);
 const wrongLaw=structuredClone(decision);wrongLaw.numericalTrace.law.marginMean+=1;assert.throws(()=>assertCbbConditionalTotalStoredLaw(wrongLaw),/native moments/);
 const wrongP=structuredClone(decision);wrongP.marketDecisions[1].probabilityNumerics={...wrongP.marketDecisions[1].probabilityNumerics!,first:wrongP.marketDecisions[1].probabilityNumerics!.first+.01};assert.throws(()=>assertCbbConditionalTotalStoredLaw(wrongP),/stored contract/);
 const wrongTotal=structuredClone(decision);wrongTotal.marketDecisions[2].probabilityNumerics={...wrongTotal.marketDecisions[2].probabilityNumerics!,second:wrongTotal.marketDecisions[2].probabilityNumerics!.second+.01};assert.throws(()=>assertCbbConditionalTotalStoredLaw(wrongTotal),/stored contract/);
 const badHead={...structuredClone(decision),numericalTrace:{...decision.numericalTrace,conditionalTotal:{...decision.numericalTrace.conditionalTotal,scientificHeadSha256:'0'.repeat(64)}}};assert.throws(()=>assertCbbConditionalTotalStoredLaw(badHead),/family receipt/);
 const wrongLine=structuredClone(decision);wrongLine.marketDecisions[2].target!.line=150;assert.throws(()=>assertCbbConditionalTotalStoredLaw(wrongLine),/stored contract/);
 const own={...margin,gameId:10883370};assert.throws(()=>applyCbbConditionalTotalOutcome({original:own,input:{...input,independent:{...input.independent,gameId:own.gameId}},calibrationGames:110}),/disjoint available/);
 const early={...margin,asOf:'2026-12-03T10:00:00Z'};assert.throws(()=>applyCbbConditionalTotalOutcome({original:early,input:{...input,asOf:early.asOf},calibrationGames:110}),/available frozen head/);
console.log(`PASS ${r16?"R16":r15?"R15":r14?"R14":r13?"R13":latest?"R12":current?"R11":"R10"} complete native family, ML/Spread invariants, card/lock/tracking round-trip, writer+reader precedence, malformed head/moments/probability/clock refusals; zero real IO`);
}finally{globalThis.fetch=priorFetch;}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
