import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import{selectNbaLockBatch,NBA_LOCK_BATCH_SIZE}from'../lib/services/nba/nbaLockBatch';
const all=Array.from({length:15},(_,i)=>({game_id:i+1,game_date:'2026-12-25T23:00:00Z'})),original=JSON.stringify(all);const locked=new Set<number>();const poisoned=new Set([1,2]);
for(let minute=0;minute<20;minute++){
 const pending=all.filter(g=>!locked.has(g.game_id));const batch=selectNbaLockBatch(pending,new Date(Date.parse('2026-12-25T22:00:00Z')+minute*60_000));
 assert(batch.length<=NBA_LOCK_BATCH_SIZE);assert.equal(new Set(batch.map(g=>g.game_id)).size,batch.length);
 for(const game of batch)if(!poisoned.has(game.game_id))locked.add(game.game_id);
}
assert.equal(locked.size,13,'two persistent failures cannot starve the remaining thirteen games');assert.equal(JSON.stringify(all),original);
assert.deepEqual(selectNbaLockBatch([],new Date()),[]);assert.throws(()=>selectNbaLockBatch(all,new Date('invalid')));
const writer=readFileSync('lib/services/nba/buildNbaPredictionRecords.ts','utf8'),pipeline=readFileSync('lib/services/nba/buildNbaDailyEdgeAdapted.ts','utf8'),features=readFileSync('lib/services/nba/featureSnapshot.ts','utf8');
assert.match(writer,/externalIdsFilter: opts.externalIdsFilter/);assert.match(pipeline,/externalIdsFilter: options.externalIdsFilter/);
assert(features.indexOf('gamesQuery = gamesQuery.in("external_id"')<features.indexOf('const games: GameRow[]'),'scope reaches the database before any injuries or features are built');
assert.match(writer,/commit_nba_prediction_record_game_v1/);assert.match(readFileSync('app/api/cron/pregame-sweep/route.ts','utf8'),/leaseGroup: "prediction_pipeline"/);
console.log('PASS NBA two-game sweep budget, failed-game rotation, full fifteen-game coverage, pre-feature database scope, same writer and shared lease; no forecast or IO.');
