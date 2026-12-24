import assert from 'node:assert/strict';
/** Old writer scenarios retain their original DB probes. The separate real
 * PostgreSQL proof covers statement rollback and races at the SQL boundary. */
export function attachMockNbaAtomicRecordRpc(db: any) {
 db.rpc = async (name: string, input: any) => {
  assert.equal(name, 'commit_nba_prediction_record_game_v1');
  let inserted=0,updated=0,locked=0;
  if(input.p_inserts.length){const result=await db.from('prediction_records').insert(input.p_inserts);if(result.error)return result;inserted=result.count??input.p_inserts.length;}
  for(const row of input.p_updates){const result=await db.from('prediction_records').update(row.payload).eq('id',row.id).is('locked_at',null).select('id');if(result.error)return result;if(result.data?.length)updated++;else locked++;}
  return{data:{inserted,updated,locked},error:null};
 };
}
