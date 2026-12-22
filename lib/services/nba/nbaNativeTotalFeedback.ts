import { readNbaJointParentObservation } from "./nbaJointParentObservation";
import { NBA_JOINT_EVIDENCE_RELEASE } from "../../automodel/nba/nbaJointEvidence";
import type { NbaJointEvidenceAudit } from "./nbaJointEvidenceAuthor";
import { NBA_TOTAL_RELIABILITY_ENABLED, NBA_TOTAL_RELIABILITY_RELEASE, NBA_TOTAL_RELIABILITY_AVAILABLE_BY } from "../../automodel/nba/nbaTotalReliability";
import { readNbaTotalReliabilityContext, observeNbaTotalReliabilityGrade, finalizeNbaTotalReliabilityContext, persistNbaTotalReliabilityContext, type NbaTotalReliabilityContext, type NbaReliabilityGradeRow } from "./nbaTotalReliabilityFeedback";
import type{SupabaseClient}from"@supabase/supabase-js";
import{isDeepStrictEqual}from"node:util";
import bootstrapArtifact from"../../automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json";
import{decodeNbaNativeFrozen}from"../../automodel/nba/nbaNativeMarginCodec";
import{NBA_NATIVE_TOTAL_HEAD,NBA_NATIVE_TOTAL_RELEASE,decodeNbaNativeTotalState,encodeNbaNativeTotalState,advanceNbaNativeTotalState,createNbaNativeTotalLaw,type NbaNativeTotalState,type NbaEncodedNativeTotalState,type NbaNativeTotalReceipt}from"../../automodel/nba/nbaNativeTotal";
import{NBA_PACE_OVERTIME_TOTAL_HEAD,type NbaPaceOvertimeTotalFeedbackCheckpoint}from"./nbaPaceOvertimeTotalFeedback";
import{NBA_PACE_OVERTIME_TOTAL_RELEASE,advanceNbaPaceOvertimeTotalState,assertNbaPaceOvertimeTotalState,type NbaPaceOvertimeTotalFeedback,type NbaPaceOvertimeTotalState}from"../../automodel/nba/nbaPaceOvertimeTotal";
import{assertNbaPaceOvertimeSourceReceipt,type NbaPaceOvertimeSourceReceipt}from"../../automodel/nba/nbaPaceOvertimeSource";
import{nbaTotalPriceQuantile}from"../../automodel/nba/nbaPriceAwareTotal";
import{encodeNbaConsumedPredictionIds,decodeNbaConsumedPredictionIds}from"./nbaTotalResidualFeedback";
import{visitNbaFinalizedFeedbackRows,nbaFinalizationTimestampKey}from"./nbaFinalizedFeedbackDiscovery";

