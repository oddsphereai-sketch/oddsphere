import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import type {DailyEdgeGameDto} from '../app/lab/lib/labTypes';
import {accumulateNflPublishedQuotes,accumulateCbbPublishedQuotes,captureOwlsBookDisplayHistory,bookDisplayTrail,isBookDisplayFeed,BOOK_DISPLAY_HISTORY_RELEASE,NFL_PUBLISHED_BOOK_HISTORY_RELEASE,type BookDisplayFeed} from '../lib/providers/owls/owlsBookDisplayHistory';
import {PREDICTION_MARKET_PRELOCK_RELEASE,type PrelockFeed} from '../lib/providers/owls/predictionMarketPrelock';
import {publicMarketDisplayHistory,publicMarketDisplayBook} from '../app/lab/lib/publicMarketDisplayTrail';
import {predictionMarketVisibleComparison} from '../app/lab/lib/predictionMarketDisplay';
import {PredictionMarketChart} from '../app/lab/components/daily-edge/PredictionMarketPanel';
import type {OwlsInsightClient} from '../lib/providers/owls/owlsInsightClient';

const now=Date.parse('2026-12-17T19:00:00Z'),earlier=now-30*60000,iso=(at:number)=>new Date(at).toISOString();
const stop=(line:number|null,american:number,at=now-60000)=>({line,american,observedAt:iso(at),sportsbook:'caesars',label:'current' as const,source:'current_line' as const});
const game={id:'nfl-1',external_id:1,sport:'nfl',awayTeam:'SF',homeTeam:'LAC',gameStartAt:'2026-12-18T01:15:00Z',lockState:'open',lockedAt:null,markets:{
 moneyline:{pick:'SF',line:null,currentPriceAmerican:-600,currentPriceSportsbook:'caesars',oddsTrail:[stop(null,-600)],opposingOddsTrail:{side:'home',label:'LAC',stops:[stop(null,450)]}},
 total:{pick:'Over 51',line:51,currentPriceAmerican:-107,currentPriceSportsbook:'caesars',oddsTrail:[stop(51,-107)],opposingOddsTrail:{side:'under',label:'Under',stops:[stop(51,-113)]}},
 first_inning:{pick:'LAC +10',line:10,currentPriceAmerican:-106,currentPriceSportsbook:'caesars',oddsTrail:[stop(10,-106)],opposingOddsTrail:{side:'away',label:'SF -10',stops:[stop(-10,-114)]}},
}} as unknown as DailyEdgeGameDto;
const old={event:1,start:game.gameStartAt!,away:'SF',home:'LAC',key:'first_inning' as const,pick:'LAC +10',kind:'spread',side:'home',line:10,capturedAt:earlier+10000,market:null,book:{sportsbook:'caesars',line:10,locked:false,points:[[earlier,106/206,-106]] as [number,number,number][]}};
const archive:PrelockFeed={release:PREDICTION_MARKET_PRELOCK_RELEASE,sport:'nfl',rows:[{...old,checkpoints:[{...old,capturedAt:now-20000}]}]};
const feed:BookDisplayFeed={release:BOOK_DISPLAY_HISTORY_RELEASE,sport:'nfl',fetchedAt:iso(now),eventsAt:iso(now),events:[{eventId:'nfl:SF@LAC-20261218',away_team:'San Francisco 49ers',home_team:'Los Angeles Chargers',commence_time:game.gameStartAt!,bookmakers:[{key:'caesars',last_update:iso(now),markets:[{key:'h2h'},{key:'spreads'},{key:'totals'}]}]}],rows:[],budget:{day:'2026-12-17',history:48,discovery:12}};

