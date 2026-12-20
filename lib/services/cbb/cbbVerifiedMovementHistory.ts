import {boundBookQuotes} from '@/lib/providers/owls/owlsBookDisplayHistory';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { BookDisplayEntry, BookDisplayFeed } from '@/lib/providers/owls/owlsBookDisplayHistory';

export const CBB_VERIFIED_MOVEMENT_RELEASE='cbb_verified_movement_2026_12_20_r2_bounded_continuity';
type Quote=[number,number,number|null];
export type CbbDisplayPriceRow={id:number;provider:string;provider_event_id:string;canonical_event_id:string;canonical_market_id:string;
 league:string;sportsbook:string;market_type:string;selection_key:string;american_price:number;line:number|null;
 provider_timestamp:string;fetched_at:string;inserted_at:string;raw_payload_hash:string;ingestion_run_id:string};
const fields='id,provider,provider_event_id,canonical_event_id,canonical_market_id,league,sportsbook,market_type,selection_key,american_price,line,provider_timestamp,fetched_at,inserted_at,raw_payload_hash,ingestion_run_id';
const probability=(p:number)=>p>0?100/(100+p):-p/(100-p);
const validPrice=(p:number)=>Number.isSafeInteger(p)&&Math.abs(p)>=100;
const key=(e:BookDisplayEntry)=>[e.event,e.start,e.book,e.kind].join('|');

/** Size triggers verification, never deletion or a direction/grade rule. A large
 * move with a continuous attributed source remains a large move. */
export function cbbMovementNeedsVerification(e:BookDisplayEntry,now:number){
 if(!e.observedQuotes||Date.parse(e.start)<=now)return false;
 const points=[...(e.opening?[e.opening]:[]),...e.quotes];
 if(points.length<2)return false;
 const prices=points.map(q=>probability(q[1])),lines=points.flatMap(q=>q[2]===null?[]:[q[2]]);
 return Math.max(...prices)-Math.min(...prices)>=.10||
  lines.length>1&&Math.max(...lines)-Math.min(...lines)>=(e.kind==='total'?10:4);
}

/** Exact two-sided provider receipts; canonical IDs alone cannot attest a book,
 * side, native event or clock. Never interpolate observations across providers. */
export function cbbCanonicalDisplayPairs(entry:BookDisplayEntry,rows:readonly CbbDisplayPriceRow[],now:number){
 if(!['moneyline','spread','total'].includes(entry.kind)||!(entry.kind==='total'?['over','under']:['home','away']).includes(entry.side))return [];
 const groups=new Map<string,CbbDisplayPriceRow[]>(),sides=entry.kind==='total'?['over','under']:['home','away'];
 for(const r of rows){
  const observed=Date.parse(r.provider_timestamp),fetched=Date.parse(r.fetched_at),inserted=Date.parse(r.inserted_at);
  if(r.provider!=='owls'||r.league!=='cbb'||r.provider_event_id!==entry.providerEventId||r.canonical_event_id!==String(entry.event)||
   r.canonical_market_id!==`${entry.event}:${entry.kind}`||r.sportsbook!==entry.book||r.market_type!==entry.kind||
   !sides.some(side=>r.selection_key===`${entry.event}:${entry.kind}:${side}`)||!validPrice(r.american_price)||
   !Number.isSafeInteger(r.id)||r.id<=0||!/^[a-f0-9]{64}$/i.test(r.raw_payload_hash)||!r.ingestion_run_id||
   ![observed,fetched,inserted].every(Number.isFinite)||observed>fetched||fetched>inserted||inserted>now||observed>=Date.parse(entry.start))continue;
  const k=[r.ingestion_run_id,r.provider_timestamp].join('|');groups.set(k,[...(groups.get(k)??[]),r]);
 }
 const pairs:{at:number;first:Quote;second:Quote}[]=[];
 for(const group of groups.values()){
  const unique=[...new Map(group.map(r=>[`${r.selection_key}|${r.line}|${r.american_price}`,r])).values()];
  if(unique.length!==2)continue;
  const a=unique.find(r=>r.selection_key.endsWith(':'+sides[0])),b=unique.find(r=>r.selection_key.endsWith(':'+sides[1]));
  if(!a||!b)continue;
  const hold=probability(a.american_price)+probability(b.american_price);
  if(hold<.98||hold>1.3||(entry.kind==='moneyline'?a.line!==null||b.line!==null:
   a.line===null||b.line===null||!Number.isInteger(a.line*2)||(entry.kind==='spread'?a.line!==-b.line:a.line!==b.line||a.line<=0)))continue;
  const at=Date.parse(a.provider_timestamp);pairs.push({at,first:[at,a.american_price,a.line],second:[at,b.american_price,b.line]});
 }
 // Conflicting receipts at a native instant remain ambiguous, not a price move.
 const byTime=new Map<number,typeof pairs>();for(const p of pairs)byTime.set(p.at,[...(byTime.get(p.at)??[]),p]);
 return [...byTime.values()].filter(ps=>new Set(ps.map(p=>JSON.stringify([p.first,p.second]))).size===1).map(ps=>ps[0]).sort((a,b)=>a.at-b.at);
}

