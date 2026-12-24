import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {customerStatText} from "../app/lab/components/daily-edge/reader/customerStatText";
import type {ReviewDataset,ReviewSample} from "../app/lab/components/daily-edge/reader/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
const vendors=/BALLDONTLIE|BALL DON.T LIE|SportsDataverse|SportsDataIO|MoneyPuck|Playbook API|SharpAPI|\bESPN\b/i;
const visible=(html:string)=>html.replace(/<[^>]*>/g," ");
async function main(){
 const {StatsPanel,ModelPanel}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
 const {MARKETING_DEMO_SPORTS,marketingDemoPreview,marketingDemoSample}=await import("../app/lab/components/daily-edge/reader/marketingDemoData");
 const sources=MARKETING_DEMO_SPORTS.map(sport=>{const demo=marketingDemoPreview(sport);return {sport,samples:demo.snapshot.games.map(game=>marketingDemoSample(game,sport,demo.snapshot.as_of,"moneyline"))}});
 const capture="ops-local/learning-lab/reader-design-review-20261220/review.json";
 if(existsSync(capture))sources.push(...(JSON.parse(readFileSync(capture,"utf8")) as ReviewDataset).sports as typeof sources);
 let cases=0;
 for(const source of sources)for(const sample of source.samples){
  const before=JSON.stringify(sample);
  for(const marketKey of ["moneyline","total","first_inning"] as const){
   const stats=visible(renderToStaticMarkup(<StatsPanel sample={sample} sport={source.sport} marketKey={marketKey}/>));
   const model=visible(renderToStaticMarkup(<ModelPanel sample={sample} sport={source.sport} marketKey={marketKey}/>));
   assert(!vendors.test(stats),`${source.sport}/${marketKey} stats: provider names are internal`);
   assert(!vendors.test(model),`${source.sport}/${marketKey} model: provider names are internal`);
   assert(!model.includes("Complete selected-market payload"));cases++;
  }
  assert.equal(JSON.stringify(sample),before,"Attribution presentation never edits stored or locked records");
 }
 const base=sources.find(source=>source.sport==="cbb")!.samples[0];
 const provenanceRow={label:"Field goal percentage",away:"44.1%",home:"42.3%",note:"ESPN · same season"};
 const sample:ReviewSample={...base,historyNotice:"BALLDONTLIE · recent completed games",seasonTeamStats:{source:"BALLDONTLIE · full season",season:2026,retrievedAt:base.asOf,rows:[provenanceRow]}};
 const before=JSON.stringify(sample),stats=visible(renderToStaticMarkup(<StatsPanel sample={sample} sport="cbb" marketKey="moneyline"/>));
 assert(!vendors.test(stats));assert(/full season/i.test(stats)&&stats.includes("44.1%"));
 assert(sample.seasonTeamStats!.source.includes("BALLDONTLIE"),"Provider tracking stays in the original source data");
 assert.equal(JSON.stringify(sample),before);
 assert.equal(customerStatText("MoneyPuck · all situations · 18 games"),"all situations · 18 games");
 assert.equal(customerStatText("Temple Owls and Rice Owls"),"Temple Owls and Rice Owls","A supplier label must never erase a team's mascot");
 assert.equal(customerStatText("Caesars · DraftKings · FanDuel · Kalshi"),"Caesars · DraftKings · FanDuel · Kalshi","Market identities are useful customer context, not supplier attribution");
 console.log(`PASS customer attribution: ${cases} sport/category views, provider-neutral labels, timestamps/sample details retained, diagnostics internal and source payloads unchanged.`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
