import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readPreviewContext,PreviewSlateChanged,statsMatchMarket} from "../app/dev/reader-design-review/live/clientContext";
import type {ReviewSample} from "../app/dev/reader-design-review/contracts";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
async function main(){
 const sample:ReviewSample=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/live-nfl-sample.json","utf8")),fetchBefore=globalThis.fetch;
 const query=new URLSearchParams({sport:"nfl",game:sample.game.id,asOf:sample.asOf,lock:sample.game.lockedAt??"none"});
 let sends=0,finishStats:((response:Response)=>void)|undefined;
 globalThis.fetch=async input=>{sends++;const url=new URL(String(input),"http://localhost");if(url.searchParams.get("section")==="stats")return new Promise<Response>(resolve=>{finishStats=resolve});return Response.json({sample})};
 try{
  const [marketA,marketB]=await Promise.all([readPreviewContext(query,"market"),readPreviewContext(query,"market")]);assert.equal(sends,1,"Desktop and mobile coalesce the exact-version market request");assert.deepEqual(marketA,sample);assert.equal(marketA,marketB);
  const statsPromise=readPreviewContext(query,"stats");assert.equal(readPreviewContext(query,"stats"),statsPromise,"Desktop/mobile stats reads share one pending request");assert(!query.has("section"),"Caller query is not mutated");let statsDone=false;void statsPromise.then(()=>{statsDone=true});
  const marketWhileStatsPending=await readPreviewContext(query,"market");assert.equal(statsDone,false);assert.equal(marketWhileStatsPending,marketA);assert.equal(sends,2);
  const {ReaderBody}=await import("../app/dev/reader-design-review/site/SiteReaderPreview");
  const html=renderToStaticMarkup(<ReaderBody sample={marketA} sport="nfl" marketKey="moneyline" variant="desktop" live statsLoading/>);
  assert(html.includes("Odds &amp; line movement"));assert(html.includes('role="tab"')&&html.includes('>Stats</button>'));assert(!html.includes("Loading matchup stats"),"Stats loading must not replace the default Market panel");
  for(const sport of ["soccer","ucl"] as const){
   const extra:ReviewSample=JSON.parse(readFileSync(`ops-local/learning-lab/reader-design-review-20261220/live-${sport}-sample.json`,"utf8")),original=JSON.stringify(extra);
   const {StatsPanel,ModelPanel}=await import("../app/dev/reader-design-review/ReaderDesignReview");
   const embedded=renderToStaticMarkup(<ReaderBody sample={extra} sport={sport} marketKey="moneyline" variant="desktop" live/>);
   assert(embedded.includes('aria-label="Double chance reader"'));
   const direct=renderToStaticMarkup(<ReaderBody sample={extra} sport={sport} marketKey="double_chance" variant="desktop" live/>);
   assert(direct.includes("Double Chance outcomes overlap")&&!direct.includes('aria-label="Prediction market and sportsbook"'));
   assert(renderToStaticMarkup(<StatsPanel sample={extra} sport={sport} marketKey="double_chance"/>).includes("Won or drew"));
   assert(renderToStaticMarkup(<ModelPanel sample={extra} sport={sport} marketKey="double_chance"/>).includes("Complete selected-market payload"));
   assert.equal(JSON.stringify(extra),original);
  }
  finishStats!(Response.json({sample}));assert(statsMatchMarket(marketA,await statsPromise));assert(statsDone);
  for(const mutation of [{asOf:"wrong"},{payloadSha256:"different"},{game:{...sample.game,id:"other-game"}},{game:{...sample.game,lockedAt:"other-lock"}}])assert(!statsMatchMarket(sample,{...sample,...mutation}));
  let failures=0;globalThis.fetch=async()=>{failures++;return new Response(null,{status:503})};const failed=new URLSearchParams(query);failed.set("game","failed-event");await assert.rejects(readPreviewContext(failed,"market"));await assert.rejects(readPreviewContext(failed,"market"));assert.equal(failures,2,"Failed reads must not poison the retry cache");
  globalThis.fetch=async()=>new Response(null,{status:409});const changed=new URLSearchParams(query);changed.set("game","changed-event");await assert.rejects(readPreviewContext(changed,"market"),PreviewSlateChanged);
  globalThis.fetch=async()=>Response.json({sample});const wrong=new URLSearchParams(query);wrong.set("asOf","different-version");await assert.rejects(readPreviewContext(wrong,"market"),/version mismatch/);
  console.log("PASS progressive reader loading: Market renders while Stats is held; desktop/mobile reads coalesce; exact game/board/lock/hash checks; failed reads retry; stale versions refresh; native Market and Stats control remain usable.");
 }finally{globalThis.fetch=fetchBefore}
}
main().catch(error=>{console.error(error);process.exitCode=1});
