import assert from "node:assert/strict";
import {collectNflPlayerPropsObservations} from "../lib/services/football/nflPlayerPropsCollector";
import {nflPropsMetadataLookupIds,nflPropsCapturedMetadata,capturedNflPropsIdentity,NFL_PROPS_IDENTITY_METADATA_RELEASE} from "../lib/services/football/nflPlayerPropsIdentityMetadata";
import {createNflPacketActorResolver} from "../lib/playerPropsAi/nflPlayerIdentity";
import {liveNflPacket} from "../lib/playerPropsAi/liveSources";
import {validatePacket,digest} from "../lib/playerPropsAi/evidence";
import {sourceInput} from "../lib/playerPropsAi/request";
import type {NflPlayerPropPriceObservation} from "../lib/services/football/nflPlayerPropsContract";

globalThis.fetch=async()=>{throw Error("No real provider/model HTTP in identity controls");};
const at="2026-12-27T10:00:00Z",start="2026-12-27T18:00:00Z",lock="2026-12-27T17:00:00Z";
for(let n=0;n<=768;n++){
  const ids=Array.from({length:n},(_,i)=>String(i+1)),before=JSON.stringify(ids);
  const planned=nflPropsMetadataLookupIds(ids,true);
  assert.deepEqual(planned.slice(0,n),ids);
  assert.equal(Math.ceil(planned.length/100),Math.ceil(n/100),"No extra metadata request at any capacity boundary");
  assert(planned.length<=768);assert.equal(new Set(planned).size,planned.length);
  assert.equal(JSON.stringify(ids),before);assert.deepEqual(nflPropsMetadataLookupIds(ids,false),ids);
}
const metadata=nflPropsCapturedMetadata({requestedIds:["586135"],rows:[{id:"586135",name:"Jawhar Jordan",team:"TB"}],availableAt:at})[0];
assert.equal(metadata.team,"TB","Team is freshly supplied, never the old lookup's HOU team");
assert.deepEqual(nflPropsCapturedMetadata({requestedIds:[],rows:[{id:"586135",name:"Jawhar Jordan",team:"TB"}],availableAt:at}),[]);
for(const rows of [[],[{id:"586135",name:"Different Person",team:"TB"}],[{id:"586135",name:"Jawhar Jordan",team:null}],
  [{id:"586135",name:"Jawhar Jordan",team:"TB"},{id:"586135",name:"Jawhar Jordan",team:"CHI"}]]){
  assert.deepEqual(nflPropsCapturedMetadata({requestedIds:["586135"],rows,availableAt:at}),[]);
}
const row={provider:"owls",providerEventId:"secondary",canonicalGameId:"fixture",scheduledStart:start,
  providerObservationId:"quote",providerPlayerId:null,playerName:"Jawhar Jordan",playerTeam:null,
  sportsbook:"synthetic",market:"rushing_yards",providerMarket:"rushing_yards",offerType:"over_under",side:"over",
  line:24.5,americanPrice:-110,observedAt:at,fetchedAt:at,receivedAt:at,isOpening:false,isLive:false,
  homeTeam:"CHI",awayTeam:"TB",capturedPlayerIdentity:metadata} as NflPlayerPropPriceObservation;
assert(capturedNflPropsIdentity(row,Date.parse(at)));
for(const patch of [{release:"foreign"},{provider:"owls"},{playerId:"999"},{playerName:"Different Person"},{team:""},
  {availableAt:"2026-12-27T10:00:01Z"},{availableAt:"2026-12-27T09:59:59Z"},{availableAt:"2026-12-27T10:00:00"}]){
  assert.equal(capturedNflPropsIdentity({...row,capturedPlayerIdentity:{...metadata,...patch}} as NflPlayerPropPriceObservation,Date.parse(at)),null);
}
const context={capturedAt:at,games:[{canonicalGameId:"fixture",scheduledStart:start,awayTeam:"TB",homeTeam:"CHI",
  awayDepth:{team:"TB",capturedAt:at,roster:[]},homeDepth:{team:"CHI",capturedAt:at,roster:[]},injuries:{players:[]},weather:null}]};
