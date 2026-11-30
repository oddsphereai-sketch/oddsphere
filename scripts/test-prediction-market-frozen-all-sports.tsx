import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {capturePredictionMarketPrelock,readPredictionMarketPrelock,retainPrelockRows,PREDICTION_MARKET_PRELOCK_RELEASE,type PrelockFeed,type PrelockReceipt} from "../lib/providers/owls/predictionMarketPrelock";
import {predictionMarketAllowsStandaloneHistory,predictionMarketVisibleComparison,predictionMarketLockBoundary} from "../app/lab/lib/predictionMarketDisplay";
import {PredictionMarketChart} from "../app/lab/components/daily-edge/PredictionMarketPanel";
import {PREDICTION_MARKET_RELEASE,PREDICTION_MARKET_TARGETS,type PredictionMarketSport} from "../lib/providers/owls/owlsPredictionMarkets";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import type {ReaderMarketMatch} from "../lib/providers/owls/predictionMarketContracts";

const lock=Date.parse("2026-11-30T20:00:00Z"),minute=60_000,iso=(at:number)=>new Date(at).toISOString();
for(const sport of Object.keys(PREDICTION_MARKET_TARGETS) as PredictionMarketSport[]){
 const game={id:`${sport}-1`,external_id:1,sport,awayTeam:"CLE",homeTeam:"ATL",gameStartAt:iso(lock+60*minute),lockedAt:iso(lock),lockState:"locked",
  markets:{moneyline:{pick:"ATL ML",line:null},total:{pick:"Over 47.5",line:47.5},first_inning:{pick:"ATL +2",line:2}}} as DailyEdgeGameDto;
 const market:ReaderMarketMatch={eventTicker:"frozen-event",asOf:iso(lock-minute),source:"Kalshi via OWLS",status:"current",outcomes:[{
  ticker:"frozen-contract",eventTicker:"frozen-event",sideCode:"ATL",team:"Atlanta",label:"ATL",gameDate:"2026-11-30",asOf:iso(lock-minute),
  bid:.49,ask:.51,probability:.5,volume24h:100,totalVolume:1000,
  history:[[lock-10*minute,.48,900],[lock-minute,.5,1000]],historicalCandles:[[lock-120*minute,.47,100]]}]};
 const receipt:PrelockReceipt={event:1,start:game.gameStartAt!,away:"CLE",home:"ATL",key:"moneyline",pick:"ATL ML",kind:"moneyline",side:"home",line:null,
  capturedAt:lock-30_000,market,book:{sportsbook:"caesars",line:null,locked:false,points:[[lock-5*minute,110/210,-110]]}};
 const feed:PrelockFeed={release:PREDICTION_MARKET_PRELOCK_RELEASE,sport,rows:[receipt]};
 const before=JSON.stringify({game,feed});
 const read=readPredictionMarketPrelock(feed,game,"moneyline","home",null,lock+minute)!;
 assert.strictEqual(read,receipt,`${sport}: the original pre-lock receipt wins`);
 const view=predictionMarketVisibleComparison(read.market!.outcomes[0],read.book,lock,predictionMarketAllowsStandaloneHistory(sport,true,true));
 assert.equal(view.standalone,true,`${sport}: one sportsbook quote cannot hide the frozen Kalshi curve`);
 assert.equal(view.comparison.points.at(-1)![1],.5);
 for(const variant of ["desktop","mobile"]){
  const html=renderToStaticMarkup(<section data-layout={variant}><PredictionMarketChart row={read.market!.outcomes[0]} book={view.book} context={undefined} bookLabel="ATL" lockedAt={lock}/></section>);
  assert.match(html,/data-kalshi-line/);assert.match(html,new RegExp(`data-lock-boundary="${lock}"`));
  assert.doesNotMatch(html,/NaN|Infinity|data-sportsbook-line/);
 }
 // Even wildly different post-lock feeds and another day's capture cannot
 // replace any archived quote, probability, price, evidence or checkpoint.
 const later=capturePredictionMarketPrelock(feed,[game],sport,{release:PREDICTION_MARKET_RELEASE,sport,fetchedAt:iso(lock+60*minute),rows:[]},[],null,lock+24*60*minute);
 assert.strictEqual(later.rows[0],receipt);
 assert.strictEqual(readPredictionMarketPrelock(later,game,"moneyline","home",null,lock+24*60*minute),receipt);
 assert.equal(capturePredictionMarketPrelock(null,[game],sport,{release:PREDICTION_MARKET_RELEASE,sport,fetchedAt:iso(lock+minute),rows:[]},[],null,lock+minute).rows.length,0,"never backfill a missing receipt as if it existed at lock");
 for(const changed of [{external_id:2},{awayTeam:"BOS"},{gameStartAt:iso(lock+120*minute)},{markets:{...game.markets,moneyline:{pick:"CLE ML",line:null}}},{lockedAt:iso(receipt.capturedAt-1)}])
  assert.equal(readPredictionMarketPrelock(feed,{...game,...changed} as DailyEdgeGameDto,"moneyline","home",null,lock+minute),null,"exact original identity, selection and timestamp required");
 assert.equal(predictionMarketAllowsStandaloneHistory(sport,true,false),false,"no archive cannot grant historical permission");
 assert.equal(predictionMarketVisibleComparison(market.outcomes[0],receipt.book,NaN,true).comparison.points.length,0);
 const postLock={...market.outcomes[0],asOf:iso(lock+minute),history:[...market.outcomes[0].history,[lock+minute,.99,9000] as [number,number,number]]};
 assert.ok(predictionMarketVisibleComparison(postLock,null,lock,true).comparison.points.every(p=>p[0]<=lock));

 // Protect a currently displayed lock against a flood of later games and
 // obsolete alternate picks, within the original sport-specific row ceiling.
 const limit=sport==="cbb"||sport==="cfb"?3000:450;
 const alternates=Array.from({length:limit+2},(_,i)=>({...receipt,event:100+i,start:iso(lock+(i+1)*60*minute),pick:`obsolete ${i}`}));
 const kept=retainPrelockRows([...alternates,receipt],[game],sport,lock+minute);
 assert.equal(kept.length,limit);assert.ok(kept.includes(receipt),`${sport}: current frozen tuple cannot be evicted by later games`);
 assert.equal(JSON.stringify({game,feed}),before,"all original locked payloads and archived evidence remain byte-for-byte exact");
}
const panel=readFileSync("app/lab/components/daily-edge/PredictionMarketPanel.tsx","utf8");
assert.match(panel,/lockedAt=predictionMarketLockBoundary\(game,Math.max\(observedAt,Number.isFinite\(authoritativeLock\)/,"receipt fetch time cannot postpone a known lock");
assert.match(panel,/if\(frozen\)query.set\("freeze"/,"entering a lock invalidates the unlocked request/cache key");
assert.match(panel,/data-chart-locked-at/);
const lagged={lockState:"locked",lockedAt:iso(lock),gameStartAt:iso(lock+60*minute)} as DailyEdgeGameDto;
assert.equal(predictionMarketLockBoundary(lagged,lock+minute),lock);
assert.ok(Number.isNaN(predictionMarketLockBoundary(lagged,lock-minute)),"reproduce the old stale-receipt clock failure");
console.log("All-sport frozen charts: original receipt precedence, visible curves, lock ceilings, no future refresh/reconstruction, transition cache isolation and protected retention passed");
