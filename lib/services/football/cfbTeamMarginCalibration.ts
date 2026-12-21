import type { CfbV1Forecast } from "./cfbV1Decision";
import { summarizePmf } from "./cfbMarketSharpAwareShadow";

/** Pure candidate mathematics. Not connected to a prediction-writing path. */
export type CfbTeamMarginState = {
  teams: number[];
  mean: number[];
  covariance: number[][];
  noiseMultiplier: number;
  knownAt: string;
  consumedGameIds: string[];
};
export type CfbTeamMarginObservation = {
  providerGameId: string;
  homeId: number;
  awayId: number;
  forecastAt: string;
  finalAt: string;
  originalMean: number;
  originalVariance: number;
  actualMargin: number;
};

export function validateCfbTeamMarginState(state: CfbTeamMarginState) {
  const n = state.teams.length;
  if (!n || n > 400 || new Set(state.teams).size !== n || state.teams.some(x => !Number.isSafeInteger(x) || x <= 0) ||
      state.mean.length !== n || state.mean.some(x => !Number.isFinite(x)) ||
      state.covariance.length !== n || state.covariance.some(row => row.length !== n || row.some(x => !Number.isFinite(x))) ||
      !(state.noiseMultiplier > 0) || !Number.isFinite(state.noiseMultiplier) || !Number.isFinite(Date.parse(state.knownAt)) ||
      state.consumedGameIds.length > 2_500 || new Set(state.consumedGameIds).size !== state.consumedGameIds.length || state.consumedGameIds.some(x => !x)) throw new Error("CFB team Margin state shape");
  const l = Array.from({ length: n }, () => Array(n).fill(0) as number[]);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(state.covariance[i]![j]! - state.covariance[j]![i]!) > 1e-9) throw new Error("CFB team Margin covariance symmetry");
    let v = state.covariance[i]![j]!;
    for (let k = 0; k < j; k++) v -= l[i]![k]! * l[j]![k]!;
    if (i === j) {
      if (!(v > 0)) throw new Error("CFB team Margin covariance positive definiteness");
      l[i]![j] = Math.sqrt(v);
    } else l[i]![j] = v / l[j]![j]!;
  }
}

/** Original pre-correction forecast errors, once per final-known game. */
export function updateCfbTeamMarginState(state: CfbTeamMarginState, observations: CfbTeamMarginObservation[], asOf: string): CfbTeamMarginState {
  validateCfbTeamMarginState(state);
  const now = Date.parse(asOf), known = Date.parse(state.knownAt);
  if (!Number.isFinite(now) || now <= known || observations.length > 2_500) throw new Error("CFB team Margin update clock/bound");
  const next = structuredClone(state), consumed = new Set(state.consumedGameIds), seen = new Set<string>();
  const eligible = observations.filter(o => !consumed.has(o.providerGameId)).sort((a, b) => Date.parse(a.finalAt) - Date.parse(b.finalAt) || a.providerGameId.localeCompare(b.providerGameId));
  for (const o of eligible) {
    const final = Date.parse(o.finalAt), forecast = Date.parse(o.forecastAt), h = next.teams.indexOf(o.homeId), a = next.teams.indexOf(o.awayId);
    if (!o.providerGameId || seen.has(o.providerGameId) || h < 0 || a < 0 || h === a || !Number.isFinite(final) || !Number.isFinite(forecast) || forecast >= final || final < known || final >= now ||
        !Number.isFinite(o.originalMean) || !Number.isFinite(o.actualMargin) || !Number.isInteger(o.actualMargin) || !(o.originalVariance > 0) || !Number.isFinite(o.originalVariance)) throw new Error("CFB team Margin original observation contract");
    seen.add(o.providerGameId);
    const z = next.covariance.map(row => row[h]! - row[a]!);
    const denominator = next.noiseMultiplier * o.originalVariance + z[h]! - z[a]!;
    if (!(denominator > 0)) throw new Error("CFB team Margin observation variance");
    const residual = o.actualMargin - o.originalMean - next.mean[h]! + next.mean[a]!;
    for (let i = 0; i < next.teams.length; i++) {
      next.mean[i]! += z[i]! * residual / denominator;
      for (let j = 0; j <= i; j++) {
        const v = next.covariance[i]![j]! - z[i]! * z[j]! / denominator;
        next.covariance[i]![j] = v;
        next.covariance[j]![i] = v;
      }
    }
    next.knownAt = o.finalAt;
    next.consumedGameIds.push(o.providerGameId);
  }
  validateCfbTeamMarginState(next);
  return next;
}

