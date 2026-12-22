import { GET as existingChart } from "@/app/api/lab/prediction-market/route";
import { readPublishedPredictionMarketGame } from "@/lib/services/dailyEdge/predictionMarketDisplayFeed";
import { PREDICTION_MARKET_TARGETS, type PredictionMarketSport } from "@/lib/providers/owls/owlsPredictionMarkets";
import { withReadOnlyPreview } from "../readOnly";
export const dynamic="force-dynamic";
/** Same native chart handler and contracts; only the local review entry differs. */
export async function GET(request:Request){
 if(process.env.NODE_ENV!=="development")return new Response(null,{status:404});
 return withReadOnlyPreview(async()=>{
  const url=new URL(request.url),q=url.searchParams,sport=q.get("sport")??"",event=Number(q.get("event"));
  if(!Object.hasOwn(PREDICTION_MARKET_TARGETS,sport)||!Number.isSafeInteger(event)||event<=0)return new Response(null,{status:400});
  const game=await readPublishedPredictionMarketGame(sport as PredictionMarketSport,event).catch(()=>null);
  if(!game||game.awayTeam!==q.get("away")||game.homeTeam!==q.get("home")||Date.parse(game.gameStartAt??"")!==Date.parse(q.get("start")??""))return new Response(null,{status:404});
  url.pathname="/api/lab/prediction-market";
  return existingChart(new Request(url));
 });
}
