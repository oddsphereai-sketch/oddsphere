import assert from 'node:assert/strict';
import Module from 'node:module';
import{createHash}from'node:crypto';import{gunzipSync}from'node:zlib';import{readFileSync}from'node:fs';
import{NFL_STARTER_RECONCILIATION_RELEASES as versions}from'../lib/services/football/nflStarterReconciliationReleases';
const loader=Module as unknown as {_load:(id:string,...args:unknown[])=>unknown},load=loader._load;
loader._load=function(id,...args){return id==='server-only'?{}:load.call(this,id,...args)};
// The marker has no standalone Node package; Next supplies it at build time.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const {readNflStarterReconciliationReview:read}=require('../lib/services/football/nflStarterReconciliationReview')as typeof import('../lib/services/football/nflStarterReconciliationReview');
loader._load=load;
process.env.READER_REVIEW_ENABLED='true';process.env.VERCEL_ENV='production';assert.equal(read(),null,'production cannot open candidate reader even with review flag');
process.env.VERCEL_ENV='preview';process.env.READER_REVIEW_ENABLED='false';process.env.VERCEL_GIT_COMMIT_REF='unrelated';assert.equal(read(),null);
process.env.VERCEL_GIT_COMMIT_REF='codex/reader-staging-20261222';const f=read()!;
assert.equal(f.snapshot.games.length,16);assert.equal(f.heldMemberFixtureRelease,versions.fixture);
assert(f.snapshot.games.every(g=>g.lockState==='open'&&!g.lockedAt));
const game=f.snapshot.games.find(g=>g.external_id===1392440)!;
for(const key of ['moneyline','total','first_inning']as const){
 const m=game.markets[key];assert.equal(m.keyStats.find(s=>s.label==='Current context · Expected quarterback')?.homeValue,'Tanner McKee · Projected');
 assert(!JSON.stringify(m).includes('Announced starter'));assert(Number.isFinite(m.modelProb));
}
assert.deepEqual(game.projected,{away:24.1,home:14.1});
const capture=JSON.parse(readFileSync('lib/services/football/fixtures/nfl-starter-reconciliation-review.json','utf8'));
assert.equal(createHash('sha256').update(gunzipSync(Buffer.from(capture.payload,'base64'))).digest('hex'),capture.sha256);
assert.equal(capture.shadowOnly,true);assert.equal(capture.databaseWrites,0);assert.equal(capture.writerRelease,versions.writer);assert.equal(capture.modelRelease,versions.model);
const original=JSON.stringify(f);game.projected.away=999;assert.equal(read()!.snapshot.games.find(g=>g.external_id===1392440)!.projected.away,24.1,'review decodes isolated original output each time');
assert.equal(JSON.stringify(read()),original);
console.log('PASS staging reconciliation: production denial, branch gate, source SHA/release/clock parity, all16 open games, all3 exact McKee Projected categories, canonical forecast and isolated non-writing source.');
