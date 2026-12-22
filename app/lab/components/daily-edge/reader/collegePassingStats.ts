import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import {cfbProviderTeamMatches} from "@/lib/services/football/cfbProviderTeamIdentity";
type Team={id:number;full_name:string};
export type CollegePassingCapture={retrievedAt:string;season:number;complete:boolean;requestedTeamIds:number[];rows:Array<{player:{id:number;first_name:string;last_name:string;position_abbreviation:string;team:Team};team:Team;season:number;[key:string]:unknown}>};
export type CollegePassingContext={retrievedAt:string;season:number;teams:Array<{team:string;passers:Array<{playerId:number;name:string;metrics:Array<{label:string;value:string}>}>}>};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
/** Descriptive current-season passing; no roster/attempt order confirms a starter. */
export function collegePassingStats(game:DailyEdgeGameDto,source:CollegePassingCapture):CollegePassingContext|undefined {
 const at=Date.parse(source.retrievedAt),start=Date.parse(game.gameStartAt??""),date=new Date(start);
 if(game.sport!=="cfb"||game.lockState!=="open"||game.lockedAt||!source.complete||!Number.isFinite(at)||!Number.isFinite(start)||at>=start||source.season!==date.getUTCFullYear()-(date.getUTCMonth()<2?1:0))return;
 const teams=(["away","home"] as const).flatMap(side=>{
  const matches=source.rows.filter(row=>row.season===source.season&&row.player?.position_abbreviation==="QB"&&row.team&&row.player.team&&Number.isInteger(row.team.id)&&typeof row.team.full_name==="string"&&typeof row.player.team.full_name==="string"&&row.team.id===row.player.team.id&&source.requestedTeamIds.includes(row.team.id)&&cfbProviderTeamMatches({observed:row.team.full_name,abbreviation:game[`${side}Team`],expectedName:game[`${side}TeamDisplayName`]})&&cfbProviderTeamMatches({observed:row.player.team.full_name,abbreviation:game[`${side}Team`],expectedName:game[`${side}TeamDisplayName`]})&&finite(row.passing_attempts)&&row.passing_attempts>0);
  if(new Set(matches.map(row=>row.team.id)).size>1||new Set(matches.map(row=>row.player.id)).size!==matches.length)return [];
  const passers=matches.slice().sort((a,b)=>(b.passing_attempts as number)-(a.passing_attempts as number)||a.player.id-b.player.id).flatMap(row=>{
   const name=[row.player.first_name,row.player.last_name].map(s=>s?.trim()).filter(Boolean).join(" ");if(!name||!Number.isInteger(row.player.id)||row.player.id<=0)return [];
   const metric=(key:string,label:string,integer=false)=>finite(row[key])&&(!integer||Number.isInteger(row[key]))&&(!/^passing_(attempts|touchdowns|interceptions)$/.test(key)||row[key]>=0)?{label,value:integer?String(row[key]):row[key].toFixed(1)}:null;
   const completion=finite(row.passing_completions)&&row.passing_completions>=0&&row.passing_completions<=(row.passing_attempts as number)?{label:"Completion",value:`${(row.passing_completions/(row.passing_attempts as number)*100).toFixed(1)}%`}:null;
   const ypa=finite(row.passing_yards)?{label:"Yards / attempt",value:(row.passing_yards/(row.passing_attempts as number)).toFixed(1)}:null;
   const metrics=[metric("passing_yards","Passing yards · season",true),metric("passing_yards_per_game","Pass yards / game"),metric("passing_attempts","Pass attempts · season",true),completion,ypa,metric("passing_touchdowns","Pass TD · season",true),metric("passing_interceptions","INT · season",true),metric("rushing_yards_per_game","Rush yards / game"),metric("passing_rating","Passer rating")].filter((m):m is {label:string;value:string}=>m!==null);
   return metrics.length?[{playerId:row.player.id,name,metrics}]:[];
  });
  return passers.length?[{team:game[`${side}Team`],passers}]:[];
 });
 if(!teams.length)return;
 return {retrievedAt:source.retrievedAt,season:source.season,teams};
}
