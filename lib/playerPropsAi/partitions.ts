import type { GamePacket, Json } from "./evidenceContract";
import { digest, invariant, validatePacket } from "./evidence";
import { jointReviewRequest } from "./request";
import { countAiInput } from "./openai";
import { PROPS_AI_NFL_TARGET_ACTORS_PER_PART, PROPS_AI_MAX_INPUT_PER_REQUEST, PROPS_AI_MAX_OUTPUT_PER_REQUEST, PROPS_AI_MAX_PARTS, PROPS_AI_PRIMARY_MODEL, type PropsAiModel } from "./releases";
import {createHash} from 'node:crypto';

/** One preparation only. Rebalanced bins often leave other whole-player
 * requests byte-identical. Reuse only an actual count of that exact model wire;
 * never estimate tokens, share across reviews or bypass a stage/deadline check. */
type CountRequest=ReturnType<typeof jointReviewRequest>;
type PreparedRequestPart={packet:GamePacket;inputTokens:number};
const exactPacketHash=(packet:GamePacket)=>createHash('sha256').update(JSON.stringify(packet),'utf8').digest('hex');
const countedPrimaryRequests=new WeakMap<PreparedRequestPart,{packet:GamePacket;packetHash:string;canonicalHash:string;model:PropsAiModel;request:CountRequest}>();
/** Only real successful preparation counts can register a privately frozen wire.
 * Recheck its owned source before claim; caller mutation never authorizes stale
 * counted bytes. The weak entry cannot outlive its original returned part. */
export function countedPropsPrimaryRequest(part:PreparedRequestPart,model:PropsAiModel):CountRequest|null{
 const prior=countedPrimaryRequests.get(part);if(!prior||prior.model!==model)return null;
 validatePacket(part.packet);
 invariant(part.packet===prior.packet&&digest(part.packet)===prior.canonicalHash&&exactPacketHash(part.packet)===prior.packetHash,"prepared_primary_source_changed");
 return prior.request;
}

function freezeCountRequest<T>(value:T):T{
  if(value!==null&&typeof value==='object'){
    for(const child of Object.values(value))freezeCountRequest(child);
    Object.freeze(value);
  }
  return value;
}
export function memoizePropsAiInputCount(count:(packet:GamePacket,model:PropsAiModel,request:CountRequest)=>Promise<number>){
  const counts=new Map<string,Promise<number>>();
  const bound=1+6*PROPS_AI_MAX_PARTS*(PROPS_AI_MAX_PARTS+1)/2;
  return (packet:GamePacket,model:PropsAiModel)=>{
    const request=jointReviewRequest(packet,model,PROPS_AI_MAX_OUTPUT_PER_REQUEST);
    const wire=JSON.stringify(request);
    const key=createHash('sha256').update(wire,'utf8').digest('hex');
    const prior=counts.get(key);if(prior)return prior;
    // The pool may queue this call. A later caller mutation cannot change the
    // wire counted under this key; the submitted/review packet stays untouched.
    const captured=structuredClone(packet);
    // The exact same privately owned wire authorizes this cache key and the
    // queued count. Rebuilding it in the transport callback repeats expensive
    // source/catalog work and consumes the complete two-phase admission window.
    const capturedRequest=freezeCountRequest(structuredClone(request));
    const pending=Promise.resolve().then(()=>count(captured,model,capturedRequest));
    if(counts.size<bound)counts.set(key,pending);
    return pending;
  };
}
/** PRIVATE to one preparation's owned source snapshot. Every input here is
 * either that snapshot or playerSubset(snapshot, ids), which preserves original
 * player order. Model plus that ordered subset therefore selects one exact
 * deterministic wire. No caller-owned packet or later source enters this cache.
 * The public exact-wire cache above remains the authority for each cold entry.
 */