const args={rows:[],observations:[row],context,game:{id:"fixture",start,away:"TB",home:"CHI"},cutoff:at,observationsAvailableAt:at};
const resolve=createNflPacketActorResolver(args as unknown as Parameters<typeof createNflPacketActorResolver>[0]);
assert.equal(resolve(row)?.id,"nfl-bdl-player:586135");assert.equal(resolve(row)?.rosterPosition,null);
assert.equal(resolve({...row,providerPlayerId:"foreign-namespace"}),null);
assert.throws(()=>resolve({...row,playerTeam:"CHI"}),/player-team identity/);
const without={...row};delete without.capturedPlayerIdentity;
assert.equal(createNflPacketActorResolver({...args,observations:[without]} as unknown as Parameters<typeof createNflPacketActorResolver>[0])(without),null);
const OriginalDate=Date;
class FixtureDate extends Date {constructor(value?:string|number){super(value??at);}static now(){return OriginalDate.parse(at);}}
async function main(){
 globalThis.Date=FixtureDate as DateConstructor;
 try{
  const calls:string[]=[];
  const result=await collectNflPlayerPropsObservations({season:2026,week:16,phase:"regular",ballDontLieApiKey:"dummy",owlsInsightApiKey:"dummy",fetchImpl:async input=>{
   const u=new URL(String(input));calls.push(u.pathname);
   if(u.hostname==="api.balldontlie.io"){
    if(u.pathname.endsWith("/games"))return Response.json({data:[{id:"fixture",season:2026,week:16,date:start,home_team:{abbreviation:"CHI",full_name:"Chicago Bears"},visitor_team:{abbreviation:"TB",full_name:"Tampa Bay Buccaneers"}}]});
    if(u.pathname.endsWith("/odds/player_props"))return Response.json({data:[{id:1,game_id:"fixture",player_id:666,vendor:"synthetic",prop_type:"rushing_yards",line_value:24.5,updated_at:at,market:{type:"over_under",over_odds:-110,under_odds:-110}}]});
    assert(u.pathname.endsWith("/players"));assert.deepEqual(u.searchParams.getAll("player_ids[]"),["666","586135"]);
    return Response.json({data:[{id:666,first_name:"Synthetic",last_name:"Runner",team:{abbreviation:"TB"}},{id:586135,first_name:"Jawhar",last_name:"Jordan",team:{abbreviation:"TB"}}]});
   }
   return Response.json({data:[{gameId:"secondary",homeTeam:"Chicago Bears",awayTeam:"Tampa Bay Buccaneers",commenceTime:start,books:[{key:"synthetic",lastUpdate:at,props:[{playerName:"Jawhar Jordan",category:"rushing_yards",line:24.5,overPrice:-110,underPrice:-110}]}]}]});
  }});
  assert.equal(calls.length,4);assert.equal(result.snapshot.providerRequests.balldontlie,3);assert.equal(result.snapshot.providerRequests.owls,1);
  const secondary=result.snapshot.observations.filter(q=>q.provider==="owls");assert.equal(secondary.length,2);
  assert(secondary.every(q=>q.providerPlayerId===null&&q.capturedPlayerIdentity?.release===NFL_PROPS_IDENTITY_METADATA_RELEASE));
  const before=digest(result.snapshot);
  const packet=liveNflPacket({game:args.game,window:{gameId:"fixture",stage:"early",cutoff:at,lock},
   snapshot:{week:16,generatedAt:at,board:{decisions:[]},memberDecisions:[]},observations:result.snapshot,
   history:{updatedAt:at,games:[],stats:[],teamStats:[],playMetrics:[]},context} as unknown as Parameters<typeof liveNflPacket>[0]);
  validatePacket(packet);assert.equal(packet.players.length,2);assert.equal(packet.quotes.length,4);
  assert(packet.players.some(p=>p.id==="nfl-bdl-player:586135"&&p.team==="TB"));
  assert(packet.sourceIdentityEvidence);assert(JSON.stringify(packet.sourceIdentityEvidence).includes("586135"));
  assert.equal((packet.sourceIdentityEvidence as {receipts:unknown[]}).receipts.length,1,"Duplicate quote legs retain one exact identity fact");
  assert(!JSON.stringify(sourceInput(packet)).includes(NFL_PROPS_IDENTITY_METADATA_RELEASE),"Identity receipt is private provenance, not an extra numeric source head/token payload");
  assert(packet.players.every(p=>p.evidence.every(e=>e.kind!=="independent_model")),"Metadata cannot invent a model prior");
  assert.equal(digest(result.snapshot),before,"All current quote/metadata inputs remain immutable");
  const knownNative={...row,provider:'balldontlie',providerObservationId:'known-native',providerPlayerId:'586135',playerTeam:'TB'} as NflPlayerPropPriceObservation;
  delete knownNative.capturedPlayerIdentity;
  const build=(observations:NflPlayerPropPriceObservation[])=>liveNflPacket({game:args.game,window:{gameId:'fixture',stage:'early',cutoff:at,lock},
    snapshot:{week:16,generatedAt:at,board:{decisions:[]},memberDecisions:[]},observations:{generatedAt:at,observations},
    history:{updatedAt:at,games:[],stats:[],teamStats:[],playMetrics:[]},context} as unknown as Parameters<typeof liveNflPacket>[0]);
  const original=build([knownNative,without]),refreshed=build([knownNative,row]);
  assert.deepEqual(refreshed,original,"An already resolved source retains exact original packet bytes; optional duplicate metadata adds no archive/token overhead");
  console.log("PASS NFL fresh metadata: all769 call-capacity boundaries, fresh transferred team, missing/conflicting/future/foreign refusal, real mocked collector-to-request inventory, private provenance and unchanged original observations; zero real HTTP/AI.");
 }finally{globalThis.Date=OriginalDate;}
}
void main();
