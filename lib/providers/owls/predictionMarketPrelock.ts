import {publicMarketInitialBook} from "@/app/lab/lib/publicMarketInitialQuote";
/** Auxiliary DISPLAY receipts only. Never writes/reconstructs a member lock. */
import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import {predictionMarketLockBoundary,selectedPredictionMarketOutcome,type PredictionMarketBookTrail} from "@/app/lab/lib/predictionMarketDisplay";
import {readerHistoryContractSelection,resolveReaderContract,type ContractFeed,type ReaderMarketMatch} from "./predictionMarketContracts";
import {matchPredictionMarketGame,type PredictionMarketFeed,type PredictionMarketSport} from "./owlsPredictionMarkets";
import {bookDisplayTrail,type BookDisplayFeed} from "./owlsBookDisplayHistory";
import {publicMarketDisplayHistory} from "@/app/lab/lib/publicMarketDisplayTrail";
import {marketDisplayGameIdentity} from "@/lib/cbb/marketDisplayIdentity";

export const PREDICTION_MARKET_INITIAL_QUOTE_CAPTURE_RELEASE="prediction_market_initial_quote_capture_2026_12_08_r1";
export const PREDICTION_MARKET_PRELOCK_RELEASE="prediction_market_prelock_display_2026_10_29_r1";
export const PREDICTION_MARKET_RETENTION_RELEASE="prediction_market_retention_2026_11_30_r3_all_sport_current_tuples";
type PrelockFrame={event:number;start:string;away:string;home:string;key:"moneyline"|"total"|"first_inning";pick:string;kind:string;side:string;line:number|null;capturedAt:number;market:ReaderMarketMatch|null;book:PredictionMarketBookTrail|null};
export type PrelockReceipt=PrelockFrame&{checkpoints?:PrelockFrame[]};
export type PrelockFeed={release:typeof PREDICTION_MARKET_PRELOCK_RELEASE;retentionRelease?:string;initialQuoteCaptureRelease?:string;sport:PredictionMarketSport;rows:PrelockReceipt[]};
const identity=(r:Pick<PrelockReceipt,"event"|"start"|"key"|"pick"|"side"|"line">)=>JSON.stringify([r.event,Date.parse(r.start),r.key,r.pick,r.side,r.line]);

/** Same sole five-minute capture. No new upstream requests, no model input.
 * Only genuinely unlocked games may refresh a candidate; after lock the
 * prior pre-lock receipt is retained unchanged. Existing locks have no new
 * receipt and continue using their exact legacy display behavior. */
