import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {ReviewSample} from "../app/lab/components/daily-edge/reader/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const {marketingDemoPreview,marketingDemoSample}=await import("../app/lab/components/daily-edge/reader/marketingDemoData");
 const {NflStats}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
 const demo=marketingDemoPreview("nfl"),game=structuredClone(demo.snapshot.games[0]);
 for(const market of Object.values(game.markets))market.keyStats=[{label:"Current context · Expected quarterback",source:"feature_snapshot",awayValue:"Projected away quarterback · Projected",homeValue:"Projected home quarterback · Projected"}];
 const sample:ReviewSample={...marketingDemoSample(game,"nfl",demo.snapshot.as_of,"moneyline"),nflContext:{release:"offline-test",updatedAt:"2026-10-06T12:00:00Z",completeThroughWeek:5,games:[{gameId:"past-game",season:2026,week:5,scheduledStart:"2026-10-05T17:00:00Z",status:"final",awayTeam:game.awayTeam,homeTeam:game.homeTeam,awayScore:20,homeScore:17}],teamStats:[],quarterbacks:[{gameId:"past-game",team:game.homeTeam,playerName:"Previous home passer",passing_attempts:20,passing_completions:10,passing_yards:150,passing_tds:1,passing_interceptions:0,rushing_yards:12},{gameId:"past-game",team:game.homeTeam,playerName:"Projected home quarterback",passing_attempts:5,passing_completions:4,passing_yards:42,passing_tds:0,passing_interceptions:0,rushing_yards:3}]}};
 const freeze=(v:unknown)=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}};
 const locked=structuredClone(sample);locked.game.lockState="locked";locked.game.lockedAt=locked.asOf;
 for(const market of Object.values(locked.game.markets))market.keyStats[0].homeValue="Original locked quarterback · Projected";
 for(const current of [sample,locked]){
  freeze(current);const before=JSON.stringify(current);
  for(const marketKey of ["moneyline","total","first_inning"] as const)for(const period of [5,10,"season"] as const){
   const html=renderToStaticMarkup(<NflStats sample={current} marketKey={marketKey} period={period}/>),expected=current===locked?"Original locked quarterback":"Projected home quarterback";
   assert(html.includes(expected),"Literal projected quarterback remains visible");
   if(current===locked){
    assert(html.indexOf(expected)<html.indexOf("Previous home passer"));
    assert(html.includes("Historical passing performance")&&html.includes("not a projected-starter designation"));
    assert(html.includes("150.0")&&html.includes("Previous home passer"),"Keep the original historical passing reader for locked records");
    assert(html.includes("Quarterback &amp; venue at lock"));assert(!html.includes("Projected home quarterback"),"A newer starter cannot replace the original locked name");
   }else{
    assert(html.includes("Quarterback passing performance")&&html.includes("42.0"),"Use the projected QB's own passing sample even when a different QB has more attempts");
    assert(!html.includes("Previous home passer")&&!html.includes("150.0"),"A former starter's results cannot stand in for the projected starter");
    assert(html.includes("No completed-game passing appearances"),"Missing player history is explicit, never borrowed from another passer");
   }
  }
  assert.equal(JSON.stringify(current),before,"Presentation cannot mutate forecast, locked evidence or historical player facts");
 }
 const {projectedQuarterbackHistory}=await import("../app/lab/components/daily-edge/reader/projectedQuarterbackHistory");
 const latest=structuredClone(sample);
 for(const market of Object.values(latest.game.markets))market.keyStats[0].homeValue="Tanner McKee · Projected";
 latest.nflContext!.quarterbacks[1].playerName="Tanner McKee";
 assert.equal(projectedQuarterbackHistory(latest,"moneyline",5)[1].rows[0].passing_yards,42);
 latest.nflContext!.quarterbacks[1].playerName="Tanner McGee";
 assert.equal(projectedQuarterbackHistory(latest,"moneyline",5)[1].rows.length,0,"No fuzzy or initials-only player joins");
 latest.nflContext!.quarterbacks[1].playerName="Tanner McKee";
 latest.nflContext!.quarterbacks[1].team=latest.game.awayTeam;
 assert.equal(projectedQuarterbackHistory(latest,"moneyline",5)[1].rows.length,0,"Same name on another team is not a match");
 latest.nflContext!.quarterbacks[1].team=latest.game.homeTeam;
 latest.nflContext!.games[0].scheduledStart=latest.asOf;
 assert.equal(projectedQuarterbackHistory(latest,"moneyline",5)[1].rows.length,0,"No post-cutoff performance enters the comparison");
 console.log("PASS quarterback performance: projected player's own stats, three categories/three windows, missing samples, exact team/player/as-of joins, literal locked precedence and immutable results.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
