import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{isReviewedNbaRetainedTrackingRecord,withReviewedNbaPublishedTracking,withReviewedNbaPublishedGrade}from'../lib/services/nba/nbaRetainedTracking';
import{selectTrackingRecordsByScope}from'../lib/services/trackingAggregateService';
import{gradePrediction}from'../lib/services/predictionGrader';
import manifest from'../lib/services/nba/fixtures/nbaRetainedTrackingDec23.json';
import type{PredictionRecordRow,PredictionGradeRow}from'../lib/types/domain/Tracking';
const f=JSON.parse(gunzipSync(readFileSync('scripts/fixtures/nba-dec23-original-tracking-20261224.json.gz')).toString()),originalBytes=JSON.stringify(f);
const records=f.records as PredictionRecordRow[],selected=selectTrackingRecordsByScope(records).calendarRecords;
assert.equal(selected.length,45);assert.equal(new Set(selected.map(r=>r.game_id)).size,15);
assert.equal(createHash('sha256').update(JSON.stringify(f.publication.payload)).digest('hex'),manifest.publication.sha256);
const wins={moneyline:0,spread:0,total:0},counts={moneyline:0,spread:0,total:0};let changedOutcomes=0,actionables=0,actionableWins=0;
for(const original of records){
 assert.equal(original.locked_at,null);assert(isReviewedNbaRetainedTrackingRecord(original));
 const recovered=selected.find(r=>r.id===original.id)!;assert.equal(recovered.locked_at,null);
 const saved=manifest.records.find(r=>r.recordId===original.id)!;
 const card=f.publication.payload.games.find((g:any)=>g.external_id===original.external_id),slot=card.markets[original.market==='spread'?'first_inning':original.market];
 assert(Date.parse(card.updatedAt)<Date.parse(card.gameStartAt),'actual stored prediction predates tip; no synthetic T-60 claim');
 assert.equal(recovered.pick,saved.publicationFields.pick);assert.equal(recovered.line_value,original.market==='moneyline'?null:slot.line);
 assert.equal(recovered.odds_american,slot.currentPriceAmerican);assert.equal(recovered.model_probability,slot.modelProb);assert.equal(recovered.confidence,slot.recommendationConfidence);assert.equal(recovered.play_grade,saved.publicationFields.play_grade);
 const storedGrade=f.grades[String(original.id)] as PredictionGradeRow,game=f.games.find((g:any)=>g.id===original.game_id);
 const checked=gradePrediction({record:recovered,game:{...game,first_inning_runs:null},source:'auto_score_ingest'});
 const rendered=withReviewedNbaPublishedGrade(recovered,storedGrade)!;assert.equal(rendered.result,checked.result);assert.equal(rendered.result,saved.publishedResult);
 if(rendered.result!==storedGrade.result)changedOutcomes++;
 const market=original.market as keyof typeof wins;counts[market]++;if(rendered.result==='win')wins[market]++;
 if(['lean','best_angle'].includes(recovered.play_grade!)){actionables++;if(rendered.result==='win')actionableWins++;}
 for(const changed of [{...original,id:999999},{...original,sport:'nfl'},{...original,odds_american:999},{...original,model_probability:.01},{...original,play_grade:'invented'}])assert(!isReviewedNbaRetainedTrackingRecord(changed as PredictionRecordRow));
 const locked={...original,locked_at:'2026-12-23T23:00:00Z'};assert.deepEqual(withReviewedNbaPublishedTracking(locked),locked);assert.deepEqual(withReviewedNbaPublishedGrade(locked,storedGrade),storedGrade);
}
assert.deepEqual(counts,{moneyline:15,spread:15,total:15});assert.deepEqual(wins,{moneyline:9,spread:9,total:7});assert.equal(changedOutcomes,1);
const gs=selected.find(r=>r.id===820664)!;assert.equal(gs.pick,'away');assert.equal(gs.line_value,-4.5);assert.equal(withReviewedNbaPublishedGrade(gs,f.grades['820664'])!.result,'loss');
assert.throws(()=>withReviewedNbaPublishedGrade(gs,{...f.grades['820664'],actual_home_score:999}),/settlement evidence changed/);
assert.equal(JSON.stringify(f),originalBytes,'all original rows, stored outcomes, member page and clocks unchanged');
console.log(JSON.stringify({games:15,records:45,source:'exact last successfully published member page',wins,actionables,actionableWins,syntheticLockTimestamps:0,productionWrites:0,storedOutcomeMutations:0}));
