import {canonicalNbaAbbreviation} from "@/lib/services/nba/espnNbaInjuries";
import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import type {ReviewSample} from "../contracts";
type Source={season:number;seasonType:string;fetchedAt:string;observations:Array<{abbreviation:string;season:number;seasonType:string;stats:Record<string,unknown>}>};
/** Current season facts remain separate from the original adjusted model ratings. */
export function nbaSeasonStats(game:DailyEdgeGameDto,source:Source):ReviewSample["seasonTeamStats"]|undefined {
 const at=Date.parse(source.fetchedAt),start=Date.parse(game.gameStartAt??"");
 if(!Number.isFinite(at)||!Number.isFinite(start)||!Number.isInteger(source.season))return;
 if(game.sport!=="nba"||game.lockState==="locked"||source.seasonType!=="regular"||Date.parse(source.fetchedAt)>=Date.parse(game.gameStartAt??""))return;
 const teams=[game.awayTeam,game.homeTeam].map(team=>source.observations.filter(row=>canonicalNbaAbbreviation(row.abbreviation)===canonicalNbaAbbreviation(team)&&row.season===source.season&&row.seasonType===source.seasonType));
 if(teams.some(rows=>rows.length>1)||teams.every(rows=>!rows.length))return;
 const rows=([['pace','Pace · possessions / 48 min',false],['efg_pct','Effective field goal percentage',true],['tm_tov_pct','Turnover percentage',true],['oreb_pct','Offensive rebound percentage',true],['dreb_pct','Defensive rebound percentage',true],['gp','Season games',false]] as const).map(([key,label,percent])=>{
  const values=teams.map(([row])=>{if(!row)return "";const value=row.stats[key];if(typeof value!=="number"||!Number.isFinite(value)||value<0||(percent&&value>1))return "";return percent?`${(value*100).toFixed(1)}%`:key==='gp'?String(value):value.toFixed(1)});
  return {label,away:values[0],home:values[1]};
 }).filter(row=>row.away||row.home);
 if(!rows.length)return;
 return {source:"BALLDONTLIE · regular season",retrievedAt:source.fetchedAt,season:source.season,rows};
}
