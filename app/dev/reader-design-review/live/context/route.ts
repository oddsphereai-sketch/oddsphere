import { LIVE_READER_SPORTS, loadLiveSample, LiveVersionMismatch } from "../liveData";
import { withReadOnlyPreview } from "../readOnly";
import type { ReviewSport } from "../../contracts";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 if(process.env.NODE_ENV!=="development")return new Response(null,{status:404});
 const started=performance.now();
 const query=new URL(request.url).searchParams,sport=query.get("sport")??"",game=query.get("game")??"",asOf=query.get("asOf")??undefined,sourceToken=query.get("source")??undefined,lock=query.get("lock")??undefined,section=query.get("section")??"stats";
 if(section!=="market"&&section!=="stats")return new Response(null,{status:400});
 if(sourceToken&&!/^[0-9]{1,12}$/.test(sourceToken))return new Response(null,{status:400});
 if(lock!==undefined&&lock!=="none"&&!Number.isFinite(Date.parse(lock)))return new Response(null,{status:400});
 if(asOf&&!Number.isFinite(Date.parse(asOf)))return new Response(null,{status:400});
 if(!LIVE_READER_SPORTS.includes(sport as ReviewSport)||!game||game.length>120||!/^[a-zA-Z0-9:_-]+$/.test(game))return new Response(null,{status:400});
 try{const sample=await withReadOnlyPreview(()=>loadLiveSample(sport as ReviewSport,game,asOf,lock,section,sourceToken));return Response.json(sample?{sample}:{error:"Game is not in the current published slate"},{status:sample?200:404,headers:{"Cache-Control":"no-store","Server-Timing":`reader;dur=${(performance.now()-started).toFixed(1)}`}})}
 catch(error){if(error instanceof LiveVersionMismatch)return Response.json({error:"published_slate_changed",asOf:error.asOf,lock:error.lockedAt??"none"},{status:409});return Response.json({error:"Current reader evidence unavailable"},{status:503})}
}
