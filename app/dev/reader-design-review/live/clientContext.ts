import type {ReviewSample} from "../contracts";

export class PreviewSlateChanged extends Error {
  constructor(){super("Published slate changed")}
}
const requests=new Map<string,{expires:number;pending:boolean;value:Promise<ReviewSample>}>();
/** Exact-version, bounded client reads shared by the desktop and mobile renderers. */
export function readPreviewContext(params:URLSearchParams,section:"market"|"stats"):Promise<ReviewSample>{
  const query=new URLSearchParams(params);query.set("section",section);
  const key=query.toString(),cached=requests.get(key);
  if(cached&&(cached.pending||cached.expires>Date.now()))return cached.value;
  if(requests.size>=100)requests.delete(requests.keys().next().value!);
  const entry={expires:0,pending:true,value:null as unknown as Promise<ReviewSample>};
  entry.value=fetch(`/dev/reader-design-review/live/context?${key}`,{cache:"no-store",signal:AbortSignal.timeout(45_000)})
    .then(async response=>{
      if(response.status===409)throw new PreviewSlateChanged();
      if(!response.ok)throw Error("Reader evidence unavailable");
      const body=await response.json(),sample=body.sample as ReviewSample|undefined;
      if(!sample||sample.game.id!==query.get("game")||sample.asOf!==query.get("asOf")||(sample.game.lockedAt??"none")!==query.get("lock"))throw Error("Reader version mismatch");
      entry.pending=false;entry.expires=Date.now()+30_000;
      return sample;
    }).catch(error=>{if(requests.get(key)===entry)requests.delete(key);throw error});
  requests.set(key,entry);
  return entry.value;
}
/** Stats must describe the same source sample; they cannot swap the market DTO. */
export function statsMatchMarket(market:ReviewSample,stats:ReviewSample):boolean{
  return stats.game.id===market.game.id&&stats.asOf===market.asOf&&stats.game.lockedAt===market.game.lockedAt&&stats.payloadSha256===market.payloadSha256;
}
