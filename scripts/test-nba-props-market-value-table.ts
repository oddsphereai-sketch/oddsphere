import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {NBA_PROPS_MARKET_VALUE_TABLE as tag,planNbaPropsMarketValueTable as plan,stringifyNbaPropsMarketValueTable as stringify,parseNbaPropsMarketValueTable as parse} from '../lib/services/nba/nbaPlayerPropsMarketRowTable';
import {encodeNbaPlayerPropsMarketHistoryPayload as encode,decodeNbaPlayerPropsPrivatePayload as decode,NBA_PLAYER_PROPS_PRIVATE_STORE_RELEASE as release,readNbaPlayerPropsMarketHistory} from '../lib/services/nba/nbaPlayerPropsPrivateStore';
import type {NbaPlayerPropsMarketHistory} from '../lib/services/nba/nbaPlayerPropsPrivateStore';
import type {SupabaseClient} from '@supabase/supabase-js';

const first={release:'original',playerName:'Jokić 🏀',receivedAt:'2026-12-24T00:00:00Z',market:'points',line:20.5,nullable:null,omitted:undefined,nested:{original:'quoted',array:[1,null,'two']}};
const second={market:[3],playerName:[null,[4]],release:7,receivedAt:{original:true},line:0,missing:false};
const third=Object.fromEntries([['__proto__','original own value'],['playerName','Jokić 🏀'],['release','original'],['receivedAt','2026-12-24T00:00:00Z']]);
const history={release,publicEnabled:false,slateDate:'2026-12-24',createdAt:'2026-12-24T00:00:00Z',updatedAt:'2026-12-24T00:00:00Z',observations:Array.from({length:100_000},(_,i)=>i%3===0?first:i%3===1?second:third)} as unknown as NbaPlayerPropsMarketHistory;
const before=JSON.stringify(history),p=plan(history,750_000);assert(p);const table=JSON.parse([...stringify(history,p)].join(''));
assert.equal(table.format,tag);assert.equal(JSON.stringify(parse(structuredClone(table),750_000)),before,'every original JSON value/key order/absence/array/duplicate must roundtrip exactly');
assert.equal(JSON.stringify(history),before,'source history cannot be mutated');
let negatives=0;
type MutableTable = {format:string;strings:[string,unknown[]][];rows:unknown[][];layouts:unknown[][];properties:unknown[][];extra?:boolean};
const mutate:((x:MutableTable)=>void)[]=[
 x=>x.format='unknown',x=>x.extra=true,x=>{delete (x as Partial<MutableTable>).strings;},x=>x.strings.push(x.strings[0]),
 x=>x.strings[0][0]='unknown',x=>x.strings[0][1].push(x.strings[0][1][0]),
 x=>x.strings[0][1]=Array(4097).fill('x'),x=>x.strings[0][1]=['x'.repeat(4097)],
 x=>x.strings[0][1]=[8],x=>x.strings[0].push('extra'),x=>x.strings.shift(),
 x=>x.rows[0][1]=[-1],x=>x.rows[0][1]=[.5],x=>x.rows[0][1]=[999999],
 x=>x.rows[0][1]=[],x=>x.rows[0][1]=[0,1],x=>x.rows[0][1]=[null,1],
 x=>x.rows[0][1]=[null,[],0],x=>x.rows[0][0]=-1,x=>x.rows[0][0]=.5,
 x=>x.rows[0].pop(),x=>x.layouts[0].push('duplicate width'),x=>x.layouts[0][0]='x'.repeat(129),
 x=>x.layouts[0]=[1],x=>x.properties.push(['release','forged']),x=>x.properties=x.properties.filter((a:unknown[])=>a[0]!=='observations'),
];
for(const change of mutate){const bad=structuredClone(table);change(bad);assert.throws(()=>parse(bad,750_000));negatives++;}
assert.throws(()=>parse(structuredClone(table),99_999));negatives++;
const capped={...history,observations:history.observations.map((r,i)=>({...r,playerName:'name'+i,receivedAt:'clock'+i}))};const capPlan=plan(capped,750_000);assert(capPlan);assert.equal(capPlan.lookups.get('playerName')!.size,4096);assert.equal(JSON.stringify(parse(JSON.parse([...stringify(capped,capPlan)].join('')),750_000)),JSON.stringify(capped),'dictionary overflow retains every later original value inline');
const getter={...first};Object.defineProperty(getter,'value',{enumerable:true,get:()=>1});assert.equal(plan({...history,observations:[getter,...history.observations.slice(1)]},750_000),null);
async function main(){
 const envelope=await encode(history);assert.equal(envelope.payloadSchema,tag);assert.equal(JSON.stringify(decode(envelope,'market_history')),before);
 for(const patch of [{payloadSchema:undefined},{payloadSchema:'forged'},{release:'nba_player_props_private_store_2026_12_18_r10_retained_quote_capacity'},{release:'nba_player_props_private_store_2026_11_23_r9_lossless_market_rows'},{checksum:'bad'},{compressedBytes:envelope.compressedBytes+1},{uncompressedBytes:192_000_001}]){assert.equal(decode({...envelope,...patch},'market_history'),null);negatives++;}
 assert.equal(decode(envelope,'candidate_snapshot'),null);negatives++;
 const corrupt=structuredClone(table);corrupt.rows[0][1]=[-1];const raw=JSON.stringify(corrupt),gz=gzipSync(raw),bad={...envelope,checksum:createHash('sha256').update(raw).digest('hex'),compressedBytes:gz.length,uncompressedBytes:Buffer.byteLength(raw),payload:gz.toString('base64')};assert.equal(decode(bad,'market_history'),null);negatives++;
 let writes=0;const client={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{payload:bad},error:null})})}),upsert:async()=>{writes++;return{error:null}}})} as unknown as SupabaseClient;
 await assert.rejects(readNbaPlayerPropsMarketHistory({client,slateDate:'2026-12-24'}),/retained market history is invalid/);assert.equal(writes,0);negatives++;
 console.log(JSON.stringify({status:'PASS',rows:100000,originalJsonValuesKeysOrderMultiplicityExact:true,overflowValuesPreservedInline:true,oldEnvelopeDiscriminatorsFailClosed:true,negativeControls:negatives,networkCalls:0,paidCalls:0}));
}
void main();
