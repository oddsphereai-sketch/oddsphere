import type { MarketEdgeDto, OddsTrailStopDto } from "@/app/lab/lib/labTypes";
import { publicMarketDisplayedPrice, publicMarketDisplayedSportsbook, publicMarketDisplayStops } from "@/app/lab/lib/publicMarketDisplayTrail";
import { quoteStops, type ReviewSample, type ReviewMarketKey } from "./contracts";
import { originalWnbaTapes } from "./originalMarketEvidence";

export type OutcomeTape = { label: string; side: string; stops: OddsTrailStopDto[] };
export function outcomeTapes(m: MarketEdgeDto, sample?:ReviewSample, key?:ReviewMarketKey): OutcomeTape[] {
  if(sample&&key&&!m.oddsTrail?.length&&!m.opposingOddsTrail?.stops.length){
    const original=originalWnbaTapes(sample,key,m);
    if(original?.some(t=>t.stops.length))return original;
  }
  if (m.soccerPriceBoard?.rows.length) return m.soccerPriceBoard.rows.map(row => ({ label: row.label, side: row.side, stops: quoteStops(row.odds_trail ?? []) }));
  if (!m.pick && !m.oddsTrail?.length && m.observedMarketQuote?.quotes.length) {
    const observed = m.observedMarketQuote;
    return observed.quotes.map(quote => ({ label: quote.label, side: quote.label, stops: quoteStops(quote.history?.length ? quote.history : [{ american: quote.american, line: quote.line, observedAt: observed.observedAt, sportsbook: observed.sportsbook, source: "current_line", label: "current" }]) }));
  }
  const { trail, coherent } = publicMarketDisplayStops(m, publicMarketDisplayedPrice(m), publicMarketDisplayedSportsbook(m));
  const referenceBook = coherent?.at(-1)?.sportsbook ?? [...trail].reverse().find(stop => stop.sportsbook && !["recommendation_snapshot", "locked_snapshot"].includes(stop.sportsbook))?.sportsbook ?? null;
  const selected = quoteStops(coherent ?? trail, referenceBook), book = selected.at(-1)?.sportsbook;
  const opposing = m.opposingOddsTrail;
  return [{ label: m.pick ?? "Selected outcome", side: "selected", stops: selected }, { label: opposing?.label ?? "Other outcome", side: opposing?.side ?? "opposing", stops: quoteStops(opposing?.stops ?? [], book) }];
}
