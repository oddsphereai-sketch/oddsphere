import assert from 'node:assert/strict';
import {auditDailyEdgeBoards} from '../lib/services/dailyEdgeDeepAudit';
import {auditDailyEdgeQuoteContracts} from '../lib/services/dailyEdge/quoteContractAudit';
const at='2026-12-09T12:00:00.123456Z';
function market(side:'home'|'away'|'over'|'under',line:number|null,first:number,second:number,book='betmgm',clock=at){
 const opposite=side==='home'?'away':side==='away'?'home':side==='over'?'under':'over';
 return {pick:`${side} ${line??'ML'}`,line,priceAmerican:first,currentPriceSportsbook:book,currentPriceObservedAt:clock,
  oddsTrail:[{source:'current_line',label:'current',sportsbook:book,observedAt:clock,line,american:first}],
  opposingOddsTrail:{side:opposite,stops:[{source:'current_line',label:'current',sportsbook:book,observedAt:clock,line:line===null?null:side==='over'||side==='under'?line:-line,american:second}]}};
}
const game={homeTeam:'UK',awayTeam:'BRY',lockState:'open',markets:{moneyline:market('home',null,3300,-10000),first_inning:market('home',-24.5,-110,-110)}};
for(const sport of ['nba','wnba','cbb','nfl','cfb','nhl'])for(const locked of ['open','locked']){
 const g=structuredClone({...game,lockState:locked}),literal=JSON.stringify(g),result=auditDailyEdgeBoards({[sport]:{games:[g]}},{generatedAt:at});
 assert(result.issues.some(r=>r.reason==='moneyline_spread_orientation_conflict'&&r.severity==='critical'));
 assert.equal(result.summary.quoteContracts.crossMarket,1);assert.equal(JSON.stringify(g),literal,'literal lock/member immutability');
}
for(const mlSide of ['home','away'] as const)for(const spreadSide of ['home','away'] as const){
 const g={...game,markets:{moneyline:mlSide==='home'?market('home',null,3300,-10000):market('away',null,-10000,3300),first_inning:market(spreadSide,spreadSide==='home'?-24.5:24.5,-110,-110)}};
 assert(auditDailyEdgeQuoteContracts('cbb',g).findings.some(r=>r.reason==='moneyline_spread_orientation_conflict'));
 const healthy={...g,markets:{...g.markets,moneyline:mlSide==='home'?market('home',null,-10000,3300):market('away',null,3300,-10000)}};
 assert.equal(auditDailyEdgeQuoteContracts('cbb',healthy).findings.length,0);
}
for(const clock of ['2026-12-09T12:00:00.123457Z','2026-12-09T12:00:01Z','invalid']){
 const g={...game,markets:{...game.markets,first_inning:market('home',-24.5,-110,-110,'betmgm',clock)}};
 assert.equal(auditDailyEdgeQuoteContracts('cbb',g).crossMarketContractsChecked,0);
}
const offset={...game,markets:{...game.markets,first_inning:market('home',-24.5,-110,-110,'Bet MGM','2026-12-09T07:00:00.123456-05:00')}};
assert.equal(auditDailyEdgeQuoteContracts('cbb',offset).crossMarketContractsChecked,1);
const differentBook={...game,markets:{...game.markets,first_inning:market('home',-24.5,-110,-110,'draftkings')}};
assert.equal(auditDailyEdgeQuoteContracts('cbb',differentBook).findings.length,0);
for(const prices of [[-115,105],[-105,-105],[-10000,3300]]){
 const g={...game,markets:{moneyline:market('home',null,prices[0],prices[1]),first_inning:market('home',-.5,-110,-110)}};
 assert.equal(auditDailyEdgeQuoteContracts('nba',g).findings.length,0,'valid even/shaded/heavy prices');
}
const wrongLine=market('home',-5.5,-110,-110);wrongLine.opposingOddsTrail.stops[0].line=-5.5;
assert(auditDailyEdgeQuoteContracts('nba',{markets:{first_inning:wrongLine}}).findings.some(r=>r.reason==='incoherent_current_paired_contract_lines'));
const wrongTotal=market('over',220.5,-110,-110);wrongTotal.opposingOddsTrail.stops[0].line=221.5;
assert(auditDailyEdgeQuoteContracts('nba',{markets:{total:wrongTotal}}).findings.some(r=>r.reason==='incoherent_current_paired_contract_lines'));
assert(auditDailyEdgeQuoteContracts('nba',{markets:{moneyline:market('home',null,1000,1000)}}).findings.some(r=>r.reason==='incoherent_current_two_sided_prices'));
assert.equal(auditDailyEdgeQuoteContracts('soccer',{markets:{moneyline:market('home',null,160,250)}}).findings.length,0,'three-way winner is not a two-sided market');
assert.equal(auditDailyEdgeQuoteContracts('nba',{markets:{moneyline:{priceAmerican:3300}}}).pairedContractsChecked,0,'incomplete/legacy receipt remains unasserted');
const mixed=market('home',null,3300,-10000);mixed.opposingOddsTrail.stops[0].sportsbook='fanduel';assert.equal(auditDailyEdgeQuoteContracts('nba',{markets:{moneyline:mixed}}).pairedContractsChecked,0);
const frozen=market('home',null,3300,-10000);frozen.oddsTrail[0].american=3400;assert.equal(auditDailyEdgeQuoteContracts('nba',{markets:{moneyline:frozen}}).pairedContractsChecked,0,'locked display is not mixed with live prices');
console.log('PASS quote contract audit: Kentucky replay, both sides/all six spread sports, original locked payloads, exact clocks, opposite lines, pair holds, valid shading and three-way/partial/foreign-book exclusions');
const coverage=auditDailyEdgeBoards({nba:{games:[{...game,gameStartAt:'2026-12-11T00:00:00Z'},{gameStartAt:'2026-12-11T00:00:00Z',markets:{moneyline:{priceAmerican:null},total:{priceAmerican:null},first_inning:{priceAmerican:null}}}]}},{generatedAt:at});
assert.deepEqual(coverage.summary.priceCoverageBySlate.nba['2026-12-10'],{games:2,markets:5,pricedMarkets:2,gamesWithMissingPrices:1},'ET slate coverage separates missing games from date rollover');
const differentContract=market('home',-5.5,-110,-110);differentContract.oddsTrail[0].line=-4.5;assert.equal(auditDailyEdgeQuoteContracts('nba',{lockState:'locked',markets:{first_inning:differentContract}}).pairedContractsChecked,0,'an old locked contract is not mixed with a newer contract at the same price');
