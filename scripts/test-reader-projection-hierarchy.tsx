import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {getProjection,categoryProjection} from "../app/dev/reader-design-review/readerProjectionValues";
import type {ReviewSample} from "../app/dev/reader-design-review/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const {SelectedRead,ComparisonRows}=await import("../app/dev/reader-design-review/ReaderDesignReview");
 let count=0;
 for(const sport of ["nfl","cfb","nba","cbb","nhl","soccer","ucl"]){
  const sample:ReviewSample=JSON.parse(readFileSync(`ops-local/learning-lab/reader-design-review-20261220/live-${sport}-sample.json`,"utf8")),before=JSON.stringify(sample);
  for(const key of ["moneyline","total","first_inning"] as const){
   const metric=categoryProjection(sample,key),html=renderToStaticMarkup(<SelectedRead sample={sample} marketKey={key}/>);
   assert(html.includes(metric.label));assert(!html.includes("Stored projected score"));assert(html.includes("Evaluated price"));count++;
   if(key==="total"&&sample.game.markets.total.modelTotal!==null)assert.equal(metric.value.split(" ")[0],sample.game.markets.total.modelTotal.toFixed(1));
   if(key==="first_inning"&&!["soccer","ucl"].includes(sport))assert.equal(metric.label,"Score-implied margin");
   if(key==="first_inning"&&["soccer","ucl"].includes(sport))assert.equal(metric.label,"BTTS probability");
  }
  const locked=structuredClone(sample.game);locked.lockState="locked";locked.projected={away:1.23,home:4.56};
  assert.deepEqual(getProjection(locked),locked.projected,"A newer football score outlook cannot replace the exact original locked score");
  const legacy=structuredClone(sample);legacy.archiveMlbRecords={moneyline:{snapshot_json:{predicted_scores_at_lock:{away:3.33,home:3.28}}}} as unknown as NonNullable<ReviewSample["archiveMlbRecords"]>;
  assert.deepEqual(getProjection(legacy.game,legacy,"moneyline"),{away:3.33,home:3.28});
  const table=renderToStaticMarkup(<ComparisonRows game={sample.game} rows={[{label:"Real zero",away:"0",home:""},{label:"Unavailable",away:"",home:""}]}/>);
  assert(table.includes("Real zero")&&table.includes(">0<")&&!table.includes("Unavailable")&&!table.includes("Not reported"));
  assert.equal(JSON.stringify(sample),before);
 }
 console.log(`PASS ${count} sport/category summaries: original locked projection precedence, stored totals, explicitly derived margins, sport-specific units, zero preservation, missing-row omission and immutable payloads.`);
}
main().catch(e=>{console.error(e);process.exitCode=1});
