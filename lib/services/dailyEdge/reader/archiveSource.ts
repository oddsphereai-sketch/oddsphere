import {supabase} from "@/lib/db/supabase";
import {assembleArchivedReader} from "./archiveReader";
import {dailyEdgeSnapshotKey,readLabResponseSnapshot} from "@/lib/services/labResponseSnapshots";
import type {DailyEdgeResponse} from "@/app/lab/lib/labTypes";
const DATES={mlb:["2026-10-27","2026-10-28"],wnba:["2026-10-29","2026-10-31"]} as const;
/** SELECT-only offseason QA. Never falls back to a paid feed or model assembler. */
export async function readArchivedReader(sport:"mlb"|"wnba",requested?:string){
 const dates:readonly string[]=DATES[sport],date=dates.includes(requested??"")?requested!:dates.at(-1)!;
 const gameRead=await supabase.from("games").select("*").eq("sport",sport).eq("slate_date",date);
 if(gameRead.error||!gameRead.data?.length)throw Error("Stored archive games unavailable");
 const games=gameRead.data,ids=games.map(g=>g.id),teamIds=[...new Set(games.flatMap(g=>[g.away_team_id,g.home_team_id]))],at=new Date().toISOString();
 const [records,teams,history]=await Promise.all([
  supabase.from("prediction_records").select("id,game_id,market,pick,side,line_value,odds_american,model_probability,market_probability,edge,play_grade,no_bet,no_bet_reason,confidence,locked_at,snapshot_json").in("game_id",ids).not("locked_at","is",null),
  supabase.from("teams").select("id,abbreviation,name,logo_url").eq("sport",sport),
  supabase.from("games").select("*").eq("sport",sport).eq("season",games[0].season).lt("game_date",games.map(g=>g.game_date).sort().at(-1)!).or(`home_team_id.in.(${teamIds}),away_team_id.in.(${teamIds})`).order("game_date",{ascending:false}).limit(500),
 ]);
 if(records.error||teams.error||history.error)throw Error("Stored archive evidence unavailable");
 const inputs:Record<string,unknown>={
  [`offseason-${sport}-records`]:records.data,[`offseason-${sport}-games`]:games,[`offseason-${sport}-teams`]:teams.data,[`offseason-${sport}-history-source`]:{retrievedAt:at,rows:history.data},
 };
 if(sport==="mlb"){
  const pitcherIds=[...new Set(games.flatMap(g=>[g.away_pitcher_id,g.home_pitcher_id]).filter(Boolean))];
  const pitchers=await supabase.from("players").select("id,full_name").in("id",pitcherIds);
  if(pitchers.error)throw Error("Stored starter identities unavailable");inputs["offseason-mlb-pitchers"]={rows:pitchers.data};
 }else{
  const key=dailyEdgeSnapshotKey({sport,requestedDate:date,allowStale:false,copyPreview:false});
  const stored=await readLabResponseSnapshot<DailyEdgeResponse>(key,"fresh")??await readLabResponseSnapshot<DailyEdgeResponse>(key,"stale");
  if(stored)inputs["wnba-native-archive"]={retrievedAt:stored.generatedAt,payload:stored.payload};
  else {
   // Older archives predate stored response snapshots. The existing native
   // reader may assemble only from database SELECTs inside this guard.
   const {withDatabaseArchiveReads}=await import("./archiveReadOnly");
   const payload=await withDatabaseArchiveReads(async()=>{
    const {loadDailyEdgeSnapshot}=await import("@/app/dev/experience-preview/previewData");
    return loadDailyEdgeSnapshot("wnba",date);
   });
   inputs["wnba-native-archive"]={retrievedAt:at,payload};
  }
 }
 const data=await assembleArchivedReader(sport,async name=>{if(!(name in inputs))throw Error("Unrecognized archive source");return inputs[name]},date);
 return {...data,sport,dates};
}
