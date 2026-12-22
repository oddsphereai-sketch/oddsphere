import {createHash} from "node:crypto";
import {attachLiveStats} from "./liveStats";
import {readPublishedReaderGame} from "./publishedGame";
import type {ReviewSample,ReviewSport} from "@/app/lab/components/daily-edge/reader/contracts";
import type {ReaderStatsSupplement} from "@/app/lab/components/daily-edge/reader/statsSupplement";
const hash=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
export async function readReaderStats(sport:ReviewSport,id:string,start:string,lock:string,competition?:string){
 const source=await readPublishedReaderGame(sport,id,competition);if(!source)return {status:404 as const};
 if(source.game.gameStartAt!==start||(source.game.lockedAt??"none")!==lock)return {status:409 as const};
 const original=hash(source.game),at=new Date().toISOString();
 const sample:ReviewSample={id,label:"Published game",game:source.game,asOf:source.asOf,sourceGeneratedAt:source.asOf,sourceKey:"Published member game",payloadSha256:original,history:{},availability:source.availability};
 // World Cup must never inherit club competition histories or providers.
 if(competition!=="world_cup")await attachLiveStats(sample,sport,at);
 if(sample.nflContext){
  const {nflPlayerPropsSettlementTeamKey:key}=await import("@/lib/services/football/nflPlayerPropsSettlementIdentity");
  const teams=new Set([source.game.awayTeam,source.game.homeTeam].map(key)),c=sample.nflContext;
  const games=c.games.filter(row=>teams.has(key(row.awayTeam))||teams.has(key(row.homeTeam))),ids=new Set(games.map(row=>row.gameId));
  sample.nflContext={...c,games,teamStats:c.teamStats.filter(row=>ids.has(row.gameId)),quarterbacks:c.quarterbacks.filter(row=>ids.has(row.gameId))};
 }
 if(hash(source.game)!==original)throw Error("Stats mutated a published prediction");
 const {history,historyNotice,availability,nflContext,cfbContext,cfbPassingContext,nhlReaderContext,seasonTeamStats}=sample;
 return {status:200 as const,body:{id,start,lock,retrievedAt:at,supplement:{history,historyNotice,availability,nflContext,cfbContext,cfbPassingContext,nhlReaderContext,seasonTeamStats} satisfies ReaderStatsSupplement}};
}