export function capturePredictionMarketPrelock(previous:PrelockFeed|null,games:DailyEdgeGameDto[],sport:PredictionMarketSport,winners:PredictionMarketFeed,contracts:ContractFeed[],books:BookDisplayFeed|null,now=Date.now()):PrelockFeed{
 const rows=new Map((previous?.rows??[]).filter(r=>Date.parse(r.start)>now-90*86_400_000).map(r=>[identity(r),r]));
 for(const game of games){
  if(game.lockState==="locked"||predictionMarketLockBoundary(game,now)!==undefined||Date.parse(game.gameStartAt??"")<=now)continue;
  const match=matchPredictionMarketGame(winners,marketDisplayGameIdentity(game,sport,books?.events,now),now);
  for(const key of ["moneyline","total","first_inning"] as const){
   const selection=readerHistoryContractSelection(game,key),pick=game.markets[key].pick??"",outcome=match?selectedPredictionMarketOutcome(match,pick):null;
   const label=pick.replace(/\s+ML$/i,"").trim().toUpperCase();
   const kind=key==="moneyline"?"moneyline":selection?.kind,side=selection?.side??outcome?.side??(label===game.homeTeam.toUpperCase()?"home":label===game.awayTeam.toUpperCase()?"away":label==="DRAW"?"draw":null);
   if(!kind||!side)continue;
   const line=selection?.line??null,market=selection?resolveReaderContract(contracts.find(c=>c.kind===selection.kind)??null,match,selection,now):match;
   const storedBook=publicMarketInitialBook(game,game.markets[key],now);
   const publishedBook=storedBook?.sportsbook??game.markets[key].movementReferenceSportsbook??game.markets[key].oddsTrail?.filter(s=>s.label==="current"&&s.sportsbook).sort((a,b)=>Date.parse(b.observedAt??"")-Date.parse(a.observedAt??""))[0]?.sportsbook;
   const candidates=books?.rows.filter(e=>e.event===game.external_id&&Date.parse(e.start)===Date.parse(game.gameStartAt!)&&e.away===game.awayTeam&&e.home===game.homeTeam&&e.kind===kind&&e.side===side&&Date.parse(e.checkedAt)<=now)??[];
   const entry=candidates.find(e=>e.book===publishedBook?.trim().toLowerCase())??(storedBook?undefined:candidates[0]);
   const history=entry?bookDisplayTrail(entry,storedBook?.line??line,now):null;
   // Capture the same book/threshold/endpoint users actually see, not an
   // independently ranked sharp source. Published observations work even
   // while optional provider backfill is unavailable or budget-deferred.
   const book=storedBook?publicMarketDisplayHistory(storedBook,history):history;
   if(!market&&!book)continue;
   const next:PrelockReceipt={event:game.external_id,start:game.gameStartAt!,away:game.awayTeam,home:game.homeTeam,key,pick,kind,side,line,capturedAt:now,market,book};
   const prior=rows.get(identity(next));
   // A transient missing source cannot erase a coherent pre-lock receipt.
   const frame=(r:PrelockReceipt):PrelockFrame=>{const {checkpoints:_,...value}=r;return value;};
   // Lock publication can lag its real timestamp. Preserve the first actual
   // receipt plus two recent checkpoints so stale unlocked publication cannot
   // overwrite the only provably pre-lock context. Never guess a T-60 lock.
   const priorFrames=prior?[...(prior.checkpoints??[]),frame(prior)]:[];
   const checkpoints=[...new Map(priorFrames.map(r=>[r.capturedAt,r])).values()].sort((a,b)=>a.capturedAt-b.capturedAt);
   const retained=checkpoints.length>3?[checkpoints[0],...checkpoints.slice(-2)]:checkpoints;
   rows.set(identity(next),{...next,market:market??prior?.market??null,book:book??prior?.book??null,...(retained.length?{checkpoints:retained}:{})});
  }
 }
 return {release:PREDICTION_MARKET_PRELOCK_RELEASE,retentionRelease:PREDICTION_MARKET_RETENTION_RELEASE,initialQuoteCaptureRelease:PREDICTION_MARKET_INITIAL_QUOTE_CAPTURE_RELEASE,sport,rows:retainPrelockRows([...rows.values()],games,sport,now)};
}

/** A large slate changes thresholds throughout the week. Sorting by
 * latest kickoff before truncation evicted the imminent/locked game's only
 * receipt. Protect every currently published tuple first, then nearby older
 * variants. Bound both rows and decoded bytes; never silently drop a
 * protected tuple merely to make room for an obsolete alternate. */
export function retainPrelockRows(rows:PrelockReceipt[],games:DailyEdgeGameDto[],sport:PredictionMarketSport,now:number):PrelockReceipt[]{
 const limit=sport==="cbb"||sport==="cfb"?3000:450;
 const protectedRows=new Set<PrelockReceipt>();
 for(const game of games)for(const key of ["moneyline","total","first_inning"]as const){
  const selection=readerHistoryContractSelection(game,key),pick=game.markets[key].pick??"";
  for(const row of rows)if(row.event===game.external_id&&Date.parse(row.start)===Date.parse(game.gameStartAt??"")&&
   row.away===game.awayTeam&&row.home===game.homeTeam&&row.key===key&&row.pick===pick&&row.line===(selection?.line??null)&&
   (!selection||row.side===selection.side))protectedRows.add(row);
 }
 const ordered=[...protectedRows,...rows.filter(r=>!protectedRows.has(r)).sort((a,b)=>
  Math.abs(Date.parse(a.start)-now)-Math.abs(Date.parse(b.start)-now)||b.capturedAt-a.capturedAt)];
 const retained:PrelockReceipt[]=[];let bytes=1024;
 for(const row of ordered){
  const size=new TextEncoder().encode(JSON.stringify(row)).byteLength+1;
  if(retained.length>=limit||bytes+size>48_000_000){
   if(protectedRows.has(row))throw new Error(`${sport.toUpperCase()} pre-lock archive capacity: protected published tuple cannot be evicted`);
   continue;
  }
  retained.push(row);bytes+=size;
 }
 return retained;
}

export function readPredictionMarketPrelock(feed:PrelockFeed|null,game:DailyEdgeGameDto,kind:string,side:string,line:number|null,now=Date.now()):PrelockReceipt|null{
 const boundary=predictionMarketLockBoundary(game,now);
 if(boundary===undefined||!Number.isFinite(boundary))return null;
 const key=kind==="moneyline"?"moneyline":kind==="total"?"total":"first_inning";
 const row=feed?.rows.find(r=>r.event===game.external_id&&Date.parse(r.start)===Date.parse(game.gameStartAt??"")&&r.away===game.awayTeam&&r.home===game.homeTeam&&r.key===key&&r.kind===kind&&r.side===side&&r.line===line&&r.pick===(game.markets[key].pick??""));
 // It must actually have been captured before the authoritative boundary,
 // not retrospectively downloaded prices with old source timestamps.
 return row?[row,...(row.checkpoints??[])].filter(r=>r.capturedAt<=boundary).sort((a,b)=>b.capturedAt-a.capturedAt)[0]??null:null;
}

