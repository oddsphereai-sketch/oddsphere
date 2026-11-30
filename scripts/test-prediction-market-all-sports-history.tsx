import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {PredictionMarketChart,RecordedSportsbookHistory} from "../app/lab/components/daily-edge/PredictionMarketPanel";
import {predictionMarketAllowsStandaloneHistory,predictionMarketVisibleComparison,type PredictionMarketBookTrail} from "../app/lab/lib/predictionMarketDisplay";

// Retained November 30 BOS–DAL observations. Caesars first quotes the newly
// selected +2 AFTER the latest historical candle and BEFORE the live receipts.
// Their comparison has no duration, even though the Kalshi curve is genuine.
const row={ticker:"derived:KXNBASPREAD-26NOV30BOSDAL-BOS2|KXNBASPREAD-26NOV30BOSDAL-BOS3",eventTicker:"KXNBASPREAD-26NOV30BOSDAL",
 sideCode:"BOS",team:"DAL +2",label:"DAL +2",gameDate:"2026-11-30",bid:null,ask:null,probability:.4947916666666667,volume24h:27650.8,totalVolume:27902.4,
 asOf:"2026-11-30T20:50:19.449Z",historyFrom:"2026-11-30T04:59:26.922Z",
 history:[[1796071498933,.4947916666666667,27669.4],[1796071819449,.4947916666666667,27902.4]] as [number,number,number|null][],
 historicalCandles:[[1796014860000,.44845360824742275,0],[1796059800000,.4684210526315789,null],[1796060700000,.4684210526315789,null]] as [number,number,number|null][]};
const book:PredictionMarketBookTrail={sportsbook:"caesars",line:2,locked:false,
 points:[[1796070602864,110/210,-110]],marketHistory:[[1796015513000,-110,3.5],[1796067722433,-110,1.5],[1796070602864,-110,2]]};
const original=JSON.stringify({row,book});
const old=predictionMarketVisibleComparison(row,book,undefined,false);
assert.equal(old.shared,false);
assert.equal(old.standalone,false);
for(const sport of ["nba","nhl","mlb","wnba","soccer","ucl","nfl","cfb","cbb"]){
 const visible=predictionMarketVisibleComparison(row,book,undefined,predictionMarketAllowsStandaloneHistory(sport,false,false));
 assert.equal(visible.standalone,true,`${sport}: one sportsbook quote cannot hide recorded Kalshi history`);
 assert.equal(visible.shared,false);
 assert.equal(visible.book,null,"separate windows cannot be portrayed as a shared price history");
 assert.equal(visible.comparison.points.length,5);
 const chart=renderToStaticMarkup(<PredictionMarketChart row={row} book={visible.book} context={undefined} bookLabel="DAL +2"/>);
 assert.match(chart,/data-kalshi-line/);
 assert.doesNotMatch(chart,/data-sportsbook-line|NaN|Infinity/);
}
const separate=renderToStaticMarkup(<RecordedSportsbookHistory book={book} label="DAL +2"/>);
assert.match(separate,/data-sportsbook-line="caesars"/);
assert.match(separate,/single quote/);
assert.match(separate,/data-observed-at="1796070602864"/);
assert.doesNotMatch(separate,/data-kalshi-line/);

// A real two-source window keeps exactly the previous comparison. Missing or
// single-point Kalshi data never manufactures a trend; absent books stay absent.
const sharedBook={...book,points:[[1796014860000,110/210,-110],[1796071819449,110/210,-110]] as [number,number,number][]};
assert.deepEqual(predictionMarketVisibleComparison(row,sharedBook,undefined,true),predictionMarketVisibleComparison(row,sharedBook,undefined,false));
assert.equal(predictionMarketVisibleComparison({...row,history:[],historicalCandles:[]},book,undefined,true).standalone,false);
assert.equal(predictionMarketVisibleComparison({...row,history:row.history.slice(-1),historicalCandles:[]},book,undefined,true).standalone,false);
assert.equal(predictionMarketVisibleComparison(row,null,undefined,true).book,null);

// Preserve every existing frozen sport policy, even when an auxiliary receipt
// exists. No NBA/other legacy lock is reinterpreted by this presentation fix.
for(const sport of ["nba","nhl","mlb","wnba","soccer","ucl","cbb"])
 for(const receipt of [false,true])for(const historical of [false,true]){
  assert.equal(predictionMarketAllowsStandaloneHistory(sport,true,receipt,historical),false);
  const boundary=1796070602864;
  const frozen=predictionMarketVisibleComparison(row,{...book,locked:true},boundary,predictionMarketAllowsStandaloneHistory(sport,true,receipt,historical));
  assert.deepEqual(frozen,predictionMarketVisibleComparison(row,{...book,locked:true},boundary,false));
 }
assert.equal(predictionMarketVisibleComparison(row,book,NaN,true).comparison.points.length,0,"unprovable lock cannot expose later quotes");
assert.equal(JSON.stringify({row,book}),original,"original source timestamps, probabilities, prices and lines stay exact");
console.log("All-sport Kalshi history: actual BOS–DAL gap, separate sources, shared-window parity, truthful absence and frozen precedence passed");
