import { supabase } from "@/lib/db/supabase";
import type { ReviewSample } from "@/app/lab/components/daily-edge/reader/contracts";
import { readerStatsRead } from "./statsCache";
import { nhlReaderStats, goalieName } from "@/app/lab/components/daily-edge/reader/nhlReaderStats";
import { bdlRows } from "./liveStats";

export async function attachNhlStats(sample:ReviewSample,season:number){
 const key=process.env.BALLDONTLIE_API_KEY;if(!key)return;
 const {fetchEspnNhlSlateAvailability}=await import("@/lib/services/nhl/espnNhlAvailability");
 const {fetchBdlNhlRosters,fetchBdlNhlTeamMetrics}=await import("@/lib/providers/nhl/_ballDontLieNhlClient");
 const date=new Date(sample.game.gameStartAt!).toLocaleDateString("en-CA",{timeZone:"America/New_York"}),teams=[sample.game.awayTeam,sample.game.homeTeam];
 const reports=await readerStatsRead(`nhl-availability:${date}`,300_000,()=>fetchEspnNhlSlateAvailability(date));
 const report=reports?.find(r=>r.awayTeam===teams[0]&&r.homeTeam===teams[1]);
 if(report)sample.availability={...report,source:String(report.source)};
 const [rosters,injuries,metrics,moneyPuck]=await Promise.all([
  readerStatsRead(`nhl-rosters:${season}:${teams.slice().sort()}`,900_000,async()=>Array.from((await fetchBdlNhlRosters(season,teams,key)).entries())),
  readerStatsRead("nhl-injuries",300_000,async()=>({retrievedAt:new Date().toISOString(),body:{data:await bdlRows("nhl/v1/player_injuries",{})}})),
  readerStatsRead(`nhl-metrics:${season}`,900_000,async()=>({retrievedAt:new Date().toISOString(),season,teams:Object.fromEntries(await fetchBdlNhlTeamMetrics(season,key))})),
  readerStatsRead(`nhl-moneypuck:${season}`,900_000,async()=>{const r=await supabase.from("nhl_goalie_stats").select("player_name,team_abbr,season,season_type,situation,games_played,ice_time,x_goals,goals,fetched_at").eq("season",season).eq("season_type","regular").eq("situation","all");if(r.error)throw Error("Goalie stats unavailable");return r.data}),
 ]);
 const profiles=[];
 for(const published of report?.publishedGoalies??[]){
  const matches=new Map(rosters).get(published.team)?.filter(p=>p.positionCode==="G"&&goalieName(p.fullName)===goalieName(published.name))??[];
  if(matches.length!==1)continue;
  const player=matches[0];
  const stats=await readerStatsRead(`nhl-goalie:${season}:${player.id}`,900_000,()=>bdlRows(`nhl/v1/players/${player.id}/season_stats`,{season:String(season),postseason:"false"}));
  profiles.push({player,published,stats});
 }
 type Args=Parameters<typeof nhlReaderStats>;
 sample.nhlReaderContext=nhlReaderStats(sample.game,{retrievedAt:new Date().toISOString(),season,profiles} as Args[1],injuries as unknown as Args[2],metrics as Args[3],moneyPuck as Args[4]);
}