/** Read-only derived tape. The original feed and every locked payload remain
 * untouched. Published current tuples also remain exact. Unsupported prefixes
 * stay in the source archive; they cannot become an asserted source-to-source
 * market move merely because both feeds name the same sportsbook. */
export function cbbVerifiedMovementEntry(entry:BookDisplayEntry,_other:BookDisplayEntry|undefined,rows:readonly CbbDisplayPriceRow[],now:number):BookDisplayEntry{
 const eligible=entry.quotes.filter(q=>Number.isFinite(q[0])&&q[0]<=now&&q[0]<Date.parse(entry.start)&&validPrice(q[1])).sort((a,b)=>a[0]-b[0]);
 const end=eligible.at(-1);if(!end)return {...entry,opening:null,quotes:[]};
 const pairs=cbbCanonicalDisplayPairs(entry,rows,now).filter(p=>p.at<=end[0]);
 const firstSide=entry.kind==='total'?'over':'home',pick=(p:typeof pairs[number])=>entry.side===firstSide?p.first:p.second;
 const same=(a:Quote,b:Quote)=>a[1]===b[1]&&a[2]===b[2];
 // A separately captured terminal must agree with an attributed paired source
 // in its actual time neighborhood before joining it to that source's path.
 const latest=pairs.at(-1);
 const terminal=latest&&end[0]-latest.at<=3600000&&same(pick(latest),end)?latest:null;
 let quotes:Quote[]=[end],opening:Quote|null=null,status:'corroborated'|'current_only'='current_only';
 if(terminal&&pairs.length){
  // A matching handoff validates that handoff, not an unproven earlier
  // excursion. Keep the complete attributed same-book path, including genuine
  // large changes within it; never splice an unattributed older prefix onto it.
  quotes=[...pairs.map(pick),end];
  const first=pick(pairs[0]);
  opening=entry.opening&&entry.opening[0]===first[0]&&same(entry.opening,first)&&!entry.ambiguousOpening?entry.opening:null;
  status='corroborated';
 }
 quotes=boundBookQuotes(quotes);
 return {...entry,quotes,opening,verifiedMovement:{release:CBB_VERIFIED_MOVEMENT_RELEASE,source:'owls',from:quotes[0][0],status}};
}

export async function verifyCbbMovementFeed(args:{db:SupabaseClient;feed:BookDisplayFeed;now?:number;gameIds?:readonly number[]}):Promise<BookDisplayFeed>{
 if(args.feed.sport!=='cbb')return args.feed;
 const now=args.now??Date.now(),deadline=Date.now()+5000,scope=args.gameIds?new Set(args.gameIds):null,groups=new Map<string,BookDisplayEntry[]>();
 for(const e of args.feed.rows)if((!scope||scope.has(e.event))&&cbbMovementNeedsVerification(e,now))groups.set(key(e),[]);
 if(!groups.size)return args.feed;
 for(const e of args.feed.rows)if(groups.has(key(e)))groups.get(key(e))!.push(e);
 const replacements=new Map<BookDisplayEntry,BookDisplayEntry>(),targets=[...groups.values()];
 // Bounded per-event/book SELECTs only. No provider call, poller or prediction.
 for(let i=0;i<targets.length;i+=4)await Promise.all(targets.slice(i,i+4).map(async (entries,j)=>{
  const e=entries[0],rows:CbbDisplayPriceRow[]=[];let complete=true;
  try{if(i+j>=32||Date.now()>=deadline)throw Error('Display verification budget');
   for(let offset=0;offset<4000;offset+=1000){
   const remaining=deadline-Date.now();if(remaining<=0)throw Error('Display verification deadline');
   const r=await args.db.from('market_price_observations_v2').select(fields).eq('league','cbb').eq('provider','owls')
    .eq('canonical_event_id',String(e.event)).eq('sportsbook',e.book).eq('market_type',e.kind)
    .gte('fetched_at',new Date(now-7*86400000).toISOString()).lte('inserted_at',new Date(now).toISOString())
    .order('id',{ascending:true}).range(offset,offset+999).abortSignal(AbortSignal.timeout(Math.min(1500,remaining)));
   if(r.error)throw Error('Canonical display history unavailable');rows.push(...r.data as CbbDisplayPriceRow[]);
   if(r.data.length<1000)break;if(offset===3000)complete=false;
  }}catch{complete=false;}
  for(const entry of entries)replacements.set(entry,cbbVerifiedMovementEntry(entry,entries.find(x=>x.side!==entry.side),complete?rows:[],now));
 }));
 return {...args.feed,rows:args.feed.rows.map(e=>replacements.get(e)??e)};
}