async function main(){
 const original=JSON.stringify({game,feed,archive});
 const before=publicMarketDisplayBook(game.markets.first_inning)!;
 const outcome={ticker:'fixture',eventTicker:'fixture',sideCode:'LAC',team:'Los Angeles Chargers',gameDate:'2026-12-17',label:'LAC +10',side:'home' as const,bid:.50,ask:.51,probability:.505,asOf:iso(now),volume24h:10,totalVolume:10,history:[[earlier-60000,.49,null],[earlier+60000,.5,null],[now,.505,null]] as [number,number,number|null][]};
 assert.equal(predictionMarketVisibleComparison(outcome,before,undefined,true).standalone,true,'one real current-line quote cannot invent shared history');
 const captured=accumulateNflPublishedQuotes(feed,[game],archive,now);
 assert.equal(captured.nflObservedQuoteRelease,NFL_PUBLISHED_BOOK_HISTORY_RELEASE);
 assert.equal(captured.rows.length,6,'both sides of all three NFL markets retain their original observations');
 assert.ok(isBookDisplayFeed(captured,'nfl'));
 const spread=captured.rows.find(r=>r.kind==='spread'&&r.side==='home')!;
 assert.deepEqual(spread.quotes,[[earlier,-106,10],[now-60000,-106,10]],'real unchanged confirmations retain two actual timestamps; capture/check times add no quote');
 assert.equal(spread.opening,null,'an earlier observation is never promoted to a provider opening');
 const sourceClock=structuredClone(game);sourceClock.markets.first_inning.currentPriceObservedAt=iso(earlier);
 const sourceTape=accumulateNflPublishedQuotes(feed,[sourceClock],null,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!;
 assert.deepEqual(sourceTape.quotes,[[earlier,-106,10],[now-60000,-106,10]],'an explicitly stored matching provider quote and its real current confirmation keep both original clocks');
 for(const change of [{currentPriceObservedAt:iso(now+1)},{currentPriceObservedAt:iso(now)},{currentPriceAmerican:-110},{currentPriceSportsbook:'fanduel'},{line:10.5}]){
  const bad=structuredClone(sourceClock);Object.assign(bad.markets.first_inning,change);
  const actual=accumulateNflPublishedQuotes(feed,[bad],null,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!;
  assert.equal(actual.quotes.some(q=>q[0]===earlier),false,'unmatched price/book/line or future provider clock cannot establish a historical quote');
 }
 const book=publicMarketDisplayHistory(before,bookDisplayTrail(spread,10))!;
 const visible=predictionMarketVisibleComparison(outcome,book,undefined,true);
 assert.equal(visible.shared,true,'the two real same-line observations restore the shared window');
 const html=renderToStaticMarkup(<PredictionMarketChart row={outcome} book={visible.book} context={undefined} bookLabel="LAC +10"/>);
 assert.match(html,/data-kalshi-line/);assert.match(html,/data-sportsbook-line="caesars"/);assert.doesNotMatch(html,/NaN|Infinity/);
 assert.deepEqual(accumulateNflPublishedQuotes(captured,[game],archive,now).rows,captured.rows,'repeated display cycles cannot manufacture timestamps or grow identical history');
 let requests=0;const client={odds(){requests++;throw Error('no discovery allowance');},get(){requests++;throw Error('no history allowance');}} as unknown as OwlsInsightClient;
 const production=await captureOwlsBookDisplayHistory(feed,[game],'nfl',client,now,1,archive);
 assert.equal(requests,0);assert.equal(production.requests,0);assert.deepEqual(production.feed.rows,captured.rows,'normal scheduled path retains quotes even with exhausted history/reserve budgets');
 assert.deepEqual(production.feed.budget,feed.budget);
 const locked={...game,lockState:'locked' as const,lockedAt:iso(now-120000)};
 for(const blocked of [locked,{...game,lockState:'locking' as const},{...game,lockedAt:iso(now-120000)},{...game,gameStartAt:iso(now+30*60000)}])
  assert.deepEqual(accumulateNflPublishedQuotes(feed,[blocked],archive,now).rows,feed.rows,'locked/locking/T60 payloads cannot acquire new chart semantics');
 assert.strictEqual(publicMarketDisplayHistory({...before,locked:true},book)?.points,before.points,'locked reader keeps its exact original quote array');
 const wrong={...archive,rows:[{...old,event:2,checkpoints:[{...old,away:'OTHER'}]}]};
 assert.equal(accumulateNflPublishedQuotes(feed,[game],wrong,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!.quotes.length,1,'other-event/other-team archives cannot enter a chart');
 const future={...archive,rows:[{...old,capturedAt:now+1,checkpoints:[]}]};
 assert.equal(accumulateNflPublishedQuotes(feed,[game],future,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!.quotes.length,1);
 for(const changed of [{pick:''},{pick:'SF -10'},{pick:'LAC +10.5'},{side:'away'}]){
  const unproven={...archive,rows:[{...old,...changed,checkpoints:[]}]};
  assert.equal(accumulateNflPublishedQuotes(feed,[game],unproven,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!.quotes.length,1,'legacy forecast-only, wrong-side or wrong-line archive cannot be reinterpreted');
 }
 const legacyWinner={...archive,rows:[{...old,key:'moneyline' as const,kind:'moneyline',pick:'',side:'away',line:null,book:{sportsbook:'fanduel',line:null,locked:false,points:[[earlier,100/630,530]] as [number,number,number][]},checkpoints:[]}]};
 assert.equal(accumulateNflPublishedQuotes(feed,[game],legacyWinner,now).rows.some(r=>r.book==='fanduel'),false,'a forecast-only legacy moneyline cannot assign an unproven price to the winner');
 const next=structuredClone(game);next.markets.first_inning.oddsTrail![0].observedAt=iso(now+1);
 assert.equal(accumulateNflPublishedQuotes(feed,[next],null,now).rows.some(r=>r.kind==='spread'&&r.side==='home'),false,'future source clocks stay refused');
 const alternate={...archive,rows:[{...old,line:10.5,pick:'LAC +10.5',book:{...old.book,line:10.5,points:[[earlier,.5,-100]] as [number,number,number][]}}]};
 const variants=accumulateNflPublishedQuotes(feed,[game],alternate,now).rows.find(r=>r.kind==='spread'&&r.side==='home')!;
 assert.equal(bookDisplayTrail(variants,10)!.points.length,1,'earlier handicap never enters the new exact-line curve');
 assert.deepEqual(bookDisplayTrail(variants,10)!.marketHistory!.map(q=>q[2]),[10.5,10],'line history retains both genuine handicaps separately');
 for(const sport of ['cbb','cfb','nba'] as const){const other={...feed,sport};assert.strictEqual(accumulateNflPublishedQuotes(other,[game],archive,now),other);}
 assert.strictEqual(accumulateCbbPublishedQuotes(feed,[game],archive,now),feed,'the original CBB entry point retains exact NFL bypass');
 const crowded={...feed,rows:Array.from({length:450},(_,i)=>({...spread,event:i+100}))};
 assert.throws(()=>accumulateNflPublishedQuotes(crowded,[game],archive,now),/bounded capacity/);
 assert.equal(JSON.stringify({game,feed,archive}),original,'no original game, forecast, grade, price, timestamp or archive was mutated');
 console.log('PASS NFL observed chart capture: exhausted-budget production path, unchanged confirmations, shared comparison, exact source times/lines/sides, bounds, writer immutability and locked reader precedence');
}
void main();
