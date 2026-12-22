import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import type {Sport} from "../lib/types/domain/Sport";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=module=>{module.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};};
async function main(){
 const {EdgeBoard}=await import("../app/dev/experience-preview/ActualDailyEdgePreview");
 const {default:CompactCardBody}=await import("../app/dev/reader-design-review/site/CompactCardBody");
 const cases=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/card-baseline-before-simplify.json","utf8")) as Array<{sport:Sport;game:DailyEdgeGameDto;html:string}>;
 const original=JSON.stringify(cases);
 for(const row of cases){
  const props={games:[row.game],sport:row.sport==="ucl"?"soccer" as const:row.sport,activeId:row.game.id,activeMarket:"moneyline" as const,selectGame(){},prefetchGameDetail(){}};
  Object.assign(process.env,{NODE_ENV:"development"});
  const native=renderToStaticMarkup(<EdgeBoard {...props}/>);
  assert(native===row.html,`${row.sport}: default member markup remains identical`);
  const compact=renderToStaticMarkup(<EdgeBoard {...props} developmentCardBody={CompactCardBody}/>);
  assert(compact.includes("Projected score"));
  if(row.game.lockState === "locked") assert.equal((compact.match(/data-leading="true"/g)??[]).length,row.game.projected.away===row.game.projected.home?0:1,"Only the higher stored projected score gets the green accent; ties stay neutral");
  assert.equal((compact.match(/data-market=/g)??[]).length,3,"All three market actions remain available");
  assert(!compact.includes("discrete football model"),"Explanatory prose belongs in the opened reader");
  if(row.game.lockState==="locked"){
   assert(compact.includes(row.game.projected.away.toFixed(1))&&compact.includes(row.game.projected.home.toFixed(1)),"Original locked projection stays the primary score");
  }
  if(row.game.result?.finalScore)assert(compact.includes("Final ·"),"Actual final stays secondary in its existing badge");
  Object.assign(process.env,{NODE_ENV:"production"});
  assert(renderToStaticMarkup(<EdgeBoard {...props} developmentCardBody={CompactCardBody}/>)===native,"Production ignores the private card renderer");
 }
 Object.assign(process.env,{NODE_ENV:"development"});
 assert.equal(JSON.stringify(cases),original,"No stored projection, grade, quote or final result was changed");
 console.log(`PASS compact reader cards: ${cases.length} sport profiles, identical default/production markup, unchanged market actions and original locked scores; actual finals remain secondary.`);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
