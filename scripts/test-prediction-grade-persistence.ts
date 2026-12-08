import assert from 'node:assert/strict';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import type {PredictionGradeRow,PredictionRecordRow,TrackedSport} from '../lib/types/domain/Tracking';
import {gradePredictionsForSlate,gradeStoredTrackingRecord} from '../lib/services/predictionGradingService';
import {isUnchangedSettledPredictionGrade,persistPredictionGradeBatch,predictionGradeColumnShape} from '../lib/services/predictionGradePersistence';

const oldTime='2026-12-07T22:00:00.000Z',date='2026-12-07';
const record=(id:number,sport:TrackedSport='cbb')=>({id,game_id:id,game_prediction_id:null,external_id:id,sport,slate_date:date,
 game_date:date+'T19:00:00Z',matchup:'Fixture',market:sport==='soccer'||sport==='ucl'?'match_result':'moneyline',pick:'home',side:'home',
 line_value:null,odds_american:-110,odds_decimal:null,model_used:'synthetic',model_version:'fixture',prediction_source:'fixture',
 confidence:.6,model_probability:.6,market_probability:.5,edge:.1,expected_value:.1,play_grade:'lean',prediction_type:null,best_angle:false,
 no_bet_reason:null,market_aligned:true,data_quality_tier:null,source_quality:null,provisional:false,hold_reason:null,launch_day:false,manual_outcome_expected:false,
 locked_at:date+'T18:00:00Z',published_at:date+'T17:00:00Z',held:false,no_bet:false,
 snapshot_json:{original:'immutable-pick-price-probability-grade-evidence',closing_line_value:{closing_odds_american:-110}}} as PredictionRecordRow);
const game=(id:number,status='STATUS_FINAL')=>({id,status,home_score:80,away_score:70,first_inning_runs:0,game_date:date+'T19:00:00Z'});
const settled=(r:PredictionRecordRow,g=game(r.game_id))=>({...gradeStoredTrackingRecord(r,g),id:r.id!+1000,graded_at:oldTime});

function fixture(records:PredictionRecordRow[],games=records.map(r=>game(r.game_id)),initial:PredictionGradeRow[]=[],options:{reject?:Set<number>;gradeReadError?:boolean;throwBatch?:boolean}={}){
 const grades=new Map(initial.map(g=>[g.prediction_record_id,structuredClone(g)]));
 const attempts:PredictionGradeRow[][]=[];
 const client={from:(table:string)=>({select:()=>{
  const filters:Array<[string,unknown]>=[];
  const q={eq:(k:string,v:unknown)=>{filters.push([k,v]);return q;},in:()=>q,not:()=>q,contains:()=>q,
   then:(resolve:(value:unknown)=>unknown)=>resolve(table==='prediction_grades'&&options.gradeReadError?{data:null,error:{message:'read unavailable'}}:
    {data:table==='prediction_records'?records.filter(r=>filters.every(([k,v])=>r[k as keyof PredictionRecordRow]===v)):table==='games'?games:[...grades.values()],error:null})};return q;
 },upsert:async(value:PredictionGradeRow|PredictionGradeRow[])=>{
  assert.equal(table,'prediction_grades','no prediction record, fixture or source mutation is allowed');
  const rows=Array.isArray(value)?value:[value];attempts.push(structuredClone(rows));
  assert(rows.every(r=>predictionGradeColumnShape(r)===predictionGradeColumnShape(rows[0])),'mixed optional columns must never reach PostgREST');
  if(rows.length>1&&options.throwBatch)throw Error('batch transport failed');
  if(rows.some(r=>options.reject?.has(r.prediction_record_id)))return{error:{message:'rejected fixture'}};
  for(const row of rows){const old=grades.get(row.prediction_record_id);grades.set(row.prediction_record_id,{graded_at:new Date().toISOString(),...old,...structuredClone(row)});}
  return{error:null};
 },update:()=>{throw Error('unexpected locked-record update');},insert:()=>{throw Error('unexpected source insert');},delete:()=>{throw Error('unexpected deletion');}})} as unknown as SupabaseClient;
 return{client,grades,attempts};
}
async function run(f:ReturnType<typeof fixture>,sport:TrackedSport='cbb',apply=true){return gradePredictionsForSlate({sport,slateDate:date,apply,supabase:f.client,source:'auto_score_ingest'});}

