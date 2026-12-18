/** Real request graph with synthetic source packets, no network or paid tests. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import {PRODUCT_RELEASE,type GamePacket,CATALOG} from '../lib/playerPropsAi/evidenceContract';
import {readerEvidence,withRequestReaderEvidence} from '../lib/playerPropsAi/readerCoverage';
import {jointReviewRequest} from '../lib/playerPropsAi/request';
import {PROPS_AI_PRIMARY_MODEL,PROPS_AI_STRONG_MODEL} from '../lib/playerPropsAi/releases';
globalThis.fetch=async()=>{throw Error('Reader reuse controls forbid real network');};
const root=process.cwd(),graph=new Set(['readerCoverage','readerClaims','input','sourceConstraintCards','request'].map(n=>resolve(root,'lib/playerPropsAi',n+'.ts')));
function requestGraph(reuse:boolean){const cache=new Map<string,{exports:Record<string,unknown>}>(),builds={count:0};
 function load(file:string):Record<string,unknown>{const prior=cache.get(file);if(prior)return prior.exports;const instance={exports:{}};cache.set(file,instance);let source=readFileSync(file,'utf8');if(file.endsWith('/readerCoverage.ts'))source=source.replace('function buildReaderEvidence(packet:GamePacket){','function buildReaderEvidence(packet:GamePacket){__builds.count++;');if(!reuse&&file.endsWith('/request.ts'))source=source.replace('return withRequestReaderEvidence(packet,owned=>jointReviewRequestOwned(owned,model,maxOutput,previousFailure,correctionText));','return jointReviewRequestOwned(packet,model,maxOutput,previousFailure,correctionText);');const req=createRequire(file);vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{module:instance,exports:instance.exports,require:(name:string)=>{const path=req.resolve(name);return graph.has(path)?load(path):req(name);},__builds:builds,structuredClone,Buffer,console,process,Date,Map,Set,Object,Symbol,globalThis});return instance.exports;}
 return{request:load(resolve(root,'lib/playerPropsAi/request.ts')).jointReviewRequest as typeof jointReviewRequest,builds};
}
function packet(sport:GamePacket['sport']):GamePacket{return{release:PRODUCT_RELEASE,sport,gameId:'synthetic-'+sport,start:'2026-11-09T23:00:00Z',lock:'2026-11-09T22:00:00Z',cutoff:'2026-11-09T18:00:00Z',stage:'early',quotes:[],sourceLimitations:[],players:Array.from({length:4},(_,i)=>({id:sport+'-p'+i,name:'Synthetic '+i,team:'A',opponent:'B',markets:[...CATALOG[sport].required],missing:[],evidence:[{id:sport+'-source'+i,kind:'recent_games' as const,source:'synthetic original played game',availableAt:'2026-11-09T17:00:00Z',value:{game:{startTime:'2026-11-08T18:00:00Z',awayTeam:'A',homeTeam:'B'},box:{minutes:30,points:24,rebounds:8,assists:6,threes:3,passing_yards:250,rushing_yards:50,receptions:5,plate_appearances:4,hits:2,total_bases:3,strikeouts:6,innings_pitched:6}}}]}))};}
const current=requestGraph(true),control=requestGraph(false);let requests=0,oldBuilds=0,newBuilds=0;
for(const sport of ['nba','nfl','mlb'] as const)for(const model of [PROPS_AI_PRIMARY_MODEL,PROPS_AI_STRONG_MODEL])for(const correction of [false,true]){
 const p=packet(sport),before=JSON.stringify(p),a=current.builds.count,b=control.builds.count;
 const args=[p,model,7000,...(correction?['synthetic unsupported tail']:[])] as Parameters<typeof jointReviewRequest>;
 assert.equal(JSON.stringify(current.request(...args)),JSON.stringify(control.request(...args)),'Every original source/schema/request byte survives');assert.equal(JSON.stringify(p),before);
 const added=current.builds.count-a,old=control.builds.count-b;assert.equal(added,1,'One request builds its whole reader evidence once');assert(old>=2,'Control actually repeats reader evidence');newBuilds+=added;oldBuilds+=old;requests++;
}
const p=packet('nba'),before=JSON.stringify(p),expected=readerEvidence(p);
withRequestReaderEvidence(p,owned=>{assert.notEqual(owned,p);assert(Object.isFrozen(owned)&&Object.isFrozen(owned.players[0].evidence[0].value));assert.throws(()=>{owned.players[0].name='mutated';},TypeError);const a=readerEvidence(owned);a[p.players[0].id].recent_form.facts.splice(0);assert.deepEqual(readerEvidence(owned),expected,'Derived consumer mutation cannot poison sibling catalogs');assert.equal(JSON.stringify(owned),before,'Private memo is absent from serialized input');withRequestReaderEvidence(packet('nfl'),other=>{assert.notDeepEqual(readerEvidence(other),expected);});assert.deepEqual(readerEvidence(owned),expected);});
assert.equal(JSON.stringify(p),before);const first=JSON.stringify(jointReviewRequest(p,PROPS_AI_PRIMARY_MODEL,7000));p.players[0].name+=' changed';assert.notEqual(JSON.stringify(jointReviewRequest(p,PROPS_AI_PRIMARY_MODEL,7000)),first,'Next request rereads its actual changed source');assert(!Object.isFrozen(p));assert.deepEqual(readerEvidence(p),withRequestReaderEvidence(p,readerEvidence));
console.log(JSON.stringify({requests,oldWholeReaderBuilds:oldBuilds,newWholeReaderBuilds:newBuilds,allRequestBytesExact:true,sourceIsolation:true,consumerIsolation:true,nestedAndChangedSourcesIndependent:true,networkCalls:0,paidTests:0}));
