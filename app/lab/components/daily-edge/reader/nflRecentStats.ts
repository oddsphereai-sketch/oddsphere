import type { NflStatsContext } from './contracts';

type Row = Record<string, unknown>;
const record = (value: unknown): Row => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
const numeric = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
const count = (value: unknown): number | null => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
const teamCode = (value: unknown): string | null => typeof value === 'string' ? ({LAR:'LA',WSH:'WAS'}[value] ?? value) : null;

/** Descriptive reader boxes only. The durable model state remains untouched. */
export function nflRecentStats(games: NflStatsContext['games'], players: readonly unknown[], teams: readonly unknown[]): Pick<NflStatsContext,'quarterbacks'|'teamStats'> {
 const byId = new Map(games.map(game => [game.gameId, game]));
 const identity = (row: Row) => {
  const gameId = String(record(row.game).id ?? ''), game = byId.get(gameId), team = teamCode(record(row.team).abbreviation);
  return game && game.status === 'final' && team && [game.awayTeam,game.homeTeam].includes(team) ? {gameId,team} : null;
 };
 const quarterbacks: NflStatsContext['quarterbacks'] = players.flatMap(value => {
  const row = record(value), joined = identity(row), player = record(row.player);
  const attempts = count(row.passing_attempts), completions = count(row.passing_completions), yards = numeric(row.passing_yards);
  const name = [player.first_name,player.last_name].filter(part => typeof part === 'string' && part.trim()).join(' ');
  if (!joined || !count(player.id) || !name || attempts === null || attempts === 0 || completions === null || completions > attempts || yards === null) return [];
  // A missing optional rushing field must not discard verified passing stats.
  // Zero rushing attempts establish zero yards; missing attempts do not.
  const rushingYards = numeric(row.rushing_yards) ?? (row.rushing_attempts === 0 ? 0 : null);
  return [{...joined,playerId:String(player.id),playerName:name,passing_attempts:attempts,passing_completions:completions,passing_yards:yards,rushing_yards:rushingYards,
   passing_tds:count(row.passing_touchdowns ?? row.passing_tds),passing_interceptions:count(row.passing_interceptions)}];
 });
 const fields = {totalYards:'total_yards',totalOffensivePlays:'total_offensive_plays',rushingYards:'rushing_yards',netPassingYards:'net_passing_yards',thirdDownConversions:'third_down_conversions',thirdDownAttempts:'third_down_attempts',turnovers:'turnovers',firstDowns:'first_downs',sacksAllowed:'sacks',redZoneScores:'red_zone_scores',redZoneAttempts:'red_zone_attempts',fourthDownConversions:'fourth_down_conversions',fourthDownAttempts:'fourth_down_attempts'} as const;
 const teamStats: NflStatsContext['teamStats'] = teams.flatMap(value => {
  const row = record(value), joined = identity(row);
  if (!joined) return [];
  const clock = typeof row.possession_time === 'string' ? /^(\d+):([0-5]\d)$/.exec(row.possession_time) : null;
  const seconds = numeric(row.possession_time_seconds);
  const possessionTimeSeconds = seconds !== null && seconds >= 0 ? seconds : clock ? Number(clock[1])*60+Number(clock[2]) : null;
  return [{...joined,...Object.fromEntries(Object.entries(fields).map(([target,source]) => [target,numeric(row[source])])),possessionTimeSeconds} as NflStatsContext['teamStats'][number]];
 });
 return {quarterbacks,teamStats};
}
