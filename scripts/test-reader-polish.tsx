import assert from "node:assert/strict";
import Module from "node:module";
import {readFileSync} from "node:fs";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";
import {statBarPair} from "../app/lab/components/daily-edge/reader/statComparison";
import {DAILY_EDGE_SPORT_AVAILABILITY} from "../app/lab/lib/dailyEdgeSports";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const originalFetch=globalThis.fetch;let requests=0;globalThis.fetch=async()=>{requests++;throw Error("No member or provider requests are allowed in public demo tests")};
 try{
  const {MARKETING_DEMO_SPORTS,marketingDemoPreview,marketingDemoSample}=await import("../app/lab/components/daily-edge/reader/marketingDemoData");
  const {MARKETING_PREVIEW_BY_SPORT}=await import("../app/lab/components/daily-edge/DailyEdgeShell");
  const {StatsPanel,MarketPanel}=await import("../app/lab/components/daily-edge/reader/ReaderPanels");
  const {initialCbbSlateDate,cbbAnalyzedGamesForDate}=await import("../app/lab/lib/cbbDailySlate");
  const {ReaderScoreline}=await import("../app/lab/components/daily-edge/reader/readerProjection");
  const before=JSON.stringify(MARKETING_PREVIEW_BY_SPORT);let views=0;
  for(const sport of MARKETING_DEMO_SPORTS){
   const preview=marketingDemoPreview(sport),g=preview.snapshot.games[0],frozen=JSON.stringify(g);
   assert(g.id.startsWith("marketing-"));
   if(sport==="cbb")assert.equal(cbbAnalyzedGamesForDate(preview.snapshot.games,initialCbbSlateDate(preview.snapshot,null,preview.snapshot.date)).length,1,"The fictional CBB matchup stays on its authored slate date");
   const score=renderToStaticMarkup(<ReaderScoreline game={g}/>);
   assert.equal((score.match(/<img /g)??[]).length,2,`${sport}: score strip has both marks`);
   assert.equal((score.match(/data-leading="true"/g)??[]).length,g.projected.away===g.projected.home?0:1,`${sport}: exactly one projected leader; ties neutral`);
   for(const key of ["moneyline","total","first_inning"] as const){
    const sample=marketingDemoSample(g,sport,preview.snapshot.as_of,key);
    assert.equal(sample.illustrative,true);assert.equal(sample.history[g.awayTeam].length,10);assert.equal(sample.history[g.homeTeam].length,10);
    if(sport!=="soccer"&&sport!=="nfl")for(const history of Object.values(sample.history))assert(history.every(row=>row.runsFor!==row.runsAgainst),`${sport}: completed fictional games cannot end tied`);
    const stats=renderToStaticMarkup(<StatsPanel sample={sample} sport={sport} marketKey={key}/>);
    assert((stats.match(/data-stat-bars="true"/g)??[]).length>=7,`${sport}/${key}: substantive graphical stat groups`);
    assert(stats.includes("fictional players")&&stats.includes("Reported player status"));
    assert(!stats.includes("Actual completed-game sample"),"Authored history cannot claim actual results");
    const market=renderToStaticMarkup(<MarketPanel sample={sample} sport={sport} marketKey={key} compactUnavailable/>);
    if(sport!=="mlb"||key!=="first_inning")assert(market.includes("Public consensus")&&market.includes("Sharp book splits"),`${sport}/${key}: both source panels`);
    if(sport==="cbb"){assert(!market.includes("BOS")&&!market.includes("NYK"));assert(!market.includes("216.5")&&!market.includes("224.5"));}
    views++;
   }
   assert.equal(JSON.stringify(g),frozen,"Authored supplements do not mutate the demo game");
  }
  assert.equal(JSON.stringify(MARKETING_PREVIEW_BY_SPORT),before,"Existing public fixtures stay immutable");
  assert.equal(requests,0);
  for(const [a,b]of [["—","2"],["12%",".2"],["4–1","3–2"],["Player One","Player Two"],["0","0"]])assert.equal(statBarPair(a,b),null);
  const negative=statBarPair("-2","4")!;assert(Math.abs(negative.zero-100/3)<1e-10);assert.equal(negative.away.left,0);assert.equal(negative.home.left,negative.zero);assert(Math.abs(negative.away.width+negative.home.width-100)<1e-10);
  assert.equal(statBarPair("20%","40%")!.home.width,40);assert.equal(statBarPair("1/2","3/4")!.away.width,50);
  const path="app/dev/experience-preview/ActualDailyEdgePreview.tsx",source=readFileSync(path,"utf8"),ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  assert(source.includes('embeddedSample ? displaySnapshot.date : currentSlateDate("cbb")'),"Fictional CBB uses its authored slate date rather than the live calendar");
  const fn=ast.statements.filter(ts.isFunctionDeclaration).find(n=>n.name?.text==="previewSportAvailability")!;
  const js=ts.transpileModule(fn.getText()+"\nreturn previewSportAvailability;",{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  const availability=new Function("DAILY_EDGE_SPORT_AVAILABILITY",js)(DAILY_EDGE_SPORT_AVAILABILITY);
  assert.equal(availability([],{soccer:{gameCount:10,checkedAt:"now"}},undefined,"nba",true).soccer.statusLabel,"Active");
  assert.equal(availability([],{soccer:{gameCount:10,checkedAt:"now"}},undefined,"soccer",false).soccer.statusLabel,"Active","An empty selected soccer competition does not hide another populated competition");
  assert.equal(availability([],{soccer:{gameCount:0,checkedAt:"now"}},undefined,"soccer",false).soccer.statusLabel,"No games today");
  console.log(`PASS reader polish: ${views} eight-sport demo category views, complete fictional stats/availability and supported two-source splits, exact green score leader/ties/logos, immutable fixtures, shared signed/percentage/fraction axes, slate-aware soccer labels; zero network.`);
 }finally{globalThis.fetch=originalFetch}
}
main().catch(e=>{console.error(e);process.exitCode=1});
