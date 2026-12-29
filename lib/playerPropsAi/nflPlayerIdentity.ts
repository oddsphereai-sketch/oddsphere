import type {NflPlayerPropsRuntimeDecision} from '../services/football/nflPlayerPropsRuntime';
import type {NflPlayerPropPriceObservation} from '../services/football/nflPlayerPropsContract';
import type {NflPlayerPropsInferenceContext} from '../services/football/nflPlayerPropsInferenceContext';
import type {LivePropsGame} from './liveSources';
import {propsTeam} from './teamIdentity';
import {invariant} from './evidence';
import {PROPS_AI_NFL_EVENT_SOURCE_RELEASE} from "./sourceEvents";
import {capturedNflPropsIdentity} from "../services/football/nflPlayerPropsIdentityMetadata";
export const PROPS_AI_NFL_SOURCE_RELEASE=PROPS_AI_NFL_EVENT_SOURCE_RELEASE;
/** Separate from the unchanged event-source qualification contract. */
export const PROPS_AI_NFL_IDENTITY_RELEASE='player_props_ai_nfl_identity_2026_11_10_r1_cutoff_exact_id' as const;
/** Versioned curated name data; the cutoff/namespace/conflict contract stays R1. */
export const PROPS_AI_NFL_ALIAS_RELEASE='player_props_ai_nfl_alias_catalog_2026_12_29_r4_skattebo_official_names' as const;
const norm=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/[^a-z]/g,'');
// Name equivalence is explicit and must bind the independently captured native ID.
const aliases=[
 // Official ASU recap uses both Cam and Cameron for the same player.
 // https://thesundevils.com/news/2023/11/18/football-unable-to-overcome-slow-start-in-loss-to-no-6-oregon
 // Exact ID independently retained in the same-cycle native source; no team is seeded.
 {"id": "13874196", "names": ["Cam Skattebo", "Cameron Skattebo"]},
 // The same official roster link labels him Drew; the linked profile is Andrew.
 // https://www.colts.com/team/players-roster/ (Drew Ogletree #85)
 // https://www.colts.com/team/players-roster/andrew-ogletree/ (Andrew Ogletree #85)
 // ID 1048 is independently retained in the actual same-cycle BDL roster.
 {id:'1048',names:['Drew Ogletree','Andrew Ogletree']},
 // Same native ID; the official club profile URL and draft page use both names.
 // https://www.baltimoreravens.com/team/players-roster/matt-hibner/
 // https://www.baltimoreravens.com/draft/2026/matthew-hibner
 {id:'33934589',names:['Matt Hibner','Matthew Hibner']},
 // Exact independently captured BDL IDs; literal same-person naming evidence:
 // https://www.tennesseetitans.com/team/players-roster/cam-ward/
 {id:'13873931',names:['Cam Ward','Cameron Ward']},
 // https://www.azcardinals.com/team/players-roster/bam-knight/
 // https://www.azcardinals.com/news/zonovan-knight-having-a-bam-good-time-in-cardinals-backfield
 {id:'697',names:['Bam Knight','Zonovan Knight']},
 {id:'666',names:['Marquise Brown','Hollywood Brown']},
 {id:'12',names:['Kenneth Gainwell','Kenny Gainwell']},
 {id:'33934397',names:['KC Concepcion','Kevin Concepcion']},
 {id:'734',names:['Chig Okonkwo','Chigoziem Okonkwo']},
] as const;
export function sameNflPropActorName(a:string,b:string,id?:string|null):boolean{
 if(norm(a)===norm(b))return true;
 return aliases.some(group=>group.id===id&&group.names.some(n=>norm(n)===norm(a))&&group.names.some(n=>norm(n)===norm(b)));
}
type IdentityFact={id:string;name:string|null;team:string|null;position?:string|null};
const time=(s:string|null|undefined)=>s&&/(?:Z|[+-]\d\d:\d\d)$/.test(s)?Date.parse(s):NaN;
const present=(s:string|null|undefined):s is string=>Boolean(s?.trim());
type SourceIdentityArgs={row:NflPlayerPropPriceObservation;rows:readonly NflPlayerPropsRuntimeDecision[];observations:readonly NflPlayerPropPriceObservation[];context:NflPlayerPropsInferenceContext;game:LivePropsGame;cutoff:string;
 /** Actual completed collector snapshot, including later name/team enrichment. */
 observationsAvailableAt:string;
 /** Original native snapshot availability. Absence disables stored fallback. */
 storedAvailableAt?:string};
