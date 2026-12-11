/** Synthetic actual-builder audits, blocked HTTP; no model/provider request. */
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {buildPropsSourceContextAudit,buildPropsSourceContextAuditSlate,retainedPropsSourceContextAudits} from '../lib/playerPropsAi/sourceContextAudit';
import {encodePropsSourceAuditSlate,decodePropsSourceAuditSlate,fitPropsSourceAuditSlateSnapshot,PROPS_SOURCE_AUDIT_SLATE_LIMITS as limits,PROPS_SOURCE_AUDIT_SLATE_TRANSPORT_RELEASE as release} from '../lib/playerPropsAi/sourceContextAuditSlateCodec';
import {nbaAuthorityFixture,nbaAuthorityReview} from './test-player-props-ai-nba-lock-authority';
import {digest} from '../lib/playerPropsAi/evidence';
import {encodeNbaPlayerPropsPrivatePayload,decodeNbaPlayerPropsPrivatePayload,NBA_PLAYER_PROPS_PRIVATE_SNAPSHOT_MAX_JSON_BYTES} from '../lib/services/nba/nbaPlayerPropsPrivateStore';
import {stringifyPropsAiCoverage} from '../lib/playerPropsAi/coverageCodec';
import {readFileSync} from 'node:fs';
globalThis.fetch=async()=>{throw Error('Audit slate transport forbids HTTP');};
const at='2026-11-10T22:24:00Z';
const audits=Array.from({length:13},(_,game)=>{
 const p=nbaAuthorityFixture().packet;p.gameId=`g${game}`;
 const base=structuredClone(p.players[0]),quotes=structuredClone(p.quotes.filter(q=>q.playerId===base.id));
 p.players=Array.from({length:13},(_,i)=>({...structuredClone(base),id:`actor${game}:${i}`,name:`Synthetic ${game} ${i}`,evidence:[...structuredClone(base.evidence).map(e=>({...e,id:`${game}:${i}:${e.id}`})),...Array.from({length:35},(_,e)=>({id:`context:${game}:${i}:${e}`,kind:'matchup' as const,source:'synthetic context',availableAt:p.cutoff,value:{synthetic:game*1000+i*100+e}}))]}));
 p.quotes=p.players.flatMap(actor=>quotes.map(q=>({...q,id:`${actor.id}:${q.id}`,playerId:actor.id})));p.executionQuotes=structuredClone(p.quotes);
 const original={...structuredClone(p),gameId:'funded',sourceGameId:p.gameId},bytes=JSON.stringify(original),template=nbaAuthorityFixture().packet;
 // Synthetic archive binding tests transport, not acceptance of an invented forecast.
 const review={...nbaAuthorityReview(template),sourceGameId:p.gameId,players:[],marketScopes:{},inputHash:digest(original),inputEvidence:{encoding:'gzip-base64' as const,digest:digest(original),bytes:Buffer.byteLength(bytes),data:gzipSync(bytes).toString('base64')}};
 for(const actor of p.players)for(const e of actor.evidence)if(e.kind==='matchup')e.value={synthetic:'changed'};
 const audit=buildPropsSourceContextAudit({packet:p,review,observedAt:at});assert.equal(audit.status,'complete');assert(audit.comparisonComplete);return audit;
});
const slate=buildPropsSourceContextAuditSlate(audits),before=structuredClone(slate),rawBytes=Buffer.byteLength(JSON.stringify(slate));
assert(rawBytes>1_000_000,'Reproduce the real aggregate 1MB overflow class');assert.equal(slate.status,'complete');assert.equal(slate.gameCount,13);
const encoded=encodePropsSourceAuditSlate(slate);assert('transportRelease' in encoded);assert(Buffer.byteLength(JSON.stringify(encoded))<=limits.transportBytes);
assert.deepEqual(decodePropsSourceAuditSlate(encoded),before,'Every original field/actor/market/hash/time survives exactly');assert.deepEqual(slate,before,'No input mutation');
const args={slateDate:'2026-11-10',generatedAt:at,games:audits.map(a=>({gameId:a.gameId,scheduledStart:a.start}))};
assert.deepEqual(retainedPropsSourceContextAudits(encoded,args),{status:'retained',audits});
const small=buildPropsSourceContextAuditSlate(audits.slice(0,1));assert.strictEqual(encodePropsSourceAuditSlate(small),small,'Small legacy raw values stay literal');assert.equal(retainedPropsSourceContextAudits(small,args).status,'retained');
const legacyOverflow={...small,status:'overflow',comparisonComplete:false,audits:[]};assert.equal(retainedPropsSourceContextAudits(legacyOverflow,args).status,'unavailable','Never invent a lost old overflow audit');
let negatives=0;
const rejected=(v:unknown)=>{assert.equal(retainedPropsSourceContextAudits(v,args).status,'unavailable');negatives++;};
for(const patch of [{transportRelease:'unknown'},{encoding:'plain'},{bytes:encoded.bytes+1},{bytes:limits.rawBytes+1},{bytes:0},{sha256:'0'.repeat(64)},{data:encoded.data+'='},{data:encoded.data.slice(8)},{extra:true}])rejected({...encoded,...patch});
const envelope=(raw:Buffer)=>({transportRelease:release,encoding:'gzip-base64',bytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex'),data:gzipSync(raw).toString('base64')});
const bomb=envelope(Buffer.alloc(limits.rawBytes+1,120));rejected({...bomb,bytes:1});
rejected(envelope(Buffer.from([255,254])));rejected(envelope(Buffer.from('{bad')));
for(const modify of [
 (s:typeof slate)=>{s.audits[0].currentPacketHash='broken';},
 (s:typeof slate)=>{s.audits[0].observedAt='2026-11-11T00:00:00Z';},
 (s:typeof slate)=>{s.audits[1].gameId=s.audits[0].gameId;},
 (s:typeof slate)=>{s.audits[0].actors[0].currentScopes.push('tampered');s.audits[0].actors[0].currentScopes.push('tampered');},
]){const changed=structuredClone(slate);modify(changed);rejected(envelope(Buffer.from(JSON.stringify(changed))));}
const over=encodePropsSourceAuditSlate({...slate,audits:Array(17).fill(audits[0]),status:'overflow',comparisonComplete:false});assert.equal(retainedPropsSourceContextAudits(over,args).status,'unavailable');
const incompressible={...small,audits:[],status:'complete' as const,gameCount:0,padding:randomBytes(900_000).toString('hex')};
const failed=encodePropsSourceAuditSlate(incompressible);assert(!('transportRelease' in failed));assert.equal(failed.status,'overflow');assert.equal(failed.comparisonComplete,false);assert.deepEqual(failed.audits,[],'Compression capacity never publishes a partial proof');
console.log(JSON.stringify({test:'lossless private slate transport',games:13,actors:169,rawBytes,transportBytes:Buffer.byteLength(JSON.stringify(encoded)),negatives,exactRoundTrip:true,networkBlocked:true}));

const snapshot=JSON.parse(readFileSync('lib/services/nba/fixtures/nbaPlayerPropsProductPreview.json','utf8'));
snapshot.diagnostics.syntheticPrivatePadding='';
const fixed=Buffer.byteLength(stringifyPropsAiCoverage(snapshot));snapshot.diagnostics.syntheticPrivatePadding='x'.repeat(NBA_PLAYER_PROPS_PRIVATE_SNAPSHOT_MAX_JSON_BYTES-fixed);
assert.equal(encodeNbaPlayerPropsPrivatePayload(snapshot,'candidate_snapshot').uncompressedBytes,NBA_PLAYER_PROPS_PRIVATE_SNAPSHOT_MAX_JSON_BYTES);
const nearJson={...snapshot,diagnostics:{...snapshot.diagnostics,sourceContextAudits:encoded}};
const fitted=fitPropsSourceAuditSlateSnapshot(nearJson,value=>encodeNbaPlayerPropsPrivatePayload(value,'candidate_snapshot'));
assert.deepEqual(fitted,snapshot,'Even the exact raw canonical boundary preserves the entire baseline when no marker fits');
assert(!snapshot.diagnostics.sourceContextAudits,'No mutation');
assert.deepEqual(decodeNbaPlayerPropsPrivatePayload(encodeNbaPlayerPropsPrivatePayload(fitted,'candidate_snapshot'),'candidate_snapshot'),fitted);
assert.throws(()=>fitPropsSourceAuditSlateSnapshot(nearJson,()=>{throw Error('unrelated synthetic failure');}),/unrelated/);
assert.throws(()=>fitPropsSourceAuditSlateSnapshot(nearJson,()=>{throw Error('NBA props private payload JSON limit exceeded.');}),/JSON limit/,'A genuinely oversized baseline is not repaired or bypassed');
console.log('Exact32MB canonical boundary and unrelated/baseline refusal controls passed; only private audit metadata may become unavailable.');
