import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import bootstrapArtifact from "../lib/automodel/nba/modelArtifacts/nbaNativeTotalBootstrapR6.json";
import r5Artifact from "../lib/automodel/nba/modelArtifacts/nbaPaceOvertimeTotalR5.json";
import { decodeNbaNativeFrozen } from "../lib/automodel/nba/nbaNativeMarginCodec";
import { NBA_NATIVE_TOTAL_HEAD, NBA_NATIVE_TOTAL_RELEASE, advanceNbaNativeTotalState, nbaNativeTotalWeights,
  decodeNbaNativeTotalState, encodeNbaNativeTotalState, buildNbaNativeTotalReceipt, createNbaNativeTotalLaw,
  __NBA_NATIVE_TOTAL_TEST__, type NbaNativeTotalState, type NbaEncodedNativeTotalState, type NbaNativeTotalParent } from "../lib/automodel/nba/nbaNativeTotal";
import { predictNbaPaceOvertimeTotal, type NbaPaceOvertimeTotalHead } from "../lib/automodel/nba/nbaPaceOvertimeTotal";

type Vector={gameId:number;id:number;at:number;availableAt:number;teachingAllowed:boolean;means:[number,number,number];sigmas:[number,number,number];actualTotal:number;line:number;expected:{mean:number;variance:number;wholeOriginalFallback:boolean;observations:number;probabilities:{line:number;pOver:number}[]}};
// Keep the large independent numerical oracle outside TypeScript inference
// and application bundles; its exact values are parsed without compilation.
const vectors=JSON.parse(readFileSync("scripts/fixtures/nba-native-total-r6.json","utf8"))as{rows:Vector[];fallbacks:unknown[];syntheticExampleIngredients:{parent:NbaNativeTotalParent&{reference:NbaNativeTotalParent["reference"]&{line:number}};independent:{margin_home:number;total:number}}};

