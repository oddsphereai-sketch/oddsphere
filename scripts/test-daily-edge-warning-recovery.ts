import assert from 'node:assert/strict';
import {parseOwlsPredictionMarkets,mergePredictionMarketFeeds,PREDICTION_MARKET_RELEASE,type PredictionMarketFeed} from '../lib/providers/owls/owlsPredictionMarkets';
import {trackingRefreshFailureMessage} from '../lib/services/trackingRefreshHealth';
import {cbbUnconfirmedTipGameIds} from '../lib/services/cbb/cbbUnconfirmedTipSchedule';
import {applyCbbScheduleCoverage,type CbbRollingSchedule} from '../lib/services/cbb/cbbRollingSchedule';
import type {CbbGame} from '../lib/cbb/types';
import type {EspnCbbEvent} from '../lib/cbb/dataset';

const now=Date.parse('2026-12-29T16:00:00Z');
const empty={success:true,meta:{source:'kalshi-v2',cached:false,status:'no-data',timestamp:new Date(now).toISOString()},data:{}};
const parsed=parseOwlsPredictionMarkets(empty,'ucl',now)!;
assert(parsed);assert.deepEqual(parsed.rows,[]);
for(const body of [
 {...empty,success:false},
 {...empty,data:{unexpected:{}}},
 {...empty,meta:{...empty.meta,cached:true}},
 {...empty,meta:{...empty.meta,status:'ok'}},
 {...empty,meta:{...empty.meta,source:'unverified'}},
 {...empty,meta:{...empty.meta,ageSeconds:-1}},
 {...empty,meta:{...empty.meta,cacheTimestamp:'invalid'}},
 {...empty,meta:{...empty.meta,timestamp:new Date(now-11*60_000).toISOString()}},
 {...empty,meta:{...empty.meta,timestamp:new Date(now+61_000).toISOString()}},
])assert.equal(parseOwlsPredictionMarkets(body,'ucl',now),null,'Empty receipts cannot bypass cache, clock, success or source checks');
const previous:PredictionMarketFeed={release:PREDICTION_MARKET_RELEASE,sport:'ucl',fetchedAt:new Date(now-60_000).toISOString(),rows:[{
 ticker:'KXUCLGAME-26DEC29AB-A',eventTicker:'KXUCLGAME-26DEC29AB',sideCode:'A',team:'A',gameDate:'2026-12-29',bid:.4,ask:.42,probability:.41,volume24h:5,totalVolume:10,asOf:new Date(now-60_000).toISOString(),history:[[now-60_000,.41,10]],
}]};
const frozen=JSON.stringify(previous);const merged=mergePredictionMarketFeeds(previous,parsed,now);
assert.deepEqual(merged.rows,previous.rows,'An empty receipt cannot rewrite retained quotes, histories or their clocks');assert.equal(JSON.stringify(previous),frozen);

const summary={totals:{errors:2} as never,perDate:[{date:'2026-12-29',errors:['pipeline failed']}] as never,globalErrors:['repair failed']};
assert.equal(trackingRefreshFailureMessage(summary),'tracking_refresh_errors:2:2026-12-29: pipeline failed; repair failed');
assert.equal(trackingRefreshFailureMessage({...summary,totals:{errors:0} as never}),null);
assert(trackingRefreshFailureMessage({...summary,globalErrors:['x'.repeat(5000)]})!.length<=1800);
assert.match(trackingRefreshFailureMessage({...summary,perDate:[],globalErrors:[]})!,/details unavailable/);

const game:CbbGame={id:10885396,date:'2027-01-02T05:00:00Z',season:2026,status:'pre',status_state:'scheduled',period:0,home_score:0,away_score:0,
 home_team:{id:203,conference_id:17,name:'Bears',full_name:'Morgan State Bears',college:'Morgan State',abbreviation:'MORG'},
 visitor_team:{id:202,conference_id:17,name:'Hawks',full_name:'Maryland Eastern Shore Hawks',college:'Maryland Eastern Shore',abbreviation:'UMES'}};
const event:EspnCbbEvent={id:'401925845',date:game.date,competitions:[{neutralSite:false,timeValid:false,competitors:[
 {homeAway:'home',team:{id:'2415',displayName:game.home_team.full_name}},{homeAway:'away',team:{id:'2379',displayName:game.visitor_team.full_name}},
]}]};
const evidence=new Map([['2027-01-02',{events:[event],fetchedAt:new Date(now-1_000).toISOString()}]]);
const before=JSON.stringify({game,event});
assert.deepEqual(cbbUnconfirmedTipGameIds([game],evidence,new Set(),new Date(now).toISOString()),[game.id]);
assert.deepEqual(cbbUnconfirmedTipGameIds([game],evidence,new Set([game.id]),new Date(now).toISOString()),[],'Already published, quarantined and locked IDs never enter the schedule path');
for(const bad of [
 {...event,competitions:[{...event.competitions[0],timeValid:true}]},
 {...event,competitions:[{...event.competitions[0],timeValid:undefined}]},
 {...event,date:'2027-01-02T06:00:00Z'},
 {...event,competitions:[{...event.competitions[0],competitors:[...event.competitions[0].competitors].reverse().map(x=>({...x,homeAway:x.homeAway==='home'?'away':'home'}))}]},
])assert.deepEqual(cbbUnconfirmedTipGameIds([game],new Map([['2027-01-02',{...evidence.get('2027-01-02')!,events:[bad]}]]),new Set(),new Date(now).toISOString()),[]);
assert.deepEqual(cbbUnconfirmedTipGameIds([game],new Map([['2027-01-02',{...evidence.get('2027-01-02')!,events:[event,event]}]]),new Set(),new Date(now).toISOString()),[],'Ambiguous official fixtures stay excluded');
assert.deepEqual(cbbUnconfirmedTipGameIds([{...game,status:'post'}],evidence,new Set(),new Date(now).toISOString()),[]);
assert.deepEqual(cbbUnconfirmedTipGameIds([game],evidence,new Set(),new Date(now-2_000).toISOString()),[],'Future receipt cannot authorize schedule admission');
assert.equal(JSON.stringify({game,event}),before);
const schedule={games:[{externalId:game.id,gameStartAt:game.date}]} as CbbRollingSchedule;
const visible=applyCbbScheduleCoverage(schedule,{eligibleGameIds:[game.id],modelEligibleGameIds:[],unconfirmedTipGameIds:[game.id]});
assert.equal(visible.games[0].timeConfirmed,false);assert.equal(visible.games[0].gameStartAt,game.date);assert(!('markets' in visible.games[0]));assert(!('timeConfirmed' in schedule.games[0]));
console.log('PASS warning recovery: real empty receipt, retained quote immutability, persisted failure diagnostics, exact D1 TBD schedule without invented forecasts or locks');
