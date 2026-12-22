import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {ReviewSample} from "../app/lab/components/daily-edge/reader/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};

async function main(){
 const {marketingDemoPreview,marketingDemoSample}=await import("../app/lab/components/daily-edge/reader/marketingDemoData");
 const {StatsPanel,ModelPanel,ComparisonRows}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
 const demo=marketingDemoPreview("cbb"),game=structuredClone(demo.snapshot.games[0]);
 for(const market of Object.values(game.markets))market.keyStats=[
  {label:"Recent Division I sample",awayValue:"10",homeValue:"7",source:"feature_snapshot"},
  {label:"Points per game · recent D1",awayValue:"81.3",homeValue:"75.2",source:"feature_snapshot"},
  {label:"Points allowed per game · recent D1",awayValue:"77.0",homeValue:"71.4",source:"feature_snapshot"},
  {label:"Tempo · possessions per 40 minutes",awayValue:"70.1",homeValue:"68.2",source:"feature_snapshot"},
 ];
 const sample:ReviewSample={...marketingDemoSample(game,"cbb",demo.snapshot.as_of,"moneyline"),seasonTeamStats:{source:"Test full-season provider",season:2026,retrievedAt:demo.snapshot.as_of,rows:[{label:"Field goal percentage",away:"44.1%",home:"43.5%"}],additionalGroups:[{title:"Season scoring & possession",rows:[{label:"Season games",away:"12",home:"11"},{label:"Points / game · full season",away:"78.2",home:"74.3"}]}]}};
 const locked=structuredClone(sample);locked.game.lockState="locked";locked.game.lockedAt=locked.asOf;
 const freeze=(value:unknown)=>{if(value&&typeof value==="object"&&!Object.isFrozen(value)){Object.freeze(value);Object.values(value).forEach(freeze)}};
 let cases=0;
 for(const current of [sample,locked]){
  freeze(current);const before=JSON.stringify(current);
  for(const marketKey of ["moneyline","total","first_inning"] as const)for(const period of [5,10] as const){
   const html=renderToStaticMarkup(<StatsPanel sample={current} sport="cbb" marketKey={marketKey} selectedPeriod={period}/>);
   assert(html.includes("10 games · recent D1")&&html.includes("7 games · recent D1"),"Actual source counts appear with their team headers, not guessed from the Last 5/10 selection");
   assert(html.includes("12 games · full season")&&html.includes("11 games · full season"),"Full-season counts are separate from recent Division I counts");
   assert(html.includes("up to 10 per team")&&html.includes("per-game averages, not a combined total"));
   assert(html.includes("Points allowed per game")&&html.includes("77.0"),"Literal per-game values remain visible");
   assert(!html.includes('role="rowheader">Recent Division I sample')&&!html.includes('role="rowheader">Season games'),"Game counts become neutral header metadata rather than performance rows");
   assert(html.includes('data-stat-bars="true"'),"Genuine performance comparisons retain their bars");
   const model=renderToStaticMarkup(<ModelPanel sample={current} sport="cbb" marketKey={marketKey}/>);
   assert(model.includes("Recent Division I sample")&&model.includes("Points allowed per game · recent D1"),"The original native evidence remains literal in Model");
   cases++;
  }
  assert.equal(JSON.stringify(current),before,"Rendering never changes original evidence, locked values or the published forecast");
 }
 const counts=renderToStaticMarkup(<ComparisonRows game={game} rows={[{label:"Recent Division I sample",away:"0",home:"1"},{label:"Season games",away:"12",home:"11"}]}/>);
 assert(!counts.includes("data-stat-bars"),"Count-only fallback rows never acquire bars");
 assert(!counts.includes('data-stat-comparison="better"')&&!counts.includes('data-stat-comparison="worse"'),"Sample size is not performance");
 const {attachCbbReaderTeamStats,CBB_READER_TEAM_STATS_RELEASE}=await import("../lib/services/cbb/cbbReaderTeamStats");
 const original=JSON.stringify(locked.game);
 assert.equal(attachCbbReaderTeamStats(locked.game,{gameId:locked.game.external_id!,startsAt:locked.game.gameStartAt!,stats:[{label:"Newer replacement sample",awayValue:"10",homeValue:"10",source:"feature_snapshot"}],history:{release:CBB_READER_TEAM_STATS_RELEASE,sourceUpdatedAt:locked.asOf,homeTeamId:1,awayTeamId:2,home:[],away:[]}}),locked.game,"A newer reader sample cannot be written over a locked game");
 assert.equal(JSON.stringify(locked.game),original,"Writer guard preserves every original locked field");
 console.log(`PASS CBB sample context: ${cases} category/window/lock cases, real team counts, fixed recent-D1 versus full-season windows, performance bars retained and immutable native evidence.`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