export async function attachNflStats(sample:ReviewSample,season:number){
 const {readNflPlayerPropsCurrentSeasonState}=await import("@/lib/services/football/nflPlayerPropsCurrentSeasonState");
 const context=await readerStatsRead(`nfl-reader-context-v2:${season}`,60_000,async()=>{
  const state=await readNflPlayerPropsCurrentSeasonState({client:supabase,season});
  if(!state)return null;
  // The full props state exceeds the shared cache entry limit. Retain only
  // the descriptive football fields this reader uses, before caching.
  return {release:state.release,updatedAt:state.updatedAt,completeThroughWeek:state.completeThroughWeek,games:state.games,teamStats:state.teamStats,quarterbacks:state.stats.filter(r=>r.passing_attempts>0)};
 });if(!context)return;
 sample.nflContext=context;
 // Supplement only actual completed games since the durable season state.
 // The provider lookup changes descriptive Stats, never the original game DTO.
 try{
  const enriched=await readerStatsRead(`nfl-recent-boxes:${season}:${context.updatedAt}`,300_000,async()=>{
   const week=Math.min(18,context.completeThroughWeek+1),rows=await bdlRows("nfl/v1/games",{"seasons[]":String(season),"season_type[]":"2","weeks[]":String(week)});
   type Row={id:number;season:number;week:number;date:string;status_state:string;home_team_score:number;visitor_team_score:number;home_team:{abbreviation:string};visitor_team:{abbreviation:string}};
   const team=(s:string)=>({LAR:"LA",WSH:"WAS"}[s]??s),existing=new Set(context.games.map(g=>g.gameId));
   const games=(rows as unknown as Row[]).filter(g=>g.status_state==="final"&&!existing.has(String(g.id))&&Date.parse(g.date)<Date.now()&&Number.isFinite(g.home_team_score)&&Number.isFinite(g.visitor_team_score)).map(g=>({gameId:String(g.id),season:g.season,week:g.week,scheduledStart:g.date,status:"final",awayTeam:team(g.visitor_team.abbreviation),homeTeam:team(g.home_team.abbreviation),awayScore:g.visitor_team_score,homeScore:g.home_team_score}));
   if(!games.length)return context;
   const ids=games.map(g=>g.gameId),byId=new Map(games.map(g=>[g.gameId,g]));
   const [rawStats,rawTeams]=await Promise.all([bdlRows("nfl/v1/stats",{"game_ids[]":ids},20),bdlRows("nfl/v1/team_stats",{"game_ids[]":ids},8)]);
   type PlayerRow={game:{id:number};team:{abbreviation:string};player:{id:number;first_name:string;last_name:string};passing_attempts:number;passing_completions:number;passing_yards:number;passing_touchdowns?:number;passing_tds?:number;passing_interceptions:number;rushing_yards:number};
   const quarterbacks=(rawStats as unknown as PlayerRow[]).filter(r=>byId.has(String(r.game.id))&&r.passing_attempts>0&&[r.passing_attempts,r.passing_completions,r.passing_yards,r.rushing_yards].every(Number.isFinite)).map(r=>({gameId:String(r.game.id),playerId:String(r.player.id),team:team(r.team.abbreviation),playerName:[r.player.first_name,r.player.last_name].filter(Boolean).join(" "),passing_attempts:r.passing_attempts,passing_completions:r.passing_completions,passing_yards:r.passing_yards,rushing_yards:r.rushing_yards,passing_tds:r.passing_touchdowns??r.passing_tds??null,passing_interceptions:r.passing_interceptions}));
   const fields={totalYards:"total_yards",totalOffensivePlays:"total_offensive_plays",rushingYards:"rushing_yards",netPassingYards:"net_passing_yards",thirdDownConversions:"third_down_conversions",thirdDownAttempts:"third_down_attempts",turnovers:"turnovers",firstDowns:"first_downs",sacksAllowed:"sacks_allowed",redZoneScores:"red_zone_scores",redZoneAttempts:"red_zone_attempts",fourthDownConversions:"fourth_down_conversions",fourthDownAttempts:"fourth_down_attempts",possessionTimeSeconds:"possession_time_seconds"};
   type TeamRow={game:{id:number};team:{abbreviation:string};[key:string]:unknown};
   const teamStats=(rawTeams as unknown as TeamRow[]).filter(r=>byId.has(String(r.game.id))).map(r=>({gameId:String(r.game.id),team:team(r.team.abbreviation),...Object.fromEntries(Object.entries(fields).map(([key,source])=>[key,typeof r[source]==="number"?r[source]:null]))}));
   return {...context,updatedAt:new Date().toISOString(),games:[...context.games,...games],teamStats:[...context.teamStats,...teamStats],quarterbacks:[...context.quarterbacks,...quarterbacks]};
  });
  sample.nflContext=enriched as ReviewSample["nflContext"];
 }catch{/* Durable season state remains available during optional feed outages. */}
 // Descriptive missing-field repair only; the season state and game stay literal.
 try {
  const {nflPassingOutcomePlayerIds,supplementNflPassingOutcomes}=await import("@/app/lab/components/daily-edge/reader/nflPassingOutcomes");
  const ids=nflPassingOutcomePlayerIds(sample);
  if(ids.length){
   const rows=await readerStatsRead(`nfl-reader-passing-outcomes:r1:${season}:${context.updatedAt}:${ids.join(",")}`,900_000,
    ()=>bdlRows("nfl/v1/stats",{"seasons[]":String(season),"player_ids[]":ids},2));
   sample.nflContext=supplementNflPassingOutcomes(sample,season,rows);
  }
 }catch{/* Incomplete outcomes remain absent; the card cannot publish a partial total. */}
}
