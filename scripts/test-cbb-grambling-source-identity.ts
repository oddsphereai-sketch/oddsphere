import assert from 'node:assert/strict';
import {cbbSplitTeamMatches} from '../lib/cbb/exactSplitIdentity';
import {normalizeCbbTheOddsApiCurrent} from '../lib/services/cbb/cbbTheOddsApiCurrent';
import {matchCbbSourceGame} from '../lib/services/marketIntelligenceV2/shadowSync';
import type {CbbGame} from '../lib/cbb/types';
// Exact labels and clock captured by the ordinary December 4 collectors.
// All quotes below are synthetic engineering fixtures, not reconstructed odds.
const start='2026-12-04T23:00:00Z',asOf='2026-12-04T15:46:00Z';
const game={id:10884234,date:start,season:2026,home_team:{id:260,college:'Tennessee State',full_name:'Tennessee State Tigers'},visitor_team:{id:296,college:'Grambling',full_name:'Grambling Tigers'}} as CbbGame;
const fixture={id:371820,externalId:game.id,slateDate:'2026-12-04',gameDate:start,homeTeamId:260,awayTeamId:296,homeName:'Tennessee State Tigers',awayName:'Grambling Tigers',homeLocation:'Tennessee State',awayLocation:'Grambling',homeAbbr:'TNST',awayAbbr:'GRAM'};
for(const gram of ['Grambling St Tigers','Grambling State Tigers']){
 const event={id:'synthetic-grambling-contract',sport_key:'basketball_ncaab',commence_time:start,home_team:gram,away_team:'Tennessee St Tigers',bookmakers:[{key:'pinnacle',last_update:asOf,markets:[
  {key:'h2h',outcomes:[{name:gram,price:280},{name:'Tennessee St Tigers',price:-330}]},
  {key:'spreads',outcomes:[{name:gram,price:-110,point:8.5},{name:'Tennessee St Tigers',price:-105,point:-8.5}]},
  {key:'totals',outcomes:[{name:'Over',price:-108,point:154.5},{name:'Under',price:-112,point:154.5}]}]}]};
 const read=(events:typeof event[],games=[game])=>normalizeCbbTheOddsApiCurrent(games,events,asOf,asOf);
 const q=read([event]).quotes;assert.equal(q.length,3);
 assert.equal(q.find(x=>x.market==='moneyline')?.firstPrice,-330);
 assert.equal(q.find(x=>x.market==='moneyline')?.secondPrice,280);
 assert.equal(q.find(x=>x.market==='spread')?.line,-8.5);
 assert.equal(q.find(x=>x.market==='total')?.firstPrice,-108);
 assert.deepEqual(read([{...event,home_team:event.away_team,away_team:event.home_team}]).quotes,q,'both event orientations retain exact canonical contracts');
 assert.equal(matchCbbSourceGame([fixture],event.away_team,event.home_team,start)?.reversed,true,'Playbook uses the same verified names');
 assert.equal(matchCbbSourceGame([fixture],event.home_team,event.away_team,start)?.reversed,false);
 assert.equal(read([event,{...event,id:'duplicate-native'}]).quotes.length,0,'ambiguous ownership is refused');
 const reused=read([event],[game,{...game,id:game.id+1}]);assert.ok(reused.quotes.every(q=>q.gameId===game.id),'one native event cannot be reused for another fixture');
 for(const bad of [{...event,away_team:'Tennessee Volunteers'},{...event,sport_key:'basketball_ncaaw'},{...event,commence_time:'2026-12-05T23:00:00Z'}])assert.equal(read([bad]).quotes.length,0);
 assert.equal(cbbSplitTeamMatches(gram,{awayTeamDisplayName:'Grambling Tigers',cbbAwayCollege:'Grambling'},'away'),true);
}
for(const bad of ['Tigers','State Tigers','Jackson St Tigers','Tennessee St Tigers'])assert.equal(cbbSplitTeamMatches(bad,{awayTeamDisplayName:'Grambling Tigers',cbbAwayCollege:'Grambling'},'away'),false);
assert.equal(matchCbbSourceGame([fixture,{...fixture,id:fixture.id+1,externalId:game.id+1}],'Tennessee St Tigers','Grambling St Tigers',start),null);
console.log('PASS Grambling exact full-name identity, all three canonical contracts, both orientations, Playbook matching, wrong school/sport/date and ambiguous event refusal');
