import type { NflStatsContext, ReviewSample } from './contracts';
import { projectedQuarterbackHistory } from './projectedQuarterbackHistory';
import { nflPlayerPropsSettlementTeamKey as teamKey } from '@/lib/services/football/nflPlayerPropsSettlementIdentity';

const playerKey = (name: string) => name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const missing = (value: unknown) => value === undefined || value === null;
const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};

/** Only the two literal projected players; no roster inference or model input mutation. */
export function nflPassingOutcomePlayerIds(sample: ReviewSample): string[] {
  if (!sample.nflContext || sample.game.lockState === 'locked' || sample.game.lockedAt) return [];
  const rows = (['moneyline', 'total', 'first_inning'] as const).flatMap(market =>
    projectedQuarterbackHistory(sample, market, 'season').flatMap(profile => profile.rows));
  const ids = [...new Set(rows.filter(row => missing(row.passing_tds) || missing(row.passing_interceptions))
    .map(row => row.playerId).filter((id): id is string => typeof id === 'string' && /^\d+$/.test(id)))].sort();
  return ids.length <= 2 ? ids : [];
}

/** Fill absent descriptive outcomes only after exact player/team/final-game and
 * identical passing-line checks. Never overwrite a known value or stored payload. */
export function supplementNflPassingOutcomes(sample: ReviewSample, season: number, source: readonly unknown[]): NflStatsContext {
  const context = sample.nflContext!;
  const ids = new Set(nflPassingOutcomePlayerIds(sample));
  if (!ids.size) return context;
  const cutoff = Math.min(Date.parse(sample.asOf), Date.parse(sample.game.gameStartAt ?? sample.asOf));
  const games = new Map(context.games.filter(game => game.season === season && game.status === 'final'
    && game.gameId !== String(sample.game.external_id) && Date.parse(game.scheduledStart) < cutoff).map(game => [game.gameId, game]));
  const candidates = new Map<string, Record<string, unknown>[]>();
  for (const value of source) {
    const row = record(value), game = record(row.game), player = record(row.player), team = record(row.team);
    const prior = games.get(String(game.id)), id = String(player.id), abbreviation = typeof team.abbreviation === 'string' ? teamKey(team.abbreviation) : '';
    if (!prior || !ids.has(id) || game.season !== season || game.status_state !== 'final'
      || Date.parse(String(game.date)) !== Date.parse(prior.scheduledStart)
      || ![prior.awayTeam, prior.homeTeam].some(team => teamKey(team) === abbreviation)) continue;
    const key = `${prior.gameId}:${abbreviation}:${id}`;
    candidates.set(key, [...(candidates.get(key) ?? []), row]);
  }
  const quarterbacks = context.quarterbacks.map(prior => {
    if (!prior.playerId || !ids.has(prior.playerId)) return prior;
    const matches = candidates.get(`${prior.gameId}:${teamKey(prior.team)}:${prior.playerId}`);
    if (!matches?.length) return prior;
    // Reject conflicting duplicate provider rows rather than summing them.
    const row = matches[0], player = record(row.player);
    const signature = (r: Record<string, unknown>) => JSON.stringify([r.player, r.game, r.team,
      r.passing_attempts, r.passing_completions, r.passing_yards, r.passing_touchdowns ?? r.passing_tds, r.passing_interceptions]);
    if (matches.some(other => signature(other) !== signature(row))
      || playerKey(`${player.first_name ?? ''} ${player.last_name ?? ''}`) !== playerKey(prior.playerName)
      || row.passing_attempts !== prior.passing_attempts || row.passing_completions !== prior.passing_completions
      || row.passing_yards !== prior.passing_yards) return prior;
    const touchdowns = row.passing_touchdowns ?? row.passing_tds, interceptions = row.passing_interceptions;
    return { ...prior,
      ...(missing(prior.passing_tds) && count(touchdowns) ? { passing_tds: touchdowns } : {}),
      ...(missing(prior.passing_interceptions) && count(interceptions) ? { passing_interceptions: interceptions } : {}),
    };
  });
  return { ...context, quarterbacks };
}
