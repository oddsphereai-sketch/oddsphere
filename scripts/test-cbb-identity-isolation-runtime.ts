import assert from 'node:assert/strict';
import {readFileSync}from'node:fs';
import vm from'node:vm';
import ts from'typescript';
async function run(holds:boolean){
 let pipelineRan=false,lease:unknown;const initial={gameId:1012,teamIds:[916],reason:'stored_team_identity_mismatch'},later={gameId:1013,teamIds:[917],reason:'stored_team_identity_mismatch'};
 const seed=(quarantinedFixtures:unknown[])=>({quarantinedFixtures,preservedLockedConflicts:[],written:true,games:1,teams:2,providerCalls:0});
 const deps:Record<string,unknown>={
  '@/lib/cron/runCron':{cronHandler:async(_r:unknown,_n:string,body:()=>Promise<unknown>,options:unknown)=>{lease=options;return body();}},
  '@/lib/dates/slateDate':{currentSlateDate:()=> '2026-12-23',computeSlateDate:(_sport:string,start:string)=>start.slice(0,10),addDaysToSlate:(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)},
  '@/lib/services/cbb/seedCbbGamesService':{CBB_FIXTURE_SEED_RELEASE:'fixture',cbbFixtureRefreshDates:()=>['2026-12-23'],seedCbbGames:async(a:{capturedGames?:unknown[]})=>seed(holds?[a.capturedGames?later:initial]:[])},
  '@/lib/services/cbb/fetchCbbTeamIdentities':{fetchCbbTeamIdentities:()=>{}},
  '@/lib/services/cbb/cbbCurrentSeasonTraining':{refreshCbbCurrentTraining:async()=>({added:0,pending:0,rejected:0,providerCalls:0,receipt:{games:[],crossDivisionGames:[],updatedAt:'2026-12-23T12:00:00Z'}})},
  '@/lib/services/cbb/cbbMemberPipeline':{refreshCbbMemberBoard:async(a:{fixtureQuarantines:unknown[];syncFixtures:(g:unknown[])=>Promise<{quarantinedFixtures:unknown[]}>})=>{
   pipelineRan=true;assert.deepEqual(JSON.parse(JSON.stringify(a.fixtureQuarantines)),holds?[initial]:[],'Initial seed holds reach the sole existing publisher');
   const sync=await a.syncFixtures([{id:1013,date:'2026-12-23T19:00:00Z'}]);
   assert.deepEqual(JSON.parse(JSON.stringify(sync.quarantinedFixtures)),holds?[later]:[],'Later sync holds return to the same publisher');
   return{release:'pipeline-fixture',ownerApprovedExclusions:[],problems:[],providerWarnings:[],written:1,trackingInserted:0,providerCalls:0,owlsCalls:0,currentSourceCoverage:{theOddsApiRequests:0}};
  }},
  '@/lib/cbb/releases':{CBB_ACTIVATION:{predictionWrites:true}},
  '@/lib/services/predictionGradingService':{gradePredictionsForSlate:async()=>({errors:[],upsertedCount:0,recordsLoaded:0,unchangedCount:0})},
  '@/lib/services/predictionGradePersistence':{PREDICTION_GRADE_PERSISTENCE_RELEASE:'fixture'},
  '@/lib/db/supabase':{supabase:{}},
  '@/lib/services/cbb/cbbSettlementFixtureCatchup':{readCbbSettlementFixtureCatchupDates:async()=>[]},
  '@/lib/services/cbb/cbbPregameLockSweep':{sweepCbbPregameLocks:async()=>({locked:0,trackingInserted:0,problems:[]})},
  '@/lib/services/cbb/cbbPublishedResultCorrection':{writeApprovedCbbResultCorrections:async()=>0},
 };
 const exports:Record<string,unknown>={};
 vm.runInNewContext(ts.transpileModule(readFileSync('app/api/cron/cbb-daily-refresh/route.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,
  {exports,Date,URL,console:{info:()=>{}},process:{env:{BALLDONTLIE_API_KEY:'test',OWLS_INSIGHT_API_KEY:'test'}},require:(name:string)=>{assert(name in deps,name);return deps[name];}});
 const result=await(exports.GET as(r:Request)=>Promise<{partial:boolean;error_message:string|null;details:{runtimeRelease:string}} >)(new Request('https://test.invalid'));
 assert(pipelineRan,'A fixture hold must not prevent healthy publication');assert.equal(result.partial,holds);
 if(holds){assert(result.error_message?.includes('1012')&&result.error_message.includes('1013'));}else assert.equal(result.error_message,null);
 assert.equal(result.details.runtimeRelease,'cbb_daily_refresh_runtime_2026_12_23_r10_fixture_identity_isolation');
 assert.deepEqual(JSON.parse(JSON.stringify(lease)),{sport:'cbb',leaseGroup:'prediction_pipeline',requireLease:true,lockMinutes:10});
}
void run(true).then(()=>run(false)).then(()=>console.log('PASS CBB real cron handoff: initial/sync holds reach the sole leased writer; partial health retains exact fixture IDs; healthy retries clear the warning; no network.')).catch(e=>{console.error(e);process.exitCode=1});
