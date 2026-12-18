/** R73 numerical kernel. Activation and source/lock ownership belong to the
 * separately versioned R1 wrapper; legacy R50 numerical kernels stay literal. */
import quadrature from "./modelArtifacts/nbaTotalReliabilityQuadratureR73.json";
import { decodeNbaNativeFrozen } from "./nbaNativeMarginCodec";

export const NBA_TOTAL_RELIABILITY_SHADOW_RELEASE =
  "research_nba_2026_12_18_r73_total_continuous_price_calibration" as const;

type Matrix = readonly (readonly number[])[];
export type NbaTotalReliabilityCalibration = {
  mean: readonly number[];
  covariance: Matrix;
  prior: readonly number[];
  updates: number;
};
export type NbaTotalReliabilityInput = {
  means: readonly number[];
  sigmas: readonly number[];
  weights: readonly number[];
  pointDelta: number;
  pointVariance: number;
  pointTeachers: number;
  noise: { count: number; squared: number };
  calibration: NbaTotalReliabilityCalibration;
  line: number;
  overPrice: number;
  underPrice: number;
  /** Literal source Margin; optional only in low-level numerical oracles. */
  sourceMargin?: number;
  /** Whole point-parent fallback defined by the R73 research grammar. */
  uncertaintyFallback?: boolean;
};
export class NbaTotalReliabilityCoherenceError extends Error {
  constructor(public readonly stage: "point") { super("NBA R73 point mean/side coherence differs"); }
}
export type NbaTotalReliabilityItem = {
  x: number[];
  native: number;
  offset: number;
};

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const sigmoid = (x: number) => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
const logit = (p: number) => Math.log(p / (1 - p));
const finite = (v: number) => Number.isFinite(v);
const prior = [.25, 1 / 12, 1 / 12, 1 / 12];
const Q = decodeNbaNativeFrozen<{ points: number[]; weights: number[] }>(quadrature);
if (Q.points.length !== 65 || Q.weights.length !== 65 ||
    Math.abs(Q.weights.reduce((a, b) => a + b, 0) - 1) > 1e-13) throw Error("NBA R73 Gaussian quadrature differs");

/** Accurate new-kernel Normal CDF; the legacy R15 kernel is not changed.
 * Evaluate regularized Gamma(1/2,z²/2) by a convergent series/continued fraction. */
export function nbaReliabilityNormalCdf(z: number): number {
  if (!finite(z)) throw Error("NBA R73 non-finite Normal coordinate");
  if (z === 0) return .5;
  if (Math.abs(z) > 39) return z > 0 ? 1 : 0;
  const x = z * z / 2, scale = Math.exp(-x + .5 * Math.log(x) - .5723649429247001);
  let tail: number;
  if (x < 1.5) {
    let term = 2, sum = 2, a = .5;
    for (let n = 0; n < 160; n++) {
      term *= x / ++a;
      sum += term;
      if (Math.abs(term) <= Math.abs(sum) * 2e-16) break;
      if (n === 159) throw Error("NBA R73 Normal series did not converge");
    }
    tail = .5 * (1 - scale * sum);
  } else {
    let b = x + .5, c = 1e300, d = 1 / b, h = d;
    for (let n = 1; n <= 240; n++) {
      const an = -n * (n - .5);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c;
      if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      const step = d * c;
      h *= step;
      if (Math.abs(step - 1) < 4e-16) break;
      if (n === 240) throw Error("NBA R73 Normal fraction did not converge");
    }
    tail = .5 * scale * h;
  }
  return z > 0 ? 1 - tail : tail;
}

/** Golub-Welsch on the Gamma Jacobi matrix, diagonalized by implicit QL.
 * z starts at e_1, so its squared transformed values are normalized mass. */