type ResolvedIdentity={id:string;providerId:string;name:string;team:string;opponent:string;rosterPosition:string|null;metadataRequired?:true};
/** One synchronous packet construction owns this scope. Inputs are its captured
 * immutable source arrays; never retain this resolver across packets/requests or
 * source/cutoff changes. All original row guards and conflicting facts remain.
 * Facts are prepared lazily, so an unavailable target row cannot cause an
 * unrelated roster validation that the original single-row call never reached.
 */
export function createNflPacketActorResolver(args:Omit<SourceIdentityArgs,'row'>){
 const {game}=args,cutoff=time(args.cutoff),start=time(game.start),sourceAt=time(args.observationsAvailableAt);
 const exact=(q:NflPlayerPropPriceObservation)=>q.canonicalGameId===game.id&&time(q.scheduledStart)===start;
 const available=(q:NflPlayerPropPriceObservation)=>!q.isLive&&Number.isFinite(time(q.receivedAt))&&time(q.receivedAt)<=sourceAt&&Number.isFinite(time(q.observedAt))&&time(q.observedAt)<=time(q.receivedAt)&&Number.isFinite(time(q.fetchedAt))&&time(q.fetchedAt)<=time(q.receivedAt);
 type Prepared={facts:IdentityFact[];byId:Map<string,IdentityFact[]>;byName:Map<string,IdentityFact[]>;rosterById:Map<string,IdentityFact[]>;positions:Map<string,string[]>;metadataFacts:Set<IdentityFact>};
 let prepared:Prepared|null|undefined;
 const prepare=():Prepared|null=>{
  if(prepared!==undefined)return prepared;
  const contexts=args.context.games.filter(g=>g.canonicalGameId===game.id);
  if(contexts.length!==1||!Number.isFinite(time(args.context.capturedAt))||time(args.context.capturedAt)>cutoff)return prepared=null;
  const g=contexts[0];
  invariant(time(g.scheduledStart)===start&&propsTeam(g.homeTeam)===propsTeam(game.home)&&propsTeam(g.awayTeam)===propsTeam(game.away),'NFL roster game identity mismatch');
  const native:IdentityFact[]=args.observations.filter(q=>q.provider==='balldontlie'&&!q.isOpening&&exact(q)&&available(q)&&present(q.providerPlayerId)).map(q=>({id:q.providerPlayerId!,name:q.playerName,team:q.playerTeam}));
  const roster:IdentityFact[]=[];
  for(const [depth,team]of [[g.awayDepth,g.awayTeam],[g.homeDepth,g.homeTeam]] as const){
   if(!Number.isFinite(time(depth.capturedAt))||time(depth.capturedAt)>time(args.context.capturedAt)||time(depth.capturedAt)>cutoff)continue;
   invariant(propsTeam(depth.team)===propsTeam(team),'NFL roster team identity mismatch');
   for(const p of depth.roster)if(present(p.playerId))roster.push({id:p.playerId,name:p.name,team,position:p.position});
  }
  const storedAt=time(args.storedAvailableAt);
  const stored:IdentityFact[]=Number.isFinite(storedAt)&&storedAt<=cutoff?args.rows.filter(p=>p.gameId===game.id&&time(p.scheduledStart)===start&&present(p.providerPlayerId)&&Number.isFinite(time(p.observedAt))&&time(p.observedAt)<=storedAt&&Number.isFinite(time(p.forecastContext?.featureAsOf))&&time(p.forecastContext.featureAsOf)<=storedAt).map(p=>({id:p.providerPlayerId!,name:p.playerName,team:p.team})):[];
  const metadata:IdentityFact[]=args.observations.filter(q=>!q.isOpening&&exact(q)&&available(q)).flatMap(q=>{
   const identity=capturedNflPropsIdentity(q,sourceAt);
   return identity?[{id:identity.playerId,name:identity.playerName,team:identity.team}]:[];
  });
  const facts=[...native,...roster,...stored,...metadata],byId=new Map<string,IdentityFact[]>(),positions=new Map<string,string[]>();
  // Preserve every fact and its original order, including conflicting duplicates.
  for(const fact of facts){const own=byId.get(fact.id)??[];own.push(fact);byId.set(fact.id,own);}
  const rosterById=new Map<string,IdentityFact[]>();
  for(const fact of roster){const own=rosterById.get(fact.id)??[];own.push(fact);rosterById.set(fact.id,own);}
  return prepared={facts,byId,byName:new Map(),rosterById,positions,metadataFacts:new Set(metadata)};
 };
 return(row:NflPlayerPropPriceObservation):ResolvedIdentity|null=>{
  if(!Number.isFinite(cutoff)||!Number.isFinite(start)||cutoff>=start||!Number.isFinite(sourceAt)||sourceAt>cutoff)return null;
  if(!exact(row)||!available(row))return null;
  // Owls has no BDL namespace; do not infer an independent ID mapping.
  if(row.provider!=='balldontlie'&&present(row.providerPlayerId))return null;
  const scope=prepare();if(!scope)return null;
  let byName:IdentityFact[]=[];
  if(present(row.playerName)){
   // Name equality and explicit ID-bound aliases depend on this same norm.
   // Equivalent spellings share fact references; the original target label is
   // still returned verbatim. This avoids retaining duplicate match arrays.
   const nameKey=norm(row.playerName),prior=scope.byName.get(nameKey);
   if(prior)byName=prior;
   else{byName=scope.facts.filter(p=>present(p.name)&&sameNflPropActorName(p.name,row.playerName!,p.id));scope.byName.set(nameKey,byName);}
  }
  const ids=new Set([...(row.provider==='balldontlie'&&present(row.providerPlayerId)?[row.providerPlayerId]:[]),...byName.map(p=>p.id)]);
  invariant(ids.size<=1,'Conflicting NFL provider player identity');const id=[...ids][0];if(!id)return null;
  const selected=scope.byId.get(id)??[],names=[...new Set([row.playerName,...selected.map(p=>p.name)].filter(present))];
  if(!names.length)return null;
  invariant(names.every(a=>names.every(b=>sameNflPropActorName(a,b,id))),'Conflicting NFL player-name identity');
  const teams=new Set([row.playerTeam,...selected.map(p=>p.team)].filter(present).map(propsTeam));
  invariant(teams.size<=1,'Conflicting NFL player-team identity');const team=[...teams][0];
  if(!team||![propsTeam(game.home),propsTeam(game.away)].includes(team))return null;
  const playerName=present(row.playerName)?row.playerName:[...names].sort()[0];
  let positions=scope.positions.get(id);
  if(!positions){positions=[...new Set((scope.rosterById.get(id)??[]).flatMap(p=>present(p.position)?[p.position]:[]))].sort();scope.positions.set(id,positions);}
  let metadataRequired=false;
  if(scope.metadataFacts.size){
   const baselineIds=new Set([...(row.provider==='balldontlie'&&present(row.providerPlayerId)?[row.providerPlayerId]:[]),...byName.filter(f=>!scope.metadataFacts.has(f)).map(f=>f.id)]);
   const baselineTeams=[row.playerTeam,...selected.filter(f=>!scope.metadataFacts.has(f)).map(f=>f.team)].filter(present);
   metadataRequired=!baselineIds.has(id)||baselineTeams.length===0;
  }
  return{id:`nfl-bdl-player:${id}`,providerId:id,name:playerName,team,opponent:team===propsTeam(game.home)?propsTeam(game.away):propsTeam(game.home),rosterPosition:positions.length?positions.join(' | '):null,...(metadataRequired?{metadataRequired:true as const}:{})};
 };
}
/** Compatibility entry point: each independent call owns a fresh captured scope. */
export function resolveNflPropSourcePlayer(args:SourceIdentityArgs):ResolvedIdentity|null{
 const{row,...source}=args;return createNflPacketActorResolver(source)(row);
}
