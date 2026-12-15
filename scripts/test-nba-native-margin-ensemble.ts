import assert from 'node:assert/strict';
import vectors from './fixtures/nba-native-margin-ensemble-r1.json';
import bootstrap from '../lib/automodel/nba/modelArtifacts/nbaNativeMarginEnsembleBootstrapR1.json';
import {createNbaNativeMarginEnsembleLaw as create,type NbaNativeMarginReceipt} from '../lib/automodel/nba/nbaNativeMarginEnsemble';
import {decodeNbaFloat64,encodeNbaFloat64} from '../lib/automodel/nba/nbaNativeMarginCodec';
import {NBA_NATIVE_MARGIN_HEAD as head,decodeNbaNativeMarginState,encodeNbaNativeMarginState,validateNbaNativeMarginState,
  advanceNbaNativeGate,nbaNativeGateMoments,nbaNativeSigmoid,advanceNbaPositiveMargin,projectNbaPositiveMargin,
  type NbaEncodedPositiveMarginState,type NbaEncodedGateState} from '../lib/automodel/nba/nbaNativeMarginState';
import {computeNbaMarketProbabilities} from '../lib/automodel/nba/nbaDistribution';
import {assertNbaNativeMarginMember} from '../lib/services/nba/nbaNativeMarginMember';
import {assessNbaLockCoherence} from '../lib/services/nba/nbaLockCoherence';
import {NBA_PREDICTION_RECORD_RELEASE} from '../lib/automodel/nba/nbaChampionRuntime';
import {syntheticNbaNativeMember} from './fixtures/nba/nativeMarginMemberR1';
import {nbaNativeMarginRetainsTotalContract as retainsTotal,nbaConditionalMarginRetainsOtherContracts as retainsOld} from '../lib/services/nba/nbaConditionalMarginContinuation';
import {applyNbaLockedMemberSnapshotPrecedence,buildNbaLockedMemberCapture} from '../lib/services/nba/nbaLockedMemberSnapshot';
import type {DailyEdgeGameDto} from '../app/lab/lib/labTypes';
import {buildNbaProfessionalCandidate} from '../lib/services/nba/nbaProfessionalCandidate';
import {NBA_PROFESSIONAL_MODEL_ARTIFACT} from '../lib/automodel/nba/nbaProfessionalRuntimeArtifacts';
import {NBA_MARGIN_CALIBRATION_HEAD} from '../lib/services/nba/nbaMarginResidualFeedback';
import type {NbaMarginResidualState} from '../lib/automodel/nba/nbaMarginResidualState';
const near=(a:number,b:number,e=1e-9)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
for(let index=0;index<vectors.rows.length;index++){
 const v=vectors.rows[index],r=structuredClone(v.receipt)as NbaNativeMarginReceipt,before=JSON.stringify(r),law=create(r),e=v.expected;
 near(law.mean,e.mean,2e-5);near(law.variance,e.variance,2e-4);near(law.survival(0),e.homeWin,2e-7);
 assert.equal(law.wholeControlFallback,e.wholeRecipientFallback);near(law.effectivePositiveWeight,e.effectivePositiveWeight,1e-14);
 for(const line of e.lines)near(law.survival(-line.homeLine),line.homeCover,2e-7);
 let last=1;for(let t=-150;t<=150;t+=2.5){const p=law.survival(t);assert(p<=last+1e-12&&p>=0&&p<=1);last=p;}
 assert(Object.isFrozen(law)&&Object.isFrozen(law.receipt)&&Object.isFrozen(law.receipt.positive.means.shape));
 assert.equal(create(law.receipt),law,'only a factory-owned immutable receipt reuses the full law');
 assert.notEqual(create(r),law,'caller-owned objects are revalidated');assert.equal(JSON.stringify(r),before);
 const p=computeNbaMarketProbabilities({native_margin:law.receipt,projected_home_margin:law.mean,projected_total:r.total,
  market_spread_home:-3.5,market_total:r.total+1,margin_sd_base:12,total_sd_base:18});
 assert.equal(p.margin_distribution_used.family,'complete_native_model_mixture');near(p.spread_home_cover_prob!,law.survival(3.5));
 const originalTotal=computeNbaMarketProbabilities({projected_home_margin:r.control.parentMean,projected_total:r.total,
  market_spread_home:-3.5,market_total:r.total+1,margin_sd_base:12,total_sd_base:18});assert.equal(p.total_over_prob,originalTotal.total_over_prob);
 const game=syntheticNbaNativeMember(index);assert(assertNbaNativeMarginMember(game));const original=JSON.stringify(game);
 const snap={predicted_home_score:game.projection.home_score,predicted_away_score:game.projection.away_score,
  predicted_total:game.projection.total,predicted_spread_home:game.projection.spread_home,nba_game_dto_at_capture:game,nba_grounding_audit:game.grounding_audit};
 const rows=(['moneyline','spread','total']as const).map(m=>{const c=game.intelligence[m==='moneyline'?'ml':m];return{game_id:1,market:m,pick:c.pick_side!,line_value:c.consensus_line,model_version:NBA_PREDICTION_RECORD_RELEASE,locked_at:null,snapshot_json:structuredClone(snap)};});
 assert.deepEqual(assessNbaLockCoherence({gameIds:[1],rows}).coherentGameIds,[1]);
 for(const mutate of[(g:typeof game)=>g.projection.home_score++,g=>g.intelligence.spread.model_prob_on_pick!+=.01,g=>g.intelligence.spread.consensus_line!+=1,
  g=>g.game_external_id++,g=>{(g.grounding_audit!.margin_calibration as {headHash:string}).headHash='wrong';},
  g=>{(g.grounding_audit!.native_margin_ensemble as {status:string}).status='incumbent';},
  g=>{g.intelligence.ml.pick_side=g.intelligence.ml.pick_side==='home'?'away':'home';g.intelligence.ml.model_prob_on_pick=1-g.intelligence.ml.model_prob_on_pick!;},
  g=>{(g.grounding_audit!.native_margin_ensemble as {receipt:{headHash:string}}).receipt.headHash='wrong';}] as Array<(g:typeof game)=>void>){
  const wrong=structuredClone(game);mutate(wrong);assert.throws(()=>assertNbaNativeMarginMember(wrong));
 }
 // Even a future unknown numerical head cannot reinterpret an existing lock.
 const opaque=structuredClone(game);(opaque.grounding_audit!.native_margin_ensemble as {receipt:{headHash:string}}).receipt.headHash='legacy-opaque-head';
 const captured={id:'nba-'+game.game_external_id,predictions:{moneyline:'ATL'},external_id:game.game_external_id,gameStartAt:game.tip_iso_utc,markets:{moneyline:{modelProb:.6123456789012345,currentPriceAmerican:-117,grade:'lean'}},projected:{home:111.125,away:109.75}} as unknown as DailyEdgeGameDto;
 const snapshot=buildNbaLockedMemberCapture({gameDto:opaque,memberGame:captured}),lockedAt=new Date(Date.parse(game.tip_iso_utc!)-3600000).toISOString();
 const locks=['moneyline','spread','total'].map(market=>({game_id:1,market,locked_at:lockedAt,snapshot_json:structuredClone(snapshot)})),lockedBytes=JSON.stringify(locks);
 const restored=applyNbaLockedMemberSnapshotPrecedence({games:[game],dbIdByExternalId:new Map([[game.game_external_id,1]]),rows:locks});
 assert.deepEqual(restored.games[0],{...opaque,locked_at:lockedAt});
 assert.deepEqual(restored.memberGamesByExternalId.get(game.game_external_id)!.markets,captured.markets);
 assert.equal(JSON.stringify(locks),lockedBytes);assert.equal(JSON.stringify(game),original);
 const wrong=structuredClone(r);wrong.positive.means.sha256='0'.repeat(64);assert.throws(()=>create(wrong));
 r.headHash='wrong';assert.throws(()=>create(r),'mutable caller cannot poison the receipt cache');
}
const b=JSON.parse(bootstrap.body)as{positiveState:NbaEncodedPositiveMarginState;gateState:NbaEncodedGateState};
const state=decodeNbaNativeMarginState({positive:b.positiveState,gate:b.gateState}),bytes=JSON.stringify(encodeNbaNativeMarginState(state));
assert.equal(state.positive.observations,259);assert.equal(state.gate.observations,108);
assert.equal(JSON.stringify(encodeNbaNativeMarginState(decodeNbaNativeMarginState(JSON.parse(bytes)))),bytes,'JSON/codec is lossless');
const malformed=structuredClone(state);malformed.positive.covariance[1]=malformed.positive.covariance[31]=1e5;assert.throws(()=>validateNbaNativeMarginState(malformed),/Indefinite/);
const game=syntheticNbaNativeMember(),feedback=(game.grounding_audit!.native_margin_ensemble as {feedback:Parameters<typeof advanceNbaNativeGate>[1]}).feedback;
let gate=state.gate;const labels=[-15,12,2,3.5,-4],likelihoods=Float64Array.from(state.gate.logWeights,x=>Math.exp(x));
for(const y of labels){gate=advanceNbaNativeGate(gate,feedback,y);const t=-feedback.homeLine!;
 const region=(q:number,p:number)=>y===t?(y>0?q:1-q):y<0?1-q:y<t?q-p:p;
 const a=region(feedback.controlHomeWin,feedback.controlHomeCover!),b=region(feedback.positiveHomeWin,feedback.positiveHomeCover!);
 for(let i=0;i<likelihoods.length;i++){const w=nbaNativeSigmoid(head.gatePoints[i]);likelihoods[i]*=(1-w)*a+w*b;}
}
const mass=likelihoods.reduce((a,b)=>a+b,0);for(let i=0;i<likelihoods.length;i++)near(Math.exp(gate.logWeights[i]),likelihoods[i]/mass,1e-14);
assert.equal(gate.observations,113);assert(nbaNativeGateMoments(gate).variance>0,'full trust uncertainty remains');
const before=JSON.stringify(encodeNbaNativeMarginState(state)),at=new Date((state.positive.at+3600)*1000).toISOString();
const args={state:state.positive,homeTeam:'ATL',awayTeam:'BOS',baseMargin:4,referenceMean:3,evaluatedAt:at};
const forecast=projectNbaPositiveMargin(args);const next=advanceNbaPositiveMargin(state.positive,{id:9999999,homeTeam:'ATL',awayTeam:'BOS',baseMargin:4,referenceMean:3,actualMargin:10,availableAt:new Date((state.positive.at+7200)*1000).toISOString()});
assert.equal(next.observations,260);assert.notDeepEqual(next.logWeights,state.positive.logWeights);assert.deepEqual(projectNbaPositiveMargin(args),forecast,'future outcome cannot mutate the earlier posterior');
assert.equal(JSON.stringify(encodeNbaNativeMarginState(state)),before);assert.throws(()=>projectNbaPositiveMargin({...args,evaluatedAt:'2020-01-01'}),/clock/);
const encoded=encodeNbaFloat64(new Float64Array([Math.PI,Number.MIN_VALUE,-0]),[3]);assert.deepEqual([...decodeNbaFloat64(encoded,[3])],[Math.PI,Number.MIN_VALUE,-0]);assert.throws(()=>decodeNbaFloat64({...encoded,sha256:'bad'},[3]));
const control={intelligence:{ml:{p:.6},total:{p:.57,line:230.5}}},changed={intelligence:{ml:{p:.64},total:{p:.57,line:230.5}}};
assert(retainsTotal(control,changed));assert(!retainsOld(control,changed));assert(!retainsTotal(control,{intelligence:{...changed.intelligence,total:{p:.57,line:231.5}}}));
// Exercise the actual professional assembly, including its legacy control,
// missing-reference fallback and exact executable-line probability path.
const controlState=(JSON.parse(bootstrap.body)as{controlState:NbaMarginResidualState}).controlState;
const evaluatedAt=new Date(Date.parse(head.availableBy)+1000).toISOString();
for(const margin of[-10,-3,0,3,10]){
 const lines=['fanduel','draftkings'].flatMap(sportsbook=>[
  {sportsbook,market_type:'moneyline',side:'home',line_value:null,odds_american:-125,fetched_at:evaluatedAt},
  {sportsbook,market_type:'moneyline',side:'away',line_value:null,odds_american:110,fetched_at:evaluatedAt},
  {sportsbook,market_type:'spread',side:'home',line_value:-3.5,odds_american:-110,fetched_at:evaluatedAt},
  {sportsbook,market_type:'spread',side:'away',line_value:3.5,odds_american:-110,fetched_at:evaluatedAt},
  {sportsbook,market_type:'total',side:'over',line_value:232.5,odds_american:-110,fetched_at:evaluatedAt},
  {sportsbook,market_type:'total',side:'under',line_value:232.5,odds_american:-110,fetched_at:evaluatedAt}]);
 const reference={release:'nba_margin_reference_2026_12_01_r1_attested_spread_pair' as const,role:'named_book_reference' as const,
  sportsbook:'pinnacle',provider:'owls',providerEventId:'123',ingestionRunId:'synthetic-source',observedAt:evaluatedAt,capturedAt:evaluatedAt,line:3.5,fairHome:.5,mean:3.5,low:3.5,high:3.5};
 const args={artifact:NBA_PROFESSIONAL_MODEL_ARTIFACT,featureRow:{},lines,history:[],externalGameId:123,
  independentOverride:{marginHome:margin,total:230,homeScore:(230+margin)/2,awayScore:(230-margin)/2},conditionalMarginMode:'future' as const,
  marginCalibration:{head:NBA_MARGIN_CALIBRATION_HEAD,state:controlState,evaluatedAt,reference,homeTeam:'ATL',awayTeam:'BOS'}};
 const sourceBytes=JSON.stringify(args),incumbent=buildNbaProfessionalCandidate(args),candidate=buildNbaProfessionalCandidate({...args,nativeMarginState:state});
 assert(candidate.nativeMarginEnsemble);const native=create(candidate.nativeMarginEnsemble.receipt);
 near(candidate.final.marginHome,native.mean);near(candidate.probabilities.ml_home_win_prob,native.survival(0));near(candidate.probabilities.spread_home_cover_prob!,native.survival(3.5));
 assert.equal(candidate.final.total,incumbent.final.total);assert.equal(candidate.probabilities.total_over_prob,incumbent.probabilities.total_over_prob);
 const unavailable=buildNbaProfessionalCandidate({...args,marginCalibration:undefined,nativeMarginState:state}),base=buildNbaProfessionalCandidate({...args,marginCalibration:undefined});
 assert.equal(unavailable.nativeMarginEnsemble,undefined);assert.deepEqual(unavailable.final,base.final);assert.deepEqual(unavailable.probabilities,base.probabilities);
 assert.equal(JSON.stringify(args),sourceBytes);
}
console.log('PASS NBA complete native Margin: six independent numerical vectors, full CDF/uncertainty, exact Total, immutable cache/codec, native member/lock receipts, joint-outcome batch oracle, posterior clock/PSD controls; synthetic only, zero providers/production writes.');
