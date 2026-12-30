/** Pure opponent-adjusted regulation-goal likelihood shared by club models.
 * Competition-owned callers provide every numerical parameter explicitly. */
export type ClubGoalConfig = {
  readonly halfLifeDays: number;
  readonly shrinkageMatches: number;
  readonly xgWeight: number;
};
export type ClubGoalObservation = {
  id: number; date: string; status_state: string;
  home_team_id: number; away_team_id: number;
  home_score: number | null; away_score: number | null;
  home_xg: number | null; away_xg: number | null;
};
export type ClubGoalPrior = {
  coefficientPer400: number;
  ratings: ReadonlyMap<number, number>;
  source: { capturedAt: string };
};
export type ClubGoalStrength = {
  teamId: number; homeAttack: number; homeDefense: number;
  awayAttack: number; awayDefense: number; effectiveMatches: number;
  source: "club_history" | "promoted_proxy";
};
export type ClubGoalFit = {
  leagueHomeRate: number; leagueAwayRate: number;
  strengths: Map<number, ClubGoalStrength>;
  proxy: Omit<ClubGoalStrength, "teamId" | "effectiveMatches" | "source">;
  opponentFit?: { iterations: number; converged: boolean; uniqueMatches: number };
};
function effectiveGoals(goals: number, xg: number | null, xgWeight: number): number {
  return typeof xg === "number" && Number.isFinite(xg) && xg >= 0
    ? xgWeight * xg + (1 - xgWeight) * goals : goals;
}

/** Regularized Poisson attack/defense fit. Each club shares its strength across
 * venues and is evaluated against the actual opponent. Gamma mode-one priors
 * identify the attack/defense scales and retain the existing four-match prior
 * exposure. This is a statistical prior, not market evidence or a score bonus. */
