import assert from 'node:assert/strict';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {PredictionGradeRow} from '../lib/types/domain/Tracking';
import {persistPredictionGradeBatch} from '../lib/services/predictionGradePersistence';

/** Match the PostgREST statement generated for an identical-column JSON batch.
 * Real PostgreSQL semantics prove conflict updates, defaults and atomic failure;
 * production credentials, fixtures and network are never used. */
async function main(){
 const {PGlite}=await import(process.argv[2]);const db=new PGlite();
 try{
  await db.exec(`CREATE TABLE games(id BIGINT PRIMARY KEY);
   CREATE TABLE prediction_records(id BIGINT PRIMARY KEY, original JSONB NOT NULL);
   CREATE TABLE prediction_grades(
    id BIGSERIAL PRIMARY KEY,prediction_record_id BIGINT NOT NULL UNIQUE REFERENCES prediction_records(id),
    game_id BIGINT NOT NULL REFERENCES games(id),market TEXT NOT NULL,result TEXT NOT NULL,
    push BOOLEAN NOT NULL DEFAULT FALSE,win BOOLEAN NOT NULL DEFAULT FALSE,loss BOOLEAN NOT NULL DEFAULT FALSE,
    void BOOLEAN NOT NULL DEFAULT FALSE,pending BOOLEAN NOT NULL DEFAULT TRUE,actual_home_score INTEGER,
    actual_away_score INTEGER,actual_total INTEGER,actual_first_inning_runs INTEGER,winning_team TEXT,
    graded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),grade_source TEXT NOT NULL,grade_notes TEXT);
   INSERT INTO games SELECT generate_series(1,5);
   INSERT INTO prediction_records SELECT id,'{"locked":"original-pick-price-probability-evidence"}'::jsonb FROM games;`);
  const originals=(await db.query('SELECT * FROM prediction_records ORDER BY id')).rows;
  const attempts:number[]=[];
  const client={from:(table:string)=>({upsert:async(input:PredictionGradeRow|PredictionGradeRow[])=>{
   assert.equal(table,'prediction_grades');const rows=Array.isArray(input)?input:[input];attempts.push(rows.length);
   const columns=Object.keys(rows[0]).filter(key=>rows[0][key as keyof PredictionGradeRow]!==undefined);
   const names=columns.map(key=>`"${key}"`),params=rows.flatMap(row=>columns.map(key=>row[key as keyof PredictionGradeRow]));
   const values=rows.map((_,i)=>`(${columns.map((_,j)=>'$'+(i*columns.length+j+1)).join(',')})`).join(',');
   try{await db.query(`INSERT INTO prediction_grades (${names.join(',')}) VALUES ${values}
    ON CONFLICT(prediction_record_id) DO UPDATE SET ${names.map(name=>`${name}=EXCLUDED.${name}`).join(',')}`,params);return{error:null};}
   catch(error){return{error:{message:error instanceof Error?error.message:String(error)}};}
  }})} as unknown as SupabaseClient;
  const grade=(id:number):PredictionGradeRow=>({prediction_record_id:id,game_id:id,market:'moneyline',result:'win',
   push:false,win:true,loss:false,void:false,pending:false,actual_home_score:80,actual_away_score:70,actual_total:150,
   actual_first_inning_runs:null,winning_team:'home',grade_source:'auto_score_ingest',grade_notes:null});
  const old='2026-12-07T22:00:00.000Z',first='2026-12-08T17:00:00.000Z';
  await persistPredictionGradeBatch(client,[{...grade(1),result:'pending',win:false,pending:true,graded_at:old},{...grade(2),graded_at:old}]);
  const before=(await db.query('SELECT * FROM prediction_grades ORDER BY prediction_record_id')).rows;
  const changed={...grade(2),actual_home_score:81,actual_total:151};
  assert.equal((await persistPredictionGradeBatch(client,[changed,grade(3)])).written,2);
  const after=(await db.query('SELECT * FROM prediction_grades ORDER BY prediction_record_id')).rows;
  assert.equal(after[1].id,before[1].id);assert.deepEqual(after[1].graded_at,before[1].graded_at,'settled conflict updates cannot retimestamp the old result');
  assert.equal(after[1].actual_home_score,81);assert.notEqual(after[2].graded_at,null,'new omitted timestamps retain the database default');
  await persistPredictionGradeBatch(client,[{...grade(1),graded_at:first}]);
  assert.equal(new Date((await db.query('SELECT graded_at FROM prediction_grades WHERE prediction_record_id=1')).rows[0].graded_at).toISOString(),first);
  const failed=await persistPredictionGradeBatch(client,[grade(4),{...grade(5),prediction_record_id:999}]);
  assert.equal(failed.written,1);assert.equal(failed.errors.length,1);assert.equal(failed.errors[0].prediction_record_id,999);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM prediction_grades WHERE prediction_record_id=4')).rows[0].n,1);
  assert.deepEqual((await db.query('SELECT * FROM prediction_records ORDER BY id')).rows,originals,'original locked records never change');
  await assert.rejects(persistPredictionGradeBatch(client,[grade(5),{...grade(3),graded_at:first}]),/mixed column/);
  assert.deepEqual(attempts,[2,2,1,2,1,1]);
  console.log('PASS real PostgreSQL grade batches: exact omitted/default/first-settlement timestamps, stable IDs, complete scores, atomic failed-batch rollback and per-record recovery, unchanged original locked evidence');
 }finally{await db.close();}
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
