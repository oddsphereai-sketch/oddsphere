import { createHash } from "node:crypto";
import { supabase } from "@/lib/db/supabase";
import { loadPublishedDailyEdgeSnapshot } from "../../experience-preview/previewData";
import type { DailyEdgeGameDto, DailyEdgeResponse } from "@/app/lab/lib/labTypes";
import type { ReviewSample, ReviewSport } from "../contracts";
import { nativeStoredAvailability } from "../site/storedAvailability";
import { previewRead } from "./readOnly";
import {recalledLiveBoard} from "./snapshotRegistry";
import { attachLiveStats } from "./liveStats";
export const LIVE_READER_SPORTS = ["nfl","cfb","nba","cbb","nhl","mlb","wnba","soccer","ucl"] as const;
export class LiveVersionMismatch extends Error {
 constructor(readonly asOf:string,readonly lockedAt:string|null){super("published_slate_changed")}
}
const hash=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
export async function readLiveGame(sport:ReviewSport,id:string,expectedAsOf?:string,expectedLock?:string,sourceToken?:string):Promise<{game:DailyEdgeGameDto;asOf:string;history:ReviewSample["history"];availability:ReviewSample["availability"]}|null>{
 return previewRead(`game:page-source-v3:${sourceToken??"latest"}:${sport}:${id}:${expectedAsOf??"current"}:${expectedLock??"any"}`,15_000,async()=>{
  let board:DailyEdgeResponse,history:ReviewSample["history"]={},availability:ReviewSample["availability"]=null;
  const pageSource=sourceToken?recalledLiveBoard(sport,expectedAsOf,sourceToken):null;
  if(sourceToken&&!pageSource)throw new LiveVersionMismatch(expectedAsOf??"",expectedLock&&expectedLock!=="none"?expectedLock:null);
  if(pageSource){board=pageSource.snapshot;history=pageSource.context.history;availability=pageSource.context.availability[id]??pageSource.context.availability[id.replace(/^(nfl|cfb)-/,"")]??null;}else if(sport==="nfl"){
   const season=Number(process.env.NFL_FORWARD_SEASON??"2026"),{resolveNflForwardWeek}=await import("@/lib/services/football/nflForwardWeekSelection");
   const week=resolveNflForwardWeek({season,configuredWeek:Number(process.env.NFL_FORWARD_WEEK??"1")});
   const fixture=await (await import("@/lib/services/football/nflMemberReader")).readCachedNflMemberFixture(season,week);
   if(!fixture)return null;board=fixture.snapshot;history=fixture.history;availability=fixture.availability?.[id]??null;
  }else if(sport==="cfb"){
   const fixture=await (await import("@/lib/services/football/cfbMemberReader")).readResilientCfbMemberFixture(Number(process.env.CFB_FORWARD_SEASON??"2026"));
   if(!fixture)return null;board=fixture.snapshot;history=fixture.history;availability=fixture.availability?.[id]??fixture.availability?.[id.replace(/^cfb-/,"")]??null;
  }else if(sport==="ucl"){
   const value=await (await import("@/lib/services/ucl/uclMemberSnapshotStore")).readCurrentUclMemberSnapshot();
   board=await (await import("@/lib/services/ucl/uclMemberSchedule")).readUclMemberBoard(value);
  }else if(sport==="soccer"){
   const value=await (await import("@/lib/services/epl/eplMemberSnapshotStore")).readCurrentEplMemberSnapshot();if(!value)return null;board=value;
  }else board=await loadPublishedDailyEdgeSnapshot(sport);
  const indexed=board.games.find(game=>game.id===id);if(!indexed)return null;
  let game=structuredClone(indexed);
  if(sport==="cbb"){
   const locked=pageSource?{...board,games:[game]}:await (await import("@/lib/services/cbb/cbbMemberReader")).overlayCbbLockedMemberGames({...board,games:[game]});
   const context={...board,games:board.games.map(row=>row.id===id?locked.games[0]!:row)};
   const detailed=await (await import("@/lib/services/cbb/cbbReaderMarketEvidence")).overlayCbbReaderMarketEvidence(context,{gameIds:[id]});
   game=detailed.games.find(row=>row.id===id)!;
  }
  return {game,asOf:board.as_of,history,availability:availability??nativeStoredAvailability(game)};
 });
}
export async function loadLiveSample(sport:ReviewSport,id:string,expectedAsOf?:string,expectedLock?:string,section:"market"|"stats"="stats",sourceToken?:string):Promise<ReviewSample|null>{
 return previewRead(`sample:page-source-v3:${sourceToken??"latest"}:${section}:${sport}:${id}:${expectedAsOf??"current"}:${expectedLock??"any"}`,30_000,async()=>{
  const source=await readLiveGame(sport,id,expectedAsOf,expectedLock,sourceToken);if(!source)return null;
  if(expectedAsOf&&source.asOf!==expectedAsOf||expectedLock!==undefined&&(source.game.lockedAt??"none")!==expectedLock)throw new LiveVersionMismatch(source.asOf,source.game.lockedAt);
  const before=hash(source.game),at=new Date().toISOString();
  const sample:ReviewSample={id,label:"Current published game",game:source.game,asOf:source.asOf,sourceGeneratedAt:source.asOf,sourceKey:"Current authoritative published member reader",payloadSha256:before,history:source.history,availability:source.availability};
  if(section==="stats")await attachLiveStats(sample,sport,at);
  if(sample.nflContext){
   const {nflPlayerPropsSettlementTeamKey:teamKey}=await import("@/lib/services/football/nflPlayerPropsSettlementIdentity");
   const teams=new Set([source.game.awayTeam,source.game.homeTeam].map(teamKey)),context=sample.nflContext;
   const games=context.games.filter(row=>teams.has(teamKey(row.awayTeam))||teams.has(teamKey(row.homeTeam))),ids=new Set(games.map(row=>row.gameId));
   sample.nflContext={...context,games,teamStats:context.teamStats.filter(row=>ids.has(row.gameId)),quarterbacks:context.quarterbacks.filter(row=>ids.has(row.gameId))};
  }
  if(hash(source.game)!==before)throw Error("Live stats changed the original published game");
  return sample;
 });
}
export { supabase };
