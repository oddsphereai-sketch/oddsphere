import { LIVE_READER_SPORTS, readLiveGame, LiveVersionMismatch } from "../liveData";
import { withReadOnlyPreview } from "../readOnly";
import type { ReviewSport } from "../../contracts";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 if(process.env.NODE_ENV!=="development")return new Response(null,{status:404});
 const query=new URL(request.url).searchParams,sport=query.get("sport")??"",game=query.get("game")??"",asOf=query.get("asOf")??undefined,sourceToken=query.get("source")??undefined,lock=query.get("lock")??undefined;
 if(sourceToken&&!/^[0-9]{1,12}$/.test(sourceToken))return new Response(null,{status:400});
 if(lock!==undefined&&lock!=="none"&&!Number.isFinite(Date.parse(lock)))return new Response(null,{status:400});
 if(asOf&&!Number.isFinite(Date.parse(asOf)))return new Response(null,{status:400});
 if(!LIVE_READER_SPORTS.includes(sport as ReviewSport)||!game||game.length>120||!/^[a-zA-Z0-9:_-]+$/.test(game))return new Response(null,{status:400});
 try{const source=await withReadOnlyPreview(()=>readLiveGame(sport as ReviewSport,game,asOf,lock,sourceToken));if(source&&(asOf&&source.asOf!==asOf||lock!==undefined&&(source.game.lockedAt??"none")!==lock))return Response.json({error:"published_slate_changed",asOf:source.asOf,lock:source.game.lockedAt??"none"},{status:409});return Response.json(source?{game:source.game,availability:source.availability,asOf:source.asOf}:{game:null},{status:source?200:404,headers:{"Cache-Control":"no-store"}})}
 catch(error){if(error instanceof LiveVersionMismatch)return Response.json({error:"published_slate_changed",asOf:error.asOf,lock:error.lockedAt??"none"},{status:409});return Response.json({game:null},{status:503})}
}
