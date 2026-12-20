import assert from 'node:assert/strict';
import {cbbCanonicalDisplayPairs,cbbMovementNeedsVerification,cbbVerifiedMovementEntry,verifyCbbMovementFeed,type CbbDisplayPriceRow} from '../lib/services/cbb/cbbVerifiedMovementHistory';
import {mergeCbbReaderEvidence} from '../lib/services/cbb/cbbReaderMarketEvidence';
import type {BookDisplayEntry,BookDisplayFeed} from '../lib/providers/owls/owlsBookDisplayHistory';
import type {DailyEdgeResponse} from '../app/lab/lib/labTypes';
const now=Date.parse('2026-12-20T14:00:00Z'),t=now-3600000;
const entry:BookDisplayEntry={event:123,start:'2026-12-20T23:00:00Z',home:'HOME',away:'AWAY',kind:'moneyline',side:'home',book:'caesars',providerEventId:'ncaab:Away@Home-20261220',checkedAt:new Date(now).toISOString(),observedQuotes:true,opening:null,quotes:[[t-86400000,-1100,null],[t-1800000,-455,null],[t,-292,null]]};
const other:BookDisplayEntry={...entry,side:'away',quotes:[[t-86400000,700,null],[t-1800000,345,null],[t,235,null]]};
function pair(at:number,home=-292,away=235,kind='moneyline',line:number|null=null):CbbDisplayPriceRow[]{return ['home','away'].map((side,i)=>({id:at+i,league:'cbb',provider:'owls',provider_event_id:entry.providerEventId,canonical_event_id:'123',canonical_market_id:`123:${kind}`,market_type:kind,sportsbook:'caesars',selection_key:`123:${kind}:${side}`,american_price:i?away:home,line:i&&line!==null?-line:line,provider_timestamp:new Date(at).toISOString(),fetched_at:new Date(at+100).toISOString(),inserted_at:new Date(at+200).toISOString(),raw_payload_hash:'a'.repeat(64),ingestion_run_id:`run-${at}`}));}
const rows=[...pair(t-1800000,-455,345),...pair(t)];
const longRows=Array.from({length:1900},(_,i)=>pair(t-1900000+i*1000,i===1800?-1100:-292,i===1800?700:235)).flat();
const dense=cbbVerifiedMovementEntry(entry,other,longRows,now);
assert.ok(dense.quotes.length<=128,'verified history must retain the existing per-side persistence cap');
assert.equal(dense.quotes[0][0],t-1900000);assert.deepEqual(dense.quotes.at(-1),entry.quotes.at(-1));
assert.ok(dense.quotes.some(q=>q[1]===-1100),'late real excursion remains, without interpolation');
assert.ok(dense.quotes.every(q=>entry.quotes.some(x=>JSON.stringify(x)===JSON.stringify(q))||longRows.some(r=>r.selection_key.endsWith(':home')&&Date.parse(r.provider_timestamp)===q[0]&&r.american_price===q[1])),'all retained points are actual receipts');
const original=JSON.stringify([entry,other,rows]);
const checked=cbbVerifiedMovementEntry(entry,other,rows,now),opposite=cbbVerifiedMovementEntry(other,entry,rows,now);
assert.deepEqual(checked.quotes.map(q=>q[1]),[-455,-292]);assert.deepEqual(opposite.quotes.map(q=>q[1]),[345,235]);
assert.equal(checked.opening,null);assert.equal(checked.verifiedMovement?.status,'corroborated');
assert.equal(JSON.stringify([entry,other,rows]),original,'raw archived evidence is immutable');
assert.equal(cbbMovementNeedsVerification(entry,now),true);
assert.equal(cbbMovementNeedsVerification({...entry,opening:entry.quotes[0],quotes:[entry.quotes.at(-1)!]},now),true,'an unsupported separate opener cannot bypass the check');
assert.equal(cbbMovementNeedsVerification({...entry,quotes:[[t-1,-300,null],[t,-292,null]]},now),false);
const full=[...pair(t-86400000,-1100,700),...rows];
assert.deepEqual(cbbVerifiedMovementEntry(entry,other,full,now).quotes,entry.quotes,'large movement with exact attributed same-book receipts is preserved');
assert.deepEqual(cbbVerifiedMovementEntry({...entry,opening:entry.quotes[0]},other,full,now).opening,entry.quotes[0],'an explicit provider opening with an exact attributed receipt remains an opening');
assert.equal(cbbVerifiedMovementEntry({...entry,opening:entry.quotes[0]},other,rows,now).opening,null,'unsupported early opening cannot be laundered through a later source');
for(const mutate of [
 (r:CbbDisplayPriceRow)=>({...r,provider:'balldontlie'}),
 (r:CbbDisplayPriceRow)=>({...r,provider_event_id:'wrong-game'}),
 (r:CbbDisplayPriceRow)=>({...r,canonical_event_id:'456'}),
 (r:CbbDisplayPriceRow)=>({...r,canonical_market_id:'123:spread'}),
 (r:CbbDisplayPriceRow)=>({...r,sportsbook:'betmgm'}),
 (r:CbbDisplayPriceRow)=>({...r,raw_payload_hash:''}),
 (r:CbbDisplayPriceRow)=>({...r,ingestion_run_id:''}),
 (r:CbbDisplayPriceRow)=>({...r,inserted_at:new Date(now+1).toISOString()}),
 (r:CbbDisplayPriceRow)=>({...r,provider_timestamp:new Date(now+1).toISOString()}),
 (r:CbbDisplayPriceRow)=>({...r,selection_key:'123:moneyline:draw'}),
]) assert.equal(cbbCanonicalDisplayPairs(entry,rows.map(mutate),now).length,0);
assert.equal(cbbCanonicalDisplayPairs(entry,rows.filter(r=>r.selection_key.endsWith(':home')),now).length,0,'incomplete sides are not evidence');
assert.equal(cbbCanonicalDisplayPairs(entry,[...pair(t),...pair(t,-400,300).map(r=>({...r,ingestion_run_id:'conflict'}))],now).length,0,'ambiguous native clock is excluded');
assert.equal(cbbCanonicalDisplayPairs({...entry,kind:'spread'},pair(t,-110,-110,'spread',-6.5),now).length,1);
assert.equal(cbbCanonicalDisplayPairs({...entry,kind:'spread'},pair(t,-110,-110,'spread',-6.25),now).length,0);
assert.deepEqual(cbbVerifiedMovementEntry(entry,other,[...pair(t-1800000),...pair(t-60000,-400,300)],now).quotes,[entry.quotes.at(-1)],'an older matching price cannot hide a newer contradictory terminal');
const fail=cbbVerifiedMovementEntry(entry,other,[],now);assert.deepEqual(fail.quotes,[entry.quotes.at(-1)]);assert.equal(fail.verifiedMovement?.status,'current_only');
// A source which disagrees with the displayed current quote cannot be spliced in.
assert.deepEqual(cbbVerifiedMovementEntry(entry,other,pair(t,-400,300),now).quotes,[entry.quotes.at(-1)]);
const current={american:-292,line:null,sportsbook:'caesars',observedAt:new Date(t).toISOString(),source:'current_line',label:'current'};
const market={pick:'HOME ML',line:null,priceAmerican:-300,currentPriceAmerican:-292,currentPriceSportsbook:'caesars',currentPriceObservedAt:new Date(t).toISOString(),modelProb:.8,verdict:{key:'lean'},stake:1,oddsTrail:[{...current,american:-1100,observedAt:new Date(t-86400000).toISOString(),label:'move'},current],opposingOddsTrail:{side:'away',label:'AWAY',stops:[{...current,american:700,observedAt:new Date(t-86400000).toISOString(),label:'move'},{...current,american:235}]}};
const board={sport:'cbb',games:[{sport:'cbb',id:'cbb-123',external_id:123,homeTeam:'HOME',awayTeam:'AWAY',gameStartAt:entry.start,lockState:'open',lockedAt:null,projected:{home:80,away:70},markets:{moneyline:market,total:{pick:null},first_inning:{pick:null}}}]} as unknown as DailyEdgeResponse;
const feed={sport:'cbb',rows:[checked,opposite]} as BookDisplayFeed;
const fallback=mergeCbbReaderEvidence(board,null,[],now).games[0].markets.moneyline;
assert.deepEqual(fallback.oddsTrail?.map(q=>q.american),[-292],'feed failure cannot revive the unsupported stored prefix');
assert.deepEqual(fallback.opposingOddsTrail?.stops.map(q=>q.american),[235]);
const after=mergeCbbReaderEvidence(board,feed,[],now),m=after.games[0].markets.moneyline;
assert.ok(!m.oddsTrail?.some(q=>q.american===-1100));assert.ok(!m.opposingOddsTrail?.stops.some(q=>q.american===700),'opposing old prefix cannot re-enter');
for(const field of ['pick','line','priceAmerican','currentPriceAmerican','modelProb','verdict','stake'] as const)assert.deepEqual((m as any)[field],(market as any)[field]);
assert.deepEqual(after.games[0].projected,board.games[0].projected,'no projection/grade/input behavior changes');
for(const g of [{...board.games[0],lockState:'locked',lockedAt:new Date(t).toISOString()},{...board.games[0],lockedAt:new Date(t).toISOString()}]){
 const locked={...board,games:[g]} as DailyEdgeResponse;assert.equal(mergeCbbReaderEvidence(locked,feed,[],now).games[0],g,'locked payload always wins exactly');
}
async function main(){
 let queries=0;
 const db={from:()=>{queries++;const q:any={select:()=>q,eq:()=>q,gte:()=>q,lte:()=>q,order:()=>q,range:()=>q,abortSignal:()=>Promise.resolve({data:rows,error:null})};return q;}} as unknown as Parameters<typeof verifyCbbMovementFeed>[0]['db'];
 const raw={...feed,rows:[entry,other]},bytes=JSON.stringify(raw);
 const result=await verifyCbbMovementFeed({db,feed:raw,now});assert.equal(queries,1,'paired sides share one bounded SELECT');assert.deepEqual(result.rows[0].quotes,checked.quotes);assert.equal(JSON.stringify(raw),bytes);
 const unavailable={from:()=>{throw Error('Unavailable');}} as unknown as typeof db;
 assert.equal((await verifyCbbMovementFeed({db:unavailable,feed:raw,now})).rows[0].verifiedMovement?.status,'current_only','query failure is closed, without changing the current price');
 queries=0;const foreign={...raw,sport:'nba'} as BookDisplayFeed;assert.equal(await verifyCbbMovementFeed({db,feed:foreign,now}),foreign);assert.equal(queries,0,'CBB verifier cannot rewrite another sport');
 console.log('PASS: same-book source continuity, both-side filtering, real large moves, paired native identity/time, current tuple, raw archive and exact locked reader precedence.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
