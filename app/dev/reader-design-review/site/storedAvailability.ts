import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReviewSample } from "../contracts";

/** Exact DTO availability for every game, not only a few hand-picked examples. */
export function nativeStoredAvailability(game:DailyEdgeGameDto):ReviewSample["availability"] {
  if (!game.nbaAvailability && !game.soccerAvailability) return null;
  const teams=(["away","home"] as const).map(side=>({
    abbreviation:game[`${side}Team`],teamName:game[`${side}TeamDisplayName`]??game[`${side}Team`],
    players:game.nbaAvailability ? game.nbaAvailability[side].players.map(p=>({name:p.name,position:p.position,status:p.status,detail:p.injuryType,reportedAt:p.reportedAt})) : game.soccerAvailability![side].injuries.map(p=>({name:p.name,position:null,status:p.status??"Not reported",detail:p.injury,reportedAt:p.updatedAt})),
  }));
  return {eventId:String(game.external_id),awayTeam:game.awayTeam,homeTeam:game.homeTeam,source:game.nbaAvailability?.source??"stored_soccer_availability",sourceLabel:game.nbaAvailability?"ESPN · stored exact-game availability":"Stored soccer availability",sourceUrl:null,reportUpdatedAt:teams.flatMap(t=>t.players.map(p=>p.reportedAt)).filter((v):v is string=>!!v).sort().at(-1)??null,teams};
}
