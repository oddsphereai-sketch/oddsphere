import {canonicalNbaAbbreviation} from "@/lib/services/nba/espnNbaInjuries";
import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import type {ReviewSample} from "../contracts";
type Source={season:number;seasonType:string;fetchedAt:string;observations:Array<{abbreviation:string;season:number;seasonType:string;stats:Record<string,unknown>}>};
/** Current season facts remain separate from the original adjusted model ratings. */
export function nbaSeasonStats(game:DailyEdgeGameDto,source:Source):ReviewSample["seasonTeamStats"]|undefined {
 const at=Date.parse(source.fetchedAt),start=Date.parse(game.gameStartAt??"");
 if(!Number.isFinite(at)||!Number.isFinite(start)||!Number.isInteger(source.season))return;
 const startDate=new Date(start),gameSeason=startDate.getUTCFullYear()-(startDate.getUTCMonth()<6?1:0);
 if(game.sport!=="nba"||game.lockState!=="open"||game.lockedAt||source.season!==gameSeason||source.seasonType!=="regular"||at>=start)return;
 const teams=[game.awayTeam,game.homeTeam].map(team=>source.observations.filter(row=>canonicalNbaAbbreviation(row.abbreviation)===canonicalNbaAbbreviation(team)&&row.season===source.season&&row.seasonType===source.seasonType&&typeof row.stats.gp==="number"&&Number.isInteger(row.stats.gp)&&row.stats.gp>0));
 if(teams.some(rows=>rows.length>1)||teams.every(rows=>!rows.length))return;
 const compare=(key:string,label:string,percent=false,signed=false)=>{
  const values=teams.map(([row])=>{if(!row)return "";const value=row.stats[key];if(typeof value!=="number"||!Number.isFinite(value)||(!signed&&value<0)||(percent&&value>1)||(key==='gp'&&(!Number.isInteger(value)||value<=0)))return "";return percent?`${(value*100).toFixed(1)}%`:key==='gp'?String(value):value.toFixed(1)});
  return {label,away:values[0],home:values[1]};
 };
 const rows=([['pace','Pace · possessions / 48 min',false],['efg_pct','Effective field goal percentage',true],['tm_tov_pct','Turnover percentage',true],['oreb_pct','Offensive rebound percentage',true],['dreb_pct','Defensive rebound percentage',true],['gp','Season games',false]] as const).map(([key,label,percent])=>compare(key,label,percent)).filter(row=>row.away||row.home);
 const additionalGroups=[
  {title:"Season efficiency",rows:[compare('off_rating','Season offensive rating · per 100 possessions'),compare('def_rating','Season defensive rating · per 100 possessions'),compare('net_rating','Season net rating · per 100 possessions',false,true)]},
  {title:"Shooting & ball movement",rows:[compare('ts_pct','True shooting percentage',true),compare('ast_pct','Assist percentage',true),compare('ast_to','Assists / turnover'),compare('reb_pct','Total rebound percentage',true)]},
 ].map(group=>({...group,rows:group.rows.filter(row=>row.away||row.home)})).filter(group=>group.rows.length);
 if(!rows.length)return;
 return {source:"BALLDONTLIE · regular season",retrievedAt:source.fetchedAt,season:source.season,rows,additionalGroups};
}
