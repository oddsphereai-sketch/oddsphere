import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReviewSample, NflStatsContext } from '../app/lab/components/daily-edge/reader/contracts';
import { nflPassingOutcomePlayerIds, supplementNflPassingOutcomes } from '../app/lab/components/daily-edge/reader/nflPassingOutcomes';
import { projectedQuarterbackHistory } from '../app/lab/components/daily-edge/reader/projectedQuarterbackHistory';
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions['.css']=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
const fixture=JSON.parse(readFileSync('scripts/fixtures/nfl-reader-mckee-outcomes-20261223.json','utf8'));
async function main(){
 const {marketingDemoPreview,marketingDemoSample}=await import('../app/lab/components/daily-edge/reader/marketingDemoData');
 const {NflStats}=await import('../app/lab/components/daily-edge/reader/ReaderPanels');
 const demo=marketingDemoPreview('nfl'),game=structuredClone(demo.snapshot.games[0]);
 Object.assign(game,{awayTeam:'HOU',homeTeam:'PHI',awayTeamDisplayName:'Houston Texans',homeTeamDisplayName:'Philadelphia Eagles',gameStartAt:'2026-12-25T01:15:00Z',lockState:'open',lockedAt:null});
 for(const market of Object.values(game.markets))market.keyStats=[{label:'Current context · Expected quarterback',source:'feature_snapshot',awayValue:'C.J. Stroud · Projected',homeValue:'Tanner McKee · Projected'}];
 const rawGames=fixture.provider.filter((r:{game:{id:number}})=>fixture.prior.some((p:{gameId:string})=>p.gameId===String(r.game.id)));
 const context:NflStatsContext={release:'stored-season-r5',updatedAt:fixture.retrievedAt,completeThroughWeek:15,teamStats:[],quarterbacks:fixture.prior,
  games:rawGames.map((r:{game:{id:number;season:number;week:number;date:string;home_team:{abbreviation:string};visitor_team:{abbreviation:string}}})=>({gameId:String(r.game.id),season:r.game.season,week:r.game.week,scheduledStart:r.game.date,status:'final',homeTeam:r.game.home_team.abbreviation,awayTeam:r.game.visitor_team.abbreviation,homeScore:0,awayScore:0}))};
 const sample:ReviewSample={...marketingDemoSample(game,'nfl','2026-12-23T15:00:00Z','moneyline'),nflContext:context};
 const freeze=(v:unknown)=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}};
 freeze(sample);freeze(fixture.provider);const before=JSON.stringify(sample),sourceBefore=JSON.stringify(fixture.provider);
 assert.deepEqual(nflPassingOutcomePlayerIds(sample),['279805']);
 const enriched={...sample,nflContext:supplementNflPassingOutcomes(sample,2026,fixture.provider)};
 assert.equal(JSON.stringify(sample),before,'No forecast, state, lock or historical row mutation');
 assert.equal(JSON.stringify(fixture.provider),sourceBefore);
 const rows=projectedQuarterbackHistory(enriched,'moneyline','season')[1].rows;
 assert.equal(rows.length,5,'Preseason games cannot enter the regular-season comparison');
 assert.equal(rows.reduce((n,r)=>n+r.passing_attempts,0),128);
 assert.equal(rows.reduce((n,r)=>n+r.passing_yards,0),704);
 assert.equal(rows.reduce((n,r)=>n+r.passing_tds!,0),2);
 assert.equal(rows.reduce((n,r)=>n+r.passing_interceptions!,0),3);
 for(const key of ['moneyline','total','first_inning'] as const)for(const period of [5,10,'season'] as const){
  const html=renderToStaticMarkup(<NflStats sample={enriched} marketKey={key} period={period}/>);
  assert(html.includes('2 / 3')&&!html.includes('0 / 1'),'Same-sample complete TD/INT totals');
  assert(html.includes('Pass attempts')&&html.includes('128')&&html.includes('140.8'));
  assert(html.includes(`games with passing attempts · ${period==='season'?'season to date':`last ${period} appearances`}`));
  const partial=renderToStaticMarkup(<NflStats sample={sample} marketKey={key} period={period}/>);
  assert(!partial.includes('0 / 1')&&partial.includes('Complete TD/INT totals are not available'),'Never publish partial sums as complete totals');
 }
 const missingRush=structuredClone(enriched);missingRush.nflContext!.quarterbacks[0].rushing_yards=null;
 const rushHtml=renderToStaticMarkup(<NflStats sample={missingRush} marketKey='moneyline' period='season'/>);
 assert(rushHtml.includes('Pass attempts')&&rushHtml.includes('128')&&rushHtml.includes('2 / 3'));
 assert(!rushHtml.includes('<dt>Rush yards / game</dt>'),'An unknown rushing row cannot publish a partial-sample average');
 const target=fixture.provider.find((r:{game:{id:number}})=>r.game.id===1392302);
 for(const bad of [
  {...target,player:{...target.player,id:1}},
  {...target,player:{...target.player,last_name:'McGee'}},
  {...target,team:{...target.team,abbreviation:'HOU'}},
  {...target,game:{...target.game,season:2025}},
  {...target,game:{...target.game,status_state:'in_progress'}},
  {...target,game:{...target.game,date:'2026-12-26T01:00:00Z'}},
  {...target,passing_yards:999},
  {...target,passing_touchdowns:-1},
  {...target,passing_touchdowns:1.5},
 ]){
  const result=supplementNflPassingOutcomes(sample,2026,[bad]);
  assert.equal(result.quarterbacks.find(r=>r.gameId==='1392302')!.passing_tds,undefined,'Reject crossed identity, season, clock, changed line and invalid counters');
 }
 const conflict=supplementNflPassingOutcomes(sample,2026,[target,{...target,passing_touchdowns:2}]);
 assert.equal(conflict.quarterbacks.find(r=>r.gameId==='1392302')!.passing_tds,undefined,'Conflicting duplicates do not fill counters');
 const known=structuredClone(sample);known.nflContext!.quarterbacks[0].passing_tds=9;
 assert.equal(supplementNflPassingOutcomes(known,2026,fixture.provider).quarterbacks[0].passing_tds,9,'Existing known values are never overwritten');
 const locked=structuredClone(sample);locked.game.lockState='locked';locked.game.lockedAt=locked.asOf;
 const lockedBefore=renderToStaticMarkup(<NflStats sample={locked} marketKey='moneyline' period='season'/>);
 assert.deepEqual(nflPassingOutcomePlayerIds(locked),[]);
 assert.equal(supplementNflPassingOutcomes(locked,2026,fixture.provider),locked.nflContext);
 const lockedAfter=renderToStaticMarkup(<NflStats sample={{...locked,nflContext:supplementNflPassingOutcomes(locked,2026,fixture.provider)}} marketKey='moneyline' period='season'/>);
 assert.equal(lockedAfter,lockedBefore,'Locked historical reader retains literal original precedence');
 // Integration: the actual reader loader performs only bounded GETs, caches
 // the player receipt, and leaves the stored season and forecast untouched.
 const originalFetch=globalThis.fetch;
 const loader=Module as unknown as {_load:(id:string,...args:unknown[])=>unknown},originalLoad=loader._load;
 const cached=new Map<string,Promise<unknown>>();
 loader._load=(id,...args)=>{
  if(id==='next/cache')return {unstable_cache:(read:()=>Promise<unknown>,keys:string[])=>()=>{
   const key=JSON.stringify(keys);if(!cached.has(key))cached.set(key,read());return cached.get(key)!;
  }};
  return originalLoad(id,...args);
 };
 const state={release:'nfl_player_props_current_season_state_2026_11_07_r5_nullable_passing_outcomes',season:2026,
  completeThroughWeek:15,updatedAt:context.updatedAt,games:context.games,teamStats:[],playMetrics:[],stats:fixture.prior};
 const stateBefore=JSON.stringify(state);let calls=0,passingCalls=0;
 globalThis.fetch=async(input,init)=>{
  calls++;assert.equal((init?.method??'GET').toUpperCase(),'GET','Stats loader cannot write any data');
  const url=new URL(input instanceof Request?input.url:String(input));
  const reply=(body:unknown)=>new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
  if(url.pathname.endsWith('/lab_response_snapshots'))return reply({payload:state});
  if(url.pathname==='/nfl/v1/games')return reply({data:[]});
  if(url.pathname==='/nfl/v1/stats'){
   passingCalls++;assert.deepEqual(url.searchParams.getAll('player_ids[]'),['279805']);
   assert.equal(url.searchParams.get('seasons[]'),'2026');assert.equal(url.searchParams.get('per_page'),'100');
   return reply({data:fixture.provider});
  }
  throw Error(`Unexpected reader request: ${url.pathname}`);
 };
 try{
  const {attachNflStats}=await import('../lib/services/dailyEdge/reader/sportStats');
  const live:ReviewSample={...sample,nflContext:undefined};await attachNflStats(live,2026);
  assert.equal(live.nflContext!.quarterbacks.reduce((n,r)=>n+(r.passing_tds??0),0),2);
  assert.equal(live.nflContext!.quarterbacks.reduce((n,r)=>n+(r.passing_interceptions??0),0),3);
  assert.equal(passingCalls,1);const firstCalls=calls;
  await attachNflStats({...sample,nflContext:undefined},2026);
  assert.equal(calls,firstCalls,'Repeated reader requests reuse the source cache');
  assert.equal(JSON.stringify(state),stateBefore,'The durable model source is read-only');
  assert.equal(JSON.stringify(sample),before,'No DTO or frozen sample mutation');
 }finally{globalThis.fetch=originalFetch;loader._load=originalLoad;}
 console.log('PASS NFL passing outcomes: real McKee 128 attempts / 704 yards / 2 TD / 3 INT; exact joins, missing-only enrichment, no preseason, complete totals, sample labels, immutable state and locked reader precedence.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
