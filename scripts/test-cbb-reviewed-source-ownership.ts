import assert from 'node:assert/strict';
import {qualifyCbbReviewedSourceInput,cbbReviewedSourceQuoteConflict} from '../lib/cbb/reviewedSourceOwnership';
import {normalizeCbbOwlsCurrent} from '../lib/cbb/owlsMarketEvidence';
import {CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256,CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE,resolveCbbContextualOutcomeRelease} from '../lib/services/cbb/cbbContextualOutcomeRuntime';
import type {CbbContextualFeatureInput} from '../lib/cbb/contextualForecastFeatures';
import type {CbbGame} from '../lib/cbb/types';
import type {CbbMarketBehaviorPathTape} from '../lib/cbb/marketBehaviorPath';
import {buildCbbInterpretedDecision} from '../lib/cbb/contextualInterpretedDecision';
import {buildCbbContextualMarketInterpretation} from '../lib/cbb/contextualMarketInterpretation';

const start='2026-12-16T01:00:00Z',at='2026-12-15T19:04:30Z';
const bad={gameId:10884753,sportsbook:'circa',market:'moneyline' as const,line:null,firstPrice:230,secondPrice:-270,provider:'owls' as const,phase:'current' as const,orientationVerified:true,providerObservedAt:'2026-12-15T19:03:56.413Z',fetchedAt:at};
const good={...bad,provider:'the_odds_api' as const,firstPrice:-270,secondPrice:230};
const total={...bad,market:'total' as const,line:157,firstPrice:-110,secondPrice:-110};
const split={gameId:10884753,market:'moneyline',sourceBook:'circa',firstMoney:.5,secondMoney:.5};
const tape={release:'cbb_market_behavior_path_2026_11_05_r6_transport_receipt_clocks',gameId:10884753,startsAt:start,capturedAt:at,streams:[{book:'circa',market:'moneyline',quotes:[[bad.providerObservedAt,at,null,230,-270,null,0],[good.providerObservedAt,at,null,-270,230,null,3]],flows:[],flowEventIds:[],quarantined:false,quarantinedSourceTimes:[],truncatedBefore:null,flowTruncatedBefore:null}]} as CbbMarketBehaviorPathTape;
const input={independent:{gameId:10884753},asOf:at,startsAt:start,currentQuotes:[bad,good,total],historyQuotes:[bad,good],consumerCurrentQuotes:[bad,good],consumerHistoryQuotes:[bad,good],sourceBaselineQuotes:[bad,good],splitContext:[split],pathTape:tape,sourceStateEvidence:{sourceBaselineQuotes:[bad,good]}} as unknown as CbbContextualFeatureInput;
const bytes=JSON.stringify(input),qualified=qualifyCbbReviewedSourceInput(input);
assert.deepEqual(qualified.currentQuotes,[good,total]);
for(const key of ['historyQuotes','consumerCurrentQuotes','consumerHistoryQuotes','sourceBaselineQuotes'] as const)assert.deepEqual(qualified[key],[good]);
assert.equal(qualified.pathTape!.streams[0].quotes.length,1,'old compact prices cannot resurrect the conflicting source');
assert.equal(qualified.pathTape!.streams[0].quotes[0][3],-270,'another provider original survives literally');
assert.deepEqual(qualified.splitContext,input.splitContext,'reported compositions are not price ownership');
assert.equal(JSON.stringify(input),bytes,'no original input, source clock or archive byte mutates');
assert.deepEqual(qualifyCbbReviewedSourceInput(qualified),qualified,'idempotent new-input view');
for(const other of [{...input,independent:{...input.independent,gameId:1}},{...input,startsAt:'2026-12-17T01:00:00Z'}])assert.equal(qualifyCbbReviewedSourceInput(other),other);
for(const book of ['circa','stations','south_point','wynn']){
 assert(cbbReviewedSourceQuoteConflict(10884753,start,{...bad,sportsbook:book}));
 assert(!cbbReviewedSourceQuoteConflict(10884753,start,{...good,sportsbook:book}));
 assert(!cbbReviewedSourceQuoteConflict(10884753,start,{...total,sportsbook:book}));
}
assert(!cbbReviewedSourceQuoteConflict(10884753,start,{...bad,sportsbook:'pinnacle'}));
const game={id:10884753,date:start,home_team:{id:332,college:'St. Thomas-Minnesota',full_name:'St. Thomas-Minnesota Tommies',name:'Tommies',abbreviation:'STMN'},visitor_team:{id:140,college:'UC San Diego',full_name:'UC San Diego Tritons',name:'Tritons',abbreviation:'UCSD'}} as CbbGame;
const raw={success:true,data:[{sport:'ncaab',home_team:'St Thomas (MN)',away_team:'UC San Diego',commence_time:start,bookmakers:[{key:'circa',last_update:bad.providerObservedAt,markets:[{key:'h2h',outcomes:[{name:'UC San Diego',price:-270},{name:'St Thomas (MN)',price:230}]},{key:'totals',outcomes:[{name:'Over',price:-110,point:157},{name:'Under',price:-110,point:157}]}]}]}]};
const normalized=normalizeCbbOwlsCurrent(game,raw,at,at);
assert.deepEqual(normalized.quotes.map(q=>q.market),['total']);
assert.equal(normalized.rejected[0].reason,'reviewed_native_team_ownership_conflict');
assert.equal(CBB_CONTEXTUAL_OUTCOME_R14_OBJECT_SHA256,'0febb69fbecf39021a1d026f94b8b025933584d46b90a5300d2b31833bde11f4','original production R14 manifest remains literal');
assert.equal(resolveCbbContextualOutcomeRelease(CBB_CONTEXTUAL_OUTCOME_R14_MODEL_RELEASE)!.modelUsed,'cbb_contextual_outcome_r14');
// Paired recovery: a genuine affordable offer stays eligible for promotion.
// The source repair never changes a synthetic score to manufacture this play.
const affordable={...good,firstPrice:-195,secondPrice:165};
const restored=qualifyCbbReviewedSourceInput({...input,currentQuotes:[bad,affordable],independent:{gameId:10884753,asOf:at,release:'synthetic',inputStatus:'complete',margin:10,total:145}} as CbbContextualFeatureInput);
const decision=(quotes:typeof restored.currentQuotes)=>{
 const candidate={independent:restored.independent,asOf:at,startsAt:start,currentQuotes:quotes};
 return buildCbbInterpretedDecision({input:candidate,interpretation:buildCbbContextualMarketInterpretation(candidate),
  latent:{marginMean:10,totalMean:145,marginSd:11,totalSd:15,correlation:0},targets:quotes,
  recommendationRisk:{marginLocationSd:.2,totalLocationSd:.2,calibrationGames:182}});
};
assert.equal(decision([]).marketDecisions[0].grade,'Held');
assert.equal(decision(restored.currentQuotes).marketDecisions[0].grade,'Best Angle');
assert.equal(decision(restored.currentQuotes).marketDecisions[0].price,-195);
assert.deepEqual(decision(restored.currentQuotes).finalScore,decision([]).finalScore);
console.log('PASS reviewed source conflict: original R14 hash, exact fixture scope, provider isolation, raw current rejection, retained/baseline/path exclusion, healthy offers/Total/splits preserved, immutable inputs and idempotence');
