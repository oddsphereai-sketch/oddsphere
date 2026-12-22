import { supabase } from "@/lib/db/supabase";
import type { ReviewSample, ReviewSport } from "@/app/lab/components/daily-edge/reader/contracts";
const isRecordedFinal=(status:string)=>["final","completed","off"].includes(status.trim().toLowerCase().replace(/^status_/,""));
import { cfbStatsGames } from "@/app/lab/components/daily-edge/reader/cfbStats";
import { readerStatsRead } from "./statsCache";
import { nbaSeasonStats } from "@/app/lab/components/daily-edge/reader/nbaSeasonStats";
import { collegeSeasonStats, type CollegeSeasonCapture } from "@/app/lab/components/daily-edge/reader/collegeSeasonStats";
import { collegePassingStats, type CollegePassingCapture } from "@/app/lab/components/daily-edge/reader/collegePassingStats";
import { attachNhlStats, attachNflStats } from "./sportStats";
export async function bdlRows(path:string,params:Record<string,string|string[]>,maxPages=8){
 if(/^(mlb|wnba)\//i.test(path))throw Error("Offseason paid stats are disabled");
 const key=process.env.BALLDONTLIE_API_KEY;if(!key)throw Error("Stats credential unavailable");
 const rows:Record<string,unknown>[]=[],seen=new Set<string>();let cursor:string|undefined;
 for(let page=0;page<maxPages;page++){
  const url=new URL(`https://api.balldontlie.io/${path}`);for(const [key,value] of Object.entries(params))for(const v of Array.isArray(value)?value:[value])url.searchParams.append(key,v);
  url.searchParams.set("per_page","100");if(cursor)url.searchParams.set("cursor",cursor);
  const response=await fetch(url,{headers:{Authorization:key},signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error(`Stats feed HTTP ${response.status}`);
  const body=await response.json();if(!Array.isArray(body.data))throw Error("Invalid stats response");rows.push(...body.data);
  const next=body.meta?.next_cursor;if(next===null||next===undefined)return rows;
  cursor=String(next);if(seen.has(cursor))throw Error("Repeated stats cursor");seen.add(cursor);
 }
 throw Error("Stats pagination incomplete");
}
async function recentFinals(sample:ReviewSample,sport:ReviewSport,at:string){
 const g=sample.game;if(sport==="cbb"||sport==="nfl"||sport==="cfb")return;
 const storedSport=sport==="ucl"?"soccer":sport;
 const {EPL_EXTERNAL_ID_OFFSET}=await import("@/lib/services/epl/eplProductionPipeline");
 const {UCL_EXTERNAL_ID_OFFSET}=await import("@/lib/services/ucl/uclCompetitionContext");
 const offset=sport==="soccer"?EPL_EXTERNAL_ID_OFFSET:sport==="ucl"?UCL_EXTERNAL_ID_OFFSET:0;
 const event=await supabase.from("games").select("id,external_id,game_date,away_team_id,home_team_id,season").eq("sport",storedSport).eq("external_id",g.external_id+offset).eq("game_date",g.gameStartAt!).maybeSingle();
 if(event.error||!event.data)return;
 const selected=event.data;
 const ids=[event.data.away_team_id,event.data.home_team_id],cutoff=new Date(Math.min(Date.parse(at),Date.parse(g.gameStartAt!),Date.parse(g.lockedAt??at))).toISOString();
 const result=await supabase.from("games").select("id,external_id,game_date,season,away_team_id,home_team_id,away_score,home_score,first_inning_runs,status").eq("sport",storedSport).eq("season",event.data.season).lt("game_date",cutoff).in("status",["final","FINAL","STATUS_FINAL","completed","COMPLETED","OFF","off"]).or(`home_team_id.in.(${ids}),away_team_id.in.(${ids})`).order("game_date",{ascending:false}).limit(200);
 if(result.error||!result.data)return;
 const rows=result.data.filter(r=>r.id!==selected.id&&isRecordedFinal(r.status)&&typeof r.home_score==="number"&&typeof r.away_score==="number"&&(!offset||r.external_id>=offset&&r.external_id<offset+10_000_000));
 const teamIds=[...new Set(rows.flatMap(r=>[r.home_team_id,r.away_team_id]))],teams=await supabase.from("teams").select("id,abbreviation,league").eq("sport",storedSport).in("id",teamIds);
 if(teams.error)return;
 const byId=new Map(teams.data?.map(t=>[t.id,t]));
 const expected=sport==="soccer"?"english_premier_league":sport==="ucl"?"uefa_champions_league":null;
 if(expected&&ids.some(id=>byId.get(id)?.league!==expected))return;
 sample.history={};for(const [i,side]of (["away","home"]as const).entries())sample.history[g[`${side}Team`]]=rows.filter(r=>r.home_team_id===ids[i]||r.away_team_id===ids[i]).slice(0,10).map(r=>{const home=r.home_team_id===ids[i],pf=home?r.home_score:r.away_score,pa=home?r.away_score:r.home_score;return {date:r.game_date,opponent:byId.get(home?r.away_team_id:r.home_team_id)?.abbreviation??"Recorded opponent",runsFor:pf,runsAgainst:pa,totalRuns:pf+pa,firstInningRuns:r.first_inning_runs,won:pf>pa,drawn:pf===pa}});
 sample.historyNotice=`Completed results before this matchup · retrieved ${at.slice(0,10)}. Separate from original locked model evidence.`;
}
export async function attachLiveStats(sample:ReviewSample,sport:ReviewSport,at:string){
 // No paid MLB/WNBA feed is touched. Original stored matchup stats still render.
 if(sport==="mlb"||sport==="wnba")return;
 const g=sample.game,year=new Date(g.gameStartAt??at),season=year.getUTCFullYear()-((["nba","cbb","nhl"].includes(sport)&&year.getUTCMonth()<6||sport==="cfb"&&year.getUTCMonth()<2)?1:0);
 const safe=async(read:()=>Promise<unknown>)=>{try{await read()}catch{/* Optional source failures omit unavailable fields; forecasts remain intact. */}};
 await Promise.all([
  safe(()=>recentFinals(sample,sport,at)),
  safe(async()=>{if(sport==="nfl")await attachNflStats(sample,season)}),
  safe(async()=>{if(sport==="cfb"){const {readCfbCurrentAdvancedState}=await import("@/lib/services/football/cfbCurrentAdvancedState");const state=await readerStatsRead(`cfb-advanced:${season}`,60_000,()=>readCfbCurrentAdvancedState({client:supabase,season}));if(state){const games=[...new Map((["away","home"]as const).flatMap(side=>cfbStatsGames(sample,state,side,1000).map(row=>[row.game.sourceGameId,row.game]as const))).values()];sample.cfbContext={...state,games};}}}),
  safe(async()=>{
   if(g.lockState!=="open"||g.lockedAt||Date.parse(g.gameStartAt??"")<=Date.now())return;
   if(sport==="nba"){
    const source=await readerStatsRead(`nba-advanced:${season}`,900_000,async()=>{const {fetchNbaBdlTeamFeatureSnapshot}=await import("@/lib/services/nba/balldontlieNbaGoat");return fetchNbaBdlTeamFeatureSnapshot({season,seasonType:"regular",manifest:[{category:"general",type:"advanced",researchRole:"core"}],maxPagesPerFeature:2})});
    sample.seasonTeamStats=nbaSeasonStats(g,source);
   }
   if(sport==="cfb"||sport==="cbb"){
    const source=await readerStatsRead<CollegeSeasonCapture>(`${sport}-season:${season}`,900_000,async()=>({retrievedAt:new Date().toISOString(),season,complete:true,rows:await bdlRows(`${sport==="cfb"?"ncaaf":"ncaab"}/v1/team_season_stats`,{season:String(season)}) as CollegeSeasonCapture["rows"]}));
    sample.seasonTeamStats=collegeSeasonStats(g,source);
    if(sport==="cfb"){
     const {cfbProviderTeamMatches}=await import("@/lib/services/football/cfbProviderTeamIdentity");
     const ids=(["away","home"]as const).flatMap(side=>{const matches=source.rows.filter(r=>cfbProviderTeamMatches({observed:r.team.full_name,abbreviation:g[`${side}Team`],expectedName:g[`${side}TeamDisplayName`]}));return matches.length===1?[matches[0].team.id]:[];});
     if(ids.length===2){const pass=await readerStatsRead<CollegePassingCapture>(`cfb-passing:${season}:${ids.sort().join(",")}`,900_000,async()=>({retrievedAt:new Date().toISOString(),season,complete:true,requestedTeamIds:ids,rows:await bdlRows("ncaaf/v1/player_season_stats",{season:String(season),"team_ids[]":ids.map(String)},12) as CollegePassingCapture["rows"]}));sample.cfbPassingContext=collegePassingStats(g,pass);}
    }
   }
   if(sport==="nhl")await attachNhlStats(sample,season);
  }),
 ]);
}
