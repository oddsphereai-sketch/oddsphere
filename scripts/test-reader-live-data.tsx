import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {ReviewSample,ReviewSport} from "../app/dev/reader-design-review/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const {StatsPanel,ModelPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview");
 const hash=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");let views=0;
 for(const sport of ["nfl","cfb","nba","cbb","nhl","soccer","ucl"]as ReviewSport[]){
  const sample:ReviewSample=JSON.parse(readFileSync(`ops-local/learning-lab/reader-design-review-20261220/live-${sport}-sample.json`,"utf8"));
  const before=hash(sample.game);assert.equal(before,sample.payloadSha256,"Current sample retains exact authoritative game bytes");
  for(const key of ["moneyline","total","first_inning"]as const){
   const stats=renderToStaticMarkup(<StatsPanel sample={sample} sport={sport} marketKey={key}/>),model=renderToStaticMarkup(<ModelPanel sample={sample} sport={sport} marketKey={key}/>);
   assert(stats.length>400);assert(!stats.includes(">—<"),`${sport}/${key}: missing facts cannot become empty rows`);assert(!model.includes("Complete selected-market payload"),"Raw supplier diagnostics stay out of the member reader");
   const diagnostics=renderToStaticMarkup(<ModelPanel sample={sample} sport={sport} marketKey={key} diagnostics/>);assert(diagnostics.includes("Complete selected-market payload"),"Original raw data remains available for internal review");
   assert.equal(hash(sample.game),before,"Stats and Model cannot rewrite original locked or open game fields");views+=2;
  }
  if(sport==="nfl")assert(sample.nflContext?.quarterbacks.length);
  if(sport==="cfb")assert(sample.cfbPassingContext?.teams.length===2);
  if(sport==="nba")assert(sample.seasonTeamStats?.additionalGroups?.length);
 }
 console.log(`PASS ${views} current-source Stats/Model renders across seven sports/competitions: authoritative game hashes preserved; available real stats rendered; missing-value rows omitted.`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
