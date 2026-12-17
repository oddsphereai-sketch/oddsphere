import assert from 'node:assert/strict';
import {nflPairedReferenceBooksAt,nflMarketSourceAt} from '../lib/services/football/nflMarketQualification';
import {nflExecutionBooksAt} from '../lib/services/football/nflV1ProductionDecision';
import type {NflPreviewBookOdds} from '../lib/services/football/balldontlieNflPreviewSlate';
const at='2026-12-17T16:36:55Z',start='2026-12-18T01:15:00Z';
const book:NflPreviewBookOdds={providerGameId:'123',sportsbook:'fanduel',observedAt:'2026-12-17T11:00:00Z',requestedAt:'2026-12-17T16:36:38Z',availableAt:'2026-12-17T16:36:39Z',moneyline:{homePrice:150,awayPrice:-170},spread:{homeLine:3.5,awayLine:-3.5,homePrice:-110,awayPrice:-110},total:{line:50.5,overPrice:-110,underPrice:-110}};
const args={books:[book],providerGameId:'123',evaluatedAt:at,gameStartsAt:start};
for(const market of ['moneyline','spread','total'] as const){
 const original=JSON.stringify(book),rows=nflPairedReferenceBooksAt({...args,market,executionOnly:true});
 assert.equal(rows.length,1,'Fresh current response confirms an unchanged offer');assert.equal(rows[0],book);
 assert.equal(nflMarketSourceAt(rows[0],market),book.observedAt,'Current receipt cannot become fabricated movement');assert.equal(JSON.stringify(book),original);
 for(const bad of [{...book,requestedAt:undefined,availableAt:undefined},{...book,requestedAt:undefined},{...book,availableAt:undefined},{...book,availableAt:'invalid'},
  {...book,requestedAt:'2026-12-17T16:37:00Z'},{...book,availableAt:'2026-12-17T16:37:00Z'},
  {...book,requestedAt:'2026-12-17T14:00:00Z',availableAt:'2026-12-17T16:36:39Z'},
  {...book,observedAt:'2026-12-17T16:37:00Z'},{...book,providerGameId:'other'},
  {...book,provider:'owls' as const,targetEligible:false}, {...book,targetEligible:false}]){
  assert.equal(nflPairedReferenceBooksAt({...args,books:[bad],market,executionOnly:true}).length,0,'Invalid/future/stale/retained/capture-only offers stay refused');
 }
 const recent={...book,observedAt:'2026-12-17T16:35:00Z',requestedAt:undefined,availableAt:undefined};
 assert.equal(nflPairedReferenceBooksAt({...args,books:[recent],market}).length,1,'Original fresh-source path remains valid');
 const conflict=structuredClone(book);if(market==='moneyline')conflict.moneyline!.homePrice=160;else if(market==='spread')conflict.spread!.homePrice=-105;else conflict.total!.overPrice=-105;
 assert.equal(nflPairedReferenceBooksAt({...args,books:[book,conflict],market}).length,0,'Conflicting simultaneous current offers cannot be arbitrarily selected');
}
const executable=nflExecutionBooksAt(args);assert.equal(executable.length,1);assert.deepEqual(executable[0].moneyline,book.moneyline);assert.deepEqual(executable[0].spread,book.spread);assert.deepEqual(executable[0].total,book.total);assert.equal(executable[0].observedAt,book.observedAt);
assert.equal(nflPairedReferenceBooksAt({...args,evaluatedAt:start,market:'moneyline'}).length,0);
console.log('PASS current NFL response qualification: all three unchanged markets, original movement clocks, legacy fresh prices, strict future/partial/stale/foreign/capture-only/conflicting and post-start refusal; no IO');