const gammaCache = new Map<string, { points: number[]; weights: number[] }>();
function gammaQuadrature(shape: number, n: number) {
  const key = `${shape}:${n}`, old = gammaCache.get(key);
  if (old) return old;
  const d = Array.from({ length: n }, (_, i) => 2 * i + shape);
  const e = Array.from({ length: n }, (_, i) => i === n - 1 ? 0 : Math.sqrt((i + 1) * (i + shape)));
  const z = Array.from({ length: n }, (_, i) => Number(i === 0));
  for (let l = 0; l < n; l++) {
    for (let iteration = 0; ; iteration++) {
      let m = l;
      for (; m < n - 1; m++) if (Math.abs(e[m]) <= Number.EPSILON * (Math.abs(d[m]) + Math.abs(d[m + 1]))) break;
      if (m === l) break;
      if (iteration > 80) throw Error("NBA R73 Gamma quadrature did not converge");
      let g = (d[l + 1] - d[l]) / (2 * e[l]);
      const r0 = Math.hypot(g, 1);
      g = d[m] - d[l] + e[l] / (g + (g < 0 ? -r0 : r0));
      let s = 1, c = 1, p = 0;
      for (let i = m - 1; i >= l; i--) {
        const f = s * e[i], b = c * e[i];
        if (Math.abs(g) <= Math.abs(f)) {
          c = g / f;
          const r = Math.hypot(c, 1);
          e[i + 1] = f * r;
          s = 1 / r;
          c *= s;
        } else {
          s = f / g;
          const r = Math.hypot(s, 1);
          e[i + 1] = g * r;
          c = 1 / r;
          s *= c;
        }
        g = d[i + 1] - p;
        const r = (d[i] - g) * s + 2 * c * b;
        p = s * r;
        d[i + 1] = g + p;
        g = c * r - b;
        const zi = z[i + 1];
        z[i + 1] = s * z[i] + c * zi;
        z[i] = c * z[i] - s * zi;
      }
      d[l] -= p;
      e[l] = g;
      e[m] = 0;
    }
  }
  const pairs = d.map((v, i) => [v, z[i] ** 2]).sort((a, b) => a[0] - b[0]);
  const mass = pairs.reduce((s, v) => s + v[1], 0);
  if (pairs.some(v => !finite(v[0]) || v[0] <= 0 || !finite(v[1]) || v[1] < 0) || Math.abs(mass - 1) > 1e-12) throw Error("NBA R73 Gamma quadrature mass differs");
  const result = { points: pairs.map(v => v[0]), weights: pairs.map(v => v[1] / mass) };
  // Source count changes once per finalized game; keep a bounded process cache.
  if (gammaCache.size >= 32) gammaCache.delete(gammaCache.keys().next().value!);
  gammaCache.set(key, result);
  return result;
}

function calibrationValid(s: NbaTotalReliabilityCalibration): void {
  if (s.mean.length !== 4 || s.prior.length !== 4 || s.covariance.length !== 4 ||
      [...s.mean, ...s.prior, ...s.covariance.flat()].some(v => !finite(v)) ||
      s.prior.some((v, i) => v !== prior[i]) || s.covariance.some((r, i) => r.length !== 4 || r[i] <= 0) ||
      !Number.isSafeInteger(s.updates) || s.updates < 0) throw Error("Invalid NBA R73 calibration state");
  // Cholesky proves positive definiteness, not just positive diagonals.
  const l = Array.from({ length: 4 }, () => Array(4).fill(0));
  for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(s.covariance[i][j] - s.covariance[j][i]) > 1e-12) throw Error("Asymmetric NBA R73 covariance");
    const value = s.covariance[i][j] - l[i].reduce((v, x, k) => k < j ? v + x * l[j][k] : v, 0);
    if (i === j) {
      if (value <= 0) throw Error("Indefinite NBA R73 covariance");
      l[i][j] = Math.sqrt(value);
    } else l[i][j] = value / l[j][j];
  }
}

function root(fn: (x: number) => number, lo: number, hi: number): number {
  let a = fn(lo), b = fn(hi);
  if (!finite(a) || !finite(b) || a * b > 0) throw Error("Unbracketed NBA R73 calibration root");
  for (let i = 0; i < 70; i++) {
    const mid = (lo + hi) / 2, v = fn(mid);
    if (!finite(v)) throw Error("Unresolved NBA R73 calibration root");
    if (Math.abs(v) < 2e-14 || hi - lo < 2e-11) return mid;
    if ((a >= 0) === (v >= 0)) { lo = mid; a = v; } else { hi = mid; b = v; }
  }
  return (lo + hi) / 2;
}

function expectation(mu: number, variance: number, offset: number) {
  if (!finite(variance) || variance < 0) throw Error("Negative NBA R73 calibration variance");
  return Q.points.reduce((s, x, i) => s + Q.weights[i] * sigmoid(offset + mu + Math.sqrt(variance) * x), 0);
}

