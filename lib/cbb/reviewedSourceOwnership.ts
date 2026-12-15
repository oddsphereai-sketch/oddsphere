import type {CbbContextualFeatureInput} from './contextualForecastFeatures';
import {expandCbbMarketBehaviorPathStream} from './marketBehaviorPath';

export const CBB_REVIEWED_SOURCE_OWNERSHIP_RELEASE='cbb_reviewed_source_ownership_2026_12_15_r1_ucsd_conflict' as const;
const books=new Set(['circa','stations','south_point','wynn']);
export function cbbReviewedSourceFixture(gameId:number,startsAt:string){
 return gameId===10884753&&Date.parse(startsAt)===Date.parse('2026-12-16T01:00:00Z');
}
/** Reviewed source conflict, not a favorite-direction rule. Neither public
 * representation can safely repair the other's ownership. Keep raw receipts. */
export function cbbReviewedSourceQuoteConflict(gameId:number,startsAt:string,q:{gameId:number;sportsbook:string;market:string;provider?:string}){
 return cbbReviewedSourceFixture(gameId,startsAt)&&q.gameId===gameId&&q.provider==='owls'&&
  books.has(q.sportsbook)&&['moneyline','spread'].includes(q.market);
}

/** Only NEW evaluations call this view. Never apply it to a stored reader or
 * locked payload. Preserve all unrelated observations and source timestamps. */
export function qualifyCbbReviewedSourceInput<T extends CbbContextualFeatureInput>(input:T):T{
 const id=input.independent.gameId,start=input.startsAt;
 if(!cbbReviewedSourceFixture(id,start))return input;
 const keep=(q:Parameters<typeof cbbReviewedSourceQuoteConflict>[2])=>!cbbReviewedSourceQuoteConflict(id,start,q);
 const tape=input.pathTape;
 const pathTape=tape?{...tape,streams:tape.streams.map(s=>{
  const expanded=expandCbbMarketBehaviorPathStream(tape,s);
  return {...s,quotes:s.quotes.filter((_,i)=>keep(expanded.quotes[i]))};
 })}:tape;
 const sourceBaselineQuotes=input.sourceBaselineQuotes?.filter(keep);
 const sourceState=(input as T&{sourceStateEvidence?:{sourceBaselineQuotes?:unknown}}).sourceStateEvidence;
 return {...input,currentQuotes:input.currentQuotes.filter(keep),historyQuotes:input.historyQuotes?.filter(keep),
  consumerCurrentQuotes:input.consumerCurrentQuotes?.filter(keep),consumerHistoryQuotes:input.consumerHistoryQuotes?.filter(keep),
  sourceBaselineQuotes,pathTape,...(sourceState?{sourceStateEvidence:{...sourceState,sourceBaselineQuotes}}:{})};
}
