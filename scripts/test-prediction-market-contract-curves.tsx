import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {UnifiedPredictionMarketChart} from "../app/lab/components/daily-edge/UnifiedPredictionMarketChart";
import {recordedMarketContractSeries,unifiedPredictionMarketHistory} from "../app/lab/lib/unifiedPredictionMarketHistory";
import {predictionMarketCurve,predictionMarketObservationAt,type PredictionMarketBookTrail} from "../app/lab/lib/predictionMarketDisplay";
import type {ReaderOutcome} from "../lib/providers/owls/predictionMarketContracts";

// Read-only capture of the reported TEN/LV spread. No credentials, calls or writers.
const fixture=JSON.parse(readFileSync("scripts/fixtures/prediction-market/raiders-titans-contract-curves.json","utf8")) as {capturedAt:number;row:ReaderOutcome;book:PredictionMarketBookTrail};
const original=JSON.stringify(fixture);
const history=unifiedPredictionMarketHistory(fixture.row,fixture.book,fixture.capturedAt);
assert(history.segments.length>30,"reproduce repeated -2.5/-3 returns that fragmented the old chart");
const series=recordedMarketContractSeries(history.quotes);
assert.equal(series.length,2);
assert.equal(series.reduce((n,s)=>n+s.quotes.length,0),history.quotes.length,"retain every unambiguous original observation");
for(const s of series){
 assert(s.quotes.every(q=>q[2]===s.line),"a curve never joins different wagers");
 for(const quote of s.quotes)assert.strictEqual(predictionMarketObservationAt(s.quotes,quote[0]),quote,"inspection retains actual timestamp, odds and handicap");
}
for(const range of ["all","24h"] as const)for(const height of [200,240]){
 const html=renderToStaticMarkup(<UnifiedPredictionMarketChart row={fixture.row} book={fixture.book} context={undefined} bookLabel="LV −3" kind="spread" now={fixture.capturedAt} range={range} height={height}/>);
 const paths=[...html.matchAll(/<path data-sportsbook-line="betmgm" d="([^"]+)" data-quoted-line="([^"]+)" data-contract-current="([^"]+)"/g)];
 assert.equal(paths.length,range==="all"?2:1,"one curve per handicap, not dozens of broken runs");
 for(const [,path,line,current] of paths){
  assert(path.includes(" C"),"smooth bounded cubic price curve");assert(!/NaN|Infinity/.test(path));
  assert.equal(current,line==="-3"?"true":"false");
 }
 assert.match(html,/data-point-line-history="[^"]*" d="M[^\"]* H[^\"]* V/,"actual game line remains a separate discrete step track");
 assert.match(html,/data-kalshi-line/);
 if(range==="all"){
  assert.match(html,/LV −3 · selected line/);assert.match(html,/LV −2.5 · earlier line/);
  assert.equal((html.match(/data-book-odds=/g)??[]).length,history.prices.filter(p=>p[0]>=history.start).length,"all original price observations remain inspectable");
 }
}
// At phone and desktop widths, all exact quote endpoints stay on the smooth
// curves; interpolation is bounded by adjacent observed values (no fake peaks).
for(const width of [248,1060])for(const s of series){
 const x=(at:number)=>(at-history.start)/(history.end-history.start)*width,y=(p:number)=>100-p*100;
 const points=s.quotes.map(([at,price])=>[at,price>0?100/(100+price):-price/(100-price)] as [number,number]);
 const path=predictionMarketCurve(points,x,y).line;
 const commands=[...path.matchAll(/C([^C]+)/g)];
 assert.equal(commands.length,points.length-1);
 commands.forEach((c,i)=>{const [x1,y1,x2,y2,x3,y3]=c[1].trim().split(/[ ,]+/).map(Number);const a=points[i],b=points[i+1];
  assert(x1>=x(a[0])-1e-9&&x2<=x(b[0])+1e-9&&x1<=x2+1e-9,JSON.stringify({x1,x2,a:x(a[0]),b:x(b[0])}));assert.equal(x3,x(b[0]));assert.equal(y3,y(b[1]));
  for(const control of [y1,y2])assert(control>=Math.min(y(a[1]),y(b[1]))&&control<=Math.max(y(a[1]),y(b[1])));
 });
}
assert.equal(JSON.stringify(fixture),original,"raw chart receipt immutable");
const panel=readFileSync("app/lab/components/daily-edge/PredictionMarketPanel.tsx","utf8");
assert.match(panel,/frozen\?<PredictionMarketChart/ ,"frozen records continue through the unchanged legacy renderer");
console.log("PASS Raiders/Titans exact-contract curves: >30 fragments reduced to 2 labeled curves; original prices/times/thresholds, all/24h, phone/desktop geometry, bounded controls, step line history and frozen precedence preserved.");
