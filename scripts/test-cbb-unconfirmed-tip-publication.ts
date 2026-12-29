import assert from 'node:assert/strict';
import {mock} from 'node:test';
import type {CbbGame} from '../lib/cbb/types';
import type {DailyEdgeResponse} from '../app/lab/lib/labTypes';
import {buildCbbRollingSchedule,applyCbbScheduleCoverage,excludeAnalyzedCbbScheduleGames} from '../lib/services/cbb/cbbRollingSchedule';

async function main(){
 process.env.NEXT_PUBLIC_SUPABASE_URL??='http://127.0.0.1';process.env.SUPABASE_SERVICE_ROLE_KEY??='test';
 const {refreshCbbMemberBoard}=await import('../lib/services/cbb/cbbMemberPipeline');
 const game:CbbGame={id:10885396,date:'2027-01-02T05:00:00Z',season:2026,status:'pre',status_state:'scheduled',period:0,home_score:0,away_score:0,
  home_team:{id:203,conference_id:17,name:'Bears',full_name:'Morgan State Bears',college:'Morgan State',abbreviation:'MORG'},
  visitor_team:{id:202,conference_id:17,name:'Hawks',full_name:'Maryland Eastern Shore Hawks',college:'Maryland Eastern Shore',abbreviation:'UMES'}};
 const event={id:'401925845',date:game.date,competitions:[{neutralSite:false,timeValid:false,venue:{fullName:'Hill Field House'},competitors:[
  {homeAway:'home',team:{id:'2415',displayName:game.home_team.full_name}},{homeAway:'away',team:{id:'2379',displayName:game.visitor_team.full_name}},
 ]}]};
 mock.timers.enable({apis:['Date'],now:new Date('2026-12-29T16:00:00Z')});
 for(const [anchor,at]of [['2026-12-29','2026-12-29T16:00:00Z'],['2027-01-02','2027-01-02T16:00:00Z']]){
  mock.timers.setTime(Date.parse(at));let mutations=0;let published:DailyEdgeResponse|undefined;let officialReads=0;
  const q={select:()=>q,eq:()=>q,in:()=>q,gte:()=>q,lte:()=>q,order:()=>q,limit:()=>q,range:()=>q,abortSignal:()=>q,
   maybeSingle:async()=>({data:null,error:null}),then:(resolve:(x:unknown)=>unknown)=>resolve({data:[],error:null}),
   upsert:()=>{mutations++;throw Error('No member/tracking mutation expected');},insert:()=>{mutations++;throw Error('No member/tracking mutation expected');}};
  const db={from:()=>q} as unknown as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]['db']>;
  const schedule=buildCbbRollingSchedule({anchorDate:anchor,games:[{external_id:game.id,game_date:game.date,slate_date:'2027-01-02',status:'STATUS_SCHEDULED',home_team_id:203,away_team_id:202,venue:'Hill Field House'}],
   teams:[game.home_team,game.visitor_team].map(t=>({id:t.id,external_id:t.id,abbreviation:t.abbreviation,display_name:t.full_name,logo_url:null}))});
  const result=await refreshCbbMemberBoard({anchorDate:anchor,season:2026,now:at,bdlKey:'offline',owlsKey:'offline',trainingGames:[],db,
   provider:{calls:0,gamesForDates:async()=>[game]} as unknown as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]['provider']>,
   owls:{odds:async()=>({body:{success:true,data:[]}}),splits:async()=>({body:{success:true,data:[]}})} as unknown as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]['owls']>,
   fetcher:(async()=>{officialReads++;return Response.json({events:[event]});}) as typeof fetch,loadSchedule:async()=>schedule,fallbackOdds:[],
   canonicalHistoryReader:(async()=>({complete:true,price:{complete:true},split:{complete:true},priceRows:[],splitRows:[],retailPriceRows:[],retailObservedRows:[],elapsedMs:0})) as unknown as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]['canonicalHistoryReader']>,
   saveSnapshot:(async input=>{published=input.payload as unknown as DailyEdgeResponse;return {ok:true,snapshotKey:input.snapshotKey,expiresAt:at,staleUntil:at};}) as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]['saveSnapshot']>,
  });
  assert(published);assert.equal(result.published,0);assert.equal(result.trackingInserted,0);assert.equal(result.locked,0);assert.equal(mutations,0);
  assert.equal(result.unpublishedIncomplete.length,0,'A verified scheduled TBD fixture is not a failed evaluation');assert.equal(result.problems.length,0);
  assert.deepEqual(published.cbbScheduleCoverage?.modelEligibleGameIds,[]);
  const shown=excludeAnalyzedCbbScheduleGames(applyCbbScheduleCoverage(schedule,published.cbbScheduleCoverage),published.games.map(g=>g.external_id));
  assert.equal(shown.games.length,1);assert.equal(shown.games[0].timeConfirmed,false);assert(!('markets'in shown.games[0]));assert.equal(officialReads,1,'Reuse a single bounded day-level source read, including after the placeholder clock');
 }
 mock.timers.reset();console.log('PASS sole CBB writer: verified D1 TBD fixture remains visible before and after placeholder time; no prediction, price, grade, tracking or lock writes');
}
main().catch(error=>{console.error(error);process.exitCode=1});
