import assert from 'node:assert/strict';
import {finalizeAcceptedPropsReview} from '../lib/playerPropsAi/finalization';
import {runPropsReview,type AcceptedGameReview} from '../lib/playerPropsAi/reviewer';
import type {PropsAiJob,PropsAiReviewStore} from '../lib/playerPropsAi/budget';
import {propsAiGenerationPool} from '../lib/playerPropsAi/completionWindow';
import {propsAiGameAdmission} from '../lib/playerPropsAi/gameAdmission';
import {PRODUCT_RELEASE,type GamePacket} from '../lib/playerPropsAi/evidenceContract';
import {PROPS_AI_RELEASE} from '../lib/playerPropsAi/releases';
import {PROPS_AI_WIRE_RELEASE} from '../lib/playerPropsAi/scenarioCoordinates';
import {verifiedReaderFixture} from './lib/player-props-ai-reader-fixture';
import {readerEvidence,READER_AREAS} from '../lib/playerPropsAi/readerCoverage';
import {evidenceAliases} from '../lib/playerPropsAi/input';
import {encodeCanonicalScenarioLaw} from '../lib/playerPropsAi/generativeCoordinates';
import {playerSubset} from '../lib/playerPropsAi/partitions';
import {digest} from '../lib/playerPropsAi/evidence';

globalThis.fetch=async()=>{throw Error('Finalization controls forbid real HTTP');};
const epoch=Date.parse('2030-11-17T17:36:00Z'),iso=(ms:number)=>new Date(epoch+ms).toISOString();
async function idempotency(){
 const originalNow=Date.now;let now=0;Date.now=()=>epoch+now;
 const review=Object.freeze({release:PROPS_AI_RELEASE,opaque:'already admitted immutable original'}) as unknown as AcceptedGameReview;
 try{
  for(const mode of ['before-commit','after-commit','two-errors','sql-reject','deadline','lock'] as const){
   now=0;let calls=0,writes=0;let stored:PropsAiJob|null=null;
   const objects:unknown[]=[];
   const store={finish:async(key:string,token:string,result:unknown,error:string|null)=>{
    calls++;assert.equal(key,'same-logical-job');assert.equal(token,'same-original-token');assert.equal(error,null);assert.equal(result,review);objects.push(result);
    if(stored)return stored;
    if(calls===1){
     if(mode==='after-commit'){writes++;stored={state:'completed',result:{...review,issuedAt:iso(1),inputHash:'original'}} as PropsAiJob;}
     if(mode==='sql-reject')throw Error('Props AI player_props_ai_finish: P0001');
     if(mode==='deadline')now=1000;if(mode==='lock')now=2000;
     throw Error('Props AI player_props_ai_finish: ');
    }
    if(mode==='two-errors')throw Error('Props AI player_props_ai_finish: ');
    writes++;return stored={state:'completed',result:{...review,issuedAt:iso(2),inputHash:'original'}} as PropsAiJob;
   }};
   const work=()=>finalizeAcceptedPropsReview({store,key:'same-logical-job',token:'same-original-token',review,clock:()=>iso(now),deadline:epoch+1000,lock:iso(2000)});
   if(['sql-reject','deadline','lock','two-errors'].includes(mode))await assert.rejects(work());
   else{const result=await work();assert.equal(result.state,'completed');assert.equal(writes,1);if(mode==='after-commit')assert.equal((result.result as AcceptedGameReview).issuedAt,iso(1),'Original stored issuedAt wins');}
   assert.equal(calls,['sql-reject','deadline','lock'].includes(mode)?1:2);assert(objects.every(x=>x===review));
  }
 }finally{Date.now=originalNow;}
}

