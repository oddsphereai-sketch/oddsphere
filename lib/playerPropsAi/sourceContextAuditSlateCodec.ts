/** Server-only private audit transport. It does not select or change forecasts. */
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import type {buildPropsSourceContextAuditSlate} from './sourceContextAudit';

export const PROPS_SOURCE_AUDIT_SLATE_TRANSPORT_RELEASE='player_props_source_audit_slate_2026_12_10_r2_lossless' as const;
export const PROPS_SOURCE_AUDIT_SLATE_LIMITS={rawBytes:16_000_000,transportBytes:1_000_000,compressedBytes:749_000} as const;
type Slate=ReturnType<typeof buildPropsSourceContextAuditSlate>;
export type EncodedPropsSourceAuditSlate={
 transportRelease:typeof PROPS_SOURCE_AUDIT_SLATE_TRANSPORT_RELEASE;
 encoding:'gzip-base64';bytes:number;sha256:string;data:string;
};
export type StoredPropsSourceAuditSlate=Slate|EncodedPropsSourceAuditSlate;
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const overflow=(slate:Slate):Slate=>({release:slate.release,status:'overflow',gameCount:slate.gameCount,comparisonComplete:false,collectorCoverageAttested:false,audits:[]});

/** Small legacy R1 values remain literal. A bounded compression failure is an
 * explicit unavailable proof, never a partial slate or a publication failure. */
export function encodePropsSourceAuditSlate(slate:Slate):StoredPropsSourceAuditSlate{
 try{
  const raw=Buffer.from(JSON.stringify(slate));
  if(raw.length<=PROPS_SOURCE_AUDIT_SLATE_LIMITS.transportBytes)return slate;
  if(raw.length>PROPS_SOURCE_AUDIT_SLATE_LIMITS.rawBytes)return overflow(slate);
  const zipped=gzipSync(raw);
  if(zipped.length>PROPS_SOURCE_AUDIT_SLATE_LIMITS.compressedBytes)return overflow(slate);
  const encoded:EncodedPropsSourceAuditSlate={transportRelease:PROPS_SOURCE_AUDIT_SLATE_TRANSPORT_RELEASE,encoding:'gzip-base64',bytes:raw.length,sha256:hash(raw),data:zipped.toString('base64')};
  return Buffer.byteLength(JSON.stringify(encoded))<=PROPS_SOURCE_AUDIT_SLATE_LIMITS.transportBytes?encoded:overflow(slate);
 }catch{return overflow(slate);}
}

/** Decode transport only; the caller MUST still validate the complete original
 * R1 audit schema, hashes, game bindings and source clocks before retaining it. */
export function decodePropsSourceAuditSlate(value:unknown):unknown{
 if(!value||typeof value!=='object')throw Error('audit_slate_object');
 if(Buffer.byteLength(JSON.stringify(value))>PROPS_SOURCE_AUDIT_SLATE_LIMITS.transportBytes)throw Error('audit_slate_transport_bytes');
 if(!('transportRelease' in value))return value;
 const e=value as EncodedPropsSourceAuditSlate;
 if(Object.keys(e).sort().join('|')!=='bytes|data|encoding|sha256|transportRelease'||e.transportRelease!==PROPS_SOURCE_AUDIT_SLATE_TRANSPORT_RELEASE
  ||e.encoding!=='gzip-base64'||!Number.isSafeInteger(e.bytes)||e.bytes<1||e.bytes>PROPS_SOURCE_AUDIT_SLATE_LIMITS.rawBytes
  ||typeof e.sha256!=='string'||!/^[a-f0-9]{64}$/.test(e.sha256)||typeof e.data!=='string'
  ||e.data.length>Math.ceil(PROPS_SOURCE_AUDIT_SLATE_LIMITS.compressedBytes/3)*4)throw Error('audit_slate_envelope');
 const zipped=Buffer.from(e.data,'base64');
 if(zipped.length>PROPS_SOURCE_AUDIT_SLATE_LIMITS.compressedBytes||zipped.toString('base64')!==e.data)throw Error('audit_slate_base64');
 const raw=gunzipSync(zipped,{maxOutputLength:PROPS_SOURCE_AUDIT_SLATE_LIMITS.rawBytes});
 if(raw.length!==e.bytes||hash(raw)!==e.sha256||!Buffer.from(raw.toString('utf8')).equals(raw))throw Error('audit_slate_integrity');
 return JSON.parse(raw.toString('utf8'));
}

/** Compose audit capacity with the unchanged authoritative canonical codec.
 * Every forecast/game/lock remains literal. Only prospective private audit
 * fields may become unavailable; unrelated or baseline failures still throw. */
export function fitPropsSourceAuditSlateSnapshot<T extends {diagnostics:{sourceContextAudits?:StoredPropsSourceAuditSlate;sourceContextAuditRetention?:unknown;sourceContextAuditStorage?:unknown}}>(snapshot:T,check:(candidate:T)=>unknown):T{
 const diagnosticsWithoutStaleStorage={...snapshot.diagnostics};delete diagnosticsWithoutStaleStorage.sourceContextAuditStorage;
 snapshot={...snapshot,diagnostics:diagnosticsWithoutStaleStorage};
 const capacity=(error:unknown)=>error instanceof Error&&/^NBA props private payload (JSON|gzip) limit exceeded\.$/.test(error.message);
 try{check(snapshot);return snapshot;}catch(error){if(!capacity(error)||snapshot.diagnostics.sourceContextAudits===undefined)throw error;}
 const stored=snapshot.diagnostics.sourceContextAudits!;
 const slate=decodePropsSourceAuditSlate(stored) as Slate;
 const fallback={...snapshot,diagnostics:{...snapshot.diagnostics,sourceContextAudits:overflow(slate),sourceContextAuditStorage:'canonical_capacity_unavailable'}} as T;
 try{check(fallback);return fallback;}catch(error){if(!capacity(error))throw error;}
 // At the exact envelope boundary even an overflow marker may not fit. Do not
 // remove a forecast or enlarge the canonical limit to make room for metadata.
 const diagnostics={...snapshot.diagnostics};delete diagnostics.sourceContextAudits;delete diagnostics.sourceContextAuditRetention;delete diagnostics.sourceContextAuditStorage;
 const baseline={...snapshot,diagnostics} as T;check(baseline);
 console.warn('NBA private source audit unavailable: canonical_capacity_unavailable; forecast payload preserved');
 return baseline;
}
