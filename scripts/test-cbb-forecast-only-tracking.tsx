import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import original from './fixtures/cbb-lines-20261113/west-florida-original-lock.json';
import {mergeCbbReaderEvidence} from '../lib/services/cbb/cbbReaderMarketEvidence';
import {CompactOddsMovement} from '../app/dev/experience-preview/ActualDailyEdgePreview';
import {writeCbbMemberGame,type CbbStoredMemberGame} from '../lib/services/cbb/cbbMemberGameStore';
import {BOOK_DISPLAY_HISTORY_RELEASE,type BookDisplayFeed} from '../lib/providers/owls/owlsBookDisplayHistory';
import type {DailyEdgeGameDto,DailyEdgeResponse} from '../app/lab/lib/labTypes';
import {projectCbbSnapshotForInitialBoard} from '../lib/services/cbb/cbbMemberBoardProjection';

async function main(){
 const now=Date.parse('2026-12-16T17:00:00Z'),start='2026-12-17T00:00:00Z';
 const game=structuredClone(original.memberGame) as unknown as DailyEdgeGameDto;
 Object.assign(game,{id:'cbb-777',external_id:777,homeTeam:'HOME ',awayTeam:'AWAY',gameStartAt:start,lockedAt:null,lockState:'open'});
 const kinds=[['moneyline','moneyline'],['total','total'],['first_inning','spread']] as const;
 const rows:BookDisplayFeed['rows']=[];
 for(const [key,kind]of kinds){
  const market=game.markets[key];Object.assign(market,{pick:null,line:null,priceAmerican:null,currentPriceAmerican:null,currentPriceSportsbook:null,oddsTrail:[],lineTrail:[],opposingOddsTrail:null});
  const labels=kind==='total'?['Over','Under']:['HOME','AWAY'],sides=kind==='total'?['over','under']:['home','away'];
  const lines=kind==='moneyline'?[null,null]:kind==='spread'?[-4.5,4.5]:[138.5,138.5];
  market.observedMarketQuote={sportsbook:'draftkings',observedAt:new Date(now-60_000).toISOString(),quotes:labels.map((label,i)=>({label,american:i?-110:-110,line:lines[i]}))};
  for(let i=0;i<2;i++)rows.push({event:777,start,away:game.awayTeam,home:game.homeTeam,kind,side:sides[i],book:'draftkings',providerEventId:'exact-event',checkedAt:new Date(now).toISOString(),opening:null,quotes:[[now-3600_000,i?-115:-105,lines[i]],[now-1800_000,i?-108:-112,lines[i]]]});
 }
 const board={sport:'cbb',games:[game]} as DailyEdgeResponse;
 const feed:BookDisplayFeed={release:BOOK_DISPLAY_HISTORY_RELEASE,sport:'cbb',fetchedAt:new Date(now).toISOString(),eventsAt:new Date(now).toISOString(),events:[],rows};
 const raw=JSON.stringify({board,feed}),next=mergeCbbReaderEvidence(board,feed,[],now);
 for(const [key]of kinds){
  const before=structuredClone(game.markets[key]),after=structuredClone(next.games[0].markets[key]);
  assert.equal(after.observedMarketQuote?.quotes[0].history?.length,3);
  for(const quote of after.observedMarketQuote!.quotes){assert.equal(quote.history!.at(-1)!.label,'current');assert.equal(quote.history![0].source,'line_history');}
  delete before.observedMarketQuote;delete after.observedMarketQuote;assert.deepEqual(after,before,'No prediction, price, grade, stake or selected side changes');
  const html=renderToStaticMarkup(<CompactOddsMovement market={next.games[0].markets[key]} tone="gray" lineClass=""/>);
  assert.match(html,/First recorded/);assert.doesNotMatch(html,/>Opening</);assert.match(html,/-105/);assert.match(html,/-115/);
  assert.doesNotMatch(html,/Unverified/,'Source-only rows do not invent a model-direction verdict');
  const legacy=renderToStaticMarkup(<CompactOddsMovement market={game.markets[key]} tone="gray" lineClass=""/>);
  assert.doesNotMatch(legacy,/Recorded/,'Legacy un-enriched payloads retain their existing rendering');
 }
 assert.deepEqual(next.games[0].projected,game.projected);assert.deepEqual(next.games[0].predictions,game.predictions);
 assert.equal(JSON.stringify({board,feed}),raw,'Never mutate source evidence');
 const projected=projectCbbSnapshotForInitialBoard({snapshot:next,fullReaderGameId:null});
 assert(projected.snapshot.games[0].markets.moneyline.observedMarketQuote!.quotes.every(q=>q.history===undefined),'Unopened cards omit chart history');
 assert.equal(projectCbbSnapshotForInitialBoard({snapshot:next,fullReaderGameId:game.id}).snapshot.games[0],next.games[0],'Selected reader retains full original evidence');
 for(const changed of [rows.map(r=>({...r,event:999})),rows.map(r=>({...r,start:'2026-12-18T00:00:00Z'})),rows.map(r=>({...r,book:'pinnacle'})),rows.filter(r=>r.side==='home'||r.side==='over'),rows.map(r=>({...r,ambiguousHistory:true as const}))]){
  const rejected=mergeCbbReaderEvidence(board,{...feed,rows:changed},[],now);
  assert(rejected.games[0].markets.moneyline.observedMarketQuote!.quotes.every(q=>q.history?.length===1),'Wrong identity/book, incomplete or ambiguous history must not become movement');
 }
 const locked={...game,lockedAt:new Date(now).toISOString(),lockState:'locked' as const};
 assert.equal(mergeCbbReaderEvidence({...board,games:[locked]},feed,[],now).games[0],locked,'Locked reader preserves original object');
 const record=structuredClone(original) as unknown as CbbStoredMemberGame;let writes=0;
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{payload:record},error:null})})}),upsert:async()=>{writes++;return{error:null};}})} as unknown as Parameters<typeof writeCbbMemberGame>[1];
 const native={id:record.snapshot.gameId} as Parameters<typeof writeCbbMemberGame>[0]['game'];
 assert.equal((await writeCbbMemberGame({game:native,candidate:null,homeLogo:null,awayLogo:null,now:new Date(now).toISOString()},db)).written,false);assert.equal(writes,0);
 console.log('PASS CBB forecast-only tracking: paired same-book history, two outcome rows, honest first observed, unchanged decisions, wrong-source refusal and locked writer/reader precedence');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
