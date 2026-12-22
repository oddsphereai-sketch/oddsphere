import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withReadOnlyPreview, previewRead } from "../app/dev/reader-design-review/live/readOnly";
async function main(){
 const previousEnv=process.env.NODE_ENV,previousFetch=globalThis.fetch;
 Object.assign(process.env,{NODE_ENV:"development"});let sent=0;
 globalThis.fetch=async()=>{sent++;return Response.json({ok:true})};
 try{
  for(const method of ["POST","PATCH","PUT","DELETE"]){await assert.rejects(()=>withReadOnlyPreview(()=>fetch("https://example.com/",{method})),/non-read/)}
  for(const sport of ["mlb","wnba"]){await assert.rejects(()=>withReadOnlyPreview(()=>fetch(`https://api.balldontlie.io/${sport}/v1/stats`)),/Offseason/)}
  assert.equal(sent,0,"Disallowed requests are blocked before any network transmission");
  await withReadOnlyPreview(()=>fetch("https://example.com/",{method:"GET"}));
  await fetch("https://example.com/",{method:"POST"});
  assert.equal(sent,2,"The guard is scoped to private preview reads and leaves other app requests alone");
  let calls=0;const value=()=>{calls++;return Promise.resolve({number:0})};
  const [a,b]=await Promise.all([previewRead("coalesce-test",1000,value),previewRead("coalesce-test",1000,value)]);
  assert.equal(calls,1);assert.equal(a,b);
  Object.assign(process.env,{NODE_ENV:"production"});await assert.rejects(()=>withReadOnlyPreview(async()=>null),/development-only/);
  for(const route of ["page.tsx","chart/route.ts","context/route.ts","detail/route.ts"]){const source=readFileSync("app/dev/reader-design-review/live/"+route,"utf8");assert(source.includes('process.env.NODE_ENV')&&source.includes('"development"'),route+" must be unavailable in production");}
  const candidate=readFileSync("app/lab/daily-edge/CandidateDailyEdgePage.tsx","utf8");assert(candidate.includes('process.env.NODE_ENV === "development" && developmentReader ? developmentReader : ActualDailyEdgePreview'));
  const chart=readFileSync("app/dev/reader-design-review/live/chart/route.ts","utf8");assert(chart.includes("readPublishedPredictionMarketGame")&&chart.includes('game.awayTeam!==q.get("away")')&&chart.includes('game.homeTeam!==q.get("home")')&&chart.includes('Date.parse(game.gameStartAt'));
  console.log("PASS private live reader guards: production routes disabled; exact published chart identity; non-read requests and offseason paid feeds blocked before transmission; concurrent reads coalesced; unrelated requests preserved.");
 }finally{globalThis.fetch=previousFetch;Object.assign(process.env,{NODE_ENV:previousEnv})}
}
main().catch(error=>{console.error(error);process.exitCode=1});
