import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import {cbbSplitTeamMatches} from "@/lib/cbb/exactSplitIdentity";
import {cfbProviderTeamMatches} from "@/lib/services/football/cfbProviderTeamIdentity";
import type {ReviewSample} from "../contracts";

export type CollegeSeasonCapture={retrievedAt:string;season:number;complete:boolean;rows:Array<{team:{id:number;full_name:string;college?:string};season:number;[key:string]:unknown}>};
/** Exact institutions only; a current season lookup never becomes locked evidence. */
export function collegeSeasonStats(game:DailyEdgeGameDto,source:CollegeSeasonCapture):ReviewSample["seasonTeamStats"]|undefined {
 const at=Date.parse(source.retrievedAt),start=Date.parse(game.gameStartAt??"");
 if(!["cfb","cbb"].includes(game.sport)||game.lockState!=="open"||game.lockedAt||!source.complete||!Number.isFinite(at)||!Number.isFinite(start)||at>=start)return;
 const date=new Date(start),gameSeason=date.getUTCFullYear()-(game.sport==="cbb"?date.getUTCMonth()<6?1:0:date.getUTCMonth()<2?1:0);
 if(source.season!==gameSeason)return;
 const teams=(["away","home"] as const).map(side=>source.rows.filter(row=>row.season===source.season&&Number.isInteger(row.team?.id)&&row.team.id>0&&typeof row.team.full_name==="string"&&(game.sport!=="cbb"||typeof row.games_played==="number"&&Number.isInteger(row.games_played)&&row.games_played>0)&&(game.sport==="cbb"?
  cbbSplitTeamMatches(row.team.full_name,game,side)||!!row.team.college&&cbbSplitTeamMatches(row.team.college,game,side):
  cfbProviderTeamMatches({observed:row.team.full_name,abbreviation:game[`${side}Team`],expectedName:game[`${side}TeamDisplayName`]}))));
 if(teams.some(rows=>rows.length>1)||teams.every(rows=>!rows.length)||teams[0][0]?.team.id===teams[1][0]?.team.id)return;
 const row=(key:string,label:string,percent=false,integer=false)=>{
  const values=teams.map(([team])=>{const value=team?.[key];if(typeof value!=="number"||!Number.isFinite(value)||value<0||(percent&&value>100)||(integer&&!Number.isInteger(value)))return "";return integer?String(value):`${value.toFixed(1)}${percent?"%":""}`;});
  return {label,away:values[0],home:values[1]};
 };
 const rows=game.sport==="cbb"?[
  row("fg_pct","Field goal percentage",true),row("fg3_pct","3-point percentage",true),row("ft_pct","Free throw percentage",true),row("ast","Assists / game"),row("stl","Steals / game"),row("blk","Blocks / game"),
 ]:[row("passing_yards_per_game","Pass yards / game"),row("rushing_yards_per_game","Rush yards / game"),row("passing_qb_rating","Team passer rating")];
 const additionalGroups=game.sport==="cbb"?[
  {title:"Season scoring & possession",rows:[row("pts","Points / game · full season"),row("oreb","Offensive rebounds / game"),row("dreb","Defensive rebounds / game"),row("reb","Total rebounds / game"),row("turnover","Turnovers / game"),row("games_played","Season games",false,true)]},
 ]:[
  {title:"Season touchdown & interception totals",rows:[row("passing_touchdowns","Passing touchdowns · season",false,true),row("passing_interceptions","Interceptions thrown · season",false,true),row("rushing_touchdowns","Rushing touchdowns · season",false,true)]},
  {title:"Season opponent yardage totals",rows:[row("opp_passing_yards","Pass yards allowed · season",false,true),row("opp_rushing_yards","Rush yards allowed · season",false,true)]},
 ];
 const present=rows.filter(row=>row.away||row.home),groups=additionalGroups.map(group=>({...group,rows:group.rows.filter(row=>row.away||row.home)})).filter(group=>group.rows.length);
 if(!present.length&&!groups.length)return;
 return {source:game.sport==="cbb"?"BALLDONTLIE · full season, all provider games (not the recent D1-only sample)":"BALLDONTLIE · season team statistics",season:source.season,seasonLabel:game.sport==="cfb"?String(source.season):undefined,retrievedAt:source.retrievedAt,rows:present,additionalGroups:groups};
}
