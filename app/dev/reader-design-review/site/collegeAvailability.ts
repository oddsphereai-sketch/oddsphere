import type {DailyEdgeGameDto} from "@/app/lab/lib/labTypes";
import {cbbSplitTeamMatches} from "@/lib/cbb/exactSplitIdentity";
import {cfbProviderTeamMatches} from "@/lib/services/football/cfbProviderTeamIdentity";
import type {ReviewSample} from "../contracts";

type EspnCollegeCapture={retrievedAt:string;body:{season?:{year?:number};injuries?:Array<{displayName:string;injuries?:Array<{status?:string;date?:string;shortComment?:string;athlete?:{displayName?:string;position?:{abbreviation?:string}}}>}>}};
const finiteTime=(value:string|undefined)=>Date.parse(value??"");
/** A current feed timestamp cannot freshen old individual player reports. */
export function collegeEspnAvailability(game:DailyEdgeGameDto,capture:EspnCollegeCapture):ReviewSample["availability"] {
 const at=finiteTime(capture.retrievedAt),start=finiteTime(game.gameStartAt??undefined);
 if(!["cfb","cbb"].includes(game.sport)||game.lockState!=="open"||game.lockedAt||!Number.isFinite(at)||!Number.isFinite(start)||at>=start)return null;
 const date=new Date(start),season=date.getUTCFullYear()-(game.sport==="cfb"&&date.getUTCMonth()<2?1:0)+(game.sport==="cbb"&&date.getUTCMonth()>=6?1:0);
 if(capture.body.season?.year!==season)return null;
 const groups=capture.body.injuries??[];
 const matched=(["away","home"] as const).map(side=>groups.filter(group=>game.sport==="cbb"?cbbSplitTeamMatches(group.displayName,game,side):cfbProviderTeamMatches({observed:group.displayName,abbreviation:game[`${side}Team`],expectedName:game[`${side}TeamDisplayName`]})));
 if(matched.some(rows=>rows.length>1)||(matched[0].length&&matched[1].length&&matched[0][0]===matched[1][0]))return null;
 const teams=(["away","home"] as const).flatMap((side,index)=>{
  const players=(matched[index][0]?.injuries??[]).flatMap(player=>{
   const reported=finiteTime(player.date),name=player.athlete?.displayName?.trim(),status=player.status?.trim();
   if(!name||!status||!Number.isFinite(reported)||reported>at||reported>=start||at-reported>14*86400000)return [];
   return [{name,status,detail:player.shortComment?.trim()||null,position:player.athlete?.position?.abbreviation??null,reportedAt:new Date(reported).toISOString()}];
  });
  return players.length?[{abbreviation:game[`${side}Team`],teamName:game[`${side}TeamDisplayName`]??game[`${side}Team`],players}]:[];
 });
 if(!teams.length)return null;
 return {eventId:String(game.external_id),awayTeam:game.awayTeam,homeTeam:game.homeTeam,source:"ESPN",sourceLabel:"ESPN · recent reported injuries (partial coverage)",sourceUrl:game.sport==="cfb"?"https://www.espn.com/college-football/injuries":"https://www.espn.com/mens-college-basketball/injuries",reportUpdatedAt:teams.flatMap(team=>team.players.map(player=>player.reportedAt)).sort().at(-1)??null,teams};
}

/** Conference collectors already resolve exact event IDs and full team names. */
export function collegeOfficialAvailability(game:DailyEdgeGameDto,capture:{retrievedAt:string;result:{reportsByGame:Record<string,NonNullable<ReviewSample["availability"]>>}}):ReviewSample["availability"] {
 const at=Date.parse(capture.retrievedAt),start=Date.parse(game.gameStartAt??""),report=capture.result.reportsByGame[String(game.external_id)];
 if(game.sport!=="cfb"||game.lockState!=="open"||game.lockedAt||!Number.isFinite(at)||!Number.isFinite(start)||at>=start||!report)return null;
 const reportAt=Date.parse(report.reportUpdatedAt??"");
 if(report.source!=="Conference"||!Number.isFinite(reportAt)||reportAt>at||at-reportAt>14*86400000||report.eventId!==String(game.external_id)||report.awayTeam!==game.awayTeam||report.homeTeam!==game.homeTeam||report.teams.length!==2)return null;
 const expected=[game.awayTeam,game.homeTeam];
 if(expected.some(abbr=>report.teams.filter(team=>team.abbreviation===abbr).length!==1))return null;
 if(!report.verifiedClear&&!report.teams.some(team=>team.players.length))return null;
 return report;
}
