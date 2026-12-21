import {readerMatchupStats,storedHistory,type ReviewSample,type ReviewSport,type ReviewMarketKey} from "./contracts";
import {nflPlayerPropsSettlementTeamKey as nflTeamKey} from "@/lib/services/football/nflPlayerPropsSettlementIdentity";
import {cfbStatsGames} from "./cfbStats";
export type StatComparison={label:string;away:string;home:string;note?:string};
/** Missing optional facts do not reserve a row; numeric zero remains real data. */
export function hasStatValue(value:unknown):value is string {
 return typeof value==="string"&&!!value.trim()&&!/^(?:[—–-]|n\/?a|unknown|not (?:reported|provided|confirmed|available)|unavailable)$/i.test(value.trim());
}
export const availableComparisons=(rows:readonly StatComparison[])=>rows.filter(row=>hasStatValue(row.away)||hasStatValue(row.home));
/** Round display-only artifacts; Model retains the exact native strings. */
export function matchupDisplayValue(label:string,value:string|null|undefined):string {
 if(/^Rest \(days\)$/.test(label)&&value?.trim()&&Number.isFinite(Number(value)))return Number(value).toFixed(1);
 return value?.replace(/^([+-]?\d+(?:\.\d+)?) (?:pts|scored|allowed) \/ 100$/, "$1")??"";
}
export const splitPercent=(value:number)=>`${Number(value.toFixed(1))}%`;
export function hasReaderStats(sample:ReviewSample,sport:ReviewSport,key:ReviewMarketKey){
 const cutoff=Math.min(Date.parse(sample.asOf),Date.parse(sample.game.gameStartAt??sample.asOf),Date.parse(sample.game.lockedAt??sample.asOf));
 const report=sample.nhlReaderContext?.availability??sample.availability;
 const nfl=sample.nflContext?.games.some(row=>Date.parse(row.scheduledStart)<cutoff&&row.gameId!==String(sample.game.external_id)&&[sample.game.awayTeam,sample.game.homeTeam].some(team=>[row.awayTeam,row.homeTeam].some(t=>nflTeamKey(t)===nflTeamKey(team))));
 return !!sample.cfbPassingContext?.teams.length || !!sample.nhlReaderContext?.goalies.length || !!sample.nhlReaderContext?.teamRows.length || !!sample.seasonTeamStats?.rows.some(row=>hasStatValue(row.away)||hasStatValue(row.home)) || !!sample.seasonTeamStats?.additionalGroups?.some(group=>availableComparisons(group.rows).length) || !!nfl || !!(sport==="cfb"&&sample.cfbContext&&["away","home"].some(side=>cfbStatsGames(sample,sample.cfbContext!,side as "away"|"home",5).length)) ||
  (sport==="cfb"&&sample.game.markets[key==="double_chance"?"moneyline":key].keyStats.some(stat=>/Expected quarterback/i.test(stat.label)&&(hasStatValue(stat.awayValue)||hasStatValue(stat.homeValue)))) ||
  ["away","home"].some(side=>storedHistory(sample,side as "away"|"home").length) ||
  readerMatchupStats(sample.game,sport,key).some(({stat})=>hasStatValue(stat.awayValue)||hasStatValue(stat.homeValue)) ||
  !!report?.teams.some(team=>team.players.length||report.verifiedClear);
}
