import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {loadSiteReaderData} from "../app/dev/reader-design-review/site/siteData";
import {siteReviewSample} from "../app/dev/reader-design-review/site/siteSample";
import {storedHistory} from "../app/dev/reader-design-review/contracts";
import {isRecordedFinal} from "../app/dev/reader-design-review/site/statSupplements";
import type {OriginalArchiveRecord} from "../app/dev/reader-design-review/site/offseasonData";
const dir="ops-local/learning-lab/reader-design-review-20261220/";
const read=(name:string)=>JSON.parse(readFileSync(dir+name+".json","utf8"));
const hash=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};};
async function main(){
 Object.assign(process.env,{NODE_ENV:"development"});const originalFetch=globalThis.fetch;let network=0;
 globalThis.fetch=async()=>{network++;throw Error("Offline archive reader must not request a provider or database")};
 const {StatsPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview"),{OriginalMlbRead,OriginalMlbModel}=await import("../app/dev/reader-design-review/site/OriginalMlbPanels");
 let views=0;const audit=[];
 try{
 for(const [sport,date] of [["mlb","2026-10-27"],["mlb","2026-10-28"],["wnba","2026-10-31"]]){
  const data=await loadSiteReaderData(sport,undefined,true,date),records=read(`offseason-${sport}-records`) as OriginalArchiveRecord[],recordBefore=hash(records),before=hash(data.snapshot);
  assert.equal(data.snapshot.games.length,1);assert.equal(data.snapshot.date,date);assert.equal(data.archive?.providerRequests,0);
  const g=data.snapshot.games[0],sample=siteReviewSample(data,g.id),stored=read(`offseason-${sport}-games`).find((row:{external_id:number})=>row.external_id===g.external_id);
  assert(stored&&isRecordedFinal(stored.status));
  const history=read(`offseason-${sport}-history-source`).rows;
  const originalEvidence=read(`${sport}-locked-evidence`);
  for(const r of records){const old=originalEvidence.find((old:OriginalArchiveRecord)=>old.game_id===r.game_id&&old.market===r.market);assert.deepEqual(r.snapshot_json,old.snapshot_json,"The earlier original locked payload retains exact precedence");}
  for(const side of ["away","home"] as const){
   const rows=storedHistory(sample,side),teamId=stored[`${side}_team_id`];assert.equal(rows.length,10);
   for(const row of rows){assert(Date.parse(row.date!)<Date.parse(g.lockedAt!));assert(history.some((source:{id:number;game_date:string;home_team_id:number;away_team_id:number;home_score:number;away_score:number;status:string})=>source.id!==stored.id&&isRecordedFinal(source.status)&&source.game_date===row.date&&((source.home_team_id===teamId&&source.home_score===row.runsFor&&source.away_score===row.runsAgainst)||(source.away_team_id===teamId&&source.away_score===row.runsFor&&source.home_score===row.runsAgainst))));}
  }
  for(const key of ["moneyline","total","first_inning"] as const){
   const html=renderToStaticMarkup(<StatsPanel sample={sample} sport={sport as "mlb"|"wnba"} marketKey={key}/>);views++;
   assert(!html.includes(">—<")&&!/No verified report|Report not attached/.test(html));
   if(sport==="mlb"){
    const row=sample.archiveMlbRecords![key],raw=row.snapshot_json,member=raw.member_facing_at_lock as Record<string,unknown>,score=raw.predicted_scores_at_lock as {away:number;home:number};
    assert.equal(g.markets[key].modelProb,row.model_probability);assert.equal(g.markets[key].gradePriceAmerican,member.odds_american);assert.equal(g.markets[key].confidence,(member.confidence as number)/100);assert.equal(g.awayStarter,null,"Later actual starters cannot fill an absent original at-lock starter");
    const read=renderToStaticMarkup(<OriginalMlbRead sample={sample} marketKey={key} onOpenModel={()=>{}}/>),model=renderToStaticMarkup(<OriginalMlbModel sample={sample} marketKey={key}/>);views+=2;
    assert(read.includes(String(score.away))&&read.includes(String(score.home)));assert(model.includes("Stored confidence")&&model.includes("Stored model probability"));
    if(key==="first_inning"){assert(!html.includes("Record ·")&&!html.includes("Average scoring margin"),"NRFI history is not whole-game W/L or scoring margin");assert(html.includes("Team first-inning history"));if(date==="2026-10-27")assert(html.includes("Starter 1st-inning ERA")&&html.includes("Starter 1st-inning WHIP"));if(date==="2026-10-28"){assert(!html.includes("no FI sample"),"Unavailable pitcher samples do not become Stats placeholders");assert(model.includes("no FI sample"),"Model retains the literal original missing-sample evidence");assert(read.includes("Toss-Up"));assert(read.includes("Not stored"),"The held null evaluated price cannot be replaced by a quote");}}
    else assert(html.includes("Starter ERA")||html.includes("Lineup"));
   }else assert(!html.includes("NBA")&&!html.includes("possessions / 48"),"NBA stats cannot fill a WNBA archive");
  }
  if(sport==="mlb"){
   const fallback=structuredClone(sample);(fallback.archiveMlbRecords!.first_inning.snapshot_json.auto_factors as Record<string,unknown>).nrfi_used_fallback_era=true;
   const stats=renderToStaticMarkup(<StatsPanel sample={fallback} sport="mlb" marketKey="first_inning"/>),model=renderToStaticMarkup(<OriginalMlbModel sample={fallback} marketKey="first_inning"/>);
   assert(!stats.includes("Starter 1st-inning ERA")&&model.includes("Starter 1st-inning ERA"),"Fallback input stays literal in Model without becoming observed pitcher stats");
  }
  if(sport==="wnba"){const native=read("wnba-native-archive");assert.deepEqual(g,native.payload.games[0],"The original WNBA DTO is not patched or reconstructed");}
  assert.equal(hash(records),recordBefore);assert.equal(hash(data.snapshot),before);audit.push({sport,date,game:g.id,markets:3,originalRecordsUnchanged:true,preLockHistories:2});
 }
 for(const sport of ["mlb","wnba"]){const current=await loadSiteReaderData(sport);assert.equal(current.snapshot.games.length,0);assert(!current.archive,"Reviewing an old game cannot populate today's offseason board");}
 assert.equal(network,0);writeFileSync(dir+"offseason-reader-verification.json",JSON.stringify({checkedAt:new Date().toISOString(),views,networkRequests:network,audit},null,2));
 console.log(`PASS ${views} offseason render views: 3 real stored games, all 3 categories, literal original projections/grades/prices, separate postgame lookups, no current-source overlays and zero network requests.`);
 }finally{globalThis.fetch=originalFetch;}
}
main().catch(error=>{console.error(error);process.exitCode=1});