function memoizeOwnedPreparationCounts(source:GamePacket,count:(packet:GamePacket,model:PropsAiModel)=>Promise<number>){
  const counts=new Map<string,Promise<number>>();
  const bound=1+6*PROPS_AI_MAX_PARTS*(PROPS_AI_MAX_PARTS+1)/2;
  return(packet:GamePacket,model:PropsAiModel)=>{
    const key=JSON.stringify([model,packet===source?'whole':'subset',packet.players.map(player=>player.id)]);
    const prior=counts.get(key);if(prior)return prior;
    const pending=count(packet,model);
    if(counts.size<bound)counts.set(key,pending);
    return pending;
  };
}
export function playerSubset(packet: GamePacket, ids: string[]): GamePacket {
  const included = new Set(ids);
  const markets: string[] = [], times: string[] = [], sources: string[] = [];
  const index = (values: string[], value: string) => { let i = values.indexOf(value); if (i < 0) { i=values.length;values.push(value); } return i; };
  const rows: Json = packet.players.map(p => [p.id,p.name,p.team,p.opponent,
    p.evidence.filter(e => e.kind === "independent_model").map(e => {
      const value = e.value as Record<string,Json>;
      return [typeof value.market === "string" ? index(markets,value.market) : null,value.independentProjection ?? null,index(times,e.availableAt),index(sources,e.source)];
    })]);
  const context: Json = {format:"peer_baseline_table_v1",schema:{row:"[playerId,name,team,opponent,heads]",head:"[marketIndex,independentMeanOrNull,availabilityTimeIndex,sourceIndex]"},markets,times,sources,rows};
  return { ...packet, players: packet.players.filter(p => included.has(p.id)), quotes: packet.quotes.filter(q => included.has(q.playerId)), ...(packet.executionQuotes?{executionQuotes:packet.executionQuotes.filter(q=>included.has(q.playerId))}:{}), sharedGameContext: context };
}
export async function prepareReviewParts(packet: GamePacket, args: { key: string; model?: PropsAiModel; fetchImpl?: typeof fetch; count?: (packet: GamePacket, model: PropsAiModel,request:CountRequest) => Promise<number>; onCountStage?: (parts:number)=>void }) {
  validatePacket(packet);packet=structuredClone(packet);const model = args.model ?? PROPS_AI_PRIMARY_MODEL;
  const completedWires=new Map<string,CountRequest>();
  const actualCount=async(p:GamePacket,m:PropsAiModel,request:CountRequest)=>{
    const key=m+"|"+exactPacketHash(p);
    const tokens=await(args.count??((_p,_m,wire)=>countAiInput(wire,args)))(p,m,request);
    completedWires.set(key,request);return tokens;
  };
  const exactCount = memoizePropsAiInputCount(actualCount);
  const count = memoizeOwnedPreparationCounts(packet,exactCount);
  // Coverage notes plus joint scenarios need a bounded output envelope too.
  const actorLimit=packet.sport==="nfl"?Math.min(8,Math.max(PROPS_AI_NFL_TARGET_ACTORS_PER_PART,Math.ceil(packet.players.length/8))):8;
  const structurallySafe = (p: GamePacket) => p.players.length <= actorLimit && p.players.reduce((n,player)=>n+player.evidence.length,0)<=800;
  let parts: {packet:GamePacket;inputTokens:number}[] = [];
  if (structurallySafe(packet)) {
    args.onCountStage?.(1);
    const tokens=await count(packet,model);
    if(tokens<=PROPS_AI_MAX_INPUT_PER_REQUEST)parts=[{packet,inputTokens:tokens}];
  }
  if(!parts.length){
    invariant(packet.players.length>1,"single_player_evidence_exceeds_request_bound");
    // Size estimates choose whole-player bins; the actual model-specific count is
    // still authoritative. No source, player or market is truncated to fit.
    const weighted=packet.players.map(p=>({id:p.id,weight:JSON.stringify(jointReviewRequest(playerSubset(packet,[p.id]),model,PROPS_AI_MAX_OUTPUT_PER_REQUEST)).length})).sort((a,b)=>b.weight-a.weight);
    for (let numberOfBins=Math.max(2,Math.ceil(packet.players.length/actorLimit));numberOfBins<=Math.min(PROPS_AI_MAX_PARTS,packet.players.length);numberOfBins++) {
      const bins:string[][]=Array.from({length:numberOfBins},()=>[]),loads=Array(numberOfBins).fill(0) as number[];
      for(const p of weighted){const available=loads.map((load,i)=>({load,i})).filter(({i})=>bins[i].length<actorLimit);const i=available.sort((a,b)=>a.load-b.load)[0].i;bins[i].push(p.id);loads[i]+=p.weight;}
      if(bins.some(b=>!b.length))continue;
      const seen=new Set<string>();
      for(let iteration=0;iteration<6;iteration++){
        const signature=JSON.stringify(bins);if(seen.has(signature))break;seen.add(signature);
        const packets=bins.map(ids=>playerSubset(packet,ids));
        if(!packets.every(structurallySafe))break;
        // Announce the whole candidate stage before any of its counts queue.
        // The runtime can reserve its complete generation window, including
        // aborting sibling counts when a larger partition stage is discovered.
        args.onCountStage?.(packets.length);
        const tokens=await Promise.all(packets.map(p=>count(p,model)));
        if(tokens.every(n=>n<=PROPS_AI_MAX_INPUT_PER_REQUEST)){parts=packets.map((p,i)=>({packet:p,inputTokens:tokens[i]}));break;}
        // Rebalancing needs a recipient with measured input headroom. Moving
        // a whole player between already-full bins spends another remote count
        // round without a usable destination; advance to more whole-player bins.
        // Estimates still choose bins, and every accepted wire is counted exactly.
        const from=tokens.indexOf(Math.max(...tokens)),available=tokens.map((load,i)=>({load,i})).filter(({load,i})=>i!==from&&bins[i].length<actorLimit&&load<PROPS_AI_MAX_INPUT_PER_REQUEST).sort((a,b)=>a.load-b.load);
        if(!available.length)break;const to=available[0].i;
        const moved=weighted.filter(p=>bins[from].includes(p.id)).sort((a,b)=>Math.abs((loads[from]-a.weight)-(loads[to]+a.weight))-Math.abs((loads[from]-b.weight)-(loads[to]+b.weight)))[0];
        if(!moved||bins[from].length<=1)break;
        bins[from]=bins[from].filter(id=>id!==moved.id);bins[to].push(moved.id);loads[from]-=moved.weight;loads[to]+=moved.weight;
      }
      if(parts.length)break;
    }
    invariant(parts.length>0,"complete_player_evidence_exceeds_bounded_partition_capacity");
  }
  invariant(digest(parts.flatMap(p => p.packet.players.map(p => p.id)).sort()) === digest(packet.players.map(p => p.id).sort()), "partition_player_coverage_mismatch");
  for(const part of parts){
    const packetHash=exactPacketHash(part.packet),request=completedWires.get(model+"|"+packetHash);
    invariant(request,"prepared_primary_count_wire_unavailable");
    countedPrimaryRequests.set(part,{packet:part.packet,packetHash,canonicalHash:digest(part.packet),model,request});
  }
  return parts;
}
