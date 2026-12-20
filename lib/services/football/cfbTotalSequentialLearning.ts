import { createHash } from "node:crypto";
import artifact from "./modelArtifacts/cfbConditionalTotalSequentialR1.json";
import { CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256, CFB_TOTAL_LEARNING_RELEASE } from "./cfbConditionalTotalVersion";

const N = 7;
export const CFB_TOTAL_LEARNING_SEED_OBSERVATIONS = artifact.seed.observationCount;
type Matrix = number[][];
export type CfbTotalLearningState = {
  mean: number[];
  covariance: Matrix;
  knownAt: string;
  consumedGameIds: string[];
  observationCount: number;
};
export type CfbTotalLearningContext = CfbTotalLearningState & { asOf: string; stateSha256: string };
export type CfbTotalLearningObservation = {
  recordId: number;
  providerGameId: string;
  forecastAt: string;
  finalAt: string;
  features: number[];
  overWon: boolean;
};
export type CfbTotalLearningPrediction = {
  release: typeof CFB_TOTAL_LEARNING_RELEASE;
  asOf: string;
  stateSha256: string;
  observationCount: number;
  features: number[];
  logitMean: number;
  logitVariance: number;
  conditionalOver: number;
};

export function cfbTotalLearningFeatures(args: { readerConditionalOver: number; marketConditionalOver: number; independentMargin: number; referenceMean: number }): number[] {
  if (![args.independentMargin, args.referenceMean].every(Number.isFinite) || !(args.readerConditionalOver > 0 && args.readerConditionalOver < 1) || !(args.marketConditionalOver > 0 && args.marketConditionalOver < 1)) throw new Error("CFB learning feature contract");
  const ml = Math.log(args.marketConditionalOver / (1 - args.marketConditionalOver));
  const d = Math.log(args.readerConditionalOver / (1 - args.readerConditionalOver)) - ml, gap = Math.abs(args.independentMargin) / 14;
  return [1, d, gap, Math.max(gap - 1, 0), d * gap, (args.referenceMean - 56) / 14, ml];
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, x]) => [key, canonical(x)]));
  return value;
}
export function cfbTotalLearningHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}
if (cfbTotalLearningHash(artifact) !== CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256) throw new Error("CFB sequential Total artifact identity mismatch");

const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i]!, 0);
const identity = () => Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => i === j ? 1 : 0));
const transpose = (a: Matrix): Matrix => a[0]!.map((_, j) => a.map(row => row[j]!));
const multiply = (a: Matrix, b: Matrix): Matrix => a.map(row => transpose(b).map(column => dot(row, column)));
const vector = (a: Matrix, x: number[]) => a.map(row => dot(row, x));
const sigmoid = (x: number) => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
const softplus = (x: number) => Math.max(x, 0) + Math.log1p(Math.exp(-Math.abs(x)));
const finiteVector = (x: unknown): x is number[] => Array.isArray(x) && x.length === N && x.every(v => typeof v === "number" && Number.isFinite(v));

function cholesky(a: Matrix): Matrix {
  if (a.length !== N || a.some(row => !finiteVector(row))) throw new Error("CFB learning covariance shape");
  const l = Array.from({ length: N }, () => Array(N).fill(0) as number[]);
  for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(a[i]![j]! - a[j]![i]!) > 1e-10) throw new Error("CFB learning covariance asymmetry");
    let v = a[i]![j]!;
    for (let k = 0; k < j; k++) v -= l[i]![k]! * l[j]![k]!;
    if (i === j) {
      if (!(v > 0) || !Number.isFinite(v)) throw new Error("CFB learning covariance is not positive definite");
      l[i]![j] = Math.sqrt(v);
    } else l[i]![j] = v / l[j]![j]!;
  }
  return l;
}
function solve(a: Matrix, b: number[]): number[] {
  const l = cholesky(a), y = Array(N).fill(0) as number[], x = [...y];
  for (let i = 0; i < N; i++) {
    let v = b[i]!;
    for (let j = 0; j < i; j++) v -= l[i]![j]! * y[j]!;
    y[i] = v / l[i]![i]!;
  }
  for (let i = N - 1; i >= 0; i--) {
    let v = y[i]!;
    for (let j = i + 1; j < N; j++) v -= l[j]![i]! * x[j]!;
    x[i] = v / l[i]![i]!;
  }
  return x;
}
function inverse(a: Matrix): Matrix {
  return transpose(identity().map(column => solve(a, column)));
}

export function cfbTotalLearningSeed(): CfbTotalLearningState {
  return {
    mean: [...artifact.seed.mean], covariance: artifact.seed.covariance.map(row => [...row]),
    knownAt: artifact.seed.knownAt, consumedGameIds: [...artifact.seed.consumedGameIds],
    observationCount: artifact.seed.observationCount,
  };
}

