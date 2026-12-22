import type {ComponentProps} from "react";
import type ActualDailyEdgePreview from "../../experience-preview/ActualDailyEdgePreview";
import type {DailyEdgeResponse} from "@/app/lab/lib/labTypes";
import type {ReviewSport} from "../contracts";
export type PreviewSourceContext={history:ComponentProps<typeof ActualDailyEdgePreview>["history"];availability:NonNullable<ComponentProps<typeof ActualDailyEdgePreview>["initialAvailability"]>};
type Entry={sport:ReviewSport;expires:number;snapshot:DailyEdgeResponse;context:PreviewSourceContext};
const runtime=globalThis as typeof globalThis&{__oddspherePrivateReaderSequence?:number;__oddspherePrivateReaderBoardsV3?:Map<string,Entry>};
const entries=()=>runtime.__oddspherePrivateReaderBoardsV3??=new Map<string,Entry>();
/** Each rendered page owns an immutable copy, including independently updated locks. */
export function rememberLiveBoard(sport:ReviewSport,snapshot:DailyEdgeResponse,context:PreviewSourceContext):string{
 if(process.env.NODE_ENV!=="development")throw Error("Private reader source registry is development-only");
 const cache=entries(),now=Date.now();for(const [key,value]of cache)if(value.expires<=now)cache.delete(key);
 if(cache.size>=16)cache.delete(cache.keys().next().value!);
 const token=String(runtime.__oddspherePrivateReaderSequence=(runtime.__oddspherePrivateReaderSequence??0)+1);
 cache.set(token,{sport,expires:now+120_000,...structuredClone({snapshot,context})});
 return token;
}
export function recalledLiveBoard(sport:ReviewSport,asOf:string|undefined,token:string|undefined){
 if(process.env.NODE_ENV!=="development"||!asOf||!token)return null;
 const cache=entries(),entry=cache.get(token);if(!entry)return null;
 if(entry.expires<=Date.now()){cache.delete(token);return null}
 if(entry.sport!==sport||entry.snapshot.as_of!==asOf)return null;
 return structuredClone({snapshot:entry.snapshot,context:entry.context});
}