export function fitClubGoalLikelihood(matches: ClubGoalObservation[], asOfIso: string, config: ClubGoalConfig, prior?: ClubGoalPrior, retainedPrecisionScale = 1): ClubGoalFit {
  if (!Number.isFinite(retainedPrecisionScale) || retainedPrecisionScale <= 0 || retainedPrecisionScale > 1) throw Error("Invalid retained UCL prior precision");
  if (prior && (!(Date.parse(prior.source.capturedAt) < Date.parse(asOfIso)) || !Number.isFinite(prior.coefficientPer400) || prior.coefficientPer400 <= 0)) throw Error("UCL strength prior unavailable before fixture");
  const asOf = Date.parse(asOfIso);
  const byId = new Map<number,ClubGoalObservation>();
  for (const m of matches) {
    if (!Number.isFinite(Date.parse(m.date)) || Date.parse(m.date) >= asOf || m.status_state !== "final"
      || m.home_score === null || m.away_score === null) continue;
    const prior = byId.get(m.id);
    const identity = (r:ClubGoalObservation) => JSON.stringify([r.date,r.home_team_id,r.away_team_id,r.home_score,r.away_score,r.home_xg,r.away_xg]);
    if (prior && identity(prior) !== identity(m)) throw new Error(`Conflicting UCL scoring fixture ${m.id}`);
    if (![m.home_score,m.away_score].every(g=>Number.isFinite(g)&&g>=0)) throw new Error(`Invalid UCL regulation goals ${m.id}`);
    byId.set(m.id,m);
  }
  const priorRows = [...byId.values()];
  const rows = priorRows.map(m => ({ home: m.home_team_id, away: m.away_team_id,
    homeGoals: effectiveGoals(m.home_score!, m.home_xg, config.xgWeight), awayGoals: effectiveGoals(m.away_score!, m.away_xg, config.xgWeight),
    weight: Math.pow(.5, (asOf - Date.parse(m.date)) / 86_400_000 / config.halfLifeDays) }));
  const ids = [...new Set([...rows.flatMap(m => [m.home, m.away]), ...(prior?.ratings.keys() ?? [])])];
  // Original dated ability is prior knowledge for the fitted static ability,
  // not a historical pre-match rating substituted into a replay. Mode-one
  // residual Gamma priors keep precision independent of an arbitrary Elo zero.
  const ratings = [...(prior?.ratings.values() ?? [])];
  const reference = ratings.length ? ratings.reduce((s,v)=>s+v,0)/ratings.length : 0;
  const offset = (id:number) => prior?.ratings.has(id) ? Math.exp(prior.coefficientPer400*(prior.ratings.get(id)!-reference)/400) : 1;
  const pairOffset = (own:number,opponent:number) => offset(own)/offset(opponent);
  const attack = new Map(ids.map(id => [id, 1])), defense = new Map(ids.map(id => [id, 1]));
  const weight = rows.reduce((s,m) => s + m.weight, 0);
  let homeRate = weight ? rows.reduce((s,m) => s + m.weight * m.homeGoals, 0) / weight : 1.5;
  let awayRate = weight ? rows.reduce((s,m) => s + m.weight * m.awayGoals, 0) / weight : 1.2;
  // A positive rate is required even in a synthetic all-zero cohort.
  homeRate = Math.max(1e-8, homeRate); awayRate = Math.max(1e-8, awayRate);
  const exposure = config.shrinkageMatches * (homeRate + awayRate) / 2;
  let iterations = 0, converged = !rows.length;
  for (; iterations < (prior ? 2048 : 256) && !converged; iterations++) {
    const before = [...attack.values(), ...defense.values(), homeRate, awayRate];
    for (const id of ids) {
      let scored = exposure * (prior?.ratings.has(id) ? retainedPrecisionScale : 1), predicted = scored;
      for (const m of rows) {
        if (m.home === id) { scored += m.weight * m.homeGoals; predicted += m.weight * homeRate * pairOffset(m.home,m.away) * defense.get(m.away)!; }
        if (m.away === id) { scored += m.weight * m.awayGoals; predicted += m.weight * awayRate * pairOffset(m.away,m.home) * defense.get(m.home)!; }
      }
      attack.set(id, scored / predicted);
    }
    for (const id of ids) {
      let conceded = exposure * (prior?.ratings.has(id) ? retainedPrecisionScale : 1), predicted = conceded;
      for (const m of rows) {
        if (m.home === id) { conceded += m.weight * m.awayGoals; predicted += m.weight * awayRate * pairOffset(m.away,m.home) * attack.get(m.away)!; }
        if (m.away === id) { conceded += m.weight * m.homeGoals; predicted += m.weight * homeRate * pairOffset(m.home,m.away) * attack.get(m.home)!; }
      }
      defense.set(id, conceded / predicted);
    }
    if (weight) {
      homeRate = Math.max(1e-8, rows.reduce((s,m) => s + m.weight * m.homeGoals, 0)
        / rows.reduce((s,m) => s + m.weight * pairOffset(m.home,m.away) * attack.get(m.home)! * defense.get(m.away)!, 0));
      awayRate = Math.max(1e-8, rows.reduce((s,m) => s + m.weight * m.awayGoals, 0)
        / rows.reduce((s,m) => s + m.weight * pairOffset(m.away,m.home) * attack.get(m.away)! * defense.get(m.home)!, 0));
    }
    const after = [...attack.values(), ...defense.values(), homeRate, awayRate];
    converged = after.every((v,i) => Math.abs(Math.log(v / before[i]!)) < 1e-8);
  }
  if (!converged) throw new Error("UCL opponent-adjusted scoring fit did not converge");
  const strengths = new Map<number,ClubGoalStrength>();
  for (const id of ids) strengths.set(id, { teamId: id, homeAttack: attack.get(id)!*offset(id), awayAttack: attack.get(id)!*offset(id),
    homeDefense: defense.get(id)!/offset(id), awayDefense: defense.get(id)!/offset(id),
    effectiveMatches: rows.reduce((s,m) => s + (m.home === id || m.away === id ? m.weight : 0), 0), source: rows.some(m=>m.home===id||m.away===id) ? "club_history" : "promoted_proxy" });
  return { leagueHomeRate: homeRate, leagueAwayRate: awayRate, strengths,
    proxy: { homeAttack: 1, awayAttack: 1, homeDefense: 1, awayDefense: 1 },
    opponentFit: { iterations, converged, uniqueMatches: rows.length } };
}

