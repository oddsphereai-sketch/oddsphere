import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {computeSlateDate} from '../lib/dates/slateDate';
import {cbbDivisionOneFixture} from '../lib/cbb/divisionOneMembership';
import {cbbOfficialD1FixtureContext} from '../lib/cbb/crossDivisionIdentity';
import {buildCbbRollingSchedule} from '../lib/services/cbb/cbbRollingSchedule';
import {makeCbbPipelineTestRuntime} from './fixtures/cbb-contextual-pipeline-runtime';
import {CBB_CANONICAL_READER_HISTORY_RELEASE} from '../lib/services/cbb/cbbCanonicalReaderHistory';
import {refreshCbbMemberBoard} from '../lib/services/cbb/cbbMemberPipeline';
import {writeCbbMemberGame,type CbbStoredMemberGame} from '../lib/services/cbb/cbbMemberGameStore';
import type {DailyEdgeResponse} from '../app/lab/lib/labTypes';
import type {CbbBallDontLieClient} from '../lib/cbb/ballDontLie';
import type {OwlsInsightClient} from '../lib/providers/owls/owlsInsightClient';
import {readFullD1Fixture,type ForwardSource} from './lib/cbbFullD1OfflineInputs';
const testRuntime=makeCbbPipelineTestRuntime();const loadContextualRuntime=async()=>testRuntime.runtime;
async function main(){
  const now="2026-11-05T05:00:00.000Z",day="2026-11-05";
  mock.timers.enable({apis:["Date"],now:new Date(now)});
  const source=readFullD1Fixture<ForwardSource>("forward-source");
  const games=source.games.filter(g=>computeSlateDate("cbb",g.date)===day&&cbbDivisionOneFixture(g).eligible);
  const official=source.officialDays.find(d=>d.day===day)!;
  const teams=new Map(games.flatMap(g=>[g.home_team,g.visitor_team]).map(t=>[t.id,
    {id:t.id,abbreviation:t.abbreviation,display_name:t.full_name,logo_url:null}]));
  const schedule=buildCbbRollingSchedule({anchorDate:day,teams:[...teams.values()],games:games.map(g=>({
    external_id:g.id,slate_date:day,game_date:g.date,status:"STATUS_SCHEDULED",away_team_id:g.visitor_team.id,
    home_team_id:g.home_team.id,venue:cbbOfficialD1FixtureContext(g,official.events,official.fetchedAt)?.venue??null}))});
  const stored=new Map<string,unknown>([["cbb::member-game::nov4-owner-record",{lockedAt:"2026-11-04T22:00Z",exactOwnerPayload:true}]]);
  const original=JSON.stringify(stored.get("cbb::member-game::nov4-owner-record"));
  const tracked:Record<string,unknown>[]=[];
  const db={from:(table:string)=>{
    if(table==="games")return {select:()=>{let id=0;const q={eq:(field:string,value:unknown)=>{if(field==="external_id")id=Number(value);return q;},returns:()=>q,
      maybeSingle:async()=>{const g=games.find(g=>g.id===id)!;return {data:{id,external_id:id,game_date:g.date,slate_date:day,
        home_team:{external_id:g.home_team.id,display_name:g.home_team.full_name},
        away_team:{external_id:g.visitor_team.id,display_name:g.visitor_team.full_name}},error:null};}};return q;}};
    if(table==="prediction_records")return {select:()=>{const q={eq:()=>q,then:(resolve:(x:unknown)=>unknown)=>resolve({data:tracked,error:null})};return q;},
      insert:async(row:Record<string,unknown>)=>{tracked.push(structuredClone(row));return {error:null};}};
    if(table==="market_split_observations_v2")return {select:()=>{const q={eq:()=>q,in:()=>q,gte:()=>q,lte:()=>q,order:()=>q,
      range:async()=>({data:[],error:null})};return q;}};
    assert.equal(table,"lab_response_snapshots");
    return {select:()=>({in:async(_:string,keys:string[])=>({data:keys.filter(k=>stored.has(k)).map(k=>({snapshot_key:k,payload:stored.get(k)})),error:null}),
      eq:(_:string,key:string)=>({maybeSingle:async()=>({data:stored.has(key)?{payload:stored.get(key)}:null,error:null})})}),
      upsert:async(row:{snapshot_key:string;payload:unknown})=>{stored.set(row.snapshot_key,structuredClone(row.payload));return {error:null};}};
  }} as unknown as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]["db"]>;
  let providerCalls=0,owlsCalls=0,freeCalls=0;
  const provider={get calls(){return providerCalls;},gamesForDates:async()=>{providerCalls++;return games;}} as unknown as CbbBallDontLieClient;
  const owls={odds:async()=>{owlsCalls++;return {body:{success:true,data:[]}};},
    splits:async()=>{owlsCalls++;return {body:{success:true,data:[]}};}} as unknown as OwlsInsightClient;
  const fetcher=(async()=>{freeCalls++;return new Response(JSON.stringify({events:official.events}));}) as typeof fetch;
  const family={complete:true,reason:"offline_empty_source",highWaterId:0,lastId:0,rows:0,bytes:0,queries:0};
  const canonicalHistoryReader=(async()=>({release:CBB_CANONICAL_READER_HISTORY_RELEASE,complete:true,
    asOf:now,since:now,sourceWindow:"six_hour_bootstrap_or_explicit_since",providerRequests:0,databaseWrites:0,
    priceRows:[],splitRows:[],retailPriceRows:[],retailObservedRows:[],retailHistoryOrder:"latest_first;partial_window_omits_older_prefix_not_current_tail",price:family,split:family,retailPrice:family,elapsedMs:0})) as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]["canonicalHistoryReader"]>;
  let published:DailyEdgeResponse|null=null;
  const saveSnapshot=(async(input:{payload:DailyEdgeResponse})=>{published=structuredClone(input.payload);
    return {ok:true,snapshotKey:"offline",expiresAt:now,staleUntil:now};}) as NonNullable<Parameters<typeof refreshCbbMemberBoard>[0]["saveSnapshot"]>;
  const args={loadContextualRuntime,anchorDate:day,season:2026,now,bdlKey:'offline',owlsKey:'offline',provider,owls,
    trainingGames:[],db,fetcher,loadSchedule:async()=>schedule,saveSnapshot,canonicalHistoryReader,fallbackOdds:[]};
  const baseline=await refreshCbbMemberBoard(args);
  assert.equal(baseline.published,43);
  const snapshot=()=>new Map([...stored].map(([key,value])=>[key,structuredClone(value)]));
  const baselineStored=snapshot();
  const restore=()=>{stored.clear();for(const [key,value]of baselineStored)stored.set(key,structuredClone(value));};
  const badGame=games.filter(g=>baselineStored.has(`cbb::member-game::${g.id}`)).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))[0]!;
  const fault={gameId:badGame.id,teamIds:[badGame.home_team.id],reason:'stored_team_identity_mismatch'};
  const tuple=(record:CbbStoredMemberGame)=>({projection:record.memberGame.projected,
    markets:Object.fromEntries(Object.entries(record.memberGame.markets).map(([key,m])=>[key,{pick:m.pick,grade:m.grade,probability:m.modelProb,line:m.line,price:m.priceAmerican,modelTotal:m.modelTotal}]))});
  const checkHealthy=()=>{for(const [key,before]of baselineStored){if(key===`cbb::member-game::${badGame.id}`||key.includes('owner-record'))continue;
    assert.deepEqual(tuple(stored.get(key)as CbbStoredMemberGame),tuple(before as CbbStoredMemberGame),'Healthy sides, scores, probabilities, grades and prices remain exact');}};
  const heldBefore=JSON.stringify(stored.get(`cbb::member-game::${badGame.id}`));
  const mixed=await refreshCbbMemberBoard({...args,fixtureQuarantines:[fault]});
  assert.equal(mixed.published,42);assert.deepEqual(mixed.quarantinedFixtures,[fault]);checkHealthy();
  assert(!(published as DailyEdgeResponse|null)?.cbbScheduleCoverage?.eligibleGameIds.includes(badGame.id),'An identity hold cannot leak back as a schedule-only card');
  assert.equal(JSON.stringify(stored.get(`cbb::member-game::${badGame.id}`)),heldBefore,'The held matchup is never rewritten');
  const recovered=await refreshCbbMemberBoard(args);assert.equal(recovered.published,43);assert.equal(recovered.quarantinedFixtures.length,0);checkHealthy();
  restore();const wrong={...schedule,games:schedule.games.map(g=>g.externalId===badGame.id?{...g,homeTeamDisplayName:'Unrelated College Owls'}:g)};
  const canonicalHold=await refreshCbbMemberBoard({...args,loadSchedule:async()=>wrong});
  assert.equal(canonicalHold.published,42);assert.equal(canonicalHold.quarantinedFixtures[0].gameId,badGame.id);checkHealthy();
  restore();let loads=0,syncs=0;
  const syncHold=await refreshCbbMemberBoard({...args,loadSchedule:async()=>++loads===1?wrong:schedule,
    syncFixtures:async()=>{syncs++;return{quarantinedFixtures:[fault]};}});
  assert.equal(syncs,1);assert.equal(syncHold.published,42,'A canonical label normalization cannot erase a seeder hold');checkHealthy();
  restore();const originalAll=JSON.stringify([...stored]);
  await assert.rejects(refreshCbbMemberBoard({...args,fixtureQuarantines:games.map(g=>({...fault,gameId:g.id}))}),/no validated games/);
  assert.equal(JSON.stringify([...stored]),originalAll,'An all-held batch cannot replace the last coherent publication');
  const freezeAt=new Date(Date.parse(badGame.date)-60*60_000+1000).toISOString();
  const frozen=await writeCbbMemberGame({game:badGame,candidate:null,homeLogo:null,awayLogo:null,now:freezeAt,clock:()=>freezeAt},db);
  assert(frozen.record.snapshot.lockedAt);const frozenBytes=JSON.stringify(frozen.record);
  const locked=await refreshCbbMemberBoard({...args,now:freezeAt,fixtureQuarantines:[fault],loadSchedule:async()=>wrong});
  assert.equal(JSON.stringify(stored.get(`cbb::member-game::${badGame.id}`)),frozenBytes,'A quarantined locked payload is immutable');
  const lockedResponse=published as DailyEdgeResponse|null;
  assert.deepEqual(lockedResponse?.games.find(g=>g.external_id===badGame.id),frozen.record.memberGame,'The original locked member record stays visible');
  assert(locked.published>1);assert.equal(JSON.stringify(stored.get('cbb::member-game::nov4-owner-record')),original);
  assert.equal(providerCalls,14,'Each of seven test refreshes retains the two original fixture reads');
  assert.equal(owlsCalls,14,'No per-held-game market request is introduced');
  assert(freeCalls<=7,'Official evidence remains batched by slate day');
  mock.timers.reset();
  console.log('PASS CBB production pipeline identity isolation: 43 healthy → 42 validated + 1 held → 43 recovered; sync holds, unchanged healthy numerical/price/grade tuples, all-held preservation and literal locked writer/reader publication.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