const bootstrap=decodeNbaNativeFrozen<{headRelease:string;headHash:string;state:NbaEncodedNativeTotalState;consumedOriginalIds:number[];parentCheckpoint:NbaPaceOvertimeTotalFeedbackCheckpoint;capturedAt:string}>(bootstrapArtifact);
export const NBA_NATIVE_TOTAL_FEEDBACK_RELEASE="nba_native_total_feedback_2026_12_15_r6_shared_parent_checkpoint"as const;
export const NBA_NATIVE_TOTAL_FEEDBACK_KEY=`nba::total-calibration-state::${NBA_NATIVE_TOTAL_RELEASE}`;
const PREVIOUS_RELIABILITY_PARENT_RELEASE="nba_native_total_feedback_2026_12_18_r7_reliability_source_stream" as const;
export const NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE="nba_native_total_feedback_2026_12_22_r8_joint_source_stream" as const;
const PREVIOUS_RELIABILITY_PARENT_KEY=`${NBA_NATIVE_TOTAL_FEEDBACK_KEY}::reliability_r1_parent`;
export const NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY=`${PREVIOUS_RELIABILITY_PARENT_KEY}::joint_r1_parent`;
type Components={means:[number,number,number];sigmas:[number,number,number]};
type Pending=NbaPaceOvertimeTotalFeedback&{gradeId:number;native?:Components};
export type NbaNativeTotalCheckpoint={release:typeof NBA_NATIVE_TOTAL_FEEDBACK_RELEASE|typeof NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE;headHash:string;state:NbaPaceOvertimeTotalState;nativeState:NbaEncodedNativeTotalState;gradeCursor:number;pending:Pending[];pendingGradeIds:number[];consumedIdsGzipBase64:string;nativeConsumedIdsGzipBase64:string;updatedAt:string};
export type NbaNativeTotalContext={reliability?:NbaTotalReliabilityContext;head:typeof NBA_PACE_OVERTIME_TOTAL_HEAD;state:NbaPaceOvertimeTotalState;nativeState:NbaNativeTotalState;checkpoint:NbaNativeTotalCheckpoint;diagnostics:{fromBootstrap:boolean;gradeRowsRead:number;applied:number;nativeApplied:number;pending:number;ignored:number;checkpointBytes:number}};
function validate(c:NbaNativeTotalCheckpoint,at:string):void{
 assertNbaPaceOvertimeTotalState(c.state);const native=decodeNbaNativeTotalState(c.nativeState),seen=decodeNbaConsumedPredictionIds(c.consumedIdsGzipBase64),nativeSeen=decodeNbaConsumedPredictionIds(c.nativeConsumedIdsGzipBase64);
 if(![NBA_NATIVE_TOTAL_FEEDBACK_RELEASE,NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE].includes(c.release)||c.headHash!==NBA_NATIVE_TOTAL_HEAD.hash||c.state.at*1000>Date.parse(at)||native.at*1000>Date.parse(at)||native.observations<259||seen.length<259||nativeSeen.length!==native.observations||!Number.isSafeInteger(c.gradeCursor)||c.gradeCursor<bootstrap.parentCheckpoint.gradeCursor||!Array.isArray(c.pending)||c.pending.length>512||!Array.isArray(c.pendingGradeIds)||c.pendingGradeIds.length>512||!Number.isFinite(Date.parse(c.updatedAt))||Date.parse(c.updatedAt)>Date.parse(at)||new Set(c.pending.map(o=>o.id)).size!==c.pending.length||new Set(c.pendingGradeIds).size!==c.pendingGradeIds.length||c.pendingGradeIds.some(id=>!Number.isSafeInteger(id)||id<=0||id>c.gradeCursor))throw Error("Invalid NBA native Total checkpoint");
 for(const o of c.pending){if(!Number.isSafeInteger(o.id)||o.id<=0||!Number.isSafeInteger(o.gradeId)||o.gradeId<=0||o.gradeId>c.gradeCursor||![Date.parse(o.availableAt),o.baseTotal,o.referenceMean,o.priceCoordinate,o.actualTotal].every(Number.isFinite)||o.baseTotal<=0||o.referenceMean<=0||o.actualTotal<=0)throw Error("Invalid NBA native Total pending observation");assertNbaPaceOvertimeSourceReceipt(o.source,o.evaluatedAt);if(o.native&&(o.native.means.length!==3||o.native.sigmas.length!==3||[...o.native.means,...o.native.sigmas].some(v=>!Number.isFinite(v)||v<=0)))throw Error("Invalid NBA native Total pending components");}
}
function initial():NbaNativeTotalCheckpoint{
 const parent=bootstrap.parentCheckpoint;
 if(bootstrap.headRelease!==NBA_NATIVE_TOTAL_RELEASE||bootstrap.headHash!==NBA_NATIVE_TOTAL_HEAD.hash||parent.headHash!==NBA_PACE_OVERTIME_TOTAL_HEAD.hash||!isDeepStrictEqual([...decodeNbaConsumedPredictionIds(parent.consumedIdsGzipBase64)].sort((a,b)=>a-b),[...bootstrap.consumedOriginalIds].sort((a,b)=>a-b)))throw Error("NBA native Total bootstrap lineage differs");
 return{release:NBA_NATIVE_TOTAL_FEEDBACK_RELEASE,headHash:NBA_NATIVE_TOTAL_HEAD.hash,state:structuredClone(parent.state),nativeState:structuredClone(bootstrap.state),gradeCursor:parent.gradeCursor,pending:structuredClone(parent.pending),pendingGradeIds:[...parent.pendingGradeIds],consumedIdsGzipBase64:parent.consumedIdsGzipBase64,nativeConsumedIdsGzipBase64:encodeNbaConsumedPredictionIds(bootstrap.consumedOriginalIds),updatedAt:parent.updatedAt};
}
type RecordRow={id:number;model_version?:string;joint?:NbaJointEvidenceAudit|null;reliability?:import("../../automodel/nba/nbaTotalReliability").NbaTotalReliabilityAudit;side?:string;line_value?:number|null;odds_american?:number|null;model_probability?:number|null;external_id:number;sport:string;market:string;root:string;game_date:string;locked_at:string|null;correction:unknown;calibration:Record<string,unknown>|null;independent:{margin_home?:number;total?:number}|null;knowledge:{margin?:number;total?:number;totalSigma?:number}|null};
type GradeRow={id:number;prediction_record_id:number;result:string;grade_source:string;graded_at:string;actual_home_score:number|null;actual_away_score:number|null;prediction_records:RecordRow|RecordRow[]};
const columns="id,prediction_record_id,result,grade_source,graded_at,actual_home_score,actual_away_score,prediction_records!inner(id,external_id,sport,market,root:calibration_version,game_date,locked_at,correction:snapshot_json->supersedes_prediction_record_id,calibration:snapshot_json->nba_grounding_audit->total_calibration,independent:snapshot_json->nba_grounding_audit->independent_projection,knowledge:snapshot_json->nba_grounding_audit->market_reader_knowledge_state->independentInput)";
/** SELECT-only loader. The sole existing NBA leased writer persists one NEW
 * parent/native master; the old R5 checkpoint and every locked row stay intact. */
