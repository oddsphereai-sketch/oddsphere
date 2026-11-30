/** Local saved-source replay only. Never opens provider/DB or changes evidence. */
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {performance} from "node:perf_hooks";
import {decodeCbbPrivateOutcomeArtifact} from "../../lib/services/cbb/cbbOutcomeArtifactEnvelope";
import {CBB_CONTEXTUAL_OUTCOME_MANIFEST,createCbbContextualOutcomeRuntime,readCbbContextualOutcomeEvidence} from "../../lib/services/cbb/cbbContextualOutcomeRuntime";
import {decodeCbbContextualEvidence} from "../../lib/services/cbb/cbbContextualEvidenceCodec";
import {adaptCbbProvisionalGame} from "../../lib/services/cbb/adaptCbbProvisionalToDailyEdge";
import type {CbbContextualAssembledInput} from "../../lib/services/cbb/cbbContextualReaderInput";
import type {CbbForecast,CbbGame,CbbQuote} from "../../lib/cbb/types";
const [bundle,sourceFile,expectedFile,output]=process.argv.slice(2);
if(!bundle||!sourceFile||!expectedFile||!output)throw Error("Usage: verify-cbb-conditional-outcome-release <local-r8-bundle> <saved-source-gzip> <frozen-comparison-gzip> <new-report>");
globalThis.fetch=async()=>{throw Error("Network forbidden in saved-source proof");};
const m=CBB_CONTEXTUAL_OUTCOME_MANIFEST,loaded=decodeCbbPrivateOutcomeArtifact(readFileSync(bundle),m);
const runtime=createCbbContextualOutcomeRuntime({manifest:m,loaded}),base=createCbbContextualOutcomeRuntime({manifest:m,loaded,family:"r8"});
const sources=JSON.parse(gunzipSync(readFileSync(sourceFile)).toString()),expected=JSON.parse(gunzipSync(readFileSync(expectedFile)).toString());
const counts:Record<string,Record<string,number>>={},rows=[];
for(const source of sources.rows){
 const evidence=decodeCbbContextualEvidence(source.evidence,source.evidence.identity).evidence;
 const input=evidence.input as CbbContextualAssembledInput,independent=(evidence.trace as {independent:CbbForecast}).independent;
 const targets=(evidence.marketDecisions as {target:CbbQuote|null}[]).flatMap(r=>r.target?[r.target]:[]);
 const comparison=expected.rows.find((r:{gameId:number})=>r.gameId===source.gameId);assert(comparison);
 const before=JSON.stringify({input,independent,targets}),t=performance.now(),board=runtime.evaluate({input,independent,targets}),elapsedMs=performance.now()-t;
 assert.equal(JSON.stringify({input,independent,targets}),before);
 const incumbent=base.evaluate({input,independent,targets}),decoded=readCbbContextualOutcomeEvidence(board);assert(decoded);
 for(const market of ["moneyline","total"] as const)assert.deepEqual(board.rows.find(r=>r.market===market),incumbent.rows.find(r=>r.market===market),"R9 preserves entire ML/Total row");
 for(const row of board.rows){
  const e=comparison.candidate.find((r:{market:string})=>r.market===row.market);assert(e);
  for(const key of ["probability","loseProbability","pushProbability","expectedValue"] as const)assert(Math.abs(row[key]!-e[key])<=1e-10,`${source.gameId}.${row.market}.${key}`);
  for(const key of ["selection","price","grade"] as const)assert.equal(row[key],e[key],`${source.gameId}.${row.market}.${key}`);
  (counts[row.market]??={})[row.grade]=((counts[row.market]??={})[row.grade]??0)+1;
 }
 const team=(id:number)=>({id,name:"Synthetic presentation fixture",full_name:"Synthetic presentation fixture",abbreviation:String(id),college:"",conference_id:1});
 const game:CbbGame={id:source.gameId,date:source.startsAt,season:2026,status:"pre",period:0,home_score:0,away_score:0,home_team:team(independent.homeId),visitor_team:team(independent.awayId)};
 const dto=adaptCbbProvisionalGame({game,snapshot:{release:"cbb_candidate_2026_10_29_r1_locked_board_contract",gameId:game.id,startsAt:game.date,capturedAt:board.asOf,lockedAt:null,board},homeLogo:null,awayLogo:null,now:board.asOf});
 assert.equal(dto.projected?.home,board.score.home);assert.equal(dto.markets.first_inning.modelProb,board.rows.find(r=>r.market==="spread")?.probability);
 rows.push({gameId:source.gameId,elapsedMs,model:board.modelRelease,grade:board.gradeRelease,bytes:board.marketContext.contextualOutcomeSummary.evidenceBytes,score:board.score});
 console.log(JSON.stringify({processed:rows.length,total:sources.rows.length,gameId:source.gameId,elapsedMs}));
}
assert.equal(rows.length,10);assert.equal(rows.length,expected.rows.length);
const report={at:new Date().toISOString(),status:"PASS",games:rows.length,sourceFile,expectedFile,counts,rows,productionWrites:0,providerRequests:0};
writeFileSync(output,JSON.stringify(report,null,2),{flag:"wx",mode:0o600});console.log(JSON.stringify({...report,rows:undefined}));
