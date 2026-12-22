import { CFB_PROVIDER_TEAM_ALIASES, normalizeCfbProviderTeam } from "@/lib/services/football/cfbProviderTeamIdentity";
import { CFB_TEAM_IDENTITIES } from "@/lib/services/football/cfbTeamIdentity";
import type { CfbCurrentAdvancedGame, CfbCurrentAdvancedState } from "@/lib/services/football/cfbCurrentAdvancedState";
import type { ReviewSample } from "./contracts";

/** Read-only display supplement. Never joins by a short prefix or refreshes a source. */
export function cfbStatsGames(sample: ReviewSample, state: CfbCurrentAdvancedState, side: "away" | "home", count: number) {
  const g = sample.game, abbreviation = side === "away" ? g.awayTeam : g.homeTeam;
  const name = side === "away" ? g.awayTeamDisplayName : g.homeTeamDisplayName;
  const identity = CFB_TEAM_IDENTITIES[abbreviation as keyof typeof CFB_TEAM_IDENTITIES];
  const allowed = new Set([name, identity?.displayName, ...(CFB_PROVIDER_TEAM_ALIASES[abbreviation] ?? [])].map(normalizeCfbProviderTeam).filter(Boolean));
  const cutoff = Math.min(Date.parse(sample.asOf), Date.parse(g.gameStartAt ?? ""), Date.parse(g.lockedAt ?? sample.asOf));
  // A feed produced after the original lock cannot become evidence at lock.
  if (!Number.isFinite(cutoff) || Date.parse(state.updatedAt) > cutoff || !Number.isFinite(Date.parse(state.updatedAt))) return [];
  const matches = (name: string) => allowed.has(normalizeCfbProviderTeam(name));
  const seen = new Set<string>();
  return state.games.filter(row => {
    if (seen.has(row.sourceGameId) || row.sourceGameId === String(g.external_id) || Date.parse(row.scheduledStart) >= cutoff || row.season !== state.season) return false;
    if (matches(row.homeTeam) === matches(row.awayTeam)) return false;
    // Exact full-name/registered-alias membership only; no "Miami" prefix join.
    seen.add(row.sourceGameId);
    return true;
  }).slice().sort((a, b) => Date.parse(b.scheduledStart) - Date.parse(a.scheduledStart)).slice(0, count).map(row => ({ game: row, own: matches(row.homeTeam) ? row.homeMetrics : row.awayMetrics, opponent: matches(row.homeTeam) ? row.awayMetrics : row.homeMetrics, home: matches(row.homeTeam) }));
}

export function cfbMetric(rows: ReturnType<typeof cfbStatsGames>, key: keyof CfbCurrentAdvancedGame["homeMetrics"], defense = false) {
  const values = rows.map(row => (defense ? row.opponent : row.own)[key]).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  return { value: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null, count: values.length };
}
