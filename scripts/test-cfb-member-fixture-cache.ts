import assert from "node:assert/strict";
import { encodeCfbMemberFixtureCache, decodeCfbMemberFixtureCache, readFreshCfbMemberFixture } from "../lib/services/football/cfbMemberFixtureCache";
import type { CfbMemberFixture } from "../lib/services/football/cfbMemberFixture";

// A weekly reader exceeds the framework's 2 MB expanded-cache limit. Exercise
// the actual cache transport with all locked values and nested evidence intact.
const locked = {id:"cfb-locked",lockedAt:"2026-10-31T22:00:00Z",markets:{moneyline:{pick:"OKST",modelProb:.939,priceAmerican:-105,verdict:"lean",evidence:{provider:"betmgm",at:"2026-10-31T21:14:00Z"}}}};
const fixture = {snapshot:{games:Array.from({length:100},(_,i)=>({...locked,id:`cfb-${i}`,evidence:Array.from({length:250},(_,j)=>({source:"recorded sports-market quote",at:1793481240000+j,price:-105,line:-10,book:"betmgm"}))}))}} as unknown as CfbMemberFixture;
const before=JSON.stringify(fixture);
assert(Buffer.byteLength(before)>2*1024*1024);
const encoded=encodeCfbMemberFixtureCache(fixture);
assert(Buffer.byteLength(JSON.stringify(encoded))<2*1024*1024,"the value actually handed to Next fits the cache");
const decoded=decodeCfbMemberFixtureCache(encoded);
assert.equal(JSON.stringify(decoded),before,"every stored locked projection, probability, price, grade and evidence field retains exact JSON precedence");
assert.equal(JSON.stringify(fixture),before,"cache transport never mutates the writer-owned snapshot");
assert.equal(decodeCfbMemberFixtureCache(encodeCfbMemberFixtureCache(null)),null);
assert.throws(()=>decodeCfbMemberFixtureCache("corrupt"),"invalid cache transport must fall back to the authoritative snapshot, never reconstruct it");
console.log(`CFB fixture cache: ${Buffer.byteLength(before)} expanded bytes -> ${Buffer.byteLength(JSON.stringify(encoded))} cache bytes; exact locked snapshot roundtrip passed.`);

async function proveFreshness() {
  const fresh = structuredClone(fixture);
  // Distinguish two writer publications with later card metadata, while the
  // original locked first card retains every literal field.
  (fresh.snapshot.games[1] as unknown as {updatedAt:string}).updatedAt='2026-12-12T15:30:54Z';
  const now=1_000_000;
  let reads=0;
  const authoritative=async()=>{reads++;return fresh;};
  const run=(readAtMs:number,encodedValue=encoded)=>readFreshCfbMemberFixture({
    readCached:async()=>({readAtMs,encoded:encodedValue}),
    readAuthoritative:authoritative,now:()=>now,
  });
  assert.equal(JSON.stringify(await run(now-59_999)),before);
  assert.equal(reads,0,'fresh compressed entries preserve the database-call saving');
  for(const readAt of [now-60_000,now-3_600_000,now+1,NaN]) {
    const result=await run(readAt);
    assert.deepEqual(result,fresh,'expired or invalid cache clocks deliver the authoritative publication');
    assert.deepEqual(result!.snapshot.games[0],fixture.snapshot.games[0],'legacy locked values retain exact reader precedence');
  }
  assert.equal(reads,4);
  assert.deepEqual(await run(now,'corrupt'),fresh);
  assert.deepEqual(await run(now,encodeCfbMemberFixtureCache(null)),fresh,'a fresh cached miss cannot extend a recovered outage');
  assert.deepEqual(await readFreshCfbMemberFixture({readCached:async()=>{throw Error('cache unavailable');},readAuthoritative:authoritative,now:()=>now}),fresh);
  assert.equal(await readFreshCfbMemberFixture({readCached:async()=>({readAtMs:0,encoded}),readAuthoritative:async()=>null,now:()=>now}),null,'an unavailable authoritative snapshot cannot be replaced with stale predictions');
  assert.equal(JSON.stringify(fixture),before,'reader recovery never writes or changes its source');
  console.log('CFB stale cache, recovered miss, invalid transport, exact locks and zero-read warm path passed.');
}
proveFreshness().catch(error=>{console.error(error);process.exitCode=1;});
