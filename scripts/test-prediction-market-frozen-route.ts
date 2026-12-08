import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import {readFrozenPredictionMarketContract,FROZEN_CHART_CONTRACT_RELEASE,PREDICTION_MARKET_PRELOCK_RELEASE,type PrelockFeed} from "../lib/providers/owls/predictionMarketPrelock";
import {predictionMarketLockBoundary} from "../app/lab/lib/predictionMarketDisplay";
import {PREDICTION_MARKET_TARGETS,type PredictionMarketSport} from "../lib/providers/owls/owlsPredictionMarkets";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import type {ReaderMarketMatch} from "../lib/providers/owls/predictionMarketContracts";

async function main(){
 const lock=Date.parse("2026-11-30T19:00:00Z"),iso=(t:number)=>new Date(t).toISOString();
 for(const sport of Object.keys(PREDICTION_MARKET_TARGETS) as PredictionMarketSport[]){
  const game={id:`${sport}-1`,external_id:1,sport,awayTeam:"CLE",homeTeam:"ATL",gameStartAt:iso(lock+3600_000),lockedAt:iso(lock),lockState:"locked",markets:{moneyline:{pick:"ATL ML",line:null}}} as DailyEdgeGameDto;
  const market={eventTicker:"original",source:"Kalshi via OWLS",status:"current",asOf:iso(lock-60_000),outcomes:[{ticker:"original-home",eventTicker:"original",sideCode:"ATL",team:"Atlanta",label:"ATL",gameDate:"2026-11-30",asOf:iso(lock-60_000),probability:.5,bid:.49,ask:.51,volume24h:1,totalVolume:2,history:[[lock-120_000,.49,1],[lock-60_000,.5,2]]}]} as ReaderMarketMatch;
  const archive:PrelockFeed={release:PREDICTION_MARKET_PRELOCK_RELEASE,sport,rows:[{event:1,start:game.gameStartAt!,away:"CLE",home:"ATL",key:"moneyline",pick:"ATL ML",kind:"moneyline",side:"home",line:null,capturedAt:lock-30_000,market,book:null}]};
  let live=market,approved=false;
  const historicalBook={release:"separate-approved-test",book:{sportsbook:"draftkings",points:[[lock-180000,.48,-110]],locked:true}};
  const untouched=JSON.stringify({game,archive});
  const dependencies:Record<string,unknown>={
   "@/lib/services/cbb/cbbLockedBookHistory":{hasApprovedCbbBookHistory:()=>approved,cbbLockedBookHistory:()=>historicalBook},
   "@/lib/services/cbb/cbbMemberGameStore":{readCbbMemberGame:async()=>({preserved:true})},
   "@/lib/services/dailyEdge/predictionMarketDisplayFeed":{readPublishedPredictionMarketGame:async()=>game,readPredictionMarketDisplayFeed:async()=>live,readPredictionMarketContractFeed:async()=>null,readPredictionMarketBookHistory:async()=>null,readPredictionMarketPrelockFeed:async()=>archive},
   "@/lib/providers/owls/predictionMarketPrelock":{readFrozenPredictionMarketContract,FROZEN_CHART_CONTRACT_RELEASE},
   "@/app/lab/lib/predictionMarketDisplay":{predictionMarketLockBoundary},
   "@/lib/services/dailyEdge/predictionMarketBookRead":{readPublicTrackerBook:()=>{throw Error("locked read must not query live books");},readPredictionMarketBook:()=>{throw Error("locked read must not query live books");}},
   "@/lib/providers/owls/owlsPredictionMarkets":{PREDICTION_MARKET_TARGETS,matchPredictionMarketGame:()=>live},
   "@/lib/providers/owls/predictionMarketContracts":{},
   "@/lib/providers/owls/predictionMarketEventDate":{},
   "@/lib/cbb/marketDisplayIdentity":{marketDisplayGameIdentity:()=>({})},
   "@/lib/providers/owls/cfbHistoricalChart":{recoverCfbHistoricalChart:()=>null,supplementCfbPrelockMarket:(_:unknown,original:unknown)=>original},
  };
  const exports:Record<string,unknown>={};
  vm.runInNewContext(ts.transpileModule(readFileSync("app/api/lab/prediction-market/route.ts","utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,{exports,Response,URL,Date,require:(name:string)=>{assert.ok(name in dependencies,`unexpected dependency ${name}`);return dependencies[name];}});
  const get=exports.GET as (r:Request)=>Promise<Response>;
  const query=new URLSearchParams({sport,away:"CLE",home:"ATL",start:game.gameStartAt!,event:"1",market:"moneyline",side:"home",display:"public-tracker-v1",freeze:String(lock)});
  const request=new Request(`https://test.invalid/api/lab/prediction-market?${query}`);
  const first=await(await get(request)).json();
  assert.deepEqual(first,{market,book:null,prelockCapturedAt:lock-30_000,availability:"available"});
  live={...market,asOf:iso(lock+7200_000),outcomes:market.outcomes.map(r=>({...r,probability:.99,history:[[lock+7200_000,.99,9000]]}))};
  assert.deepEqual(await(await get(request)).json(),first,`${sport}: refreshed/live/settled sources cannot move the frozen endpoint`);
  if(sport==="cbb"){approved=true;const {historicalBook:separate,...original}=await(await get(request)).json();assert.deepEqual(original,first,"approved historical chart never replaces any original frozen response field");assert.deepEqual(separate,historicalBook);}
  assert.equal(JSON.stringify({game,archive}),untouched);
 }
 console.log("Frozen chart route: all nine sports return exact original receipts despite later live-price changes; no live book read or stored mutation");
}
void main();