export const FROZEN_CHART_CONTRACT_RELEASE="frozen_chart_contract_2026_11_30_r1_recorded_selection";
/** Original exact receipt always wins. If a final selection first appears at
 * lock, keep an actually captured matching/nearby contract visible instead of
 * substituting a live feed. Its original label, price and timestamp stay exact.
 * The reader must explicitly label this separately recorded contract. */
export function readFrozenPredictionMarketContract(feed:PrelockFeed|null,game:DailyEdgeGameDto,kind:string,side:string,line:number|null,now=Date.now()):{receipt:PrelockReceipt;recordedContract:boolean}|null{
 const exact=readPredictionMarketPrelock(feed,game,kind,side,line,now);
 if(exact?.market)return {receipt:exact,recordedContract:false};
 const boundary=predictionMarketLockBoundary(game,now);
 if(boundary===undefined||!Number.isFinite(boundary))return exact?{receipt:exact,recordedContract:false}:null;
 const candidates=(feed?.rows??[]).flatMap(r=>[r,...(r.checkpoints??[])])
  .filter(r=>r.event===game.external_id&&Date.parse(r.start)===Date.parse(game.gameStartAt??"")&&r.away===game.awayTeam&&r.home===game.homeTeam&&r.kind===kind&&r.key===(kind==="moneyline"?"moneyline":kind==="total"?"total":"first_inning")&&
   Number.isFinite(r.capturedAt)&&r.capturedAt<=boundary&&r.market&&Number.isFinite(Date.parse(r.market.asOf))&&Date.parse(r.market.asOf)<=r.capturedAt)
  .sort((a,b)=>b.capturedAt-a.capturedAt);
 for(const r of candidates){
  const market=r.market!;
  if(kind==="moneyline"){
   // Winner receipts retain all original outcomes, even when the model's
   // selected side changed. Require the actual requested side to exist.
   if(market.context||!market.outcomes.some(o=>"side" in o&&o.side===side&&Date.parse(o.asOf)<=r.capturedAt))continue;
  }else{
   if(r.side!==side||market.context?.kind!==kind||market.outcomes.length!==1||Date.parse(market.outcomes[0].asOf)>r.capturedAt)continue;
   if(kind!=="btts"){
    const label=market.outcomes[0].label.replace(/[−–]/g,"-"),quoted=/([+-]?\d+(?:\.\d+)?)$/.exec(label);
    if(line===null||!quoted||!Number.isFinite(line)||Math.abs(Number(quoted[1])-line)>2)continue;
   }
  }
  return {receipt:r,recordedContract:true};
 }
 return exact?{receipt:exact,recordedContract:false}:null;
}

/** Existing bounded history budget: an integer line newly selected at lock
 * still needs BOTH exact source brackets warmed. Current live event matching
 * intentionally excludes postponed locked fixtures; the actual captured
 * receipt already proves these source ticker identities. */
export function cfbLockedPrelockHistoryTickers(feed:PrelockFeed|null,games:DailyEdgeGameDto[],now=Date.now()):string[]{
 const tickers=new Set<string>();
 for(const game of games){
  const at=Date.parse(game.lockedAt??"");
  if(game.sport!=="cfb"||game.lockState!=="locked"||!Number.isFinite(at)||at>now||now-at>86_400_000)continue;
  for(const key of ["moneyline","total","first_inning"]as const){
   const selection=readerHistoryContractSelection(game,key),pick=game.markets[key].pick?.replace(/\s+ML$/i,"").trim().toUpperCase();
   const side=selection?.side??(pick===game.awayTeam.toUpperCase()?"away":pick===game.homeTeam.toUpperCase()?"home":null),kind=key==="moneyline"?"moneyline":selection?.kind;
   if(!side||!kind)continue;
   const receipt=readPredictionMarketPrelock(feed,game,kind,side,selection?.line??null,now);
   const market=receipt?.market;if(!market)continue;
   if(market.context)market.context.sources.forEach(r=>tickers.add(r.ticker));
   else{const outcome=selectedPredictionMarketOutcome(market,game.markets[key].pick);if(outcome)tickers.add(outcome.ticker);}
  }
 }
 return [...tickers];
}
