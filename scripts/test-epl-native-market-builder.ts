import assert from 'node:assert/strict';
import {buildEplDailyEdgePreview,buildEplPreviewCacheKey,type EplStoredPriceObservation} from '../lib/services/epl/buildEplDailyEdgePreview';
import type {EplShadowSlate,EplTeamEvidence} from '../lib/services/epl/buildEplShadowSlate';
import {deriveEplCoherentMarketOutcome} from '../lib/services/epl/eplCoherentMarketOutcome';
import {deriveEplMatchResultDecision,deriveEplPreviewGrade,EPL_PREVIEW_GRADE_RELEASE} from '../lib/services/epl/eplPreviewGrade';
import {EPL_SHADOW_MODEL_RELEASE} from '../lib/services/epl/eplShadowModel';
import type {EplSharpFixtureMarket,EplSharpOddsRecord} from '../lib/providers/real_api/SharpApiEplMarketProvider';
import {soccerFixtureEventIdentities} from '../lib/providers/real_api/CurrentSoccerMarketProvider';

export async function testEplNativeMarketBuilder(){
 const at='2026-12-30T13:00:00Z',before='2026-12-30T10:00:00Z',kickoff='2027-01-02T15:00:00Z';
 const independent=deriveEplCoherentMarketOutcome({independentLambdaHome:1.55,independentLambdaAway:1.15,totalVectors:[],evaluatedMatchResultCanonicalBook:null,evaluatedTotalCanonicalBook:null,evaluatedBttsCanonicalBook:null,providerEventId:null,decisionAt:at,kickoff});
 const evidence:EplTeamEvidence={priorSeasonRank:null,priorSeasonRecord:null,priorSeasonGoalDifference:null,providerPosition:null,providerRating:null,recentForm:[],recentPoints:0,sampleMatches:12,statMatches:12,xgMatches:12,avgGoalsFor:1.5,avgGoalsAgainst:1.1,avgXgFor:1.5,avgXgAgainst:1.1,avgShots:12,avgShotsOnTarget:5,avgPossession:50,avgBigChances:2,injuryCount:0,injuries:[],startersPosted:0};
 const slate:EplShadowSlate={season:2026,round:20,availableRounds:[20],generatedAt:at,trainedThrough:before,trainingMatches:100,modelRelease:EPL_SHADOW_MODEL_RELEASE,calibrationRelease:EPL_PREVIEW_GRADE_RELEASE,recentHistory:{},providerHealth:{fixtures:'ready',clubStats:'ready',recentStatTeamCoverage:1,recentXgTeamCoverage:1,historicalXgCoverage:1,bdlCurrentMoneyline:'pending',bdlOpeningMoneyline:'unavailable',sharpMarkets:'read_only_preview',playbook:'unsupported'},matches:[{id:77,round:20,kickoff,status:'scheduled',statusDetail:null,homeTeam:{id:1,name:'Arsenal',short_name:'Arsenal',abbreviation:'ARS',location:'London'},awayTeam:{id:2,name:'Chelsea',short_name:'Chelsea',abbreviation:'CHE',location:'London'},homeScore:null,awayScore:null,venue:null,currentMoneylineOdds:[],openingOdds:[],modelUncertainty:{homeEffectiveMatches:12,awayEffectiveMatches:12},evidence:{home:evidence,away:evidence,lineupsPosted:false},prediction:{release:EPL_SHADOW_MODEL_RELEASE,calibrationRelease:EPL_PREVIEW_GRADE_RELEASE,lambdaHome:1.55,lambdaAway:1.15,expectedTotal:2.7,likelyScore:independent.likelyScore,representativeScore:independent.representativeScore,medianTotal:independent.medianTotal,mostLikelyTotal:independent.mostLikelyTotal,probabilities:{...independent.markets.match_result,over25:independent.markets.total.over,under25:independent.markets.total.under,bttsYes:independent.markets.btts.yes,bttsNo:independent.markets.btts.no},rawDerivedProbabilities:{over25:independent.markets.total.over,bttsYes:independent.markets.btts.yes},homeStrengthSource:'club_history',awayStrengthSource:'club_history',confidence:'standard',coherentJoint:independent.joint}}]};
 const row=(market:string,selection:string,price:number,line:number|null=null,sportsbook='caesars'):EplSharpOddsRecord=>({provider:'owls',provider_endpoint:'/odds',provider_event_id:'epl-native-77',sportsbook,market,selection,odds_american:price,line,fetched_at:at}) as EplSharpOddsRecord;
 const base=[row('match_result','home',120),row('match_result','draw',250),row('match_result','away',240),row('double_chance','home_or_draw',-220),row('double_chance','away_or_draw',-145),row('double_chance','home_or_away',-400),row('btts','yes',-110),row('btts','no',-110),row('total','over',100,2.5),row('total','under',-120,2.5)];
 const control={gradeRelease:EPL_PREVIEW_GRADE_RELEASE,deriveCoherentOutcome:deriveEplCoherentMarketOutcome,deriveMatchResultDecision:deriveEplMatchResultDecision,derivePreviewGrade:deriveEplPreviewGrade,useCoherentMatchResultForecast:true,nativeGoalMarketContracts:false};
 const make=(line:number):EplSharpFixtureMarket=>{const odds=[...base,row('total','over',-110,line,'pinnacle'),row('total','under',-110,line,'pinnacle')];return{eventId:'epl-native-77',odds,splits:[],splitsState:'unavailable',fixtureEventIdentities:soccerFixtureEventIdentities(odds)};};
 const run=async(line:number,history:EplStoredPriceObservation[]=[],legacy=false)=>{let journal:EplStoredPriceObservation[]=[];const board=await buildEplDailyEdgePreview(slate,{cacheNamespace:'test-epl-native-builder',cacheIdentity:`${line}:${history.length}:${legacy}`,forceCurrentProviderRefresh:true,auditDecisionAt:at,skipForwardEvidence:true,...(legacy?{authorities:control}:{}),storedPriceHistory:history,captureAllBookPrices:rows=>{journal=rows;},marketProvider:{loadFixture:async()=>make(line)}});return{game:board.games[0]!,journal};};
 assert.notEqual(buildEplPreviewCacheKey(slate,{cacheIdentity:'same'}),buildEplPreviewCacheKey(slate,{cacheIdentity:'same',authorities:control}));
 const current=await run(3),legacy=await run(3,[],true);
 assert.deepEqual(current.game.soccerProjection?.expectedGoals,legacy.game.soccerProjection?.expectedGoals,'a current native level alone cannot replace independent strength');
 for(const key of ['moneyline','total','first_inning'] as const){assert.equal(current.game.markets[key].pick,legacy.game.markets[key].pick);assert.equal(current.game.markets[key].verdict?.key,legacy.game.markets[key].verdict?.key);}
 assert.ok(current.journal.some(r=>r.market==='total'&&r.line===3));assert.ok(legacy.journal.every(r=>r.market!=='total'||r.line===2.5));
 const history=(line:number):EplStoredPriceObservation[]=>['over','under'].map(side=>({providerId:77,market:'total',side,line,american:-110,sportsbook:'pinnacle',recordedAt:before,isOpener:false}));
 const higher=await run(3.5,history(2.75)),lower=await run(2.75,history(3.5));
 assert.ok(higher.game.soccerProjection!.expectedGoals.home+higher.game.soccerProjection!.expectedGoals.away>2.7);
 assert.ok(lower.game.soccerProjection!.expectedGoals.home+lower.game.soccerProjection!.expectedGoals.away<2.7);
 const canonical=await run(2.5,history(2.5)),canonicalLegacy=await run(2.5,history(2.5),true);
 assert.deepEqual(canonical.game.soccerProjection,canonicalLegacy.game.soccerProjection,'native authority is numerically identical on canonical-only input');
 for(const result of[current,higher,lower]){
  const market=result.game.markets.total;
  assert.equal(market.line,2.5,'native evidence never changes the offered wager');
  for(const offer of market.soccerPriceBoard!.rows)assert.equal(offer.price_american,offer.side==='over'?100:-120,'same selected-book execution quote is preserved');
 }
 console.log('PASS EPL default native builder: real-contract journal, cache separation, canonical identity, no level-only flips, both movement directions and unchanged execution prices.',JSON.stringify({before:current.game.markets.total.verdict?.key,higher:higher.game.markets.total.verdict?.key,lower:lower.game.markets.total.verdict?.key}));
}
