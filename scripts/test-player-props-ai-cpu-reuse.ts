import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cpuReuseCases,cpuReusePacket} from './lib/player-props-cpu-reuse-fixtures';
import {validatePacket} from '../lib/playerPropsAi/evidence';
import {jointReviewRequest} from '../lib/playerPropsAi/request';

globalThis.fetch=async()=>{throw Error('CPU equivalence proof forbids network');};
// Frozen from production42f24af29 before the refactor. Whole model input and
// schema bytes remain authoritative, including original order and duplicates.
const expected={base:'024d7dd67f58b92d977709ab2250cf7a50827d80f9a94461591ef7e152f58466',empty:'8d9f26442498d0d2dec2701539d1d0aa229e494823b5dd3d59a11d4caa9417b1',later:'55b142bd68638902671c2ff9c0772c15d213903123e1348aae4174d7748a94a4',conflict:'18b5761047c8d501759270298ecfd6a6d77118800c887e31972dce85b611e448',reverse:'f21d658153d0f741e059a1426da2c190f6f58ec13b28486081762f3ef705a231'};
const wireHash=(p:ReturnType<typeof cpuReusePacket>)=>createHash('sha256').update(JSON.stringify(jointReviewRequest(p,'gpt-6-luna',7000))).digest('hex');
for(const[key,p]of Object.entries(cpuReuseCases())){
 const bytes=JSON.stringify(p);
 assert.equal(wireHash(p),expected[key as keyof typeof expected],`${key}: exact full request bytes`);
 assert.equal(JSON.stringify(p),bytes,'Compilation must not mutate any source field');
}
const p=cpuReusePacket();
assert.deepEqual(validatePacket(p),{players:6,scopes:12,quotes:48});
const permuted=structuredClone(p);permuted.executionQuotes=permuted.quotes.map(q=>Object.fromEntries(Object.entries(q).reverse()) as typeof q);
assert.deepEqual(validatePacket(permuted),validatePacket(p),'Canonical equality still recognizes differently ordered exact duplicate rows');
const changed=structuredClone(p);changed.executionQuotes![0].american=-190;
assert.throws(()=>validatePacket(changed),/Duplicate\/empty quote identity/,'Same ID with different source bytes remains an error');
const repeated=structuredClone(p);const extra={...repeated.quotes[0],id:'execution-only'};repeated.executionQuotes=[extra,{...extra}];
assert.throws(()=>validatePacket(repeated),/Duplicate\/empty quote identity/,'Execution-only duplicates are not silently deduplicated');
const badSource=structuredClone(p);badSource.quotes[0].receivedAt='2026-12-29T15:01:00Z';badSource.executionQuotes=[];
assert.throws(()=>validatePacket(badSource),/Future\/reversed quote chronology/);
const duplicateOriginal=structuredClone(p);duplicateOriginal.quotes.push({...duplicateOriginal.quotes[0]});duplicateOriginal.executionQuotes=[];
assert.throws(()=>validatePacket(duplicateOriginal),/Duplicate\/empty quote identity/);
const mutable=cpuReusePacket(),originalHash=wireHash(mutable);mutable.cutoff='2026-12-29T15:20:00Z';
assert.equal(wireHash(mutable),expected.later,'A later invocation must reselect at its own cutoff');
mutable.cutoff='2026-12-29T15:00:00Z';assert.equal(wireHash(mutable),originalHash,'No process-global selection cache crosses invocations');
console.log('PASS exact full request parity, explicit empty/current/conflicting/ordered sources, duplicate multiplicity, canonical row equality, future-clock refusal, fresh per-invocation selection and source immutability; synthetic only, zero network/AI.');