const seed=decodeNbaNativeFrozen<{state:NbaEncodedNativeTotalState;headHash:string;parentCheckpoint:{state:Parameters<typeof predictNbaPaceOvertimeTotal>[0]["state"];pendingGradeIds:number[]}}>(bootstrapArtifact);
assert.equal(seed.headHash,NBA_NATIVE_TOTAL_HEAD.hash);assert.equal(seed.parentCheckpoint.pendingGradeIds.length,14);
const decoded=decodeNbaNativeTotalState(seed.state);assert.deepEqual(decodeNbaNativeTotalState(encodeNbaNativeTotalState(decoded)),decoded);
type Row=typeof vectors.rows[number];const teachers=vectors.rows.filter(r=>r.teachingAllowed).sort((a,b)=>a.availableAt-b.availableAt||a.id-b.id);
function replay(poison=new Map<number,number>()){
 let state:NbaNativeTotalState={at:vectors.rows[0].at-86400,observations:0,logWeights:Float64Array.from(NBA_NATIVE_TOTAL_HEAD.priorLogWeights)},cursor=0;
 const predictions=new Map<number,{mean:number;variance:number;p:number[];weights:number[];observations:number}>();
 function consume(r:Row){const before=state.logWeights.slice();const prior=state;state=advanceNbaNativeTotalState({state,means:r.means as[number,number,number],sigmas:r.sigmas as[number,number,number],actualTotal:poison.get(r.gameId)??r.actualTotal,availableAt:new Date(r.availableAt*1000).toISOString()});assert.deepEqual(prior.logWeights,before,"Advance cannot mutate its prior");}
 for(const row of vectors.rows){
  while(cursor<teachers.length&&teachers[cursor].availableAt<=row.at){assert.notEqual(teachers[cursor].gameId,row.gameId);consume(teachers[cursor++]);}
  let weights=nbaNativeTotalWeights(state),law=__NBA_NATIVE_TOTAL_TEST__.numericLaw(row.means as[number,number,number],row.sigmas as[number,number,number],weights);
  if((law.mean>=row.line)!==(law.survival(row.line)>=.5)){weights=[1,0,0];law=__NBA_NATIVE_TOTAL_TEST__.numericLaw(row.means as[number,number,number],row.sigmas as[number,number,number],weights);}
  predictions.set(row.gameId,{mean:law.mean,variance:law.variance,p:row.expected.probabilities.map(p=>law.survival(p.line)),weights,observations:state.observations});
 }
 while(cursor<teachers.length)consume(teachers[cursor++]);return{state,predictions};
}
const control=replay();assert.equal(control.state.observations,259);assert.equal(control.state.at,decoded.at);
assert(Math.max(...control.state.logWeights.map((v,i)=>Math.abs(v-decoded.logWeights[i])))<2e-10,"Real original teacher replay must reproduce frozen posterior");
let maximumProbabilityError=0,minimumDirectionGap=1;
for(const row of vectors.rows){
 const p=control.predictions.get(row.gameId)!;assert.equal(p.observations,row.expected.observations);assert(Math.abs(p.mean-row.expected.mean)<1e-9);assert(Math.abs(p.variance-row.expected.variance)<1e-7);
 for(let i=0;i<p.p.length;i++){maximumProbabilityError=Math.max(maximumProbabilityError,Math.abs(p.p[i]-row.expected.probabilities[i].pOver));minimumDirectionGap=Math.min(minimumDirectionGap,Math.abs(row.expected.probabilities[i].pOver-.5));assert.equal(p.p[i]>=.5,row.expected.probabilities[i].pOver>=.5);}
}
assert(maximumProbabilityError<8e-8);assert(minimumDirectionGap>maximumProbabilityError);assert.equal(vectors.fallbacks.length,8);
for(const teacher of[teachers[0],teachers[Math.floor(teachers.length/2)],teachers.at(-1)!]){
 const changed=replay(new Map([[teacher.gameId,400]]));let protectedCount=0;
 for(const row of vectors.rows)if(row.at<teacher.availableAt){assert.deepEqual(changed.predictions.get(row.gameId),control.predictions.get(row.gameId));protectedCount++;}
 assert(protectedCount>0);assert.notDeepEqual(changed.state.logWeights,control.state.logWeights);
}
const priorCopy=decoded.logWeights.slice();assert.throws(()=>advanceNbaNativeTotalState({state:decoded,means:[220,230,240],sigmas:[18,18,18],actualTotal:240,availableAt:new Date((decoded.at-1)*1000).toISOString()}));assert.deepEqual(decoded.logWeights,priorCopy);
const invalid=encodeNbaNativeTotalState(decoded);invalid.logWeights.data=invalid.logWeights.data.slice(0,-3)+"AAAA";assert.throws(()=>decodeNbaNativeTotalState(invalid));
const head={...decodeNbaNativeFrozen<Omit<NbaPaceOvertimeTotalHead,"hash">>(r5Artifact),hash:r5Artifact.sha256};
// Explicit synthetic authoring fixture; never a captured or stored historical record.
const at=new Date(Date.parse(NBA_NATIVE_TOTAL_HEAD.availableBy)+1000).toISOString(),tip=new Date(Date.parse(at)+86400000).toISOString();
const ingredient=structuredClone(vectors.syntheticExampleIngredients),source={...ingredient.parent.source,gameId:900001,featureCutoff:tip};
const parent={...predictNbaPaceOvertimeTotal({head,state:seed.parentCheckpoint.state,baseTotal:ingredient.parent.baseTotal,referenceMean:ingredient.parent.referenceMean,referenceFairOver:ingredient.parent.reference.fairOver,evaluatedAt:at,source}),baseReaderTotal:ingredient.parent.baseTotal,reference:ingredient.parent.reference}as NbaNativeTotalParent;
const args={state:decoded,parent,independent:{margin:ingredient.independent.margin_home,total:ingredient.independent.total,totalSigma:NBA_NATIVE_TOTAL_HEAD.independentTotalSigma},eventId:900001,tip,line:ingredient.parent.reference.line,evaluatedAt:at};
const receipt=buildNbaNativeTotalReceipt(args),law=createNbaNativeTotalLaw(receipt);assert.equal(receipt.release,NBA_NATIVE_TOTAL_RELEASE);assert(Object.isFrozen(receipt)&&Object.isFrozen(receipt.parent)&&Object.isFrozen(receipt.weights));assert.equal(createNbaNativeTotalLaw(receipt),law);
const originalParentMean=receipt.parent.mean;args.parent.mean+=1;assert.equal(receipt.parent.mean,originalParentMean,"Factory owns a deep immutable copy");
for(const mutate of[(r:typeof receipt)=>{r.eventId++;},(r:typeof receipt)=>{r.headHash="a".repeat(64);},(r:typeof receipt)=>{r.evaluatedAt=new Date(Date.parse(NBA_NATIVE_TOTAL_HEAD.availableBy)-1).toISOString();},(r:typeof receipt)=>{r.weights[0]+=.01;},(r:typeof receipt)=>{r.parent.headHash="a".repeat(64);},(r:typeof receipt)=>{r.parent.source.gameId++;},(r:typeof receipt)=>{r.parent.reference.capturedAt=new Date(Date.parse(at)+1).toISOString();},(r:typeof receipt)=>{r.independent.total+=1;},(r:typeof receipt)=>{r.wholeParentFallback=!r.wholeParentFallback;}]){
 const r=structuredClone(receipt);mutate(r);assert.throws(()=>createNbaNativeTotalLaw(r));
}
const mutable=structuredClone(receipt);createNbaNativeTotalLaw(mutable);mutable.sigmas[1]+=1;assert.throws(()=>createNbaNativeTotalLaw(mutable),"Mutable caller cannot enter validated cache");
const mixed=__NBA_NATIVE_TOTAL_TEST__.numericLaw([200,250,280],[10,15,20],[.2,.3,.5]);assert.equal(mixed.survival(-1e6),1);assert.equal(mixed.survival(1e6),0);assert.throws(()=>mixed.survival(NaN));
console.log(JSON.stringify({sourceVectors:vectors.rows.length,originalTeachers:teachers.length,literalFallbacks:vectors.fallbacks.length,maximumProbabilityError,minimumDirectionGap,ownFuturePoisonChecks:3,posteriorBootstrapExact:true,immutableReceipts:true,parentAndClockGuards:true}));
