import type {PredictionMarketBookTrail} from "@/app/lab/lib/predictionMarketDisplay";
import type {ComparisonQuote} from "../dailyEdge/predictionMarketBookComparison";
import {publicMarketDisplayHistory} from "@/app/lab/lib/publicMarketDisplayTrail";

export const CBB_PUBLIC_BOOK_HISTORY_RELEASE="cbb_public_book_history_2026_12_07_r1_original_canonical_receipts";
/** Earlier collected facts for the exact public book/side. Never selects a new
 * executable quote, creates an opening, or runs against a locked payload. */
export function cbbPublicBookHistory(stored:PredictionMarketBookTrail,rows:readonly ComparisonQuote[],kind:string,side:string):PredictionMarketBookTrail{
 const end=stored.points.at(-1)?.[0];if(end===undefined||stored.locked)return stored;
 const groups=new Map<number,ComparisonQuote[]>();
 for(const row of rows){
  const at=Date.parse(row.at);
  if(row.sportsbook!==stored.sportsbook||row.market!==kind||row.side!==side||!Number.isFinite(at)||at>end||
   row.american===null||!Number.isFinite(row.american)||Math.abs(row.american)<100||
   (kind==="moneyline"?row.line!==null:row.line===null||!Number.isFinite(row.line)||!Number.isInteger(row.line*2)))continue;
  groups.set(at,[...(groups.get(at)??[]),row]);
 }
 const history:[number,number,number|null][]=[],ambiguous:number[]=[];
 for(const [at,group] of groups){
  if(new Set(group.map(row=>`${row.line}:${row.american}`)).size!==1){ambiguous.push(at);continue;}
  history.push([at,group[0].american!,group[0].line]);
 }
 history.sort((a,b)=>a[0]-b[0]);
 const implied=(price:number)=>price>0?100/(100+price):-price/(100-price);
 const points=history.filter(row=>row[2]===(stored.line??null)).map(([at,price])=>[at,implied(price),price] as [number,number,number]);
 if(!points.length&&!history.length)return stored;
 return publicMarketDisplayHistory(stored,{sportsbook:stored.sportsbook,line:stored.line,points,locked:false,
  historyScope:"observed_quotes",marketHistory:history,...(ambiguous.length?{ambiguousLineTimes:ambiguous}:{} )})!;
}
