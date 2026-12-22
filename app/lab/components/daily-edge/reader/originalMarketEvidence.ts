import type {MarketEdgeDto,OddsTrailStopDto} from "@/app/lab/lib/labTypes";
import type {ReviewMarketKey,ReviewSample} from "./contracts";
type ObjectRow=Record<string,unknown>;
const obj=(v:unknown):ObjectRow=>v&&typeof v==="object"&&!Array.isArray(v)?v as ObjectRow:{};
const list=(v:unknown):ObjectRow[]=>Array.isArray(v)?v.map(obj):[];

/** The old WNBA DTO omits tapes that exist in its original lock capture.
 * Read those exact pairs as a separate evidence view; never patch the DTO. */
export function originalWnbaTapes(sample:ReviewSample,key:ReviewMarketKey,market:MarketEdgeDto){
  if(sample.game.sport!=="wnba")return null;
  const native=key==="first_inning"?"spread":key;
  const row=sample.originalRecords?.find(r=>r.market===native&&r.locked_at===sample.game.lockedAt);
  if(!row)return null;
  const tuple=obj(row.snapshot_json.decision_tuple),book=tuple.evaluated_sportsbook;
  if(typeof book!=="string"||tuple.model_probability!==market.modelProb||tuple.evaluated_price_american!==market.gradePriceAmerican)return null;
  const capture=obj(row.snapshot_json.wnba_forward_evidence_capture_v1),evidence=obj(obj(capture.markets)[native]);
  const cutoff=Date.parse(row.locked_at);
  const pairTapes=new Map<string,OddsTrailStopDto[]>();
  for(const [name,opening] of [["opening_book_pairs",true],["current_book_pairs",false]] as const)for(const pair of list(evidence[name])){
    if(pair.sportsbook!==book)continue;
    for(const quote of list(pair.quotes)){
      const at=quote.observed_at;
      if(typeof quote.side!=="string"||typeof quote.american_price!=="number"||!Number.isFinite(quote.american_price)||typeof at!=="string"||!Number.isFinite(Date.parse(at))||Date.parse(at)>cutoff)continue;
      const rows=pairTapes.get(quote.side)??[];
      rows.push({american:quote.american_price,line:typeof quote.line==="number"?quote.line:null,observedAt:at,sportsbook:book,source:opening&&pair.opening_provenance==="provider_opening"?"provider_opening":"locked_snapshot",label:opening?"open":"locked"});
      pairTapes.set(quote.side,rows);
    }
  }
  const sides=native==="total"?["over","under"]:["away","home"];
  return sides.map(side=>({side,label:side==="away"?sample.game.awayTeam:side==="home"?sample.game.homeTeam:side==="over"?"Over":"Under",stops:pairTapes.get(side)??[]})).sort((a,b)=>Number(b.side===tuple.side)-Number(a.side===tuple.side));
}