export async function loadNbaNativeTotalContext(args:{client:SupabaseClient;evaluatedAt:string;enableReliability?:boolean}):Promise<NbaNativeTotalContext>{
 const at=Date.parse(args.evaluatedAt);if(!Number.isFinite(at))throw Error("Invalid NBA native Total clock");
 const enabled=(args.enableReliability??NBA_TOTAL_RELIABILITY_ENABLED)&&at>=Date.parse(NBA_TOTAL_RELIABILITY_AVAILABLE_BY);
 const reliability=enabled?await readNbaTotalReliabilityContext(args):undefined;
 const key=enabled?NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY:NBA_NATIVE_TOTAL_FEEDBACK_KEY;
 const expected=enabled?NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE:NBA_NATIVE_TOTAL_FEEDBACK_RELEASE;
 const feedbackColumns=enabled?columns.replace("id,external_id,sport,market,root:","id,external_id,model_version,side,line_value,odds_american,model_probability,joint:snapshot_json->nba_grounding_audit->joint_evidence,reliability:snapshot_json->nba_grounding_audit->total_reliability,sport,market,root:"):columns;
 const cached=await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key",key).maybeSingle();if(cached.error)throw Error(`NBA native Total checkpoint read failed: ${cached.error.message}`);
 let previous=cached.data?.payload?structuredClone(cached.data.payload) as NbaNativeTotalCheckpoint:initial();
 if(enabled&&!cached.data?.payload){
  const old=await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key",PREVIOUS_RELIABILITY_PARENT_KEY).maybeSingle();
  if(old.error)throw Error(`NBA original reliability parent checkpoint read failed: ${old.error.message}`);
  if(old.data?.payload){
   if(old.data.payload.release!==PREVIOUS_RELIABILITY_PARENT_RELEASE)throw Error("NBA original reliability parent release differs");
   previous={...structuredClone(old.data.payload),release:NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE};
  }else{
   const legacy=await args.client.from("lab_response_snapshots").select("payload").eq("snapshot_key",NBA_NATIVE_TOTAL_FEEDBACK_KEY).maybeSingle();if(legacy.error)throw Error(`NBA native Total legacy checkpoint read failed: ${legacy.error.message}`);
   previous=legacy.data?.payload?structuredClone(legacy.data.payload) as NbaNativeTotalCheckpoint:initial();validate(previous,args.evaluatedAt);
   if(previous.release!==NBA_NATIVE_TOTAL_FEEDBACK_RELEASE)throw Error("NBA reliability parent legacy release differs");
   previous.release=NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE;
  }
 }
 validate(previous,args.evaluatedAt);if(previous.release!==expected)throw Error("NBA Total checkpoint/key release mismatch");
 const frontier=await args.client.from("prediction_grades").select("id").order("id",{ascending:false}).limit(1).maybeSingle();if(frontier.error)throw Error(`NBA native Total frontier failed: ${frontier.error.message}`);const highWater=Number(frontier.data?.id??previous.gradeCursor);if(!Number.isSafeInteger(highWater)||highWater<previous.gradeCursor)throw Error("NBA native Total frontier regressed");
 const seen=new Set(decodeNbaConsumedPredictionIds(previous.consumedIdsGzipBase64)),nativeSeen=new Set(decodeNbaConsumedPredictionIds(previous.nativeConsumedIdsGzipBase64)),pending=new Map(previous.pending.map(o=>[o.id,o])),pendingGradeIds=new Set(previous.pendingGradeIds);let gradeRowsRead=0,ignored=0;
 const consume=(row:GradeRow)=>{
  if(reliability)observeNbaTotalReliabilityGrade(reliability,row as unknown as NbaReliabilityGradeRow);
  gradeRowsRead++;const record=Array.isArray(row.prediction_records)?row.prediction_records[0]:row.prediction_records;if(!record||record.id!==row.prediction_record_id||record.sport!=="nba"||record.market!=="total")throw Error("Cross-sport or misbound NBA native Total feedback");
  const jointSource=readNbaJointParentObservation(record,row),sourceRoot=jointSource?NBA_TOTAL_RELIABILITY_RELEASE:record.root;
  if(seen.has(record.id)){pendingGradeIds.delete(row.id);return;}
  let cal=record.calibration;let native:Components|undefined;
  if(!cal||cal.status!=="applied"||record.correction!==null){ignored++;pendingGradeIds.delete(row.id);return;}
  if(cal.release===NBA_NATIVE_TOTAL_RELEASE){
   if((sourceRoot!==NBA_NATIVE_TOTAL_RELEASE&&!(reliability&&sourceRoot===NBA_TOTAL_RELIABILITY_RELEASE))||cal.headHash!==NBA_NATIVE_TOTAL_HEAD.hash)throw Error("NBA native Total original root differs");
   const law=createNbaNativeTotalLaw(cal.receipt as NbaNativeTotalReceipt),r=law.receipt;
   const near=(value:unknown,expected:number)=>typeof value==="number"&&Number.isFinite(value)&&Math.abs(value-expected)<=1e-9;
   if(r.eventId!==record.external_id||Date.parse(r.tip)!==Date.parse(record.game_date)||cal.evaluatedAt!==r.evaluatedAt||cal.stateAvailableAt!==r.stateAvailableAt||!near(cal.mean,law.mean)||!near(cal.variance,law.variance)||!near(cal.sigma,Math.sqrt(law.variance))||!isDeepStrictEqual(cal.parent,r.parent))throw Error("NBA native Total stored source differs");
   if(record.independent?.margin_home!==r.independent.margin||record.independent?.total!==r.independent.total||record.knowledge?.margin!==r.independent.margin||record.knowledge?.total!==r.independent.total||record.knowledge?.totalSigma!==r.independent.totalSigma)throw Error("NBA native Total pristine source frame differs");
   native={means:[...r.means],sigmas:[...r.sigmas]};cal=r.parent as unknown as Record<string,unknown>;
  }else if(cal.release!==NBA_PACE_OVERTIME_TOTAL_RELEASE||cal.headHash!==NBA_PACE_OVERTIME_TOTAL_HEAD.hash){ignored++;pendingGradeIds.delete(row.id);return;}
  else if(sourceRoot!==NBA_PACE_OVERTIME_TOTAL_RELEASE)throw Error("NBA Total legacy root and parent differ");
  if(Date.parse(row.graded_at)>at){pendingGradeIds.add(row.id);return;}if(row.result==="pending"||!record.locked_at){pendingGradeIds.add(row.id);return;}
  if(reliability&&nbaFinalizationTimestampKey(row.graded_at)>nbaFinalizationTimestampKey(args.evaluatedAt)){pendingGradeIds.add(row.id);return;}
  pendingGradeIds.delete(row.id);
  if(!["win","loss","push"].includes(row.result)||row.grade_source!=="auto_score_ingest"){ignored++;return;}
  const start=Date.parse(record.game_date),locked=Date.parse(record.locked_at),graded=Date.parse(row.graded_at),evaluated=Date.parse(String(cal.evaluatedAt)),stateAt=Date.parse(String(cal.stateAvailableAt));const ref=cal.reference as{capturedAt?:string;fairOver?:number}|undefined,captured=Date.parse(String(ref?.capturedAt)),source=cal.source as NbaPaceOvertimeSourceReceipt;assertNbaPaceOvertimeSourceReceipt(source,String(cal.evaluatedAt));
  const baseTotal=Number(cal.baseTotal),referenceMean=Number(cal.referenceMean),priceCoordinate=Number(cal.priceCoordinate);
  if(source.gameId!==record.external_id||Date.parse(source.featureCutoff)!==start||Math.abs(Number(cal.effectiveTotalInput)-baseTotal-source.sourceDelta)>1e-10||cal.baseReaderTotal!==cal.baseTotal||evaluated<Date.parse(NBA_PACE_OVERTIME_TOTAL_HEAD.availableBy)||ref?.fairOver===undefined||Math.abs(nbaTotalPriceQuantile(ref.fairOver)-priceCoordinate)>1e-10||![start,locked,graded,evaluated,stateAt,captured,baseTotal,referenceMean,priceCoordinate,cal.effectiveTotalInput,cal.mean,cal.sigma,cal.variance].every(Number.isFinite)||Number(cal.sigma)<=0||Math.abs(Number(cal.sigma)**2-Number(cal.variance))>1e-8||captured>evaluated||stateAt>evaluated||evaluated>locked||locked>=start||graded<start||graded>at||!Number.isInteger(row.actual_home_score)||!Number.isInteger(row.actual_away_score)||row.actual_home_score!<0||row.actual_away_score!<0||baseTotal<=0||referenceMean<=0)throw Error("Invalid NBA native Total finalized source receipt");
  const actualTotal=row.actual_home_score!+row.actual_away_score!;if(actualTotal<=0||actualTotal>600)throw Error("Invalid NBA native Total actual score");
  // Legacy R5 originals can teach from their own exact saved input fields.
  // No new model output or missing locked field is reconstructed or stored.
  if(!native&&record.independent&&record.knowledge&&record.independent.margin_home===record.knowledge.margin&&record.independent.total===record.knowledge.total&&record.knowledge.totalSigma===NBA_NATIVE_TOTAL_HEAD.independentTotalSigma&&Number.isFinite(record.independent.total)&&Number.isFinite(cal.mean)&&Number.isFinite(cal.sigma))native={means:[Number(cal.mean),record.independent.total!,Number(cal.effectiveTotalInput)],sigmas:[Number(cal.sigma),NBA_NATIVE_TOTAL_HEAD.independentTotalSigma,NBA_NATIVE_TOTAL_HEAD.independentTotalSigma]};
  pending.set(record.id,{id:record.id,gradeId:row.id,availableAt:new Date(Math.max(start+5*3600000,graded)).toISOString(),baseTotal,referenceMean,priceCoordinate,actualTotal,source,evaluatedAt:String(cal.evaluatedAt),...(native?{native}:{})});
 };
 for(let offset=0;offset<previous.pendingGradeIds.length;offset+=100){const ids=previous.pendingGradeIds.slice(offset,offset+100),q=await args.client.from("prediction_grades").select(feedbackColumns).in("id",ids).eq("prediction_records.sport","nba").eq("prediction_records.market","total");if(q.error||q.data?.length!==ids.length)throw Error(`NBA native Total pending lookup failed: ${q.error?.message??"membership"}`);for(const row of q.data)consume(row as unknown as GradeRow);}
 await visitNbaFinalizedFeedbackRows<GradeRow>({client:args.client,market:"total",columns:feedbackColumns,calibrationRelease:NBA_NATIVE_TOTAL_RELEASE,compatibleRootReleases:[NBA_PACE_OVERTIME_TOTAL_RELEASE,NBA_NATIVE_TOTAL_RELEASE,...(enabled?[NBA_TOTAL_RELIABILITY_RELEASE,NBA_JOINT_EVIDENCE_RELEASE]:[])],since:reliability&&Date.parse(reliability.checkpoint.updatedAt)<Date.parse(previous.updatedAt)?reliability.checkpoint.updatedAt:previous.updatedAt,through:args.evaluatedAt,consume});
 let state=structuredClone(previous.state),nativeState=decodeNbaNativeTotalState(previous.nativeState),applied=0,nativeApplied=0;
 for(const o of[...pending.values()].sort((a,b)=>Date.parse(a.availableAt)-Date.parse(b.availableAt)||a.id-b.id)){if(Date.parse(o.availableAt)>at)continue;if(!seen.has(o.id)){state=advanceNbaPaceOvertimeTotalState({head:NBA_PACE_OVERTIME_TOTAL_HEAD,state,observation:o});seen.add(o.id);applied++;}if(o.native&&!nativeSeen.has(o.id)){nativeState=advanceNbaNativeTotalState({state:nativeState,...o.native,actualTotal:o.actualTotal,availableAt:o.availableAt});nativeSeen.add(o.id);nativeApplied++;}pending.delete(o.id);}
 const checkpoint:NbaNativeTotalCheckpoint={release:expected,headHash:NBA_NATIVE_TOTAL_HEAD.hash,state,nativeState:encodeNbaNativeTotalState(nativeState),gradeCursor:highWater,pending:[...pending.values()],pendingGradeIds:[...pendingGradeIds].sort((a,b)=>a-b),consumedIdsGzipBase64:encodeNbaConsumedPredictionIds([...seen]),nativeConsumedIdsGzipBase64:encodeNbaConsumedPredictionIds([...nativeSeen]),updatedAt:args.evaluatedAt};validate(checkpoint,args.evaluatedAt);const checkpointBytes=Buffer.byteLength(JSON.stringify(checkpoint));if(checkpointBytes>1024**2)throw Error("NBA native Total checkpoint byte budget exceeded");
 if(reliability)finalizeNbaTotalReliabilityContext(reliability,args.evaluatedAt);
 return{...(reliability?{reliability}:{}),head:NBA_PACE_OVERTIME_TOTAL_HEAD,state,nativeState,checkpoint,diagnostics:{fromBootstrap:!cached.data,gradeRowsRead,applied,nativeApplied,pending:pending.size+pendingGradeIds.size,ignored,checkpointBytes}};
}
export async function persistNbaNativeTotalContext(args:{client:SupabaseClient;context:NbaNativeTotalContext;writerRunId:string}):Promise<void>{
 const lease=await args.client.from("cron_job_leases").select("run_id,lease_expires_at").eq("job_name","prediction_pipeline:nba").maybeSingle();if(lease.error||lease.data?.run_id!==args.writerRunId||Date.parse(lease.data.lease_expires_at)<=Date.now())throw Error("NBA native Total checkpoint requires the active prediction_pipeline:nba lease");
 const c=args.context.checkpoint;if((c.release===NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE)!==Boolean(args.context.reliability))throw Error("NBA Total parent/reliability checkpoint pairing differs");validate(c,c.updatedAt);const retention=new Date(Date.parse(c.updatedAt)+550*86400000).toISOString(),q=await args.client.from("lab_response_snapshots").upsert({snapshot_key:c.release===NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE?NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY:NBA_NATIVE_TOTAL_FEEDBACK_KEY,kind:"daily_edge",sport:"nba",slate_date:null,payload:c,payload_version:c.release,source:"nba_daily_refresh",generated_at:c.updatedAt,updated_at:c.updatedAt,expires_at:retention,stale_until:retention},{onConflict:"snapshot_key"});if(q.error)throw Error(`NBA native Total checkpoint write failed: ${q.error.message}`);
 if(args.context.reliability)await persistNbaTotalReliabilityContext({client:args.client,context:args.context.reliability,writerRunId:args.writerRunId});
}
