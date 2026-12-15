import {syntheticCompleteNativeMember} from './fixtures/nba/completeNativeMemberR50';
import {NBA_NATIVE_MARGIN_LOCATION_RELEASE} from '../lib/automodel/nba/nbaNativeMarginLocation';
import {loadNbaNativeTotalContext,persistNbaNativeTotalContext,NBA_NATIVE_TOTAL_FEEDBACK_KEY as totalKey} from '../lib/services/nba/nbaNativeTotalFeedback';
import {NBA_NATIVE_TOTAL_RELEASE} from '../lib/automodel/nba/nbaNativeTotal';
import totalBootstrap from '../lib/automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json';
import {syntheticNbaNativeMember} from "./fixtures/nba/nativeMarginMemberR1";
import {NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE} from "../lib/automodel/nba/nbaNativeMarginState";
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {loadNbaMarginCalibrationContext,persistNbaMarginCalibrationContext,NBA_MARGIN_CALIBRATION_HEAD as head,NBA_MARGIN_FEEDBACK_KEY as key} from '../lib/services/nba/nbaMarginResidualFeedback';
import {NBA_MARGIN_CALIBRATION_RELEASE} from '../lib/automodel/nba/nbaMarginResidualState';
import oldHead from '../lib/automodel/nba/modelArtifacts/nbaMarketRelativeMarginR2.json';
import {NBA_MARGIN_FEEDBACK_ROOT_RELEASES} from '../lib/automodel/nba/nbaMarginReceiptLineage';
async function main(){
const modulePath=process.argv[2];assert(modulePath,'explicit isolated pg module required');
const ci=process.argv.includes('--ci-disposable'),socketAt=process.argv.indexOf('--socket'),portAt=process.argv.indexOf('--port');
const socket=socketAt<0?null:process.argv[socketAt+1];
assert(ci||socket?.startsWith('/private/tmp/oddsphere-nba-r49-postgres-'),'disposable local service/socket only');
const imported=await import(pathToFileURL(modulePath).href),pg=imported.default??imported;
pg.types.setTypeParser(20,Number);
const connection={host:socket??'127.0.0.1',port:portAt<0?5432:Number(process.argv[portAt+1]),user:'postgres',...(ci?{password:'postgres'}:{})};
const name='nba_margin_feedback_r49_'+Date.now();assert(/^nba_margin_feedback_r49_\d+$/.test(name));
const admin=new pg.Client({...connection,database:'postgres'});await admin.connect();
let database:InstanceType<typeof pg.Client>|null=null;let upserts=0;const statements:string[]=[];
try{
 await admin.query('CREATE DATABASE '+name);database=new pg.Client({...connection,database:name});await database.connect();const db=database;
 await db.query(`CREATE TABLE lab_response_snapshots(snapshot_key text PRIMARY KEY,payload jsonb);CREATE TABLE cron_job_leases(job_name text PRIMARY KEY,run_id text,lease_expires_at text);CREATE TABLE prediction_records(id bigint PRIMARY KEY,sport text,market text,calibration_version text,game_date timestamptz,locked_at timestamptz,snapshot_json jsonb,external_id bigint,side text,line_value double precision);CREATE TABLE prediction_grades(id bigint PRIMARY KEY,prediction_record_id bigint REFERENCES prediction_records(id),result text,grade_source text,graded_at timestamptz,actual_home_score integer,actual_away_score integer);`);
 const client={from(table:string){assert(['lab_response_snapshots','cron_job_leases','prediction_grades'].includes(table));let fields='',limit=1000,update:Record<string,unknown>|null=null;const filters:Array<[string,string,unknown]>=[],order:Array<[string,{ascending:boolean}]>=[];let cursor:string|null=null;
  const run=async(single=false)=>{let sql:string;const values:unknown[]=[];
   if(update){assert.equal(table,'lab_response_snapshots');assert([key,totalKey].includes(String(update.snapshot_key)));upserts++;sql='INSERT INTO lab_response_snapshots VALUES($1,$2::jsonb) ON CONFLICT(snapshot_key) DO UPDATE SET payload=excluded.payload';values.push(update.snapshot_key,JSON.stringify(update.payload));}
   else{const joined=table==='prediction_grades'&&fields!=='id',alias=joined?'g.':'';
    const iso=(column:string)=>`to_char(${column} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;
    sql=joined?`SELECT g.id,g.prediction_record_id,g.result,g.grade_source,${iso('g.graded_at')} AS graded_at,g.actual_home_score,g.actual_away_score,jsonb_build_object('id',p.id,'sport',p.sport,'market',p.market,'calibration_version',p.calibration_version,'root',p.calibration_version,'game_date',${iso('p.game_date')},'locked_at',${iso('p.locked_at')},'external_id',p.external_id,'side',p.side,'line_value',p.line_value,'nativeAudit',p.snapshot_json->'nba_grounding_audit'->'native_margin_ensemble','independent',p.snapshot_json->'nba_grounding_audit'->'independent_projection','knowledge',p.snapshot_json->'nba_grounding_audit'->'market_reader_knowledge_state'->'independentInput','nativeFeedback',p.snapshot_json->'nba_grounding_audit'->'native_margin_ensemble'->'feedback','correction',p.snapshot_json->'supersedes_prediction_record_id','calibration',p.snapshot_json->'nba_grounding_audit'->'${fields.includes('total_calibration')?'total_calibration':'margin_calibration'}') AS prediction_records FROM prediction_grades g JOIN prediction_records p ON p.id=g.prediction_record_id`:`SELECT ${fields==='id'?'id':'*'} FROM ${table}`;
    const clauses=filters.map(([op,k,v])=>{assert(/^(?:prediction_records\.)?(?:sport|market|calibration_version|graded_at|id|snapshot_key|job_name)$/.test(k));const column=k.startsWith('prediction_records.')?'p.'+k.split('.')[1]:alias+k;values.push(v);return op==='in'?`${column}=ANY($${values.length})`:`${column}${({eq:'=',gte:'>=',lte:'<='} as Record<string,string>)[op]}$${values.length}`;});
    if(cursor){const m=/^graded_at.gt.(.+),and\(graded_at.eq.(.+),id.gt.(\d+)\)$/.exec(cursor);assert(m&&m[1]===m[2]);values.push(m[1],Number(m[3]));clauses.push(`(g.graded_at>$${values.length-1}::timestamptz OR (g.graded_at=$${values.length-1}::timestamptz AND g.id>$${values.length}))`);}
    if(clauses.length)sql+=' WHERE '+clauses.join(' AND ');if(order.length)sql+=' ORDER BY '+order.map(([k,v])=>{assert(['graded_at','id'].includes(k));return alias+k+(v.ascending?' ASC':' DESC');}).join(',');sql+=' LIMIT '+limit;
   }
   statements.push(sql);const result=await db.query(sql,values);return{data:single?result.rows[0]??null:result.rows,error:null};
  };
  const q={select(v:string){fields=v;return q;},eq(k:string,v:unknown){filters.push(['eq',k,v]);return q;},gte(k:string,v:unknown){filters.push(['gte',k,v]);return q;},lte(k:string,v:unknown){filters.push(['lte',k,v]);return q;},in(k:string,v:unknown){filters.push(['in',k,v]);return q;},order(k:string,v:{ascending:boolean}){order.push([k,v]);return q;},limit(v:number){limit=v;return q;},abortSignal(){return q;},or(v:string){cursor=v;return q;},upsert(v:Record<string,unknown>){update=v;return q;},maybeSingle(){return run(true);},then(done:(v:unknown)=>unknown,fail:(e:unknown)=>unknown){return run().then(done,fail);}};return q;}};
 const oldRelease=JSON.parse(oldHead.body).release as string;
 for(const [id,root,release,hash,locked]of[[9900001,oldRelease,oldRelease,oldHead.sha256,false],[9900002,'nba_conditional_margin_2026_12_04_r1_source_disagreement',NBA_MARGIN_CALIBRATION_RELEASE,head.hash,true],[9900003,'nba_conditional_margin_2026_12_04_r1_source_disagreement',oldRelease,head.hash,true]]as const){
  const calibration={status:'applied',release,headHash:hash,baseMargin:3,referenceMean:2,homeTeam:'ATL',awayTeam:'BOS',evaluatedAt:'2026-12-16T08:01:00Z',stateAvailableAt:'2026-12-16T08:00:00Z',reference:{capturedAt:'2026-12-16T08:00:00Z'}};
  await db.query('INSERT INTO prediction_records(id,sport,market,calibration_version,game_date,locked_at,snapshot_json) VALUES($1,\'nba\',\'spread\',$2,$3,$4,$5::jsonb)',[id,root,'2026-12-16T08:30:00Z',locked?'2026-12-16T08:15:00Z':null,JSON.stringify({nba_grounding_audit:{margin_calibration:calibration}})]);
 }
 await db.query("INSERT INTO prediction_grades VALUES(1,9900001,'pending','auto_score_ingest','2026-12-16T11:00:00.000001Z',null,null),(4000001,9900002,'win','auto_score_ingest','2026-12-16T11:00:00.000002Z',110,105),(4000002,9900003,'win','auto_score_ingest','2026-12-16T11:00:00.000003Z',110,105)");
 await db.query("INSERT INTO cron_job_leases VALUES('prediction_pipeline:nba','correct',$1)",[new Date(Date.now()+600000).toISOString()]);
 const legacy={release:oldRelease,exact:'original locked/seed evidence',probability:.6182736450192837,grade:'lean',price:-108,nativeArtifact:oldHead};const legacyKey='nba::margin-calibration-state::'+oldRelease;
 await db.query('INSERT INTO lab_response_snapshots VALUES($1,$2::jsonb)',[legacyKey,JSON.stringify(legacy)]);const readLegacy=async()=>(await db.query('SELECT payload FROM lab_response_snapshots WHERE snapshot_key=$1',[legacyKey])).rows[0].payload;assert.deepEqual(await readLegacy(),legacy);
 const first=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T14:00:00Z'});assert.equal(first.state.observations,260);assert.equal(first.diagnostics.applied,1);assert.equal(first.diagnostics.ignored,1);assert.deepEqual(first.checkpoint.pendingGradeIds,[1]);assert.equal(upserts,0);
 await assert.rejects(()=>persistNbaMarginCalibrationContext({client:client as never,context:first,writerRunId:'wrong'}),/lease/);assert.equal(upserts,0);await persistNbaMarginCalibrationContext({client:client as never,context:first,writerRunId:'correct'});assert.equal(upserts,1);
 const stored=(await db.query('SELECT payload FROM lab_response_snapshots WHERE snapshot_key=$1',[key])).rows[0].payload;assert.deepEqual(stored,first.checkpoint);
 const duplicate=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T14:00:00Z'});assert.deepEqual(duplicate.state,first.state);assert.equal(duplicate.diagnostics.applied,0);
 await db.query("UPDATE prediction_records SET calibration_version='nba_conditional_margin_2026_12_04_r1_source_disagreement',locked_at='2026-12-16T08:15:00Z' WHERE id=9900001 AND locked_at IS NULL");await db.query("UPDATE prediction_grades SET result='win',actual_home_score=100,actual_away_score=101,graded_at='2026-12-16T14:05:00.000001Z' WHERE id=1");
 const older=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T14:30:00Z'});assert.equal(older.state.observations,261);assert.equal(older.state.lastId,9900001);assert.deepEqual(older.checkpoint.pendingGradeIds,[]);assert.deepEqual(await readLegacy(),legacy);
 await persistNbaMarginCalibrationContext({client:client as never,context:older,writerRunId:'correct'});
 const synthetic=syntheticNbaNativeMember(),audit=synthetic.grounding_audit!.native_margin_ensemble as {feedback:unknown;receipt:{evaluatedAt:string;stateAvailableAt:string}},calibration={status:'applied',release:NBA_MARGIN_CALIBRATION_RELEASE,headHash:head.hash,baseMargin:4,referenceMean:3,homeTeam:'ATL',awayTeam:'BOS',evaluatedAt:audit.receipt.evaluatedAt,stateAvailableAt:audit.receipt.stateAvailableAt,reference:{capturedAt:audit.receipt.evaluatedAt}};
 const spread=synthetic.intelligence.spread;
 await db.query("INSERT INTO prediction_records(id,sport,market,calibration_version,game_date,locked_at,snapshot_json,external_id,side,line_value) VALUES(9900004,'nba','spread',$1,'2026-12-16T08:30:00Z','2026-12-16T08:15:00Z',$2::jsonb,$3,$4,$5)",[NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE,JSON.stringify({nba_grounding_audit:{margin_calibration:calibration,native_margin_ensemble:audit}}),synthetic.game_external_id,spread.pick_side,spread.consensus_line]);
 await db.query("INSERT INTO prediction_grades VALUES(4000003,9900004,'win','auto_score_ingest','2026-12-16T14:40:00.000001Z',120,110)");
 const joint=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T15:00:00Z'});assert.equal(joint.diagnostics.applied,1);assert.equal(joint.state.observations,262);assert.equal(joint.nativeState.positive.observations,262);assert.equal(joint.nativeState.gate.observations,109);
 await persistNbaMarginCalibrationContext({client:client as never,context:joint,writerRunId:'correct'});
 const jointAgain=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T15:00:00Z'});assert.equal(jointAgain.diagnostics.applied,0);assert.deepEqual(jointAgain.checkpoint.ensembleState,joint.checkpoint.ensembleState);
 await db.query("INSERT INTO prediction_records(id,sport,market,calibration_version,game_date,locked_at,snapshot_json,external_id,side,line_value) VALUES(9900005,'nba','spread',$1,'2026-12-16T08:30:00Z','2026-12-16T08:15:00Z',$2::jsonb,$3,$4,$5)",[NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE,JSON.stringify({nba_grounding_audit:{margin_calibration:{...calibration,release:oldRelease,headHash:oldHead.sha256},native_margin_ensemble:audit}}),synthetic.game_external_id,spread.pick_side,spread.consensus_line]);
 await db.query("INSERT INTO prediction_grades VALUES(4000004,9900005,'win','auto_score_ingest','2026-12-16T15:05:00.000001Z',120,110)");
 await assert.rejects(()=>loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:'2026-12-16T15:10:00Z'}),/native finalized original parent binding/);
 assert.equal(upserts,3,'a crossed native/legacy parent cannot advance any checkpoint');
 assert.deepEqual(await readLegacy(),legacy);
 // New complete-game originals teach each co-resident posterior exactly once.
 // Fault fixtures above are disposable local rows; remove only that injected row.
 await db.query('DELETE FROM prediction_grades WHERE prediction_record_id=9900005');await db.query('DELETE FROM prediction_records WHERE id=9900005');
 const complete=syntheticCompleteNativeMember(),ga=complete.grounding_audit!,ma=ga.native_margin_ensemble as {receipt:{evaluatedAt:string}},ta=ga.total_calibration as {parent:Record<string,unknown>};
 const tip=complete.tip_iso_utc!,lockedAt=new Date(Date.parse(tip)-3600000).toISOString(),gradeAt=new Date(Date.parse(tip)+5*3600000).toISOString(),after=new Date(Date.parse(gradeAt)+60000).toISOString();
 Object.assign(ga.margin_calibration!,{baseMargin:4,homeTeam:'ATL',awayTeam:'BOS',reference:{capturedAt:ma.receipt.evaluatedAt}});
 await db.query("INSERT INTO prediction_records VALUES(9900010,'nba','spread',$1,$2,$3,$4::jsonb,$5,$6,$7)",[NBA_NATIVE_MARGIN_LOCATION_RELEASE,tip,lockedAt,JSON.stringify({nba_grounding_audit:ga}),complete.game_external_id,complete.intelligence.spread.pick_side,complete.intelligence.spread.consensus_line]);
 await db.query("INSERT INTO prediction_grades VALUES(4000010,9900010,'win','auto_score_ingest',$1,120,110)",[gradeAt]);
 const r2=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:after});assert.equal(r2.diagnostics.applied,1);assert.equal(r2.state.observations,263);assert.equal(r2.nativeState.positive.observations,263);assert.equal(r2.nativeState.gate.observations,110);assert.equal(r2.nativeLocationState.observations,109);
 await assert.rejects(()=>persistNbaMarginCalibrationContext({client:client as never,context:r2,writerRunId:'wrong'}),/lease/);const beforeR2=JSON.stringify(ga);
 await persistNbaMarginCalibrationContext({client:client as never,context:r2,writerRunId:'correct'});const r2Again=await loadNbaMarginCalibrationContext({client:client as never,evaluatedAt:after});assert.equal(r2Again.diagnostics.applied,0);assert.deepEqual(r2Again.checkpoint.locationState,r2.checkpoint.locationState);assert.equal(JSON.stringify(ga),beforeR2);
 // The exact 14 pending R5 grade IDs survive the new Total checkpoint. They
 // remain pending synthetic originals here, not discarded or invented finals.
 const pendingIds=(JSON.parse(totalBootstrap.body)as{parentCheckpoint:{pendingGradeIds:number[]}}).parentCheckpoint.pendingGradeIds;assert.equal(pendingIds.length,14);
 for(let i=0;i<pendingIds.length;i++){
  const id=9900100+i;await db.query("INSERT INTO prediction_records VALUES($1,'nba','total',$2,$3,null,$4::jsonb,$5,'over',230.5)",[id,String(ta.parent.release),tip,JSON.stringify({nba_grounding_audit:{total_calibration:ta.parent}}),complete.game_external_id]);
  await db.query("INSERT INTO prediction_grades VALUES($1,$2,'pending','auto_score_ingest',$3,null,null)",[pendingIds[i],id,ma.receipt.evaluatedAt]);
 }
 const totalOriginal={nba_grounding_audit:ga};await db.query("INSERT INTO prediction_records VALUES(9900020,'nba','total',$1,$2,$3,$4::jsonb,$5,$6,$7)",[NBA_NATIVE_TOTAL_RELEASE,tip,lockedAt,JSON.stringify(totalOriginal),complete.game_external_id,complete.intelligence.total.pick_side,complete.intelligence.total.consensus_line]);
 await db.query("INSERT INTO prediction_grades VALUES(4000020,9900020,'win','auto_score_ingest',$1,120,110)",[gradeAt]);
 const tc=await loadNbaNativeTotalContext({client:client as never,evaluatedAt:after});assert.equal(tc.diagnostics.applied,1);assert.equal(tc.diagnostics.nativeApplied,1);assert.equal(tc.nativeState.observations,260);assert.deepEqual(tc.checkpoint.pendingGradeIds,[...pendingIds].sort((a,b)=>a-b));
 const beforeTotal=upserts;await assert.rejects(()=>persistNbaNativeTotalContext({client:client as never,context:tc,writerRunId:'wrong'}),/lease/);assert.equal(upserts,beforeTotal);await persistNbaNativeTotalContext({client:client as never,context:tc,writerRunId:'correct'});const tcAgain=await loadNbaNativeTotalContext({client:client as never,evaluatedAt:after});assert.equal(tcAgain.diagnostics.applied,0);assert.equal(tcAgain.diagnostics.nativeApplied,0);assert.deepEqual(tcAgain.checkpoint.nativeState,tc.checkpoint.nativeState);assert.deepEqual(await readLegacy(),legacy);
 const originalStored=(await db.query('SELECT snapshot_json FROM prediction_records WHERE id=9900020')).rows[0].snapshot_json;assert.deepEqual(originalStored,totalOriginal);
 const malformedTotal=structuredClone(totalOriginal);delete (malformedTotal.nba_grounding_audit.total_calibration as {mean?:number}).mean;
 await db.query("INSERT INTO prediction_records VALUES(9900030,'nba','total',$1,$2,$3,$4::jsonb,$5,'over',230.5)",[NBA_NATIVE_TOTAL_RELEASE,tip,lockedAt,JSON.stringify(malformedTotal),complete.game_external_id]);await db.query("INSERT INTO prediction_grades VALUES(4000030,9900030,'win','auto_score_ingest',$1,120,110)",[gradeAt]);const beforeMalformed=upserts;await assert.rejects(()=>loadNbaNativeTotalContext({client:client as never,evaluatedAt:after}),/stored source differs/);assert.equal(upserts,beforeMalformed,'Malformed audit must not advance either native or parent master');
 const frozen=JSON.parse(readFileSync('lib/automodel/nba/modelArtifacts/nbaMarginResidualBootstrapR3.json','utf8'));await db.query("INSERT INTO lab_response_snapshots VALUES('frozen-r3',$1::jsonb)",[JSON.stringify(frozen)]);assert.deepEqual((await db.query("SELECT payload FROM lab_response_snapshots WHERE snapshot_key='frozen-r3'")).rows[0].payload,frozen);
 assert(statements.some(s=>s.includes('p.calibration_version=ANY(')));assert.equal(NBA_MARGIN_FEEDBACK_ROOT_RELEASES.length,5);assert(!statements.some(s=>/UPDATE prediction_records|DELETE FROM prediction_records/.test(s)));
 console.log(JSON.stringify({passed:true,realPostgreSQL:true,disposableDatabase:true,rootArrayJoinApplied:true,exactParentPairsAndCrossedRefusal:true,nativeRootWithLegacyParentRefused:true,wrongLeaseUpserts:0,validLeaseUpserts:upserts,oldIdPendingRootMigrationLearnedOnce:true,checkpointAndFrozenStringJSONBExact:true,newNativeJointGateLearnedExactlyOnce:true,completeNativeR2LearnedOnce:true,totalR6LearnedOnce:true,all14PendingIdsPreserved:true,legacyR2StoredPayloadExact:true,statementCount:statements.length,providerCalls:0,productionWrites:0}));
}finally{if(database)await database.end();await admin.query('DROP DATABASE IF EXISTS '+name+' WITH (FORCE)');await admin.end();}

}
void main();
