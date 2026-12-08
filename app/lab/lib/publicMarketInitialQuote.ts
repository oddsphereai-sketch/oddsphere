import type {DailyEdgeGameDto,MarketEdgeDto} from "./labTypes";
import {predictionMarketLockBoundary} from "./predictionMarketDisplay";
import {publicMarketDisplayBook} from "./publicMarketDisplayTrail";

export const PUBLIC_MARKET_INITIAL_QUOTE_RELEASE="public_market_initial_quote_2026_12_08_r1_unlocked_exact_receipt";

/** An unlocked first capture is also its sole current quote. Recognize the
 * exact stored receipt without adding an opener, a second point or a new time.
 * Every existing/locked rendering retains the legacy reader unchanged. */
export function publicMarketInitialBook(game:Pick<DailyEdgeGameDto,"lockState"|"lockedAt"|"gameStartAt"|"scheduledLockAt">,market:MarketEdgeDto,now:number){
 const original=publicMarketDisplayBook(market),start=Date.parse(game.gameStartAt??""),scheduled=Date.parse(game.scheduledLockAt??"");
 const cutoff=Number.isFinite(scheduled)?scheduled:start-3600000;
 if(original||game.lockState!=="open"||game.lockedAt!==null||!Number.isFinite(now)||!Number.isFinite(start)||now>=cutoff||predictionMarketLockBoundary(game,now)!==undefined)return original;
 const [first,...rest]=market.oddsTrail??[],observed=Date.parse(first?.observedAt??""),provider=Date.parse(market.currentPriceObservedAt??"");
 if(!first||rest.length||first.label!=="first"||first.source!=="current_line"||
  !first.sportsbook||first.sportsbook!==market.currentPriceSportsbook||
  first.american!==market.currentPriceAmerican||first.line!==(market.line??null)||
  !Number.isFinite(first.american)||Math.abs(first.american)<100||
  !Number.isFinite(observed)||!Number.isFinite(provider)||provider>observed||observed>now)return original;
 return publicMarketDisplayBook({...market,oddsTrail:[{...first,label:"current"}]});
}
