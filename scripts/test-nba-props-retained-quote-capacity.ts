/** Production history merge/codec; synthetic quotes, blocked network, no AI. */
import assert from 'node:assert/strict';
import type {SupabaseClient} from '@supabase/supabase-js';
import {NBA_PLAYER_PROPS_OBSERVATION_RELEASE,type NbaPlayerPropPriceObservation} from '../lib/services/nba/nbaPlayerPropsContract';
import {mergeNbaPlayerPropsMarketHistory as merge,encodeNbaPlayerPropsMarketHistoryPayload as encode,decodeNbaPlayerPropsPrivatePayload as decode,readNbaPlayerPropsMarketHistory as read,NBA_PLAYER_PROPS_PRIVATE_STORE_RELEASE as release,NBA_PLAYER_PROPS_PRIVATE_MARKET_MAX_QUOTES as maxQuotes,NBA_PLAYER_PROPS_PRIVATE_MARKET_MAX_OBSERVATIONS as maxRows} from '../lib/services/nba/nbaPlayerPropsPrivateStore';
import type {NbaPlayerPropsMarketHistory} from '../lib/services/nba/nbaPlayerPropsPrivateStore';
globalThis.fetch=async()=>{throw Error('Capacity proof refuses network');};
const day='2026-12-18',at='2026-12-18T12:00:00Z',next='2026-12-18T12:30:00Z';
const quote:NbaPlayerPropPriceObservation={release:NBA_PLAYER_PROPS_OBSERVATION_RELEASE,provider:'owls',providerObservationId:'synthetic',providerEventId:'synthetic-game',canonicalGameId:'nba-bdl:1',canonicalPlayerId:'nba-bdl-player:1',providerPlayerId:'1',playerName:'Synthetic player',playerTeam:'BOS',sportsbook:'synthetic',market:'points',providerMarket:'points',offerType:'over_under',side:'over',line:20.5,americanPrice:-110,observedAt:at,fetchedAt:at,receivedAt:at,isOpening:false,isLive:false,homeTeam:'BOS',awayTeam:'ATL',scheduledStart:'2026-12-19T00:00:00Z'};
async function main(){
 assert.equal(maxQuotes,250000);assert.equal(maxRows,maxQuotes*3);
 const contracts=125001,current=Array.from({length:contracts},(_,i)=>({...quote,providerObservationId:`synthetic-${i}`,providerPlayerId:String(i),canonicalPlayerId:`nba-bdl-player:${i}`}));
 const initial=merge({previous:null,current,slateDate:day,capturedAt:at});
 const confirmations=current.map(q=>({...q,observedAt:next,fetchedAt:next,receivedAt:next}));
 const nextHistory=merge({previous:initial.history,current:confirmations,slateDate:day,capturedAt:next});
 assert.equal(nextHistory.history.observations.length,250002,'Valid confirmations exceed the former total-row cap without adding a contract');
 const originals=new Map(initial.history.observations.map(q=>[q.providerObservationId,q]));
 assert(nextHistory.history.observations.filter(q=>q.observedAt===at).every(q=>q===originals.get(q.providerObservationId)),'Exact original source objects/clocks remain');
 const envelope=await encode(nextHistory.history),decoded=decode<NbaPlayerPropsMarketHistory>(envelope,'market_history');
 assert.deepEqual(decoded,nextHistory.history,'All source fields/order and original/current states survive actual streaming encoding');
 const db=(payload:unknown)=>({from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{payload},error:null})})})})}) as unknown as SupabaseClient;
 assert.deepEqual(await read({client:db(envelope),slateDate:day}),nextHistory.history);
 assert.equal(decode({...envelope,release:'nba_player_props_private_store_2026_11_23_r9_lossless_market_rows'},'market_history'),null,'Old R9 row-table authority cannot expand beyond its original limit');
 const oldPayload=await encode({...initial.history,release:'nba_player_props_private_store_2026_11_23_r9_lossless_market_rows'});
 assert.deepEqual(await read({client:db({...oldPayload,release:'nba_player_props_private_store_2026_11_23_r9_lossless_market_rows'}),slateDate:day}),{...initial.history,release:'nba_player_props_private_store_2026_11_23_r9_lossless_market_rows'},'Genuine original R9 payload stays exact');
 const changed=confirmations.map(q=>({...q,observedAt:'2026-12-18T13:00:00Z',fetchedAt:'2026-12-18T13:00:00Z',americanPrice:-105}));
 const third=merge({previous:nextHistory.history,current:changed,slateDate:day,capturedAt:'2026-12-18T13:00:00Z'});
 assert.equal(third.history.observations.length,contracts*3);
 const fourth=merge({previous:third.history,current:changed.map(q=>({...q,observedAt:'2026-12-18T13:30:00Z',americanPrice:-100})),slateDate:day,capturedAt:'2026-12-18T13:30:00Z'});
 assert.equal(fourth.history.observations.length,contracts*3,'Original three-state trail policy remains bounded');
 assert(fourth.history.observations.filter(q=>q.observedAt===at).every(q=>q===originals.get(q.providerObservationId)));
 assert.throws(()=>merge({previous:null,current:Array.from({length:maxQuotes+1},(_,i)=>({...quote,line:i})),slateDate:day,capturedAt:at}),/contract limit/);
 await assert.rejects(encode({...initial.history,observations:Array(maxRows+1).fill(quote)}),/row limit/);
 assert.equal(envelope.release,release);assert(envelope.uncompressedBytes<=192000000);assert(envelope.compressedBytes<=8000000);
 console.log(JSON.stringify({status:'PASS',contracts,retainedRows:third.history.observations.length,fullCodecRows:250002,originalR9Exact:true,contractAndRowOverflowRefused:true,byteCeilingsUnchanged:true,networkCalls:0,paidCalls:0}));
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
