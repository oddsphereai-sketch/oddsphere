import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {nhlReaderStats} from "../app/dev/reader-design-review/site/nhlReaderStats";
import {loadSiteReaderData} from "../app/dev/reader-design-review/site/siteData";
import {siteReviewSample} from "../app/dev/reader-design-review/site/siteSample";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};};
const dir="ops-local/learning-lab/reader-design-review-20261220/",read=(name:string)=>JSON.parse(readFileSync(dir+name+".json","utf8"));
async function main(){
 Object.assign(process.env,{NODE_ENV:"development"});
 const {StatsPanel,ModelPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview");
 const data=await loadSiteReaderData("nhl"),capture=read('nhl-paid-goalie-profiles'),injuries=read('nhl-paid-injuries'),teams=read('nhl-paid-team-metrics'),mp=read('nhl-stored-goalie-stats');
 const before=JSON.stringify({data,capture,injuries,teams,mp});let goalies=0;
 for(const g of data.snapshot.games){
  const sample=siteReviewSample(data,g.id),context=sample.nhlReaderContext!;
  assert(context&&context.goalies.length===2,`${g.id}: both actual published goalies have exact roster-owned profiles`);
  for(const goalie of context.goalies){
   const source=capture.profiles.find((p:{player:{id:number}})=>p.player.id===goalie.playerId);
   const value=(name:string)=>source.stats.find((r:{name:string})=>r.name===name)?.value;
   assert.equal(goalie.metrics.find(m=>m.label==='Save percentage')?.value,`${(value('save_pct')*100).toFixed(1)}%`);
   assert.equal(goalie.metrics.find(m=>m.label==='Goals against average')?.value,value('goals_against_average').toFixed(2));
   assert.equal(goalie.status,source.published.status,"Roster order and GP cannot become starter confirmation");
   assert.equal(goalie.team,source.player.team);goalies++;
  }
  for(const key of ['moneyline','total','first_inning'] as const){
   const html=renderToStaticMarkup(<StatsPanel sample={sample} sport="nhl" marketKey={key}/>);
   assert(html.includes('Goalie matchup')&&html.includes('Save percentage')&&html.includes('Season scoring &amp; special teams'));
   assert(!html.includes('Goalie xGSAA / 60'),"The actual goalie profiles replace the unlabeled default-goalie feature in Stats only");
   const model=renderToStaticMarkup(<ModelPanel sample={sample} sport="nhl" marketKey={key}/>);
   for(const stat of g.markets[key].keyStats)assert(model.includes(stat.label),"Original model rows retain their exact labels and values");
  }
  assert.equal(nhlReaderStats({...g,lockState:'locked'},capture,injuries,teams,mp),undefined);
  assert.equal(nhlReaderStats(g,{...capture,retrievedAt:g.gameStartAt!},injuries,teams,mp),undefined);
  assert.equal(nhlReaderStats(g,{...capture,season:2025},injuries,teams,mp),undefined);
  const wrong=structuredClone(capture);wrong.profiles.forEach((p:{player:{team:string}})=>p.player.team='WRONG');
  assert.equal(nhlReaderStats(g,wrong,injuries,teams,mp)?.goalies.length,0,"No cross-team fallback can borrow a goalie profile");
 }
 assert.equal(JSON.stringify({data,capture,injuries,teams,mp}),before,"No reader/source/locked field is changed");

 console.log(`PASS NHL paid-provider reader: ${data.snapshot.games.length} exact matchups, ${goalies} published goalie profiles, 15 category views, current injuries/team rates, source identity/season/cutoff guards and unchanged original model evidence.`);
}
main().catch(e=>{console.error(e);process.exitCode=1});