async function main(){
 // Every stored field participates. Equality of only win/loss is insufficient.
 const one=record(1),grade=settled(one),next=gradeStoredTrackingRecord(one,game(1));
 assert(isUnchangedSettledPredictionGrade(grade,next));
 for(const key of Object.keys(next)){
  const changed={...grade,[key]:'different'};
  assert.equal(isUnchangedSettledPredictionGrade(changed,next),false,key);
  const missing={...grade};delete (missing as Record<string,unknown>)[key];
  assert.equal(isUnchangedSettledPredictionGrade(missing,next),false,'missing '+key);
 }
 assert.equal(isUnchangedSettledPredictionGrade({...grade,result:'pending'},{...next,result:'pending'}),false);
 assert(isUnchangedSettledPredictionGrade(grade,{...next,graded_at:undefined}),'undefined is absent from the outgoing JSON payload');

 // The same service owns every sport. Its original scalar grader and source
 // policy remain authoritative; unchanged rows/timestamps/locks stay literal.
 for(const sport of ['mlb','nba','wnba','nfl','cfb','cbb','nhl','soccer','ucl'] as const){
  const r=record(1,sport),g=game(1),before=JSON.stringify(r),original=settled(r,g),f=fixture([r],[g],[original]);
  const result=await run(f,sport);
  if(original.result!=='pending'){assert.equal(result.unchangedCount,1);assert.equal(f.attempts.length,0);}
  assert.deepEqual(f.grades.get(1),original);assert.equal(JSON.stringify(r),before);
 }

 const records=Array.from({length:237},(_,i)=>record(i+1)),f=fixture(records),before=JSON.stringify(records),started=Date.now();
 const first=await run(f);assert.equal(first.upsertedCount,237);assert.deepEqual(f.attempts.map(a=>a.length),[100,100,37]);
 for(const r of records){const g=f.grades.get(r.id!)!;assert.deepEqual({...g,graded_at:undefined},{...gradeStoredTrackingRecord(r,game(r.id!)),graded_at:undefined});assert(Date.parse(g.graded_at!)>=started);}
 const gradeBytes=JSON.stringify([...f.grades.values()]),second=await run(f);
 assert.equal(second.unchangedCount,237);assert.equal(second.upsertedCount,0);assert.equal(f.attempts.length,3);
 assert.equal(JSON.stringify([...f.grades.values()]),gradeBytes);assert.equal(JSON.stringify(records),before);

 // A real score/source/notes change still writes; its original settlement
 // timestamp is omitted from the payload and remains exact in the database.
 const changed=fixture([one],[game(1)],[{...grade,grade_notes:'older annotation'}]);
 const changedResult=await run(changed);assert.equal(changedResult.upsertedCount,1);assert.equal(changed.grades.get(1)!.graded_at,oldTime);
 assert(!Object.hasOwn(changed.attempts[0][0],'graded_at'));
 const mixedRecords=[record(1),record(2),record(3)],mixed=fixture(mixedRecords,mixedRecords.map(r=>game(r.id!)),[{...settled(mixedRecords[0]),grade_notes:'old'}]);
 await run(mixed);assert.deepEqual(mixed.attempts.map(a=>a.length),[1,2]);assert.equal(mixed.grades.get(1)!.graded_at,oldTime);

 const pending=fixture([one],[game(1,'STATUS_SCHEDULED')],[grade]);
 const pendingResult=await run(pending);assert.equal(pendingResult.skippedPendingDowngrade,1);assert.equal(pending.attempts.length,0);assert.deepEqual(pending.grades.get(1),grade);
 const firstSettle=fixture([one],[game(1)],[{...gradeStoredTrackingRecord(one,game(1,'STATUS_SCHEDULED')),graded_at:oldTime}]);
 await run(firstSettle);assert.notEqual(firstSettle.grades.get(1)!.graded_at,oldTime);

 const rejected=fixture(records.slice(0,100),undefined,[],{reject:new Set([53])});
 const errors=await run(rejected);assert.equal(errors.upsertedCount,99);assert.deepEqual(errors.errors,[{prediction_record_id:53,reason:'rejected fixture'}]);assert.equal(rejected.attempts.length,101);
 const thrown=fixture(records.slice(0,3),undefined,[],{throwBatch:true});assert.equal((await run(thrown)).upsertedCount,3);assert.equal(thrown.attempts.length,4);
 const unavailable=fixture([one],undefined,[],{gradeReadError:true});assert.match((await run(unavailable)).errors[0].reason,/existing grades fetch/);assert.equal(unavailable.attempts.length,0);
 const dry=fixture([one]);assert.equal((await run(dry,'cbb',false)).upsertedCount,1);assert.equal(dry.attempts.length,0);

 const badGame={...game(2),get status():string{throw Error('later invalid result');}},late=fixture([record(1),record(2)],[game(1),badGame]);
 await assert.rejects(run(late),/later invalid result/);assert.equal(late.grades.size,1,'earlier queued results survive a later computation failure');
 await assert.rejects(persistPredictionGradeBatch(f.client,Array.from({length:101},()=>next)),/bound/);
 await assert.rejects(persistPredictionGradeBatch(f.client,[next,{...next,graded_at:oldTime}]),/mixed column/);
 let actualSdkCalls=0;
 const sdk=createClient('https://test.invalid','nonsecret-test-key',{auth:{autoRefreshToken:false,persistSession:false},global:{fetch:async(input,init)=>{
  actualSdkCalls++;const url=new URL(String(input));assert(!url.searchParams.get('columns')?.includes('graded_at'));
  const body=JSON.parse(String(init?.body));assert(body.every((row:PredictionGradeRow)=>!Object.hasOwn(row,'graded_at')));
  return new Response('[]',{status:200,headers:{'content-type':'application/json'}});
 }}});
 assert.equal((await persistPredictionGradeBatch(sdk,[{...next,graded_at:undefined},{...next,prediction_record_id:2}])).written,2);
 assert.equal(actualSdkCalls,1,'real SDK serializes the batch without a network request or omitted timestamp column');
 console.log('PASS exact grade persistence: all nine sports, full-field settled comparisons, fresh recomputation, immutable records/timestamps, first settlements, 100-row/column bounds, dry run, pending protection, failed-batch isolation and queued-result cleanup');
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
