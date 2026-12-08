import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";
async function main(){
 const calls:string[]=[];let lease:unknown;
 const deps:Record<string,unknown>={
  "@/lib/cron/runCron":{cronHandler:async(_:unknown,name:string,body:()=>Promise<unknown>,options:unknown)=>{assert.equal(name,"cbb_daily_refresh");lease=options;return body();}},
  "@/lib/dates/slateDate":{currentSlateDate:()=>"2026-12-05",addDaysToSlate:(d:string,n:number)=>new Date(Date.parse(d)+n*86_400_000).toISOString().slice(0,10)},
  "@/lib/services/cbb/seedCbbGamesService":{},"@/lib/services/cbb/fetchCbbTeamIdentities":{},
  "@/lib/services/cbb/cbbCurrentSeasonTraining":{refreshCbbCurrentTraining:async()=>{calls.push("training");return{receipt:{games:[],crossDivisionGames:[]}};}},
  "@/lib/services/cbb/cbbMemberPipeline":{refreshCbbMemberBoard:async()=>{calls.push("forecast");throw Error("simulated slow/failed forecast");}},
  "@/lib/cbb/releases":{CBB_ACTIVATION:{predictionWrites:true}},
  "@/lib/services/predictionGradingService":{gradePredictionsForSlate:async(a:{slateDate:string;apply:boolean})=>{assert.equal(a.apply,true);calls.push(`grade:${a.slateDate}`);return{errors:[],upsertedCount:3};}},
  "@/lib/services/predictionGradePersistence":{PREDICTION_GRADE_PERSISTENCE_RELEASE:"fixture"},
  "@/lib/db/supabase":{supabase:{}},
  "@/lib/services/cbb/cbbSettlementFixtureCatchup":{readCbbSettlementFixtureCatchupDates:async()=>[]},
  "@/lib/services/cbb/cbbPregameLockSweep":{sweepCbbPregameLocks:async()=>{calls.push("lock");return{locked:0,trackingInserted:0,problems:[]};}},
  "@/lib/services/cbb/cbbPublishedResultCorrection":{writeApprovedCbbResultCorrections:async()=>0},
 };
 const exports:Record<string,unknown>={};
 vm.runInNewContext(ts.transpileModule(readFileSync("app/api/cron/cbb-daily-refresh/route.ts","utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,
  {exports,Date,URL,console:{info:()=>{}},process:{env:{BALLDONTLIE_API_KEY:"fixture",OWLS_INSIGHT_API_KEY:"fixture"}},require:(n:string)=>{assert.ok(n in deps,n);return deps[n];}});
 await assert.rejects((exports.GET as (r:Request)=>Promise<unknown>)(new Request("https://test.invalid?intraday=true")),/failed forecast/);
 assert.deepEqual(calls,["lock","grade:2026-11-29","grade:2026-11-30","grade:2026-12-01","grade:2026-12-02","grade:2026-12-03","grade:2026-12-04","grade:2026-12-05","training","forecast"]);
 assert.deepEqual(JSON.parse(JSON.stringify(lease)),{sport:"cbb",leaseGroup:"prediction_pipeline",requireLease:true,lockMinutes:10});
 console.log("CBB settlement runs before training/forecast failure inside the original sport pipeline lease; all seven dates preserved");
}
void main();
