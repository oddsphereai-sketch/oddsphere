import {loadPublishedDailyEdgeSnapshot,loadDailyEdgeSnapshot} from "@/app/dev/experience-preview/previewData";
import type {DailyEdgeResponse} from "@/app/lab/lib/labTypes";
import type {ReviewSport,ReviewSample} from "@/app/lab/components/daily-edge/reader/contracts";
import {nativeStoredAvailability} from "@/app/lab/components/daily-edge/reader/storedAvailability";
export async function readPublishedReaderGame(sport:ReviewSport,id:string,competition?:string){
 let board:DailyEdgeResponse,availability:ReviewSample["availability"]=null;
 if(sport==="nfl"){
  const season=Number(process.env.NFL_FORWARD_SEASON??"2026"),{resolveNflForwardWeek}=await import("@/lib/services/football/nflForwardWeekSelection");
  const week=resolveNflForwardWeek({season,configuredWeek:Number(process.env.NFL_FORWARD_WEEK??"1")});
  const fixture=await (await import("@/lib/services/football/nflMemberReader")).readCachedNflMemberFixture(season,week);
  if(!fixture)return null;board=fixture.snapshot;availability=fixture.availability?.[id]??null;
 }else if(sport==="cfb"){
  const fixture=await (await import("@/lib/services/football/cfbMemberReader")).readResilientCfbMemberFixture(Number(process.env.CFB_FORWARD_SEASON??"2026"));
  if(!fixture)return null;board=fixture.snapshot;availability=fixture.availability?.[id]??fixture.availability?.[id.replace(/^cfb-/,"")]??null;
 }else if(sport==="ucl"){
  const value=await (await import("@/lib/services/ucl/uclMemberSnapshotStore")).readCurrentUclMemberSnapshot();
  board=await (await import("@/lib/services/ucl/uclMemberSchedule")).readUclMemberBoard(value);
 }else if(sport==="soccer"&&competition!=="world_cup"){
  const value=await (await import("@/lib/services/epl/eplMemberSnapshotStore")).readCurrentEplMemberSnapshot();if(!value)return null;board=value;
 }else if(sport==="soccer")board=await loadDailyEdgeSnapshot("soccer");
 else board=await loadPublishedDailyEdgeSnapshot(sport);
 let game=board.games.find(row=>row.id===id);if(!game)return null;
 if(sport==="cbb"){
  const source=await (await import("@/lib/services/cbb/cbbMemberReader")).overlayCbbLockedMemberGames({...board,games:[game]});
  game=source.games[0];
 }
 return game?{game,asOf:board.as_of,availability:availability??nativeStoredAvailability(game)}:null;
}
