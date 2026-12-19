/** Original four-part late dispatch versus preclaim compilation, wholly offline. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import {prepareReviewParts,countedPropsPrimaryRequest} from '../lib/playerPropsAi/partitions';
import {jointReviewRequest} from '../lib/playerPropsAi/request';
import {serializeAiRequest} from '../lib/playerPropsAi/openai';
import {PROPS_AI_PRIMARY_MODEL,PROPS_AI_STRONG_MODEL} from '../lib/playerPropsAi/releases';
import {digest} from '../lib/playerPropsAi/evidence';
import {runPropsReview} from '../lib/playerPropsAi/reviewer';
import type {PropsAiJob,PropsAiReviewStore} from '../lib/playerPropsAi/budget';
import type {GamePacket} from '../lib/playerPropsAi/evidenceContract';

globalThis.fetch=async()=>{throw Error('Preclaim dispatch controls forbid all real HTTP');};
const root=process.cwd(),fixtureFile=root+'/scripts/test-player-props-ai-two-phase-review-window.ts',reviewerFile=root+'/lib/playerPropsAi/reviewer.ts';
const cost={advance:(ms:number)=>{void ms;},perBuild:3500,builds:[] as number[]};
function load(source:string,file:string,overrides:Record<string,unknown>={}){
 const req=createRequire(file),testModule={exports:{}};
 const scoped=(name:string)=>Object.hasOwn(overrides,name)?overrides[name]:req(name);
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{module:testModule,exports:testModule.exports,require:scoped,console,Buffer,process,globalThis,Date,AbortSignal,AbortController,Response,structuredClone,setTimeout,clearTimeout,setImmediate,performance,__requestCost:cost},{filename:file});return testModule.exports as Record<string,unknown>;
}
const source=readFileSync(reviewerFile,'utf8');
const primaryBlock=`  // Reuse each exact counted primary wire, or compile legacy prepared parts
  // before claiming money. The original
  // R67 primary request differs between permitted models only by its model field;
  // source, instructions, schema and output allowance remain byte-identical.
  const primaryRequests=parts.map(part=>countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL)??jointReviewRequest(part.packet,PROPS_AI_PRIMARY_MODEL,PROPS_AI_MAX_OUTPUT_PER_REQUEST));\n`;
assert(source.includes(primaryBlock));
const phaseStart=source.indexOf('      // Correction feedback is available only'),phaseEnd=source.indexOf('      // Whole-player parts retain',phaseStart);assert(phaseStart>0&&phaseEnd>phaseStart);
const phaseBlock=source.slice(phaseStart,phaseEnd);
const templateBlock=`const template=phaseRequests.get(index)!;
          const {reasoning,...plainTemplate}=template;
          const request={...plainTemplate,model:attempt.model,...(reasoning&&attempt.model===PROPS_AI_PRIMARY_MODEL?{reasoning}:{})},requestBody=serializeAiRequest(request,{serviceTier:attempt.requested_tier});`;
assert(source.includes(templateBlock));
const original=source.replace(primaryBlock,'').replace(phaseBlock,'').replaceAll('propsAiTwoPhaseCompletionWindowMs(parts.length)+10000','propsAiTwoPhaseCompletionWindowMs(parts.length)').replace(templateBlock,'const request=jointReviewRequest(part.packet,attempt.model,PROPS_AI_MAX_OUTPUT_PER_REQUEST,phase===2?feedback.get(index):undefined,phase===2?feedbackTexts.get(index):undefined),requestBody=serializeAiRequest(request,{serviceTier:attempt.requested_tier});');
type SimulationResult={results:{status:string}[];claims:number[];bodies:unknown[];attempts:{usage?:{kind?:string}}[];finishes:number[];fallbacks:number[];events:{kind:string;at:number}[]};
function fixture(runtimeSource:string){
 const req=createRequire(reviewerFile),actual=req('./request');
 const runtime=load(runtimeSource,reviewerFile,{'./request':{...actual,jointReviewRequest:(...args:Parameters<typeof jointReviewRequest>)=>{cost.advance(cost.perBuild);cost.builds.push(Date.now());return actual.jointReviewRequest(...args);}}});
 const text=readFileSync(fixtureFile,'utf8'),ast=ts.createSourceFile(fixtureFile,text,ts.ScriptTarget.Latest,true),chunks:string[]=[];
 for(const node of ast.statements){if(ts.isImportDeclaration(node)||ts.isFunctionDeclaration(node)&&node.name&&['packet','draft','simulation'].includes(node.name.text))chunks.push(node.getText(ast));if(ts.isVariableStatement(node))for(const d of node.declarationList.declarations)if(['epoch','iso','v','originalNow','originalTimeout'].includes(d.name.getText(ast)))chunks.push('const '+d.getText(ast)+';');}
 let selected=chunks.join('\n');const mark='let now=0,done=false,active=0,peak=0,strongCounts=0;';assert(selected.includes(mark));selected=selected.replace(mark,mark+'__requestCost.advance=(ms:number)=>{now+=ms;};').replace('now=next;','now=Math.max(now,next);').replace('now=200000;results.push','now=200000;modes[0]={...modes[0],deadlineMs:480000};results.push');
 return load(selected+'\nmodule.exports={simulation,packet};',fixtureFile,{'../lib/playerPropsAi/reviewer':runtime}) as {simulation:(modes:Record<string,unknown>[],opts?:Record<string,unknown>)=>Promise<SimulationResult>;packet:(game:number,parts:number,actors:number,cutoff:number,lock:number)=>GamePacket}; // Synthetic fixture returns a heterogeneous diagnostic record.
}
async function main(){
 const old=fixture(original),current=fixture(source);
 cost.builds=[];const failed=await old.simulation([{parts:4,deadlineMs:248000,primaryMs:1000}]);assert.equal(failed.claims[0],1);assert.equal(failed.results[0].status,'failed');assert.equal(failed.bodies.length,2,'The original tight four-part wave spends two siblings before the other two refuse HTTP');assert.equal(failed.attempts.filter((a)=>a.usage?.kind==='known_unbilled_before_http').length,2);
 cost.builds=[];const deferred=await current.simulation([{parts:4,deadlineMs:248000,primaryMs:1000}],{pendingRescue:true});assert.equal(deferred.results[0].status,'skipped');assert.equal(deferred.results[1].status,'completed');assert.equal(deferred.claims[0],1);assert.equal(deferred.bodies.length,4);assert.equal(deferred.finishes[0],1);assert((deferred.events.find((e)=>e.kind==='claim-0')?.at??-1)>=200000,'Same untouched logical slot can use its next ordinary opportunity');
 const correction=await current.simulation([{parts:4,deadlineMs:480000,invalidPrimary:true,primaryMs:1000,correctionMs:1000}]);assert.equal(correction.results[0].status,'completed');assert.equal(correction.fallbacks[0],1);assert.equal(correction.bodies.length,8);assert.equal(correction.attempts.length,8,'Exactly existing two phases, no paid replay');
 cost.perBuild=0;const input=current.packet(0,12,1,0,1000000),before=digest(input);let counts=0;const parts=await prepareReviewParts(input,{key:'synthetic',count:async()=>{counts++;return 1000;}});assert(counts>0);assert.equal(digest(input),before);
 for(const part of parts){const request=countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL);assert(request&&Object.isFrozen(request)&&Object.isFrozen(request.text.format.schema));for(const model of[PROPS_AI_PRIMARY_MODEL,PROPS_AI_STRONG_MODEL])for(const tier of['default','flex'] as const)assert.equal(serializeAiRequest({...request,model},{serviceTier:tier}),serializeAiRequest(jointReviewRequest(part.packet,model,7000),{serviceTier:tier}),'Actual models and tiers preserve exact cold request bytes');assert.equal(countedPropsPrimaryRequest({...part},PROPS_AI_PRIMARY_MODEL),null,'A copied/unregistered part cannot borrow authority');assert.equal(countedPropsPrimaryRequest(part,PROPS_AI_STRONG_MODEL),null,'A different counted model cannot borrow a count');part.packet.players[0].name+=' changed';assert.throws(()=>countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL),/prepared_primary_source_changed/);}
 const reorder=(value:unknown):unknown=>Array.isArray(value)?value.map(reorder):value!==null&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([key,v])=>[key,reorder(v)])):value;
 const inplace=(value:unknown):void=>{if(Array.isArray(value)){value.forEach(inplace);return;}if(value===null||typeof value!=='object')return;const object=value as Record<string,unknown>,entries=Object.entries(object);for(const[key]of entries)delete object[key];for(const[key,v]of entries.reverse()){object[key]=v;inplace(v);}};
 for(const mode of['same-byte-replacement','reordered-replacement','inplace-reordered'] as const){
  const fresh=await prepareReviewParts(input,{key:'synthetic',count:async()=>1000}),part=fresh[0],originalPacket=part.packet,hash=digest(originalPacket),wire=serializeAiRequest(jointReviewRequest(originalPacket,PROPS_AI_PRIMARY_MODEL,7000)),raw=JSON.stringify(originalPacket);
  if(mode==='same-byte-replacement')part.packet=structuredClone(originalPacket);
  else if(mode==='reordered-replacement')part.packet=reorder(originalPacket) as GamePacket;
  else inplace(part.packet);
  assert.equal(digest(part.packet),hash,'Canonical equality deliberately cannot authorize exact wire reuse');
  if(mode==='same-byte-replacement')assert.equal(JSON.stringify(part.packet),raw);else{assert.notEqual(JSON.stringify(part.packet),raw);assert.notEqual(serializeAiRequest(jointReviewRequest(part.packet,PROPS_AI_PRIMARY_MODEL,7000)),wire);}
  if(mode==='inplace-reordered')assert.equal(part.packet,originalPacket,'Stronger negative retains exact object identity');
  assert.throws(()=>countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL),/prepared_primary_source_changed/,'Every byte or owned identity change fails closed before claim');
  let paidClaims=0;
  const unavailable=async()=>{throw Error('No paid operation is permitted for changed prepared source');};
  const store:PropsAiReviewStore={claim:async()=>{paidClaims++;throw Error('Changed source reached paid claim');},send:unavailable,receipt:unavailable,fallback:unavailable,finish:unavailable};
  const job={job_key:'synthetic-mutation-final',sport:'nba',game_id:input.gameId,game_day:'2030-11-17',stage:'final',scheduled_start:input.start,lock_at:input.lock,state:'pending'} as PropsAiJob;
  await assert.rejects(runPropsReview({packet:input,job,store,key:'synthetic',writerRunId:'synthetic-existing-lease',preferStronger:false,clock:()=>input.cutoff,deadline:Date.now()+480000,prepare:async()=>fresh,fetchImpl:async()=>{throw Error('Mutation control forbids HTTP');}}),/prepared_primary_source_changed/);
  assert.equal(paidClaims,0,'Representation-only mutations stay pending before any paid RPC');assert.equal(job.state,'pending');

 }
 for(const mode of['nan','positive-infinity','negative-infinity','undefined-field','function-field','symbol-field','undefined-array','sparse-array'] as const){
  const baseline=structuredClone(input),value=baseline.players[0].evidence[0].value as Record<string,unknown>;value.probe=null;value.arrayProbe=[null];
  const fresh=await prepareReviewParts(baseline,{key:'synthetic',count:async()=>1000}),part=fresh[0],valueBefore=JSON.stringify(part.packet),object=part.packet.players[0].evidence[0].value as Record<string,unknown>;
  if(mode==='nan')object.probe=NaN;else if(mode==='positive-infinity')object.probe=Infinity;else if(mode==='negative-infinity')object.probe=-Infinity;
  else if(mode==='undefined-field')object.extra=undefined;else if(mode==='function-field')object.extra=()=>0;else if(mode==='symbol-field')object.extra=Symbol('invalid-source');
  else if(mode==='undefined-array')(object.arrayProbe as unknown[])[0]=undefined;else delete(object.arrayProbe as unknown[])[0];
  assert.equal(JSON.stringify(part.packet),valueBefore,'Representation hash alone aliases invalid values');
  assert.throws(()=>countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL),/Non-JSON value|prepared_primary_source_changed/,'Original source validity and canonical ownership remain mandatory');
  let paidClaims=0;const unavailable=async()=>{throw Error('Invalid source must not reach a paid operation');};
  const store:PropsAiReviewStore={claim:async()=>{paidClaims++;throw Error('Invalid source reached claim');},send:unavailable,receipt:unavailable,fallback:unavailable,finish:unavailable};
  const job={job_key:'synthetic-invalid-final',sport:'nba',game_id:baseline.gameId,game_day:'2030-11-17',stage:'final',scheduled_start:baseline.start,lock_at:baseline.lock,state:'pending'} as PropsAiJob;
  await assert.rejects(runPropsReview({packet:baseline,job,store,key:'synthetic',writerRunId:'synthetic-existing-lease',preferStronger:false,clock:()=>baseline.cutoff,deadline:Date.now()+480000,prepare:async()=>fresh,fetchImpl:async()=>{throw Error('Invalid-source control forbids HTTP');}}),/Non-JSON value|prepared_primary_source_changed/);
  assert.equal(paidClaims,0);assert.equal(job.state,'pending');
 }
 console.log('Preclaim dispatch passed: original four-part2paid+2knownzero closed failure versus0first-wave claims and full same-slot ordinary rescue; both original phases/counted models/tiers/players/markets exact; private frozen successful-count wire authority, clone/model/mutation refusal; no real HTTP/provider/model/count/paid calls.');
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
