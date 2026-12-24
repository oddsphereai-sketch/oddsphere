import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seedCbbGames} from '../lib/services/cbb/seedCbbGamesService';
import type {CbbGame} from '../lib/cbb/types';
const incident=JSON.parse(readFileSync('scripts/operator/cbb-slate-display-name-repair-20261223.json','utf8')).rows[0];
const marshall={id:340,conference_id:5,name:'Thundering Herd',college:'Marshall',full_name:'Marshall Thundering Herd',abbreviation:'MRSH'};
const temple={id:47,conference_id:5,name:'Owls',college:'Temple',full_name:'Temple Owls',abbreviation:'TEM'};
const healthy={id:9100001,date:incident.fixture.date,season:2026,status:'Scheduled',status_state:'scheduled',period:0,home_score:null,away_score:null,home_team:marshall,visitor_team:temple}as unknown as CbbGame;
const bad={...healthy,id:incident.fixture.id,visitor_team:incident.provider};
const shared={...bad,id:9100002,home_team:temple};
function fakeDb(options:{race?:boolean;databaseFailure?:boolean}={}){
 const teamRows=new Map([[916,{id:497590,external_id:916,display_name:incident.before.display_name}],
  [340,{id:386633,external_id:340,display_name:marshall.full_name}],
  [47,{id:1234,external_id:47,display_name:temple.full_name}]]);
 const gameWrites:Array<Record<string,unknown>>=[],teamWrites:unknown[]=[];let reads=0;
 const lockedBytes='original locked public record';
 const db={from:(table:string)=>({select:()=>{
  let ids:number[]=[];const q={eq:()=>q,in:(_field:string,values:number[])=>{ids=values;return q;},not:()=>q,
   then:(resolve:(r:unknown)=>unknown)=>{if(table==='teams')reads++;return resolve({error:options.databaseFailure?{message:'database unavailable'}:null,data:table==='teams'?[...teamRows.values()].filter(r=>ids.includes(r.external_id)).map(r=>options.race&&reads>1&&r.external_id===916?{...r,display_name:'California Golden Bears'}:r):[]});}};return q;},
  upsert:async(rows:Array<Record<string,unknown>>)=>{if(table==='games')gameWrites.push(...structuredClone(rows));else teamWrites.push(...rows);return{error:null};}
 })}as unknown as NonNullable<Parameters<typeof seedCbbGames>[0]['db']>;
 return{db,teamRows,gameWrites,teamWrites,lockedBytes};
}
async function main(){
 const state=fakeDb(),before=JSON.stringify([...state.teamRows]);
 const args={slateDate:'2026-12-23',season:2026,apiKey:'offline',dryRun:false,capturedGames:[healthy,bad,shared],db:state.db};
 const mixed=await seedCbbGames(args);
 assert.deepEqual(mixed.quarantinedFixtures.map(r=>r.gameId).sort(),[bad.id,shared.id].sort());
 assert(mixed.quarantinedFixtures.every(r=>r.reason==='stored_team_identity_mismatch'&&r.teamIds.includes(916)));
 assert.deepEqual(state.gameWrites.map(r=>r.external_id),[healthy.id],'Healthy fixture sharing the valid opponent still seeds');
 assert.equal(mixed.games,1);assert.equal(mixed.written,true);assert.equal(state.teamWrites.length,0);
 assert.equal(JSON.stringify([...state.teamRows]),before,'No automatic identity repair or unrelated metadata mutation');
 const all=fakeDb(),held=await seedCbbGames({...args,capturedGames:[bad],db:all.db});
 assert.equal(held.written,false);assert.equal(held.games,0);assert.equal(all.gameWrites.length,0);
 state.teamRows.get(916)!.display_name=incident.provider.full_name;state.gameWrites.length=0;
 const recovered=await seedCbbGames(args);
 assert.equal(recovered.quarantinedFixtures.length,0);assert.equal(recovered.games,3);assert.equal(state.gameWrites.length,3,'A later normal retry re-admits repaired identities');
 const race=fakeDb({race:true});race.teamRows.get(916)!.display_name=incident.provider.full_name;
 const raced=await seedCbbGames({...args,db:race.db});
 assert.equal(raced.games,1);assert(raced.quarantinedFixtures.every(r=>r.reason==='team_identity_changed_during_seed'));assert.equal(race.gameWrites.length,1);
 const providerConflict=await seedCbbGames({...args,db:state.db,capturedGames:[healthy,bad,{...shared,visitor_team:{...incident.provider,full_name:'Another College Golden Bears'}}]});
 assert.equal(providerConflict.quarantinedFixtures.length,2,'One conflicting provider team ID holds every related fixture');
  let officialReads=0;
  const beforeOfficial=await seedCbbGames({...args,db:state.db,capturedGames:[healthy,bad,{...shared,visitor_team:{...incident.provider,full_name:'Another College Golden Bears'}}],
    identityFetcher:async({games})=>{officialReads++;assert.deepEqual(games.map(g=>g.id),[healthy.id]);return new Map();}});
  assert.equal(officialReads,1);assert.equal(beforeOfficial.games,1,'Conflicting source teams are held before official identity enrichment');
  const member=JSON.parse(readFileSync('lib/cbb/artifacts/division-one-membership-2026-r1.json','utf8')).members[0];
  const changedD1=await seedCbbGames({...args,db:state.db,capturedGames:[healthy,{...bad,home_team:{...marshall,id:member.bdl,full_name:'Validation-only wrong D1 school'}}]});
  assert.equal(changedD1.games,1);assert(changedD1.quarantinedFixtures.some(q=>q.reason==='division_one_team_identity_mismatch'));
  const duplicate=await seedCbbGames({...args,db:state.db,capturedGames:[healthy,bad,{...bad,status:'Conflicting source receipt'}]});
  assert.equal(duplicate.games,1);assert.equal(duplicate.quarantinedFixtures[0].reason,'provider_fixture_conflict');
 await assert.rejects(seedCbbGames({...args,db:fakeDb({databaseFailure:true}).db}),/lookup failed/,'A database outage is not converted into a healthy partial publication');
 console.log('PASS CBB exact fixture isolation: actual WVU Tech mismatch; mixed/shared/all-conflicting fixtures; zero bad writes; post-read race; normal retry recovery; database failures stay explicit.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
