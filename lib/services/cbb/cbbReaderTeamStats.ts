import membership from '../../cbb/artifacts/division-one-membership-2026-r1.json';
import type {CbbGame,CbbTrainingGame} from '../../cbb/types';
import type {DailyEdgeGameDto,KeyStatRow} from '@/app/lab/lib/labTypes';

export const CBB_READER_TEAM_STATS_RELEASE='cbb_reader_team_stats_2026_12_16_r1_exact_id_finals' as const;
const names=new Map(membership.members.map(row=>[row.bdl,row.bdlName]));

/** Existing paid final-game receipts only. This never fits or grades a model,
 * joins abbreviations, mixes divisions, or fetches another source. */
export function cbbReaderTeamStats(args:{game:CbbGame;history:readonly CbbTrainingGame[];sourceUpdatedAt:string;asOf:string}){
 const {game,history,sourceUpdatedAt,asOf}=args,known=Date.parse(sourceUpdatedAt),at=Date.parse(asOf);
 if(game.season!==membership.season||!Number.isFinite(known)||!Number.isFinite(at)||known>at||at>=Date.parse(game.date)||
   !names.has(game.home_team.id)||!names.has(game.visitor_team.id))return null;
 const factorKeys=['efg','turnoverRate','offensiveReboundRate','freeThrowRate'] as const;
 const eligible=history.filter(row=>(row.homeId===game.home_team.id||row.awayId===game.home_team.id||row.homeId===game.visitor_team.id||row.awayId===game.visitor_team.id)&&
   row.season===game.season&&row.id!==game.id&&names.has(row.homeId)&&names.has(row.awayId)&&
   Number.isFinite(Date.parse(row.date))&&Date.parse(row.date)+6*3600_000<=known&&
   [row.homeScore,row.awayScore].every(n=>Number.isInteger(n)&&n>=0)&&Number.isFinite(row.tempo)&&row.tempo>0&&
   [row.homeFactors,row.awayFactors].every(factors=>factors&&factorKeys.every(key=>Number.isFinite(factors[key])&&factors[key]>=0)));
 const sample=(id:number)=>eligible.filter(row=>row.homeId===id||row.awayId===id).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||b.id-a.id).slice(0,10);
 const h=sample(game.home_team.id),a=sample(game.visitor_team.id);
 const points=(rows:typeof h,id:number)=>rows.map(row=>{const home=row.homeId===id,own=home?row.homeScore:row.awayScore,other=home?row.awayScore:row.homeScore;
  return{date:row.date,opponent:names.get(home?row.awayId:row.homeId)!,runsFor:own,runsAgainst:other,totalRuns:own+other,firstInningRuns:null,won:own>other};});
 const value=(rows:typeof h,id:number,metric:'points'|'allowed'|'tempo'|'efg'|'turnoverRate'|'offensiveReboundRate')=>{
  if(!rows.length)return null;
  const numbers=rows.map(row=>metric==='tempo'?row.tempo:metric==='points'?(row.homeId===id?row.homeScore:row.awayScore):
   metric==='allowed'?(row.homeId===id?row.awayScore:row.homeScore):(row.homeId===id?row.homeFactors:row.awayFactors)[metric]);
  if(!numbers.every(Number.isFinite))return null;
  const avg=numbers.reduce((sum,n)=>sum+n,0)/numbers.length,percent=!['points','allowed','tempo'].includes(metric);
  return percent?`${(100*avg).toFixed(1)}%`:avg.toFixed(1);
 };
 const stats:KeyStatRow[]=[{label:'Recent Division I sample',homeValue:String(h.length),awayValue:String(a.length),source:'feature_snapshot'}];
 for(const [metric,label]of [['points','Points per game · recent D1'],['allowed','Points allowed per game · recent D1'],['tempo','Tempo · possessions per 40 minutes'],['efg','Effective field goal percentage'],['turnoverRate','Turnover rate'],['offensiveReboundRate','Offensive rebound rate']] as const)
  stats.push({label,homeValue:value(h,game.home_team.id,metric),awayValue:value(a,game.visitor_team.id,metric),source:'feature_snapshot'});
 return {gameId:game.id,startsAt:game.date,stats,history:{release:CBB_READER_TEAM_STATS_RELEASE,sourceUpdatedAt,
  homeTeamId:game.home_team.id,awayTeamId:game.visitor_team.id,home:points(h,game.home_team.id),away:points(a,game.visitor_team.id)}};
}

export function attachCbbReaderTeamStats(game:DailyEdgeGameDto,evidence:ReturnType<typeof cbbReaderTeamStats>):DailyEdgeGameDto{
 if(!evidence||game.sport!=='cbb'||game.lockedAt!==null||game.lockState==='locked'||game.external_id!==evidence.gameId||
   Date.parse(game.gameStartAt??'')!==Date.parse(evidence.startsAt))return game;
 return {...game,cbbTeamHistory:evidence.history,markets:Object.fromEntries(Object.entries(game.markets).map(([key,market])=>
  [key,{...market,keyStats:evidence.stats.map(row=>({...row}))}])) as DailyEdgeGameDto['markets']};
}
