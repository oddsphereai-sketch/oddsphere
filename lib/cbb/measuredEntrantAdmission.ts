import {cbbDivisionOneFixture,cbbDivisionOneTeamIds} from './divisionOneMembership';
import type {CbbForecast,CbbGame,CbbRatingState,CbbTrainingGame} from './types';

export const CBB_MEASURED_ENTRANT_ADMISSION_RELEASE='cbb_measured_entrant_admission_2026_12_16_r1_observed_d1_inputs' as const;

/** An entrant label is not a missing input. Admit the normal wager model when
 * both exact D1 actors have observed, pre-decision statistics in its own fit.
 * No game-count quota, confidence bonus or relaxed price/grade rule. */
export function cbbMeasuredEntrantAdmission(args:{game:CbbGame;forecast:CbbForecast;state:CbbRatingState;history:readonly CbbTrainingGame[]}){
 const {game,forecast:f,state,history}=args,at=Date.parse(f.asOf),division=cbbDivisionOneFixture(game);
 const reasons:string[]=[];
 if(!division.home||!division.away||f.gameId!==game.id||f.homeId!==game.home_team.id||f.awayId!==game.visitor_team.id||
   state.season!==game.season||state.asOf!==f.asOf||f.inputStatus!=='complete'||!Number.isFinite(at)||!Number.isFinite(Date.parse(game.date))||at>=Date.parse(game.date))reasons.push('fixture_or_complete_independent_input_unqualified');
 const members=cbbDivisionOneTeamIds(game.season),keys=['efg','turnoverRate','offensiveReboundRate','freeThrowRate'] as const;
 const samples=[game.home_team.id,game.visitor_team.id].map(id=>{
  const rows=history.filter(row=>row.season===game.season&&row.id!==game.id&&[row.homeId,row.awayId].includes(id)&&
    Number.isFinite(Date.parse(row.date))&&Date.parse(row.date)+6*3600_000<=at);
  const rating=state.teams[id];
  if(new Set(rows.map(row=>row.id)).size!==rows.length||rows.some(row=>!members.has(row.homeId)||!members.has(row.awayId)||
    typeof row.neutral!=='boolean'||![row.homeScore,row.awayScore].every(n=>Number.isInteger(n)&&n>=0)||
    ![row.possessions,row.tempo].every(n=>Number.isFinite(n)&&n>0)||
    [row.homeFactors,row.awayFactors].some(factors=>!factors||keys.some(key=>!Number.isFinite(factors[key])||factors[key]<0))))
    reasons.push(`observed_game_statistics_unqualified:${id}`);
  if(!rows.length||!rating||rating.games!==rows.length||!rating.factors||!rating.opponentFactors||
    ![rating.offense,rating.defense,rating.pace,...keys.map(key=>rating.factors![key]),...keys.map(key=>rating.opponentFactors![key])].every(Number.isFinite))
    reasons.push(`observed_team_statistics_unqualified:${id}`);
  return{teamId:id,games:rows.length};
 });
 const u=f.uncertainty;
 if(!u||![f.homeScore,f.awayScore,f.margin,f.total,f.homeWinProbability,u.marginSd,u.totalSd,u.marginTotalCorrelation].every(Number.isFinite)||
   u.marginSd<=0||u.totalSd<=0||Math.abs(u.marginTotalCorrelation)>=1)reasons.push('forecast_uncertainty_unqualified');
 return{release:CBB_MEASURED_ENTRANT_ADMISSION_RELEASE,gameId:game.id,asOf:f.asOf,eligible:reasons.length===0,samples,reasons};
}