export function cfbTeamMarginTarget(state: CfbTeamMarginState, homeId: number, awayId: number, originalMean: number, originalVariance: number) {
  const h = state.teams.indexOf(homeId), a = state.teams.indexOf(awayId);
  if (h < 0 || a < 0 || h === a || !Number.isFinite(originalMean) || !(originalVariance > 0) || !Number.isFinite(originalVariance)) return null;
  const correction = state.mean[h]! - state.mean[a]!;
  const parameterVariance = state.covariance[h]![h]! + state.covariance[a]![a]! - 2 * state.covariance[h]![a]!;
  const variance = state.noiseMultiplier * originalVariance + parameterVariance;
  if (!(parameterVariance > 0) || !(variance > 0) || !Number.isFinite(correction) || !Number.isFinite(variance)) return null;
  return { mean: originalMean + correction, variance, correction, parameterVariance };
}

/** Two-moment entropy projection, preserving EVERY existing Total-bin mass. */
export function projectCfbTeamMargin(forecast: CfbV1Forecast, mean: number, variance: number): CfbV1Forecast | null {
  const cells = forecast.pmf;
  if (!Number.isFinite(mean) || !(variance > 0) || !Number.isFinite(variance) || !cells.length || cells.length > 10_000) return null;
  const groups = new Map<number, number[]>(), keys = new Set<string>();
  let sum = 0;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!, key = `${c.home}:${c.away}`;
    if (!Number.isInteger(c.home) || !Number.isInteger(c.away) || c.home < 0 || c.away < 0 || c.home > 90 || c.away > 90 || !(c.probability > 0) || !Number.isFinite(c.probability) || keys.has(key)) return null;
    keys.add(key); sum += c.probability;
    const total = c.home + c.away;
    groups.set(total, [...(groups.get(total) ?? []), i]);
  }
  if (Math.abs(sum - 1) > 1e-8) return null;
  const z = cells.map(c => [(c.home - c.away) / 14, (c.home - c.away) ** 2 / 196] as const);
  const target = [mean / 14, (variance + mean * mean) / 196];
  const prepared = [...groups.values()].map(indices => ({ indices, mass: indices.reduce((s, i) => s + cells[i]!.probability, 0) }));
  function at(lambda: number[]) {
    let dual = -lambda[0]! * target[0]! - lambda[1]! * target[1]!;
    const gradient = [-target[0]!, -target[1]!], hessian = [0, 0, 0], probabilities = Array(cells.length).fill(0) as number[];
    for (const g of prepared) {
      const logs = g.indices.map(i => Math.log(cells[i]!.probability / g.mass) + lambda[0]! * z[i]![0] + lambda[1]! * z[i]![1]);
      const max = Math.max(...logs), weights = logs.map(x => Math.exp(x - max)), denominator = weights.reduce((s, x) => s + x, 0);
      dual += g.mass * (max + Math.log(denominator));
      const first = [0, 0], second = [0, 0, 0];
      for (let j = 0; j < g.indices.length; j++) {
        const i = g.indices[j]!, p = weights[j]! / denominator, [x, y] = z[i]!;
        probabilities[i] = g.mass * p;
        first[0]! += p * x; first[1]! += p * y;
        second[0]! += p * x * x; second[1]! += p * x * y; second[2]! += p * y * y;
      }
      gradient[0]! += g.mass * first[0]!; gradient[1]! += g.mass * first[1]!;
      hessian[0]! += g.mass * (second[0]! - first[0]! ** 2);
      hessian[1]! += g.mass * (second[1]! - first[0]! * first[1]!);
      hessian[2]! += g.mass * (second[2]! - first[1]! ** 2);
    }
    return { dual, gradient, hessian, probabilities };
  }
  let lambda = [0, 0];
  for (let iteration = 0; iteration < 100; iteration++) {
    const current = at(lambda);
    if (Math.max(...current.gradient.map(Math.abs)) <= 1e-9) {
      if (current.probabilities.some(p => !(p > 0) || !Number.isFinite(p))) return null;
      const pmf = cells.map((c, i) => ({ ...c, probability: current.probabilities[i]! }));
      return { ...forecast, ...summarizePmf(pmf), pmf };
    }
    const [a, b, d] = current.hessian, det = a! * d! - b! * b!;
    if (!(det > 1e-16) || !Number.isFinite(det)) return null;
    const step = [(d! * current.gradient[0]! - b! * current.gradient[1]!) / det, (a! * current.gradient[1]! - b! * current.gradient[0]!) / det];
    let scale = 1, accepted = false;
    for (let search = 0; search < 40; search++) {
      const proposal = lambda.map((v, i) => v - scale * step[i]!);
      if (proposal.every(v => Number.isFinite(v) && Math.abs(v) <= 1000) && at(proposal).dual <= current.dual + 1e-14) { lambda = proposal; accepted = true; break; }
      scale /= 2;
    }
    if (!accepted) return null;
  }
  return null;
}
