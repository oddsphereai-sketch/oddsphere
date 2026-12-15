import assert from "node:assert/strict";
import {publicMarketDisplayStops,publicMarketDisplayBook,publicMarketDisplayHistory,publicMarketRecordedReferenceBook} from "../app/lab/lib/publicMarketDisplayTrail";
import type {MarketEdgeDto,OddsTrailStopDto} from "../app/lab/lib/labTypes";

// Exact retained BUF@UNT quote values, book spellings and source clocks.
const opening:OddsTrailStopDto={american:-440,line:null,observedAt:"2026-12-13T16:15:16.066Z",sportsbook:"draftkings",source:"provider_opening",label:"open"};
const current:OddsTrailStopDto={american:-440,line:null,observedAt:"2026-12-15T14:10:15.983Z",sportsbook:"DraftKings",source:"current_line",label:"current"};
const market={pick:"UNT",line:null,currentPriceAmerican:-440,currentPriceSportsbook:"DraftKings",currentPriceObservedAt:current.observedAt,priceAmerican:-440,oddsTrail:[opening,current]} as MarketEdgeDto;
const bytes=JSON.stringify(market);
assert.deepEqual(publicMarketDisplayStops(market,-440,"DraftKings").coherent,[opening,current],"a flat quote still has two actual dated observations");
const book=publicMarketDisplayBook(market)!;
assert.equal(book.points.length,2);
assert.equal(book.points[0]![2],-440);
assert.equal(book.points[1]![2],-440);
assert.equal(book.points[0]![1],book.points[1]![1],"unchanged price cannot claim implied-probability movement");
assert.equal(book.opening!.point[0],Date.parse(opening.observedAt!));
assert.equal(book.points[1]![0],Date.parse(current.observedAt!));
assert.equal(book.sportsbook,"DraftKings","original terminal source spelling remains literal");
assert.equal(JSON.stringify(market),bytes,"no original quote, grade, price or source field is mutated");
const only={...market,oddsTrail:[current]};
assert.equal(publicMarketDisplayStops(only,-440,"DraftKings").coherent,undefined,"one receipt cannot manufacture an opening");
assert.equal(publicMarketDisplayBook(only)!.opening,undefined);
for(const other of ["fanduel","DraftKings Network","Draft_Kings"]){
 assert.equal(publicMarketDisplayStops({...market,oddsTrail:[{...opening,sportsbook:other},current]},-440,"DraftKings").coherent,undefined,"case matching cannot splice another source or invent aliases");
}
const moved={...market,oddsTrail:[opening,{...current,american:-460}]};
assert.deepEqual(publicMarketDisplayBook(moved)!.points.map(p=>p[2]),[-440,-460],"real moves retain exact stored prices");
const locked={...market,currentPriceAmerican:-430,oddsTrail:[opening,{...current,label:"locked" as const,source:"locked_snapshot" as const}]} as MarketEdgeDto;
const lockedBytes=JSON.stringify(locked),frozen=publicMarketDisplayBook(locked)!;
assert.equal(frozen.locked,true);
assert.equal(frozen.points.at(-1)![2],-440,"original locked terminal wins over newer displayed price");
assert.equal(publicMarketDisplayHistory(frozen,{...book,points:[[Date.parse(current.observedAt!)+1000,.9,-900]]}),frozen,"later auxiliary data cannot replace a frozen trail");
assert.equal(JSON.stringify(locked),lockedBytes);
assert.equal(publicMarketDisplayBook({...locked,oddsTrail:[{...opening,label:"first"}]}),null,"legacy first-only lock retains its exact no-terminal semantics");
const reference={...market,recordedReferenceTrail:[opening,current]};
assert.equal(publicMarketRecordedReferenceBook(reference),null,"casing cannot turn the same book into independent reference evidence");
const spread={...market,line:-12.5,oddsTrail:[{...opening,line:-11.5,american:-115},{...current,line:-12.5,american:-112}],lineTrail:[{...opening,line:-11.5,american:-115},{...current,line:-12.5,american:-112}]} as MarketEdgeDto;
const lineBook=publicMarketDisplayBook(spread)!;
assert.deepEqual(lineBook.marketHistory!.map(p=>p[2]),[-11.5,-12.5]);
assert.equal(lineBook.points.length,1,"another threshold's odds never enter the current-line probability curve");
console.log("PASS actual flat -440 opening/current case recovery, true moves, distinct-book and single-receipt refusal, exact source clocks, unchanged input bytes and frozen original precedence.");