/** Price inputs are costs at the exact paired sportsbook/line, never another vote. */
export function makeNbaTotalReliabilityItem(p: number, overPrice: number, underPrice: number): NbaTotalReliabilityItem {
  if (!(p > 0 && p < 1) || ![overPrice, underPrice].every(v => finite(v) && Math.abs(v) >= 100)) throw Error("Invalid NBA R73 source price or probability");
  const price = p >= .5 ? overPrice : underPrice;
  const implied = (v: number) => v > 0 ? 100 / (100 + v) : Math.abs(v) / (100 + Math.abs(v));
  const vig = implied(overPrice) + implied(underPrice) - 1;
  const profit = price > 0 ? price / 100 : 100 / Math.abs(price);
  const ev = Math.max(p, 1 - p) * profit - Math.min(p, 1 - p), lp = logit(p), smooth = Math.tanh(lp);
  const x = [1, smooth, smooth * Math.tanh(10 * vig), smooth * Math.tanh(10 * ev)];
  const variance = dot(x.map((v, i) => v * prior[i]), x);
  const offset = root(z => expectation(0, variance, z) - p, lp - 16, lp + 16);
  return { x, native: p, offset };
}

export function nbaTotalReliabilityProbability(item: NbaTotalReliabilityItem, state: NbaTotalReliabilityCalibration): number {
  calibrationValid(state);
  if (!state.updates) return item.native;
  return expectation(dot(item.x, state.mean), dot(item.x, state.covariance.map(r => dot(r, item.x))), item.offset);
}

/** Tiny sufficient-state update, usable only after the caller verifies a real
 * source-frozen original lock, final availability and once-only game identity. */
export function advanceNbaTotalReliabilityCalibration(item: NbaTotalReliabilityItem, label: boolean, state: NbaTotalReliabilityCalibration): NbaTotalReliabilityCalibration {
  calibrationValid(state);
  const x = item.x, mu = dot(x, state.mean), vx = state.covariance.map(r => dot(r, x)), variance = dot(x, vx);
  const eta = Q.points.map(v => mu + Math.sqrt(variance) * v);
  const weights = eta.map((v, i) => Q.weights[i] * (label ? sigmoid(item.offset + v) : sigmoid(-item.offset - v)));
  const mass = weights.reduce((s, v) => s + v, 0);
  if (!(mass > 0)) throw Error("NBA R73 outcome has unresolved mass");
  const mean = weights.reduce((s, v, i) => s + v * eta[i], 0) / mass;
  const posteriorVariance = weights.reduce((s, v, i) => s + v * (eta[i] - mean) ** 2, 0) / mass;
  const gain = vx.map(v => v / variance);
  const covariance = state.covariance.map((r, i) => r.map((v, j) => v + gain[i] * gain[j] * (posteriorVariance - variance)));
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) covariance[i][j] = covariance[j][i] = (covariance[i][j] + covariance[j][i]) / 2;
  const next = { ...state, mean: state.mean.map((v, i) => v + gain[i] * (mean - mu)), covariance, updates: state.updates + 1 };
  calibrationValid(next);
  return next;
}

