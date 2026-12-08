import artifact from "@/lib/cbb/artifacts/locked-book-history-2026-12-07-r1.json";
import {cbbRecoveryPayloadSha256} from "./cbbLockedMarketRecovery";
import type {CbbStoredMemberGame} from "./cbbMemberGameStore";
import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import type {PredictionMarketBookTrail} from "@/app/lab/lib/predictionMarketDisplay";

export const CBB_LOCKED_BOOK_HISTORY_RELEASE=artifact.release;
export type CbbHistoricalBook={release:string;originalPayloadSha256:string;retrievedAfterLock:true;through:number;label:string;kind:string;book:PredictionMarketBookTrail};
export const hasApprovedCbbBookHistory=(id:number,kind:string)=>artifact.markets.some(m=>m.gameId===id&&m.market===kind);

/** A separate, owner-approved view of previously collected source receipts.
 * Never enriches/replaces a locked DTO, archive, book or decision field. */
export function cbbLockedBookHistory(record:CbbStoredMemberGame,game:DailyEdgeGameDto,kind:string,side:string,line:number|null):CbbHistoricalBook|null{
 const a=artifact.markets.find(m=>m.gameId===game.external_id&&m.market===kind&&m.side===side&&m.line===line);
 return a?bindCbbApprovedHistoricalBook(a,record,game,kind,side,line):null;
}

export function bindCbbApprovedHistoricalBook(a:(typeof artifact.markets)[number],record:CbbStoredMemberGame,game:DailyEdgeGameDto,kind:string,side:string,line:number|null):CbbHistoricalBook|null{
 if(a.gameId!==game.external_id||a.market!==kind||a.side!==side||a.line!==line||game.sport!=="cbb"||record.snapshot.gameId!==a.gameId||record.memberGame.external_id!==a.gameId||
  record.snapshot.startsAt!==a.startsAt||record.snapshot.lockedAt!==a.lockedAt||game.lockState!=="locked"||
  game.gameStartAt!==a.startsAt||game.lockedAt!==a.lockedAt||game.awayTeam!==a.away||game.homeTeam!==a.home||
  cbbRecoveryPayloadSha256(record)!==a.originalPayloadSha256)return null;
 const stored=record.memberGame.markets[kind==="spread"?"first_inning":kind==="total"?"total":"moneyline"];
 if(stored.pick!==a.label||stored.currentPriceSportsbook!==a.book||stored.line!==line)return null;
 const through=Math.min(Date.parse(a.cutoff),Date.parse(a.lockedAt),Date.parse(a.startsAt)-3600000);
 const groups=new Map<number,typeof a.receipts>();
 for(const r of a.receipts){
  const at=Date.parse(r.provider_timestamp??r.fetched_at),fetched=Date.parse(r.fetched_at),inserted=Date.parse(r.inserted_at);
  if(r.canonical_event_id!==String(a.gameId)||r.provider!=="owls"||r.provider_event_id!==a.sourceEventId||r.market_type!==kind||
   r.selection_key!==`${a.gameId}:${kind}:${side}`||r.sportsbook!==a.book||!/^[a-f0-9]{64}$/.test(r.raw_payload_hash)||
   ![at,fetched,inserted].every(Number.isFinite)||at>fetched||fetched>inserted||inserted>through||at>through||
   !Number.isFinite(r.line)||!Number.isInteger(r.line*2)||!Number.isFinite(r.american_price)||Math.abs(r.american_price)<100)return null;
  groups.set(at,[...(groups.get(at)??[]),r]);
 }
 const history:[number,number,number|null][]=[];
 for(const [at,rows] of groups){if(new Set(rows.map(r=>`${r.line}:${r.american_price}`)).size!==1)return null;history.push([at,rows[0].american_price,rows[0].line]);}
 history.sort((a,b)=>a[0]-b[0]);
 const implied=(price:number)=>price>0?100/(price+100):-price/(100-price);
 const points=history.filter(p=>p[2]===line).map(([at,price])=>[at,implied(price),price] as [number,number,number]);
 if(history.length<2||!points.length)return null;
 return {release:CBB_LOCKED_BOOK_HISTORY_RELEASE,originalPayloadSha256:a.originalPayloadSha256,retrievedAfterLock:true,through,label:a.label,kind,
  book:{sportsbook:a.book,line,points,locked:true,marketHistory:history}};
}
