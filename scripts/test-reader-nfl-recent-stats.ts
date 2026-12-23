import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import Module from 'node:module';
import {nflRecentStats} from '../app/lab/components/daily-edge/reader/nflRecentStats';
import type {NflStatsContext,ReviewSample} from '../app/lab/components/daily-edge/reader/contracts';
const fixture=JSON.parse(readFileSync('scripts/fixtures/nfl-reader-recent-boxes-20261223.json','utf8'));
const passing=JSON.parse(readFileSync('scripts/fixtures/nfl-reader-mckee-outcomes-20261223.json','utf8'));
const teamGame=fixture.team.game;
const gameOf=(g:typeof teamGame)=>({gameId:String(g.id),season:g.season,week:g.week,scheduledStart:g.date,status:'final',awayTeam:g.visitor_team.abbreviation,homeTeam:g.home_team.abbreviation,awayScore:g.visitor_team_score,homeScore:g.home_team_score});
const passingRow=fixture.passing;
const games=[gameOf(teamGame),gameOf(passingRow.game)] as NflStatsContext['games'];
const before=JSON.stringify({fixture,passing});
const result=nflRecentStats(games,[passingRow],[fixture.team]);
assert.equal(result.quarterbacks.length,1,'Optional rushing fields cannot discard a valid passing line');
assert.equal(result.quarterbacks[0].passing_attempts,8);
assert.equal(result.quarterbacks[0].rushing_yards,null,'Unknown rushing yardage is not a fabricated zero');
assert.equal(nflRecentStats(games,[{...passingRow,rushing_attempts:0}],[]).quarterbacks[0].rushing_yards,0,'Explicit zero rushing attempts supports zero yards');
assert.equal(result.teamStats[0].sacksAllowed,2,'Provider sacks is sacks allowed by this offensive team');
assert.equal(result.teamStats[0].possessionTimeSeconds,23*60+43,'Provider clock is converted to seconds');
assert.equal(nflRecentStats(games,[],[{...fixture.team,possession_time_seconds:12}]).teamStats[0].possessionTimeSeconds,12,'Numeric seconds take precedence');
assert.equal(nflRecentStats(games,[],[{...fixture.team,possession_time_seconds:null,possession_time:'30:99'}]).teamStats[0].possessionTimeSeconds,null);
for(const bad of [{...passingRow,team:{abbreviation:'NYJ'}},{...passingRow,game:{id:1}},{...passingRow,passing_completions:99},{...passingRow,passing_attempts:0}])assert.equal(nflRecentStats(games,[bad],[]).quarterbacks.length,0);
assert.equal(JSON.stringify({fixture,passing}),before,'Source receipts are unchanged');

async function main(){
 // Exercise the production loader, including an actual completed box arriving
 // after the durable state. No network or model/state writes are permitted.
 const loader=Module as unknown as {_load:(id:string,...args:unknown[])=>unknown},load=loader._load;
 const savedFetch=globalThis.fetch;const calls:string[]=[];
 loader._load=(id,...args)=>id==='next/cache'?{unstable_cache:(read:unknown)=>read}:load(id,...args);
 const state={release:'nfl_player_props_current_season_state_2026_11_07_r5_nullable_passing_outcomes',season:2026,updatedAt:'2026-09-10T00:00:00Z',completeThroughWeek:0,games:[],teamStats:[],playMetrics:[],stats:[]};
 const savedState=JSON.stringify(state);
 globalThis.fetch=async(input,init)=>{
  assert.equal(init?.method??'GET','GET');const url=new URL(input instanceof Request?input.url:String(input));calls.push(url.pathname);
  const data=url.pathname.endsWith('/lab_response_snapshots')?{payload:state}:url.pathname==='/nfl/v1/games'?{data:[teamGame,passingRow.game]}:url.pathname==='/nfl/v1/stats'?{data:[passingRow]}:url.pathname==='/nfl/v1/team_stats'?{data:[fixture.team]}:null;
  if(!data)throw Error('Unexpected read '+url.pathname);return new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
 };
 try{
  const {attachNflStats}=await import('../lib/services/dailyEdge/reader/sportStats');
  const dto={lockState:'open',lockedAt:null,markets:{moneyline:{keyStats:[]},total:{keyStats:[]},first_inning:{keyStats:[]}}};
  const sample={game:dto}as unknown as ReviewSample;const dtoBefore=JSON.stringify(dto);
  await attachNflStats(sample,2026);
  assert.equal(sample.nflContext?.quarterbacks.length,1);
  assert.equal(sample.nflContext?.teamStats[0].sacksAllowed,2);
  assert.equal(sample.nflContext?.teamStats[0].possessionTimeSeconds,1423);
  assert.equal(JSON.stringify(state),savedState,'Durable model state is immutable');
  assert.equal(JSON.stringify(dto),dtoBefore,'Forecast, grades, prices and all stored evidence are untouched');
  assert(calls.includes('/nfl/v1/team_stats')&&calls.includes('/nfl/v1/stats'));
 }finally{globalThis.fetch=savedFetch;loader._load=load;}
 console.log('PASS recent NFL reader boxes: verified passing survives missing rushing; sacks and possession mapped; production loader GET-only; source/model DTO immutable.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
