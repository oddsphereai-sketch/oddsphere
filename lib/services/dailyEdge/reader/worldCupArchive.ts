import {createHash} from "node:crypto";
import {supabase} from "@/lib/db/supabase";
import {withDatabaseArchiveReads} from "./archiveReadOnly";
import {literalMlbMarket,type OriginalArchiveRecord} from "./archiveReader";
import type {ReviewSample} from "@/app/lab/components/daily-edge/reader/contracts";
import type {DailyEdgeResponse} from "@/app/lab/lib/labTypes";
/** The native legacy assembler changes some historical grade labels. Render
 * original rows literally for this review; never modify the stored records. */
export async function readWorldCupArchivedReader(){
 return withDatabaseArchiveReads(async()=>{
  const {loadDailyEdgeSnapshot}=await import("@/app/dev/experience-preview/previewData");
  const date="2026-07-19",native=await loadDailyEdgeSnapshot("soccer",date),original=native.games.find(g=>g.external_id===177);
  if(!original)throw Error("World Cup final reader unavailable");
  const [games,records]=await Promise.all([
   supabase.from("games").select("id,external_id,away_team_id,home_team_id").eq("sport","soccer").eq("external_id",177).eq("slate_date",date),
   supabase.from("prediction_records").select("id,game_id,market,pick,side,line_value,odds_american,model_probability,market_probability,edge,play_grade,no_bet,no_bet_reason,confidence,locked_at,snapshot_json").eq("game_id",31913).not("locked_at","is",null),
  ]);
  if(games.error||games.data?.length!==1||games.data[0].id!==31913||records.error||records.data?.length!==4)throw Error("Original tournament lock identity missing");
  const teams=await supabase.from("teams").select("id,abbreviation,league").in("id",[games.data[0].away_team_id,games.data[0].home_team_id]);
  if(teams.error||teams.data?.length!==2||teams.data.some(t=>t.league!=="fifa_world_cup"))throw Error("Tournament identity mismatch");
  const rows=records.data as OriginalArchiveRecord[],before=JSON.stringify(rows),byMarket=new Map(rows.map(r=>[r.market,r]));
  if(rows.some(r=>r.locked_at!==original.lockedAt||r.snapshot_json.competition!=="fifa_world_cup"))throw Error("Original tournament locks disagree");
  const market=(name:string)=>{const row=byMarket.get(name);if(!row)throw Error("Original tournament market missing");const m=literalMlbMarket(row,original.awayTeam,original.homeTeam,177);
   m.pick=({yes:"Yes",no:"No",draw:"Draw",home_or_away:`${original.homeTeam} or ${original.awayTeam}`,home_or_draw:`${original.homeTeam} or Draw`,away_or_draw:`${original.awayTeam} or Draw`} as Record<string,string>)[m.pick??""]??m.pick;
   return m};
  const total=market("total"),model=byMarket.get("total")!.snapshot_json.model as {expected_total?:number};
  total.modelTotal=typeof model.expected_total==="number"?model.expected_total:null;
  const game={...original,markets:{moneyline:market("match_result"),total,first_inning:market("btts")},soccerDoubleChanceMarket:market("double_chance"),breakdown:{...original.breakdown,modelBreakdown:null}};
  const snapshot:DailyEdgeResponse={...native,games:[game]};
  const [past,identities]=await Promise.all([
   supabase.from("games").select("id,game_date,away_team_id,home_team_id,away_score,home_score,status").eq("sport","soccer").eq("season",2026).lt("game_date",game.lockedAt!).in("status",["final","FINAL","completed","STATUS_FINAL"]).or(`home_team_id.in.(${games.data[0].away_team_id},${games.data[0].home_team_id}),away_team_id.in.(${games.data[0].away_team_id},${games.data[0].home_team_id})`).order("game_date",{ascending:false}).limit(100),
   supabase.from("teams").select("id,abbreviation").eq("sport","soccer").eq("league","fifa_world_cup"),
  ]);
  if(past.error||identities.error)throw Error("Tournament history unavailable");
  const names=new Map(identities.data?.map(t=>[t.id,t.abbreviation])),history:ReviewSample["history"]={};
  for(const side of ["away","home"] as const){const team=games.data[0][`${side}_team_id`];history[game[`${side}Team`]]=(past.data??[]).filter(g=>g.id!==31913&&names.has(g.away_team_id)&&names.has(g.home_team_id)&&(g.away_team_id===team||g.home_team_id===team)&&typeof g.away_score==="number"&&typeof g.home_score==="number").slice(0,10).map(g=>{const home=g.home_team_id===team,pf=(home?g.home_score:g.away_score)!,pa=(home?g.away_score:g.home_score)!;return {date:g.game_date,opponent:names.get(home?g.away_team_id:g.home_team_id)!,runsFor:pf,runsAgainst:pa,totalRuns:pf+pa,firstInningRuns:null,won:pf>pa,drawn:pf===pa}})}
  const sample:ReviewSample={id:game.id,label:"Original World Cup final",game,asOf:game.lockedAt!,sourceKey:"Original World Cup final locked records",sourceGeneratedAt:game.lockedAt!,payloadSha256:createHash("sha256").update(before).digest("hex"),history,availability:null,originalRecords:rows,historyNotice:"Stored tournament results before the original lock. Regulation-time Match Result and BTTS are separate from advancement and penalties."};
  if(JSON.stringify(rows)!==before)throw Error("Original tournament lock mutated");
  return {snapshot,history,samples:[sample],sport:"soccer" as const,dates:[date],sourceKey:sample.sourceKey};
 });
}
