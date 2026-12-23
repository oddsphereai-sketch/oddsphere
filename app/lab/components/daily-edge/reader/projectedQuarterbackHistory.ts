import type {ReviewMarketKey, ReviewSample} from "./contracts";
import {nflPlayerPropsSettlementTeamKey as teamKey} from "@/lib/services/football/nflPlayerPropsSettlementIdentity";

const playerKey=(name:string)=>name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");

/** Descriptive performance for the literal projected QB, never a new starter or model input.
 * Caller keeps the original historical reader for locked records. */
export function projectedQuarterbackHistory(sample:ReviewSample,marketKey:ReviewMarketKey,period:5|10|"season") {
 const game=sample.game,context=sample.nflContext!;
 const market=marketKey==="double_chance"?game.soccerDoubleChanceMarket:game.markets[marketKey];
 const starter=market?.keyStats.find(row=>row.label==="Current context · Expected quarterback");
 const cutoff=Math.min(Date.parse(sample.asOf),Date.parse(game.gameStartAt??sample.asOf),Date.parse(game.lockedAt??sample.asOf));
 return (["away","home"] as const).map(side=>{
  const raw=starter?.[`${side}Value`],name=raw?.split(" · ")[0].trim();
  const known=name&&!/^(?:unknown|not (?:reported|available|confirmed)|tbd|—)$/i.test(name)?name:null;
  const games=context.games.filter(row=>row.status==="final"&&row.gameId!==String(game.external_id)&&Date.parse(row.scheduledStart)<cutoff&&[row.awayTeam,row.homeTeam].some(team=>teamKey(team)===teamKey(game[`${side}Team`])));
  const byId=new Map(games.map(row=>[row.gameId,row]));
  const all=known?context.quarterbacks.filter(row=>teamKey(row.team)===teamKey(game[`${side}Team`])&&playerKey(row.playerName)===playerKey(known)&&row.passing_attempts>0&&byId.has(row.gameId)).slice().sort((a,b)=>Date.parse(byId.get(b.gameId)!.scheduledStart)-Date.parse(byId.get(a.gameId)!.scheduledStart)):[];
  return {name:known,rows:all.slice(0,period==="season"?undefined:period)};
 });
}
