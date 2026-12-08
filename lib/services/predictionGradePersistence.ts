import type {SupabaseClient} from '@supabase/supabase-js';
import type {PredictionGradeRow} from '../types/domain/Tracking';

export const PREDICTION_GRADE_PERSISTENCE_RELEASE='prediction_grade_persistence_2026_12_08_r1_exact_noops_bounded_batches';
export const PREDICTION_GRADE_BATCH_SIZE=100;

/** Missing and explicitly null columns have different PostgREST semantics.
 * Keep identical JSON column sets together, especially omitted graded_at. */
export function predictionGradeColumnShape(row:PredictionGradeRow):string {
 return JSON.stringify(Object.keys(row).filter(key=>row[key as keyof PredictionGradeRow]!==undefined).sort());
}

/** Recompute from the original record and fresh official result every time.
 * Skip only a settled row whose entire outgoing payload is already stored. */
export function isUnchangedSettledPredictionGrade(existing:Partial<PredictionGradeRow>|undefined,next:PredictionGradeRow):boolean {
 return !!existing&&existing.result!=='pending'&&next.result!=='pending'&&
  Object.entries(next).filter(([,value])=>value!==undefined).every(([key,value])=>Object.hasOwn(existing,key)&&existing[key as keyof PredictionGradeRow]===value);
}

/** Identical payloads, original order and per-record error accounting. A bad
 * batch is retried individually so one rejected row cannot hide good results. */
export async function persistPredictionGradeBatch(client:SupabaseClient,rows:readonly PredictionGradeRow[]) {
 if(rows.length>PREDICTION_GRADE_BATCH_SIZE)throw Error('Prediction grade batch exceeds its bound');
 if(rows.length&&rows.some(row=>predictionGradeColumnShape(row)!==predictionGradeColumnShape(rows[0])))throw Error('Prediction grade batch has mixed column sets');
 const result={written:0,errors:[] as Array<{prediction_record_id:number;reason:string}>};
 if(!rows.length)return result;
 const write=async(payload:PredictionGradeRow|PredictionGradeRow[])=>{
  try{const{error}=await client.from('prediction_grades').upsert(payload,{onConflict:'prediction_record_id'});return error?.message??null;}
  catch(error){return error instanceof Error?error.message:String(error);}
 };
 // The SDK derives a bulk request's column list from Object.keys before JSON
 // drops undefined values. Strip them on copies so omitted columns really
 // stay omitted rather than being submitted as missing/null bulk columns.
 const bulkRows=rows.map(row=>Object.fromEntries(Object.entries(row).filter(([,value])=>value!==undefined)) as PredictionGradeRow);
 const error=await write(rows.length===1?rows[0]:bulkRows);
 if(error===null){result.written=rows.length;return result;}
 if(rows.length===1){result.errors.push({prediction_record_id:rows[0].prediction_record_id,reason:error});return result;}
 for(const row of rows){const error=await write(row);if(error===null)result.written++;else result.errors.push({prediction_record_id:row.prediction_record_id,reason:error});}
 return result;
}
