import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {cbbMeasuredEntrantAdmission} from '../lib/cbb/measuredEntrantAdmission';
import {cbbReaderTeamStats,attachCbbReaderTeamStats} from '../lib/services/cbb/cbbReaderTeamStats';
import {CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE,CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256,resolveCbbContextualOutcomeRelease} from '../lib/services/cbb/cbbContextualOutcomeRuntime';
import {adaptCbbProvisionalGame} from '../lib/services/cbb/adaptCbbProvisionalToDailyEdge';
import {buildCbbGameForecastBoard} from '../lib/cbb/gameForecastBoard';
import {advanceCbbProvisionalSnapshot} from '../lib/cbb/provisionalLifecycle';
import {KeyStats} from '../app/dev/experience-preview/ActualDailyEdgePreview';
import type {CbbGame,CbbForecast,CbbRatingState,CbbTrainingGame} from '../lib/cbb/types';

const at='2026-12-16T18:00:00Z',source='2026-12-16T09:00:00Z';
const game:CbbGame={id:777,date:'2026-12-17T00:00:00Z',season:2026,status:'pre',period:0,home_score:0,away_score:0,
 home_team:{id:732,name:'Argonauts',full_name:'Argonauts',college:null,conference_id:null,abbreviation:'DUP'},
 visitor_team:{id:291,name:'Hornets',full_name:'Alabama State Hornets',college:'Alabama State',conference_id:25,abbreviation:'DUP'}};
const factors={efg:.5,turnoverRate:.15,offensiveReboundRate:.3,freeThrowRate:.4};
const history:CbbTrainingGame[]=[{id:1,date:'2026-12-12T18:00:00Z',season:2026,homeId:732,awayId:291,homeScore:70,awayScore:60,homeRegulation:70,awayRegulation:60,overtime:false,
 neutral:false,possessions:65,tempo:65,homeFactors:factors,awayFactors:{...factors,efg:.4}}];
const forecast:CbbForecast={release:'synthetic',gameId:777,asOf:at,homeId:732,awayId:291,homeScore:72,awayScore:68,margin:4,total:140,possessions:65,
 homeWinProbability:.6,inputStatus:'complete',issues:[],uncertainty:{marginSd:12,totalSd:17,marginTotalCorrelation:0,marginCorrection:0,totalCorrection:0,fitThroughSeason:2024,games:100}};
const team={offense:0,defense:0,pace:0,games:1,factors,opponentFactors:factors};
const state:CbbRatingState={release:'synthetic',config:{id:'synthetic',ridge:10,priorCarry:.5,recencyDays:30},season:2026,asOf:at,leagueEfficiency:100,leagueTempo:65,homeEfficiency:3,trainingGames:1,teams:{732:team,291:team}};
const args={game,forecast,state,history};const original=JSON.stringify(args);
assert(cbbMeasuredEntrantAdmission(args).eligible,'One genuine observed D1 game is not an arbitrary waiting quota');
for(const bad of [{...args,history:[]},{...args,history:[{...history[0],date:at}]},{...args,history:[...history,...history]},
 {...args,history:[{...history[0],homeFactors:{...factors,efg:NaN}}]},{...args,state:{...state,teams:{732:{...team,games:0},291:team}}},
 {...args,game:{...game,date:'invalid'}},{...args,state:{...state,teams:{732:{...team,factors:{} as typeof factors},291:team}}},
 {...args,forecast:{...forecast,homeId:1}},{...args,forecast:{...forecast,inputStatus:'incomplete' as const}},
 {...args,forecast:{...forecast,uncertainty:{...forecast.uncertainty,marginSd:NaN}}}])assert(!cbbMeasuredEntrantAdmission(bad).eligible);
assert.equal(JSON.stringify(args),original);
const evidence=cbbReaderTeamStats({game,history,sourceUpdatedAt:source,asOf:at})!;
assert.equal(evidence.history.home[0].runsFor,70);assert.equal(evidence.history.away[0].runsFor,60,'Duplicate abbreviations never join schools');
assert.equal(evidence.history.homeTeamId,732);assert.equal(evidence.history.awayTeamId,291);assert.equal(evidence.stats.length,7);
assert.equal(evidence.stats.find(row=>row.label==='Effective field goal percentage')!.awayValue,'40.0%');
assert.equal(cbbReaderTeamStats({game,history,sourceUpdatedAt:'2026-12-17T01:00:00Z',asOf:at}),null);
const board=buildCbbGameForecastBoard(forecast,{kind:'d1_newcomer'},[]),snapshot=advanceCbbProvisionalSnapshot({existing:null,candidate:board,startsAt:game.date,now:at});
const dto=adaptCbbProvisionalGame({game,snapshot,homeLogo:null,awayLogo:null,now:at}),before=JSON.stringify(dto);
const enriched=attachCbbReaderTeamStats(dto,evidence);
for(const key of ['moneyline','first_inning','total'] as const){const a={...enriched.markets[key],keyStats:[]},b={...dto.markets[key],keyStats:[]};assert.deepEqual(a,b,'Factual stats cannot create a pick, grade or price');}
assert.equal(JSON.stringify(dto),before);assert.deepEqual(enriched.projected,dto.projected);
const html=renderToStaticMarkup(<KeyStats game={enriched} market={enriched.markets.moneyline} marketKey="moneyline" history={{DUP:[]}} sample={10} sport="cbb" availability={null}/>);
assert.doesNotMatch(html,/Recent EPL|W-D-L|amber = draw/);assert.match(html,/Points per game/);assert.match(html,/70\.0/);assert.match(html,/60\.0/);assert.doesNotMatch(html,/No prior sample/i,'Exact-ID embedded final context reaches the real reader');
const locked={...dto,lockedAt:at,lockState:'locked' as const};assert.equal(attachCbbReaderTeamStats(locked,evidence),locked);
assert.equal(attachCbbReaderTeamStats(dto,{...evidence,gameId:999}),dto);
assert.equal(attachCbbReaderTeamStats(dto,{...evidence,startsAt:'2026-12-18T00:00:00Z'}),dto);
assert.equal(CBB_CONTEXTUAL_OUTCOME_R15_OBJECT_SHA256,'c9351f121b7e1d1c73779309f2a13adfb761f9ec5254143012188cc15ae6024e');
assert.equal(resolveCbbContextualOutcomeRelease(CBB_CONTEXTUAL_OUTCOME_R15_MODEL_RELEASE)!.modelUsed,'cbb_contextual_outcome_r15');
console.log('PASS measured D1 entrant admission, no arbitrary count quota, exact ID paid stats, full member rendering, invalid/future/missing refusal, unchanged decisions and legacy R15 authority');