function packet(game:number):GamePacket{
 return{release:PRODUCT_RELEASE,sport:'nfl',gameId:`synthetic-${game}`,start:iso(84*60000),lock:iso(24*60000),cutoff:iso(0),stage:'final',quotes:[],sourceLimitations:[],
  players:Array.from({length:8},(_,i)=>({id:`g${game}-p${i}`,name:`Synthetic Player ${i}`,team:'BUF',opponent:'MIN',markets:['receptions'],missing:[],evidence:[
   ...[4,6,8].map((receptions,j)=>({id:`g${game}-p${i}-log${j}`,kind:'recent_games' as const,source:'synthetic prior played game',availableAt:iso(0),value:{game:{startTime:`2030-11-${String(7+j).padStart(2,'0')}T18:00:00Z`,homeTeam:'BUF',awayTeam:'MIN'},box:{receptions,receiving_yards:receptions*10}}})),
   {id:`g${game}-p${i}-availability`,kind:'availability' as const,source:'synthetic current context',availableAt:iso(0),value:{status:'unknown'}}]}))};
}
function draft(p:GamePacket){const facts=readerEvidence(p),aliases=evidenceAliases(p);
 return{wireRelease:PROPS_AI_WIRE_RELEASE,players:Object.fromEntries(p.players.map(player=>[player.id,verifiedReaderFixture(p,player.id,{
  assessment:'The supplied evidence supports a conditional forecast.',priorRead:{},coverage:Object.fromEntries(READER_AREAS.map(area=>[area,{status:facts[player.id][area].status,factIds:facts[player.id][area].facts.slice(0,1).map(f=>f.id),effect:'uncertain',observation:'The supplied context requires appropriate caution.'}])),
  evidenceIds:[[...aliases].find(([,id])=>id===player.evidence[0].id)![0]],gaps:[],confidence:[2],exceptions:[null],
  law:encodeCanonicalScenarioLaw('nfl',player,{weights:Array(16).fill(1),outcomes:{receptions:[4,8,...Array(14).fill(6)]}})})]))};
}
async function settledCapacity(){
 const gate=propsAiGameAdmission(16),slots=propsAiGenerationPool(16),release:(()=>void)[]=[];
 let generations=0,receipts=0,finishes=0,active=0,peak=0,claims=0;
 const work=[0,1,2].map(game=>{
  const p=packet(game),parts=p.players.map(player=>({packet:playerSubset(p,[player.id]),inputTokens:1000}));
  const job={job_key:`same-slot-${game}`,game_id:p.gameId,game_day:'2030-11-17',sport:'nfl',stage:'final',scheduled_start:p.start,lock_at:p.lock,state:'pending',parts:8,phase:1} as PropsAiJob;
  const store:PropsAiReviewStore={claim:async()=>{claims++;return{claimed:true,token:`original-${game}`,job};},
   send:async(_key,_token,phase,part)=>{assert.equal(phase,1);return{id:`${game}-${part}`,model:'gpt-6-luna',requested_tier:'default',reserved_micro:100000};},
   receipt:async(_id,_token,actual)=>{assert(actual!==null);receipts++;},fallback:async()=>{throw Error('No correction/extra review expected');},
   finish:async(_key,_token,result,error)=>{assert(result,`Synthetic source fixture must pass original admission: ${error}`);assert.equal(error,null);finishes++;await new Promise<void>(resolve=>release.push(resolve));return{...job,state:'completed',result:{...result as AcceptedGameReview,issuedAt:p.cutoff,inputHash:digest(p)},error_code:null};}};
  return runPropsReview({packet:p,job,store,key:'synthetic',writerRunId:'same-shared-sport-lease',preferStronger:false,
   clock:()=>p.cutoff,deadline:Date.now()+480000,gameAdmission:gate,generationSlot:slots,prepare:async()=>parts,
   fetchImpl:async(url,options)=>{assert.equal(String(url),'https://api.openai.com/v1/responses');generations++;active++;peak=Math.max(peak,active);assert(active<=16);
    await new Promise<void>(resolve=>setImmediate(resolve));active--;
    const request=JSON.parse(String(options!.body)),actor=Object.keys(request.text.format.schema.properties.players.properties)[0],part=parts.find(part=>part.packet.players[0].id===actor)!;
    return Response.json({id:`synthetic-${game}-${actor}`,model:request.model,status:'completed',service_tier:'default',usage:{input_tokens:1000,output_tokens:200},output:[{content:[{type:'output_text',text:JSON.stringify(draft(part.packet))}]}]});}});
 });
 for(let i=0;i<1000&&finishes<3;i++)await new Promise<void>(resolve=>setImmediate(resolve));
 assert.equal(finishes,3,'A fully settled generation cannot block a later complete game while SQL ACK is pending');
 assert.equal(generations,24);assert.equal(receipts,24);assert.equal(claims,3);assert(peak<=16);
 release.forEach(resolve=>resolve());const results=await Promise.all(work);assert(results.every(r=>r.status==='completed'&&r.review));
}
async function archiveBounds(){
 const noise=Buffer.alloc(3_000_000);let seed=1931;for(let i=0;i<noise.length;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;noise[i]=seed&255;}
 for(const extra of ['x'.repeat(16_000_001),noise.toString('base64')]){
  const p=packet(9);p.sourceIdentityEvidence=extra;
  const job={job_key:'synthetic-unclaimed-bound',game_id:p.gameId,game_day:'2030-11-17',sport:'nfl',stage:'final',scheduled_start:p.start,lock_at:p.lock,state:'pending'} as PropsAiJob;
  let claims=0;const forbidden=async()=>{throw Error('Oversize immutable original cannot reach a paid/send/finish operation');};
  const store:PropsAiReviewStore={claim:async()=>{claims++;throw Error('Oversize original reached claim');},send:forbidden,receipt:forbidden,fallback:forbidden,finish:forbidden};
  const result=await runPropsReview({packet:p,job,store,key:'synthetic',writerRunId:'same-shared-lease',preferStronger:false,clock:()=>p.cutoff,deadline:Date.now()+480000,
   prepare:async()=>[{packet:p,inputTokens:1000}],fetchImpl:forbidden});
  assert.equal(result.status,'skipped');assert.equal('reason' in result?result.reason:null,'immutable_input_evidence_bound_exceeded');assert.equal(claims,0);assert.equal(job.state,'pending');
 }
}
async function main(){await idempotency();await settledCapacity();await archiveBounds();console.log('PASS settled finalization: original-token idempotency before/after commit, one bounded retry, SQL/deadline/lock refusal, three full games settle under pool16 while SQL ACKs wait, raw/gzip immutable bounds defer before claim, original first result and zero extra model phases. All I/O mocked.');}
void main();
