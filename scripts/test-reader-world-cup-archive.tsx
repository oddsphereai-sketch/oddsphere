import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {ReviewSample} from "../app/lab/components/daily-edge/reader/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})}};
async function main(){
 const data=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/world-cup-final-reader.json","utf8")) as {samples:ReviewSample[]};
 const sample=data.samples[0],before=JSON.stringify(sample),g=sample.game;
 assert.equal(g.external_id,177);assert.equal(g.lockState,"locked");
 const keys=["moneyline","total","first_inning","double_chance"] as const;
 const original=["match_result","total","btts","double_chance"];
 const freeze=(v:unknown)=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}};freeze(sample);
 const {MarketPanel,ModelPanel,StatsPanel,SelectedRead}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
 for(const [i,key] of keys.entries()){
  const row=sample.originalRecords!.find(r=>r.market===original[i])!,s=row.snapshot_json,m=key==="double_chance"?g.soccerDoubleChanceMarket!:g.markets[key];
  const decision=s.decision as {grade:string};
  assert.equal(m.verdict.label,decision.grade,"Original legacy grade cannot be reinterpreted as a current grade");
  assert.equal(m.modelProb,(row as unknown as {model_probability:number}).model_probability);
  assert.equal(m.gradePriceAmerican,(row as unknown as {odds_american:number}).odds_american);
  for(const Panel of [MarketPanel,StatsPanel,ModelPanel])assert(renderToStaticMarkup(<Panel sample={sample} sport="soccer" marketKey={key}/>).length>100);
  assert(renderToStaticMarkup(<SelectedRead sample={sample} marketKey={key}/>).includes(decision.grade));
 }
 assert.equal(g.markets.total.verdict.label,"Watchlist","Historical Total must not inherit the native assembler's newer No Play label");
 assert.equal(g.markets.first_inning.verdict.label,"Market-Aligned");
 for(const rows of Object.values(sample.history))for(const row of rows)assert(Date.parse(row.date!)<Date.parse(g.lockedAt!));
 assert.equal(JSON.stringify(sample),before);
 console.log("PASS World Cup final: all four original locked categories, 12 panels, exact probabilities/prices/legacy grade labels, tournament pre-lock histories and immutable stored payloads.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
