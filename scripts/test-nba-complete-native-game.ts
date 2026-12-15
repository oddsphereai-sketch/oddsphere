import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import bootstrap from '../lib/automodel/nba/modelArtifacts/nbaNativeMarginLocationBootstrapR2.json';
import {decodeNbaNativeFrozen} from '../lib/automodel/nba/nbaNativeMarginCodec';
import {NBA_NATIVE_MARGIN_LOCATION_HEAD as head,advanceNbaNativeLocationState,decodeNbaNativeLocationState,encodeNbaNativeLocationState,nbaNativeLocationWeight,nbaNativeLocationGeometry,createNbaNativeLocationLaw,type NbaEncodedNativeLocationState,type NbaNativeLocationState} from '../lib/automodel/nba/nbaNativeMarginLocation';
import {nbaNativeMarginStoplossLaw} from '../lib/automodel/nba/nbaNativeMarginStoploss';
import type {NbaNativeMarginReceipt} from '../lib/automodel/nba/nbaNativeMarginEnsemble';
import {createNbaNativeTotalLaw} from '../lib/automodel/nba/nbaNativeTotal';
import {syntheticCompleteNativeMember} from './fixtures/nba/completeNativeMemberR50';
import {assertNbaNativeMarginMember} from '../lib/services/nba/nbaNativeMarginMember';
import {assertNbaPaceOvertimeTotalMember} from '../lib/services/nba/nbaPaceOvertimeTotalMember';
import {assessNbaLockCoherence} from '../lib/services/nba/nbaLockCoherence';
import {NBA_PREDICTION_RECORD_RELEASE} from '../lib/automodel/nba/nbaChampionRuntime';
import {applyNbaLockedMemberSnapshotPrecedence,buildNbaLockedMemberCapture} from '../lib/services/nba/nbaLockedMemberSnapshot';
import type {DailyEdgeGameDto} from '../app/lab/lib/labTypes';
import {computeNbaMarketProbabilities} from '../lib/automodel/nba/nbaDistribution';
import {buildNbaProfessionalCandidate} from '../lib/services/nba/nbaProfessionalCandidate';
import {NBA_PROFESSIONAL_MODEL_ARTIFACT} from '../lib/automodel/nba/nbaProfessionalRuntimeArtifacts';
import {NBA_MARGIN_CALIBRATION_HEAD} from '../lib/services/nba/nbaMarginResidualFeedback';
import {NBA_PACE_OVERTIME_TOTAL_HEAD} from '../lib/services/nba/nbaPaceOvertimeTotalFeedback';
import {decodeNbaNativeMarginState,type NbaEncodedNativeMarginState} from '../lib/automodel/nba/nbaNativeMarginState';
import type {NbaMarginResidualState} from '../lib/automodel/nba/nbaMarginResidualState';
import type {NbaTotalCalibrationReference} from '../lib/services/nba/nbaTotalCalibrationReference';
import type {NbaMarginCalibrationReference} from '../lib/services/nba/nbaMarginCalibrationReference';
import type {NbaPaceOvertimeTotalState} from '../lib/automodel/nba/nbaPaceOvertimeTotal';
import totalBootstrap from '../lib/automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json';
import {decodeNbaNativeTotalState,type NbaEncodedNativeTotalState} from '../lib/automodel/nba/nbaNativeTotal';
const near=(a:number,b:number,tol=1e-9)=>assert(Math.abs(a-b)<=tol,`${a} != ${b}`);
type Observation={id:number;sourceEpoch:string;D:number;E:number;availableAt:number;teachingAllowed:boolean};
const vectors=JSON.parse(readFileSync('scripts/fixtures/nba-native-location-r2.json','utf8'))as{observations:Observation[];geometry:(Observation&{receipt:NbaNativeMarginReceipt;independentMargin:number;actualMargin:number;stoploss:{threshold:number;value:number}[]})[]};
let state:NbaNativeLocationState={at:Math.min(...vectors.observations.map(r=>r.availableAt))-1,observations:0,logWeights:Float64Array.from(head.priorLogWeights)};
for(const r of vectors.observations.filter(r=>r.teachingAllowed).sort((a,b)=>a.availableAt-b.availableAt||a.id-b.id)){
 const bytes=state.logWeights.slice(),old=state;state=advanceNbaNativeLocationState({state,sourceEpoch:r.sourceEpoch,D:r.D,E:r.E,availableAt:new Date(r.availableAt*1000).toISOString()});assert.deepEqual(old.logWeights,bytes);
}
const seed=decodeNbaNativeFrozen<{locationState:NbaEncodedNativeLocationState}>(bootstrap),expected=decodeNbaNativeLocationState(seed.locationState);
assert.equal(state.observations,108);assert.equal(state.at,expected.at);near(nbaNativeLocationWeight(state,head.contextEpoch).weight,nbaNativeLocationWeight(expected,head.contextEpoch).weight,1e-8);
assert.deepEqual(decodeNbaNativeLocationState(encodeNbaNativeLocationState(state)),state);
assert.throws(()=>nbaNativeLocationWeight(state,'unknown-source'));
assert.throws(()=>advanceNbaNativeLocationState({state,sourceEpoch:head.contextEpoch,D:1,E:-1,availableAt:new Date(state.at*1000).toISOString()}));
assert.throws(()=>advanceNbaNativeLocationState({state,sourceEpoch:head.contextEpoch,D:1,E:1,availableAt:new Date((state.at-1)*1000).toISOString()}));
for(const r of vectors.geometry){const stop=nbaNativeMarginStoplossLaw(r.receipt),g=nbaNativeLocationGeometry(r.receipt,r.independentMargin);for(const p of r.stoploss)near(stop.value(p.threshold),p.value,1e-5);near(g.squaredDifferenceIntegral,r.E,1e-5);near(g.crossIntegral-(stop.value(r.actualMargin)-stop.value(r.actualMargin-g.shift)),r.D,2e-5);}
for(let index=0;index<3;index++){
 const game=syntheticCompleteNativeMember(index);assert(assertNbaNativeMarginMember(game));assert(assertNbaPaceOvertimeTotalMember(game));
 const ma=game.grounding_audit!.native_margin_ensemble as{receipt:Parameters<typeof createNbaNativeLocationLaw>[0]};
 const ta=game.grounding_audit!.total_calibration as{receipt:Parameters<typeof createNbaNativeTotalLaw>[0]};
 const margin=createNbaNativeLocationLaw(ma.receipt),total=createNbaNativeTotalLaw(ta.receipt),before=JSON.stringify(game);
 assert(Object.isFrozen(margin.receipt.base.positive.means));assert.equal(createNbaNativeLocationLaw(margin.receipt),margin);
 assert.equal('squaredDifferenceIntegral' in margin.receipt,false,'Forecast receipts do not perform learning-only quadrature');
 near(game.projection.home_score+game.projection.away_score,total.mean);near(game.projection.home_score-game.projection.away_score,margin.mean);
 const p=computeNbaMarketProbabilities({native_margin:ma.receipt,native_total:ta.receipt,projected_home_margin:margin.mean,projected_total:total.mean,market_spread_home:-3.5,market_total:ta.receipt.evaluatedLine,margin_sd_base:12,total_sd_base:18});
 near(p.ml_home_win_prob,margin.survival(0));near(p.spread_home_cover_prob!,margin.survival(3.5));near(p.total_over_prob!,total.survival(ta.receipt.evaluatedLine));
 const rows=()=>['moneyline','spread','total'].map(m=>{const row=game.intelligence[m==='moneyline'?'ml':m as 'spread'|'total'];return{game_id:1,market:m,pick:row.pick_side!,line_value:row.consensus_line,model_version:NBA_PREDICTION_RECORD_RELEASE,locked_at:null,snapshot_json:{predicted_home_score:game.projection.home_score,predicted_away_score:game.projection.away_score,predicted_total:game.projection.total,predicted_spread_home:game.projection.spread_home,nba_game_dto_at_capture:structuredClone(game),nba_grounding_audit:structuredClone(game.grounding_audit)}};});
 assert.deepEqual(assessNbaLockCoherence({gameIds:[1],rows:rows()}).coherentGameIds,[1]);
 for(const mutate of [(g:typeof game)=>{g.projection.home_score++;},(g:typeof game)=>{g.intelligence.total.model_prob_on_pick!+=.01;},(g:typeof game)=>{(g.grounding_audit!.total_calibration as{receipt:{eventId:number}}).receipt.eventId++;},(g:typeof game)=>{(g.grounding_audit!.native_margin_ensemble as{receipt:{sourceEpoch:string}}).receipt.sourceEpoch='unknown';},(g:typeof game)=>{(g.grounding_audit!.independent_projection as{total:number}).total++;}]){
  const bad=structuredClone(game);mutate(bad);assert.throws(()=>{assertNbaNativeMarginMember(bad);assertNbaPaceOvertimeTotalMember(bad);});
 }
 const poisoned=rows();(poisoned[2].snapshot_json.nba_grounding_audit!.total_calibration as{receipt:{headHash:string}}).receipt.headHash='wrong';assert.deepEqual(assessNbaLockCoherence({gameIds:[1],rows:poisoned}).coherentGameIds,[]);
 const opaque=structuredClone(game);(opaque.grounding_audit!.total_calibration as{receipt:{headHash:string}}).receipt.headHash='opaque-legacy-head';
 const literal={predictions:{moneyline:'ATL'},id:'nba-'+game.game_external_id,external_id:game.game_external_id,gameStartAt:game.tip_iso_utc,markets:{total:{modelProb:.6123456789012345,currentPriceAmerican:-117,grade:'lean'}},projected:{home:111.125,away:109.75}}as unknown as DailyEdgeGameDto;
 const snap=buildNbaLockedMemberCapture({gameDto:opaque,memberGame:literal}),lockedAt=new Date(Date.parse(game.tip_iso_utc!)-3600000).toISOString(),locked=['moneyline','spread','total'].map(market=>({game_id:1,market,locked_at:lockedAt,snapshot_json:structuredClone(snap)})),lockBytes=JSON.stringify(locked);
 const restored=applyNbaLockedMemberSnapshotPrecedence({games:[game],dbIdByExternalId:new Map([[game.game_external_id,1]]),rows:locked});assert.deepEqual(restored.games[0],{...opaque,locked_at:lockedAt});assert.deepEqual(restored.memberGamesByExternalId.get(game.game_external_id)!.markets,literal.markets);assert.equal(JSON.stringify(locked),lockBytes);assert.equal(JSON.stringify(game),before);
 for(const mutate of[(r:typeof ma.receipt)=>{r.headHash='wrong';},(r:typeof ma.receipt)=>{r.evaluatedAt=new Date(Date.parse(head.availableBy)-1).toISOString();},(r:typeof ma.receipt)=>{r.independent.margin++;},(r:typeof ma.receipt)=>{r.wholeBaseFallback=!r.wholeBaseFallback;},(r:typeof ma.receipt)=>{r.stateAvailableAt=new Date(Date.parse(r.evaluatedAt)+1).toISOString();}]){const bad=structuredClone(ma.receipt);mutate(bad);assert.throws(()=>createNbaNativeLocationLaw(bad));}
}
// Exercise the actual shared professional assembly with BOTH new components.
// This detects a wiring omission which isolated CDF tests cannot establish.
{
 const game=syntheticCompleteNativeMember(),ta=game.grounding_audit!.total_calibration as{receipt:Parameters<typeof createNbaNativeTotalLaw>[0]},r=ta.receipt;
 const ms=decodeNbaNativeFrozen<{controlState:NbaMarginResidualState;positiveState:NbaEncodedNativeMarginState['positive'];gateState:NbaEncodedNativeMarginState['gate'];locationState:NbaEncodedNativeLocationState}>(bootstrap);
 const ts=decodeNbaNativeFrozen<{state:NbaEncodedNativeTotalState;parentCheckpoint:{state:NbaPaceOvertimeTotalState}}>(totalBootstrap);
 const at=r.evaluatedAt,lines=['fanduel','draftkings'].flatMap(sportsbook=>[
  {sportsbook,market_type:'moneyline',side:'home',line_value:null,odds_american:-125,fetched_at:at},{sportsbook,market_type:'moneyline',side:'away',line_value:null,odds_american:110,fetched_at:at},
  {sportsbook,market_type:'spread',side:'home',line_value:-3.5,odds_american:-110,fetched_at:at},{sportsbook,market_type:'spread',side:'away',line_value:3.5,odds_american:-110,fetched_at:at},
  {sportsbook,market_type:'total',side:'over',line_value:r.evaluatedLine,odds_american:-110,fetched_at:at},{sportsbook,market_type:'total',side:'under',line_value:r.evaluatedLine,odds_american:-110,fetched_at:at}]);
 const ref={release:'nba_margin_reference_2026_12_01_r1_attested_spread_pair',role:'named_book_reference',sportsbook:'pinnacle',provider:'owls',providerEventId:String(game.game_external_id),ingestionRunId:'synthetic-r50',observedAt:at,capturedAt:at,line:3.5,fairHome:.5,mean:3.5,low:3.5,high:3.5}as NbaMarginCalibrationReference;
 for(const margin of[-10,-3,0,3,10]){
  const args={artifact:NBA_PROFESSIONAL_MODEL_ARTIFACT,featureRow:{},lines,history:[],externalGameId:game.game_external_id,conditionalMarginMode:'future'as const,
   independentOverride:{marginHome:margin,total:r.independent.total,homeScore:(r.independent.total+margin)/2,awayScore:(r.independent.total-margin)/2},
   marginCalibration:{head:NBA_MARGIN_CALIBRATION_HEAD,state:ms.controlState,evaluatedAt:at,reference:ref,homeTeam:'ATL',awayTeam:'BOS'},
   totalCalibration:{head:NBA_PACE_OVERTIME_TOTAL_HEAD,state:ts.parentCheckpoint.state,evaluatedAt:at,reference:r.parent.reference as NbaTotalCalibrationReference,source:r.parent.source},
   nativeMarginState:decodeNbaNativeMarginState({positive:ms.positiveState,gate:ms.gateState}),nativeMarginLocationState:decodeNbaNativeLocationState(ms.locationState),nativeTotalState:decodeNbaNativeTotalState(ts.state)};
  const before=JSON.stringify(args),candidate=buildNbaProfessionalCandidate(args);assert(candidate.nativeMarginLocation&&candidate.totalCalibration?.release===r.release);
  const law=createNbaNativeLocationLaw(candidate.nativeMarginLocation.receipt),total=createNbaNativeTotalLaw((candidate.totalCalibration as {receipt:typeof r}).receipt);
  near(candidate.final.marginHome,law.mean);near(candidate.final.total,total.mean);near(candidate.final.homeScore+candidate.final.awayScore,total.mean);near(candidate.probabilities.ml_home_win_prob,law.survival(0));near(candidate.probabilities.spread_home_cover_prob!,law.survival(3.5));near(candidate.probabilities.total_over_prob!,total.survival(r.evaluatedLine));assert.equal(JSON.stringify(args),before);
 }
}
console.log('PASS complete NBA game: independent 108-original CRPS posterior, three full-native integral/stoploss oracles, combined ML/Spread/Total law, score/contract/clock/source corruption refusal, lock coherence, literal opaque locked reader precedence; no providers or production writes.');
