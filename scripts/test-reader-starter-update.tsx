import assert from 'node:assert/strict';
import {readFileSync}from'node:fs';
import {currentStarterUpdate,upcomingNflContext,EAGLES_STARTER_ANNOUNCEMENT as a}from'../app/lab/components/daily-edge/reader/starterUpdates';
import type{ReviewSample,ReviewMarketKey}from'../app/lab/components/daily-edge/reader/contracts';
const now=Date.parse('2026-12-22T17:00:00Z');
const context={label:'Current context · Expected quarterback',awayValue:'C.J. Stroud · Projected',homeValue:'Joe Milton III · Projected',source:'feature_snapshot'};
const sample={id:a.gameId,asOf:'2026-12-22T16:52:00Z',game:{id:a.gameId,external_id:a.externalId,sport:'nfl',awayTeam:a.away,homeTeam:a.home,gameStartAt:a.start,lockState:'open',lockedAt:null,projected:{away:22.1,home:17.5},markets:Object.fromEntries(['moneyline','total','first_inning'].map(k=>[k,{keyStats:[structuredClone(context)],pick:'HOU',modelProb:.6,grade:'lean'}]))},history:{PHI:[{opponent:'SEA',runsFor:17,runsAgainst:21}]},nflContext:{quarterbacks:[{playerName:'Joe Milton III',passing_attempts:24}]},originalRecords:[]} as unknown as ReviewSample;
function freeze(v:unknown){if(v&&typeof v==='object'){Object.freeze(v);Object.values(v).forEach(freeze)}}freeze(sample);
const before=JSON.stringify(sample);
for(const key of ['moneyline','total','first_inning']as ReviewMarketKey[]){
 assert.equal(upcomingNflContext(sample,key,now)[0].home,'Tanner McKee · Announced starter');
 assert.equal(upcomingNflContext(sample,key,now)[0].away,context.awayValue);
 assert.equal(currentStarterUpdate(sample,key,now)?.pending,true);
 for(const patch of [{lockState:'locked',lockedAt:'2026-12-22T16:00:00Z'},{lockedAt:'2026-12-22T16:00:00Z'},{id:'nfl-other'},{external_id:1},{awayTeam:'DAL'},{homeTeam:'ARI'},{sport:'cfb'},{gameStartAt:'2026-12-26T01:15:00.000Z'}]){
  const other={...sample,game:{...sample.game,...patch}} as ReviewSample;
  assert.equal(currentStarterUpdate(other,key,now),null);
  assert.equal(upcomingNflContext(other,key,now)[0].home,context.homeValue,'locked/other event context stays literal');
 }
 for(const time of [NaN,Date.parse(a.announcedAt)-1,Date.parse(a.start),Date.parse(a.start)+1])assert.equal(currentStarterUpdate(sample,key,time),null);
 assert.equal(currentStarterUpdate({...sample,illustrative:true},key,now),null);
 const updated=structuredClone(sample);updated.game.markets[key as 'moneyline'].keyStats[0].homeValue='Tanner McKee · Confirmed';assert.equal(currentStarterUpdate(updated,key,now)?.pending,false);
 updated.game.markets[key as 'moneyline'].keyStats[0].homeValue='Cole Payton · Confirmed';assert.equal(currentStarterUpdate(updated,key,now),null,'a newer different starter supersedes the temporary correction');
 updated.game.markets[key as 'moneyline'].keyStats[0].homeValue='Joe Milton III · Confirmed';assert.equal(currentStarterUpdate(updated,key,now),null,'a newer confirmed designation is not replaced by an older announcement');
}
assert.equal(JSON.stringify(sample),before,'no projection, pick, grade, price, lock, historical QB or original record can change');
const sourceText=readFileSync('app/lab/components/daily-edge/reader/starterUpdates.ts','utf8');assert(!/from ["'].*(?:writer|provider|automodel|db)/i.test(sourceText),'announcement has no model/writer path');
console.log('PASS exact-game starter announcement: all three categories, source window/expiry, locked precedence, newer starter precedence, unchanged forecasts and historical stats; no writer/model imports.');
