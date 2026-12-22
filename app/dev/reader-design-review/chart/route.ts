import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { GET as readExistingPredictionMarket } from "@/app/api/lab/prediction-market/route";
import type { DailyEdgeResponse } from "@/app/lab/lib/labTypes";

export const dynamic = "force-dynamic";
/** Local review adapter for the EXISTING read-only handler. Its response,
 * contract rules, historical bounds and native chart stay unchanged. */
export async function GET(request: Request): Promise<Response> {
  if (process.env.NODE_ENV !== "development") return new Response(null, { status:404 });
  const query = new URL(request.url).searchParams, sport = query.get("sport");
  if (!sport || !["nfl","cfb","nba","cbb","nhl","mlb","wnba","soccer","ucl"].includes(sport)) return new Response(null,{status:400});
  const event = Number(query.get("event"));
  if (!Number.isSafeInteger(event) || event <= 0) return new Response(null,{status:400});
  const raw = JSON.parse(await readFile(join(process.cwd(), "ops-local/learning-lab/reader-design-review-20261220",`${sport}-stored.json`),"utf8"));
  const snapshot = (raw.payload.fixture?.snapshot ?? raw.payload) as DailyEdgeResponse;
  const game = snapshot.games.find(game => game.external_id === event);
  if (!game || game.awayTeam !== query.get("away") || game.homeTeam !== query.get("home") || Date.parse(game.gameStartAt ?? "") !== Date.parse(query.get("start") ?? "")) return new Response(null,{status:404});
  const target = new URL("/api/lab/prediction-market",request.url);
  target.search = query.toString();
  return readExistingPredictionMarket(new Request(target));
}
