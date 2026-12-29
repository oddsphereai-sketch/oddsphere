import {cbbDivisionOneFixture} from '../../cbb/divisionOneMembership';
import {matchCbbProviderVenue} from '../../cbb/providerVenueIdentity';
import type {CbbGame} from '../../cbb/types';
import type {EspnCbbEvent} from '../../cbb/dataset';
import {computeSlateDate} from '../../dates/slateDate';

export const CBB_UNCONFIRMED_TIP_SCHEDULE_RELEASE='cbb_unconfirmed_tip_schedule_2026_12_29_r1_verified_fixture';
/** Display admission only. An unconfirmed clock cannot authorize a forecast,
 * price, recommendation, tracking record or lock. Use the existing source read. */
export function cbbUnconfirmedTipGameIds(games:readonly CbbGame[],events:ReadonlyMap<string,{events:EspnCbbEvent[];fetchedAt:string}>,excluded:ReadonlySet<number>,asOf:string):number[]{
 if(!Number.isFinite(Date.parse(asOf)))return [];
 return games.filter(game=>{
  if(excluded.has(game.id)||game.status!=='pre'||game.status_state&&game.status_state!=='scheduled')return false;
  const division=cbbDivisionOneFixture(game);
  if(!division.eligible||division.crossDivision)return false;
  const day=events.get(computeSlateDate('cbb',game.date));
  if(!day||!Number.isFinite(Date.parse(day.fetchedAt))||Date.parse(day.fetchedAt)>Date.parse(asOf))return false;
  const venue=matchCbbProviderVenue(game,day.events,day.fetchedAt);
  if(!venue||venue.timeConfirmed)return false;
  const official=day.events.find(event=>event.id===venue.espnEventId);
  return !!official&&Date.parse(official.date)===Date.parse(game.date)&&official.competitions[0]?.timeValid===false;
 }).map(game=>game.id);
}
