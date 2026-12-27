import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { recordedMarketQuoteHistory, unifiedPredictionMarketHistory } from "../app/lab/lib/unifiedPredictionMarketHistory";
import { UnifiedPredictionMarketChart } from "../app/lab/components/daily-edge/UnifiedPredictionMarketChart";
import type { PredictionMarketBookTrail } from "../app/lab/lib/predictionMarketDisplay";
import type { ReaderOutcome } from "../lib/providers/owls/predictionMarketContracts";

// Synthetic clocked transitions reproduce the actual failure: today's exact
// number has one quote but this SAME book's earlier market path is retained.
const now=Date.parse("2026-12-18T15:00:00Z"),h=3600000;
const row={team:"HOME",label:"HOME −14.5",probability:.52,asOf:new Date(now).toISOString(),history:[[now-72*h,.45,1],[now-36*h,.48,1],[now,.52,1]]} as ReaderOutcome;
const tape:NonNullable<PredictionMarketBookTrail["marketHistory"]>=[[now-96*h,-110,-12.5],[now-60*h,-108,-13.5],[now-48*h,-110,-14.5],[now-24*h,-108,-15.5],[now-12*h,-108,-16],[now,-110,-15]];
const book:PredictionMarketBookTrail={sportsbook:"fixture_book",line:-15,locked:false,points:[[now,110/210,-110]],marketHistory:tape};
const before=JSON.stringify({row,book});
const full=unifiedPredictionMarketHistory(row,book,now);
assert.equal(full.start,now-72*h);assert.equal(full.end,now);assert.equal(full.kalshi.length,3);assert.equal(full.prices.length,6);
assert.deepEqual(full.quotes,tape);assert.deepEqual(book.points,[[now,110/210,-110]],"old handicaps are never inserted into the exact -15 contract history");
assert.equal(full.segments.length,6);assert(full.segments.every(s=>s.every(p=>p[2]===s[0][2])),"no price segment joins different wagers");
const render=(r:ReaderOutcome,b:PredictionMarketBookTrail,kind:string,range:"all"|"24h"="all")=>renderToStaticMarkup(<UnifiedPredictionMarketChart row={r} book={b} context={undefined} bookLabel={kind==="total"?"Over 54.5":"HOME −15"} kind={kind} now={now} range={range}/>);
const endpoints=(path:string)=>{const p=path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number);return[p[0],p.at(-2)];};
const cases=[
 ["nba","spread",-4.5], ["cbb","total",148.5], ["nfl","spread",10], ["cfb","spread",-15],
 ["nhl","spread",1.5], ["mlb","total",8.5], ["wnba","spread",3.5], ["soccer","total",2.5], ["ucl","total",2.5],
 ["nba","moneyline",null], ["nfl","spread",0],
 ["nba","total",212.5], ["cbb","spread",1.5], ["nfl","total",39.5], ["cfb","total",44.5],
 ["nhl","total",6], ["mlb","spread",1.5], ["wnba","total",161.5],
] as const;
for(const [sport,kind,currentLine] of cases){
 const numbers=kind==="moneyline"?tape.map(()=>null):sport==="nhl"?[-1.5,-1.5,1.5,1.5,1.5,1.5]:
  kind==="total"?[currentLine!+.5,currentLine!,currentLine!-.5,currentLine!,currentLine!+.5,currentLine!]:tape.map(q=>currentLine!+q[2]!+15);
 const data={...book,line:currentLine,marketHistory:tape.map(([at,price],i)=>[at,price,numbers[i]] as [number,number,number|null])};
 const html=render(row,data,kind);
 assert.equal((html.match(/<svg /g)??[]).length,1,`${sport}/${kind}: single shared renderer`);
 const kalshi=html.match(/data-kalshi-line="[^"]*" d="([^"]+)"/)![1];
 const prices=[...html.matchAll(/data-sportsbook-line="fixture_book"[^>]*? d="([^"]+)"/g)].map(m=>m[1]);
 assert.match(html,/data-book-odds=/,`${sport}/${kind}: retained sportsbook observations, including single-quote handicaps`);
 assert.match(html,/data-sportsbook-end/,`${sport}/${kind}: current quote remains visible at the common cutoff`);
 assert.equal(endpoints(kalshi)[1],266);
 assert(prices.every(path=>!(/NaN|Infinity/.test(path))),"all same-handicap curves have finite geometry");
 if(kind!=="moneyline")assert.match(html,/data-point-line-history/);
 const day=render(row,data,kind,"24h");
 assert.match(day,/data-kalshi-line=/,`${sport}/${kind}: selecting 24h keeps Kalshi visible`);
 assert.match(day,/data-book-odds=/,`${sport}/${kind}: selecting 24h keeps the book visible without inventing a curve for a single quote`);
 assert.equal(render(row,data,kind),html,`${sport}/${kind}: returning to full window restores the entire original number path`);
}

const staleBook={...book,points:[[now-90*h,110/210,-110]] as PredictionMarketBookTrail["points"],marketHistory:[[now-96*h,-110,-14],[now-90*h,-110,-15]] as typeof tape};
const separated=render(row,staleBook,"spread");
assert.doesNotMatch(separated,/data-sportsbook-line=/,"no extending a book's expired window into later Kalshi history");
const next={...book,line:-15.5,points:[[now+h,108/208,-108]] as PredictionMarketBookTrail["points"],marketHistory:[...tape,[now+h,-108,-15.5]] as typeof tape};
const advanced=unifiedPredictionMarketHistory({...row,asOf:new Date(now+h).toISOString(),history:[...row.history,[now+h,.53,1]]},next,now+h);
assert.equal(advanced.start,full.start,"another handicap change cannot restart the comparison");assert.equal(advanced.end,now+h);assert.deepEqual(advanced.quotes.slice(0,-1),full.quotes);
assert.equal(unifiedPredictionMarketHistory(row,{...book,locked:true},now).prices.length,1,"locked history does not acquire the new rolling semantics");
const conflict={...book,marketHistory:[...tape,[now-24*h,-110,-18]] as typeof tape};
assert(!recordedMarketQuoteHistory(conflict,now).some(q=>q[0]===now-24*h),"simultaneous different numbers are ambiguous, not a trusted line change");
assert(!recordedMarketQuoteHistory({...book,marketHistory:[...tape,[now+h,-400,-30]]},now).some(q=>q[0]>now));
assert.equal(JSON.stringify({row,book}),before,"every original quote, threshold, timestamp and locked field stays untouched");
console.log("PASS full-number continuity: all nine shared sports, spread/total/ML paths, visible Kalshi and book, common time axis, original thresholds, ambiguity/future rejection and immutable exact/locked histories.");