export function forecastNbaTotalReliability(input: NbaTotalReliabilityInput) {
  const { means, weights, pointDelta, calibration, noise, line } = input;
  if (![1, 3].includes(means.length) || input.sigmas.length !== means.length || weights.length !== means.length ||
      [...means, ...input.sigmas, ...weights, pointDelta, input.pointVariance, line, noise.squared].some(v => !finite(v)) ||
      means.some(v => v <= 0) || input.sigmas.some(v => v <= 0) || weights.some(v => v < 0) || Math.abs(weights.reduce((a, b) => a + b, 0) - 1) > 1e-10 ||
      input.pointVariance < 0 || !Number.isSafeInteger(input.pointTeachers) || input.pointTeachers < 0 ||
      !Number.isSafeInteger(noise.count) || noise.count < 0 || noise.squared < 4 || line < 120 || line > 350 ||
      input.sourceMargin !== undefined && !finite(input.sourceMargin) || input.uncertaintyFallback && input.pointVariance !== 0) throw Error("Invalid NBA R73 forecast input");
  calibrationValid(calibration);
  const nativeMean = dot(means, weights), nativeVariance = means.reduce((s, v, i) => s + weights[i] * (v * v + input.sigmas[i] ** 2), 0) - nativeMean ** 2;
  if (!(nativeVariance > 0)) throw Error("Invalid NBA R73 native variance");
  const pv = input.pointTeachers ? input.pointVariance : 0;
  const sigmas = input.sigmas.map(v => Math.sqrt(v * v + nativeVariance * pv));
  const pointMean = nativeMean + pointDelta, shape = (4 + noise.count) / 2, scale = noise.squared / 2;
  let ratio = noise.count % 2 ? 2 / (.75 * Math.sqrt(Math.PI)) : .75 * Math.sqrt(Math.PI);
  for (let a = noise.count % 2 ? 2.5 : 2; a < shape; a++) ratio *= (a + .5) / a;
  const normalSurvival = (at: number) => means.reduce((s, v, i) => s + weights[i] * nbaReliabilityNormalCdf((v + pointDelta - at) / sigmas[i]), 0);
  const probabilities = new Map<number, number>();
  const remember = (at: number, value: number) => {
    if (probabilities.size >= 128) probabilities.delete(probabilities.keys().next().value!);
    probabilities.set(at, value);
    return value;
  };
  const sf = (at: number): number => {
    if (!finite(at)) throw Error("Non-finite NBA R73 threshold");
    const known = probabilities.get(at);
    if (known !== undefined) return known;
    if (!noise.count || input.uncertaintyFallback) return remember(at, normalSurvival(at));
    let previous: number | undefined;
    for (const n of [64, 128, 256, 512]) {
      // Split even/odd powers of sqrt(u). The odd integral uses Gamma(a+1/2),
      // removing the endpoint square root that makes ordinary Laguerre slow.
      const q = gammaQuadrature(shape, n), odd = gammaQuadrature(shape + .5, n);
      const pair = (u: number, isOdd: boolean) => means.reduce((s, v, k) => {
        const center = (v - nativeMean) / sigmas[k], delta = (pointMean - at) * Math.sqrt(u / scale) / sigmas[k];
        const plus = nbaReliabilityNormalCdf(center + delta), minus = nbaReliabilityNormalCdf(center - delta);
        return s + weights[k] * (isOdd ? (plus - minus) / (2 * Math.sqrt(u)) : (plus + minus) / 2);
      }, 0);
      const raw = q.points.reduce((sum, u, j) => sum + q.weights[j] * pair(u, false), 0) +
        ratio * odd.points.reduce((sum, u, j) => sum + odd.weights[j] * pair(u, true), 0);
      if (raw < -1e-12 || raw > 1 + 1e-12) throw Error("NBA R73 native CDF mass differs");
      const value = Math.max(0, Math.min(1, raw));
      if (previous !== undefined && Math.abs(value - previous) < 2e-11) return remember(at, value);
      previous = value;
    }
    throw Error("NBA R73 complete Total CDF did not converge");
  };
  const native = sf(line);
  if ((pointMean >= line) !== (native >= .5)) throw new NbaTotalReliabilityCoherenceError("point");
  const item = makeNbaTotalReliabilityItem(native, input.overPrice, input.underPrice);
  const rawCalibrated = nbaTotalReliabilityProbability(item, calibration);
  let calibrated = rawCalibrated;
  const variance = nativeVariance * (1 + pv) * (noise.count && !input.uncertaintyFallback ? scale / (shape - 1) : 1);
  let radius = 4 * Math.sqrt(variance);
  for (let i = 0; i < 4 && (sf(pointMean - radius) < calibrated || sf(pointMean + radius) > calibrated); i++) radius *= 2;
  let shift = Math.abs(native - calibrated) < 1e-14 ? 0 : line - root(x => sf(x) - calibrated, pointMean - radius, pointMean + radius);
  let mean = pointMean + shift;
  const calibrationFallback = (mean >= line) !== (calibrated >= .5) || mean <= Math.abs(input.sourceMargin ?? 0);
  if (calibrationFallback) { shift = 0; mean = pointMean; calibrated = native; }
  return { mean, variance,
    survival: (at: number) => sf(at - shift), item, calibratedOver: calibrated, rawCalibratedOver: rawCalibrated,
    calibrationFallback, pointMean, shift };
}

export const __NBA_TOTAL_RELIABILITY_NUMERICS__ = { gammaQuadrature };
export { calibrationValid as assertNbaTotalReliabilityCalibration };
