import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';
import{resolveNbaForecastLifecycle}from'../lib/services/nba/nbaForecastLifecycle';
import{isReviewedNbaRetainedTrackingRecord,withReviewedNbaPublishedTracking}from'../lib/services/nba/nbaRetainedTracking';
import{isTrackingRecordEligible,selectTrackingRecordsByScope}from'../lib/services/trackingAggregateService';
import{assertNbaPaceOvertimeSourceReceipt}from'../lib/automodel/nba/nbaPaceOvertimeSource';
import{createHash}from'node:crypto';
import{gradePrediction}from'../lib/services/predictionGrader';
import type{DailyEdgeGameDto}from'../app/lab/lib/labTypes';
import type{PredictionGradeRow,PredictionRecordRow}from'../lib/types/domain/Tracking';
import type{NbaLockedMemberRecord}from'../lib/services/nba/nbaLockedMemberSnapshot';
import manifest from'../lib/services/nba/fixtures/nbaRetainedTrackingDec12.json';

const source:{games:Array<{id:number;external_id:number;game_date:string}>;records:PredictionRecordRow[];publication:{generated_at:string;payload:{as_of:string;games:DailyEdgeGameDto[]}};grades:PredictionGradeRow[]}=JSON.parse(gunzipSync(readFileSync('scripts/fixtures/nba-dec12-original-tracking-20261213.json.gz')).toString());
const bytes=JSON.stringify(source);const ids=new Map(source.games.map(g=>[g.external_id,g.id]));
const originals=source.records as unknown as NbaLockedMemberRecord[];
const early=source.games[0],later=source.games[1];
const earlySource=source.records.find(r=>r.game_id===early.id&&r.market==='total')!.snapshot_json!.nba_grounding_audit as {total_calibration:{source:Parameters<typeof assertNbaPaceOvertimeSourceReceipt>[0]}};
assert.throws(()=>assertNbaPaceOvertimeSourceReceipt(earlySource.total_calibration.source,'2026-12-12T22:10:00Z'),'original source clock guard remains strict after tip');
const earlyResult=resolveNbaForecastLifecycle({externalId:early.external_id,tip:early.game_date,now:new Date('2026-12-12T22:10:00Z'),dbIdByExternalId:ids,rows:originals});
assert.equal(earlyResult.kind,'retained','past/locked early game is restored before any new model math');
const laterResult=resolveNbaForecastLifecycle({externalId:later.external_id,tip:later.game_date,now:new Date('2026-12-12T22:10:00Z'),dbIdByExternalId:ids,rows:originals});
assert.equal(laterResult.kind,'forecast','the later slate remains eligible for genuine fresh predictions and locks');
for(const game of source.games){
 const result=resolveNbaForecastLifecycle({externalId:game.external_id,tip:game.game_date,now:new Date('2026-12-13T14:00:00Z'),dbIdByExternalId:ids,rows:originals});
 assert.equal(result.kind,'retained','all eight original published games survive a later model read');
 if(result.kind==='retained'){
  const original=source.records.find(r=>r.game_id===game.id)!.snapshot_json!.nba_game_dto_at_capture;
  assert.deepEqual({...result.game,locked_at:null},{...(original as object),locked_at:null},'all original scoring, prices, probabilities, grades and evidence retain precedence');
 }
}
assert.equal(resolveNbaForecastLifecycle({externalId:999999,tip:'2026-12-12T22:00:00Z',now:new Date('2026-12-13T14:00:00Z'),dbIdByExternalId:ids,rows:originals}).kind,'unavailable','no post-tip forecast or lock is fabricated without an original');
assert.equal(source.records.filter(isReviewedNbaRetainedTrackingRecord).length,21);
assert.equal(source.records.filter(isTrackingRecordEligible).length,24,'all eight actual original three-market sets enter tracking; no lock timestamp is invented');
for(const record of source.records.filter(r=>r.locked_at===null)){
 assert.equal(record.locked_at,null);
 const projected=Object.fromEntries(manifest.keys.map(k=>[k,record[k as keyof PredictionRecordRow]])) as unknown as PredictionRecordRow;
 assert(isReviewedNbaRetainedTrackingRecord(projected),'existing bounded scalar projection qualifies without reading large historical payloads');
 for(const bad of [{...record,id:999999},{...record,slate_date:'2026-12-11'},{...record,odds_american:999},{...record,model_probability:0.01},{...record,pick:'invented'},{...record,play_grade:'invented'},{...record,published_at:'2026-12-13T12:00:00Z'}])assert(!isReviewedNbaRetainedTrackingRecord(bad as PredictionRecordRow));
}
assert.equal(createHash('sha256').update(JSON.stringify(source.publication.payload)).digest('hex'),manifest.publication.sha256);
const scoped=selectTrackingRecordsByScope(source.records).calendarRecords;
assert.equal(scoped.length,24);
const gradeMap=new Map(source.grades.map(g=>[g.prediction_record_id,g]));
for(const original of source.records){
 const recovered=scoped.find(r=>r.id===original.id)!;
 assert.equal(recovered.locked_at,original.locked_at,'no invented or changed lock');
 if(original.locked_at!==null){assert.deepEqual(recovered,original,'an original lock always outranks any later page');continue;}
 const member=source.publication.payload.games.find(g=>g.external_id===original.external_id)!;
 const publicMarket=member.markets[original.market==='spread'?'first_inning':original.market as 'moneyline'|'total']!;
 assert(Date.parse(source.publication.generated_at)<Date.parse(original.game_date!)-3600000,'published before the actual T-60 boundary');
 assert.equal(recovered.line_value,original.market==='moneyline'?null:publicMarket.line);
 assert.equal(recovered.odds_american,publicMarket.currentPriceAmerican);
 assert.equal(recovered.model_probability,publicMarket.modelProb);
 assert.equal(recovered.market_probability,publicMarket.marketFairProb);
 assert.equal(recovered.confidence,publicMarket.recommendationConfidence);
 assert(publicMarket.grade!==null,'reviewed original published grade must exist');
 assert.equal(recovered.play_grade,({market_watch:'market_aligned',model_only:'lean',best_signal:'best_angle'} as Record<string,string>)[publicMarket.grade]);
 assert.equal(recovered.published_at,source.publication.payload.as_of);
 const actual=source.games.find(g=>g.id===original.game_id)! as typeof source.games[number]&{status:string;home_score:number;away_score:number};
 const checked=gradePrediction({record:recovered,game:{...actual,first_inning_runs:null},source:'auto_score_ingest'});
 assert.equal(checked.result,gradeMap.get(original.id!)!.result,'existing settled outcomes remain correct for the original public line; no new settlement');
 assert.deepEqual(withReviewedNbaPublishedTracking({...original,id:999999}),{...original,id:999999},'an unrelated record is never reinterpreted');
 assert.deepEqual(withReviewedNbaPublishedTracking({...original,locked_at:'2026-12-12T22:59:00Z'}),{...original,locked_at:'2026-12-12T22:59:00Z'},'any actual lock wins');
}
const min=scoped.find(r=>r.game_id===403238&&r.market==='total')!;
assert.equal(min.line_value,215.5,'latest published 215.5 wins over the earlier unsealed 216.5');
assert.equal(min.play_grade,'market_aligned','latest public Watchlist wins over the earlier Lean');
assert.equal(JSON.stringify(source),bytes,'all original records including the existing locks remain unchanged');
console.log('PASS actual eight-game NBA early-tip lifecycle, strict source clock, retained original DTOs, exact21-record tracking recovery, tamper/unrelated refusal, bounded projection and zero source mutations.');