/** Pure sequential Laplace update. No provider, DB, clock or record mutation. */
export function updateCfbTotalLearningState(state: CfbTotalLearningState, observations: CfbTotalLearningObservation[]): CfbTotalLearningState {
  if (!finiteVector(state.mean)) throw new Error("CFB learning state mean shape");
  const consumed = new Set(state.consumedGameIds);
  if (consumed.size !== state.consumedGameIds.length || consumed.size > 2_500) throw new Error("CFB learning consumed-ID bound");
  const eligible = observations.filter(row => !consumed.has(row.providerGameId));
  if (!eligible.length) return { ...state, mean: [...state.mean], covariance: state.covariance.map(row => [...row]), consumedGameIds: [...state.consumedGameIds] };
  if (!Number.isFinite(Date.parse(state.knownAt)) || eligible.length > 2_500 || eligible.some(row => !row.providerGameId || !Number.isInteger(row.recordId) || typeof row.overWon !== "boolean" || !finiteVector(row.features) || row.features[0] !== 1 || !Number.isFinite(Date.parse(row.forecastAt)) || !Number.isFinite(Date.parse(row.finalAt)) || Date.parse(row.forecastAt) >= Date.parse(row.finalAt) || Date.parse(row.finalAt) < Date.parse(state.knownAt))) throw new Error("CFB learning observation identity/clock");
  const gameIds = new Set(eligible.map(row => row.providerGameId));
  if (gameIds.size !== eligible.length || consumed.size + eligible.length > 2_500) throw new Error("CFB learning duplicate game or season bound");
  const l = cholesky(state.covariance), z = eligible.map(row => vector(transpose(l), row.features)), offsets = eligible.map(row => dot(row.features, state.mean));
  const evaluate = (u: number[]) => {
    const gradient = [...u], hessian = identity();
    let loss = dot(u, u) / 2;
    for (let i = 0; i < eligible.length; i++) {
      const eta = offsets[i]! + dot(z[i]!, u), p = sigmoid(eta), y = Number(eligible[i]!.overWon), error = p - y;
      loss += softplus(eta) - y * eta;
      for (let j = 0; j < N; j++) {
        gradient[j]! += error * z[i]![j]!;
        for (let k = 0; k < N; k++) hessian[j]![k]! += p * (1 - p) * z[i]![j]! * z[i]![k]!;
      }
    }
    return { loss, gradient, hessian };
  };
  let u = Array(N).fill(0) as number[];
  for (let iteration = 0; iteration < 40; iteration++) {
    const current = evaluate(u);
    if (Math.max(...current.gradient.map(Math.abs)) < 1e-10) break;
    const step = solve(current.hessian, current.gradient);
    let scale = 1, accepted = false;
    for (let search = 0; search < 32; search++) {
      const next = u.map((value, i) => value - scale * step[i]!);
      if (next.every(value => Math.abs(value) < 20) && evaluate(next).loss <= current.loss + 1e-14) { u = next; accepted = true; break; }
      scale /= 2;
    }
    if (!accepted) throw new Error("CFB learning MAP line search failed");
  }
  const final = evaluate(u);
  if (Math.max(...final.gradient.map(Math.abs)) > 1e-9) throw new Error("CFB learning MAP did not converge");
  const correction = vector(l, u), rawCovariance = multiply(multiply(l, inverse(final.hessian)), transpose(l));
  const covariance = rawCovariance.map((row, i) => row.map((value, j) => (value + rawCovariance[j]![i]!) / 2));
  cholesky(covariance);
  return {
    mean: state.mean.map((value, i) => value + correction[i]!), covariance,
    knownAt: eligible.map(row => row.finalAt).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1)!,
    consumedGameIds: [...state.consumedGameIds, ...eligible.map(row => row.providerGameId)],
    observationCount: state.observationCount + eligible.length,
  };
}

export function buildCfbTotalLearningContext(args: { asOf: string; observations: CfbTotalLearningObservation[]; seed?: CfbTotalLearningState }): CfbTotalLearningContext | null {
  const asOf = Date.parse(args.asOf), seed = args.seed ?? cfbTotalLearningSeed();
  if (!Number.isFinite(asOf) || asOf <= Date.parse(seed.knownAt)) return null;
  const consumed = new Set(seed.consumedGameIds);
  const rows = args.observations.filter(row => Date.parse(row.finalAt) < asOf && !consumed.has(row.providerGameId)).sort((a, b) => Date.parse(a.finalAt) - Date.parse(b.finalAt) || a.recordId - b.recordId);
  let state = seed;
  for (let i = 0; i < rows.length;) {
    const group: CfbTotalLearningObservation[] = [], timestamp = Date.parse(rows[i]!.finalAt);
    while (i < rows.length && Date.parse(rows[i]!.finalAt) === timestamp) group.push(rows[i++]!);
    state = updateCfbTotalLearningState(state, group);
  }
  return { ...state, asOf: args.asOf, stateSha256: cfbTotalLearningHash(state) };
}

export function predictCfbSequentialTotal(context: CfbTotalLearningContext, features: number[]): CfbTotalLearningPrediction {
  if (!finiteVector(features) || features[0] !== 1 || Date.parse(context.knownAt) >= Date.parse(context.asOf)) throw new Error("CFB learning prediction input/clock");
  const logitMean = dot(features, context.mean), logitVariance = dot(features, vector(context.covariance, features));
  if (!(logitVariance > 0) || !Number.isFinite(logitMean)) throw new Error("CFB learning predictive uncertainty");
  const conditionalOver = cfbTotalPredictiveProbability(logitMean, logitVariance);
  return { release: CFB_TOTAL_LEARNING_RELEASE, asOf: context.asOf, stateSha256: context.stateSha256, observationCount: context.observationCount, features: [...features], logitMean, logitVariance, conditionalOver };
}

export function cfbTotalPredictiveProbability(logitMean: number, logitVariance: number): number {
  if (!Number.isFinite(logitMean) || !(logitVariance > 0) || !Number.isFinite(logitVariance)) throw new Error("CFB learning predictive moments");
  const sd = Math.sqrt(2 * logitVariance);
  const probability = artifact.quadrature.nodes.reduce((sum, node, i) => sum + artifact.quadrature.weights[i]! * sigmoid(logitMean + sd * node), 0);
  if (!(probability > 0 && probability < 1)) throw new Error("CFB learning predictive probability");
  return probability;
}
