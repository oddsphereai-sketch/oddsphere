import assert from'node:assert/strict';import{readFileSync}from'node:fs';import vm from'node:vm';import ts from'typescript';
import{loadNbaUpcomingTrackingScope}from'../lib/services/nba/nbaTrackingCreationScope';
async function main(){
const at=new Date('2026-12-24T14:00:00Z');
const db=(rows:unknown[],error:unknown=null)=>({from(table:string){assert.equal(table,'games');const q={select(fields:string){assert.equal(fields,'external_id');return q},eq(k:string,v:string){assert.equal(v,k==='sport'?'nba':'2026-12-23');return q},gt(k:string,v:string){assert.equal(k,'game_date');assert.equal(v,at.toISOString());return q},limit(n:number){assert.equal(n,33);return Promise.resolve({data:rows,error})}};return q}})as never;
assert.deepEqual(await loadNbaUpcomingTrackingScope(db([]),'2026-12-23',at),[]);
assert.deepEqual(await loadNbaUpcomingTrackingScope(db([{external_id:1},{external_id:'2'}]),'2026-12-23',at),[1,2],'a rescheduled future game on yesterday’s date stays covered');
await assert.rejects(loadNbaUpcomingTrackingScope(db([],{message:'unavailable'}),'2026-12-23',at),/read failed/);
for(const rows of [[{external_id:1},{external_id:1}],[{external_id:0}],Array.from({length:33},(_,i)=>({external_id:i+1}))])await assert.rejects(loadNbaUpcomingTrackingScope(db(rows),'2026-12-23',at),/ambiguous/);
// Execute the actual NBA orchestration branch with the same final/unsealed
// incident shape. Forecast creation is skipped; final-score ingestion continues.
const text=readFileSync('lib/services/trackingRefreshService.ts','utf8'),ast=ts.createSourceFile('service.ts',text,ts.ScriptTarget.Latest,true);let block:ts.Statement|undefined;
function visit(n:ts.Node){if(ts.isIfStatement(n)&&n.expression.getText(ast)==='sport === "nba"')block=n.thenStatement;ts.forEachChild(n,visit)}visit(ast);assert(block);
const code=ts.transpileModule(`exports.run=async function(){const sport='nba',date='2026-12-23',opts={supabase:{},apply:true},perDate={errors:[]};${block.getText(ast)};return perDate;}`,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
for(const ids of [[],[11,12]]){
 let creates=0,ingests=0;const output:any={};vm.runInNewContext(code,{exports:output,loadExistingRecordCounts:async()=>({total:45,launchDay:0}),loadNbaUpcomingTrackingScope:async()=>ids,createNbaPredictionRecords:async(args:any)=>{creates++;assert.deepEqual(args.externalIdsFilter,ids);return{insertedCount:0,errors:[]}},ingestNbaFinalScores:async()=>{ingests++;return{updatedCount:0,inProgressCount:0,scheduledCount:0,errors:[]}}});
 const result=await output.run();assert.equal(creates,ids.length?1:0);assert.equal(ingests,1);assert.equal(result.errors.length,0);
}
console.log('PASS actual NBA tracking branch: completed45-record slate skips forecasts, future/rescheduled IDs stay exact, score ingestion continues, failures/duplicate/overflow clocks fail closed; no live IO.');

}
void main().catch(error=>{console.error(error);process.exitCode=1});
