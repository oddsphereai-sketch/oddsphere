import artifact from "./modelArtifacts/nbaNativeMarginEnsembleR1.json";
import { decodeNbaFloat64, encodeNbaFloat64, decodeNbaNativeFrozen, nbaNativeLogSum, type NbaFloat64Block } from "./nbaNativeMarginCodec";
import type { NbaMarginFeedback } from "./nbaMarginResidualState";
import { canonicalNbaMarginTeam } from "./nbaMarginResidualState";
import { createHash } from "node:crypto";

export const NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE = "nba_native_margin_ensemble_2026_12_15_r1_joint_source_learning" as const;
export type NbaNativeMarginHead = {
  release: typeof NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE; availableBy: string; family: "complete_control_positive_native_mixture";
  controlParentRelease: string; controlParentHeadHash: string; conditionalObjectHash: string;
  positiveSourceRelease: string; gateRelease: string;
  positiveHyperparameters: { teams: string[]; qPerDay: number; observationVariance: number; varianceMultiplier: number };
  positivePoints: number[][]; positivePriorLogWeights: number[]; gatePoints: number[]; gatePriorLogWeights: number[];
};
function freezeNativeHead<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeNativeHead(child);
    Object.freeze(value);
  }
  return value;
}
export const NBA_NATIVE_MARGIN_HEAD = freezeNativeHead({
  ...decodeNbaNativeFrozen<NbaNativeMarginHead>(artifact), hash: artifact.sha256,
});
const HEAD = NBA_NATIVE_MARGIN_HEAD;
if (HEAD.release !== NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE || HEAD.family !== "complete_control_positive_native_mixture" ||
    HEAD.positivePoints.length !== 1089 || HEAD.gatePoints.length !== 33 || !Number.isFinite(Date.parse(HEAD.availableBy))) {
  throw new Error("NBA native Margin head contract differs");
}

export type NbaPositiveMarginState = { at: number; observations: number; means: Float64Array; covariance: Float64Array; logWeights: Float64Array };
export type NbaNativeGateState = { observations: number; logWeights: Float64Array };
export type NbaEncodedPositiveMarginState = { at: number; observations: number; means: NbaFloat64Block; covariance: NbaFloat64Block; logWeights: NbaFloat64Block };
export type NbaEncodedGateState = { observations: number; logWeights: NbaFloat64Block };
export type NbaNativeMarginState = { positive: NbaPositiveMarginState; gate: NbaNativeGateState };
export type NbaEncodedNativeMarginState = { positive: NbaEncodedPositiveMarginState; gate: NbaEncodedGateState };
export type NbaNativeGateFeedback = {
  release: typeof NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE; headHash: string; evaluatedAt: string; eventId: number;
  homeLine: number | null; controlHomeWin: number; controlHomeCover: number | null; positiveHomeWin: number; positiveHomeCover: number | null;
  sha256: string;
};
const N = HEAD.positiveHyperparameters.teams.length + 1, P = HEAD.positivePoints.length;
export const nbaNativeSigmoid = (x: number): number => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));

export function validateNbaNativeMarginState(s: NbaNativeMarginState): void {
  if (!s || !Number.isFinite(s.positive.at) || !Number.isSafeInteger(s.positive.observations) || s.positive.observations < 259 ||
      !Number.isSafeInteger(s.gate.observations) || s.gate.observations < 108 ||
      s.positive.means.length !== P * N || s.positive.covariance.length !== N * N || s.positive.logWeights.length !== P ||
      s.gate.logWeights.length !== HEAD.gatePoints.length ||
      [s.positive.means, s.positive.covariance, s.positive.logWeights, s.gate.logWeights].some(a => a.some(v => !Number.isFinite(v))) ||
      Math.abs(nbaNativeLogSum(s.positive.logWeights)) > 1e-9 || Math.abs(nbaNativeLogSum(s.gate.logWeights)) > 1e-9) {
    throw new Error("Invalid NBA native Margin posterior");
  }
  for (let i = 0; i < N; i++) {
    if (s.positive.covariance[i * N + i] < 0) throw new Error("Negative NBA native state variance");
    for (let j = 0; j < i; j++) if (Math.abs(s.positive.covariance[i * N + j] - s.positive.covariance[j * N + i]) > 1e-8) {
      throw new Error("Asymmetric NBA native state covariance");
    }
  }
  // Symmetry and nonnegative diagonal alone do not prove a covariance is PSD.
  const cholesky = new Float64Array(N*N), tolerance = 1e-8;
  for (let i=0;i<N;i++) for (let j=0;j<=i;j++) {
    let residual=s.positive.covariance[i*N+j];
    for(let k=0;k<j;k++)residual-=cholesky[i*N+k]*cholesky[j*N+k];
    if(i===j){if(residual < -tolerance)throw Error('Indefinite NBA native state covariance');cholesky[i*N+j]=Math.sqrt(Math.max(0,residual));}
    else if(cholesky[j*N+j]>tolerance)cholesky[i*N+j]=residual/cholesky[j*N+j];
    else if(Math.abs(residual)>tolerance)throw Error('Indefinite NBA native state covariance');
  }
}

export function decodeNbaNativeMarginState(s: NbaEncodedNativeMarginState): NbaNativeMarginState {
  const result = { positive: { at: s.positive.at, observations: s.positive.observations,
    means: decodeNbaFloat64(s.positive.means, [P, N]), covariance: decodeNbaFloat64(s.positive.covariance, [N, N]),
    logWeights: decodeNbaFloat64(s.positive.logWeights, [P]) },
  gate: { observations: s.gate.observations, logWeights: decodeNbaFloat64(s.gate.logWeights, [HEAD.gatePoints.length]) } };
  validateNbaNativeMarginState(result); return result;
}

export function encodeNbaNativeMarginState(s: NbaNativeMarginState): NbaEncodedNativeMarginState {
  validateNbaNativeMarginState(s);
  return { positive: { at: s.positive.at, observations: s.positive.observations,
    means: encodeNbaFloat64(s.positive.means, [P, N]), covariance: encodeNbaFloat64(s.positive.covariance, [N, N]),
    logWeights: encodeNbaFloat64(s.positive.logWeights, [P]) },
  gate: { observations: s.gate.observations, logWeights: encodeNbaFloat64(s.gate.logWeights, [HEAD.gatePoints.length]) } };
}

function coordinates(home: string, away: string): Float64Array {
  const hi = HEAD.positiveHyperparameters.teams.indexOf(canonicalNbaMarginTeam(home)), ai = HEAD.positiveHyperparameters.teams.indexOf(canonicalNbaMarginTeam(away));
  if (hi < 0 || ai < 0 || hi === ai) throw new Error("Invalid NBA native team identity");
  const v = new Float64Array(N); v[0] = 1; v[hi + 1] = 1; v[ai + 1] = -1; return v;
}

export function projectNbaPositiveMargin(args: { state: NbaPositiveMarginState; homeTeam: string; awayTeam: string;
  baseMargin: number; referenceMean: number; evaluatedAt: string }): { means: Float64Array; logWeights: Float64Array; varianceWithin: number; sigmaBase: number } {
  const { state: s } = args, at = Date.parse(args.evaluatedAt) / 1000;
  if (![at, args.baseMargin, args.referenceMean].every(Number.isFinite) || at < s.at) throw new Error("Invalid NBA positive Margin forecast clock");
  const v = coordinates(args.homeTeam, args.awayTeam), means = new Float64Array(P);
  for (let p = 0; p < P; p++) {
    const point = HEAD.positivePoints[p]; const lambda = nbaNativeSigmoid(point[0] + point[1] * Math.abs(args.referenceMean) / 7);
    let residual = 0; for (let j = 0; j < N; j++) residual += s.means[p * N + j] * v[j];
    means[p] = args.referenceMean + lambda * (args.baseMargin - args.referenceMean) + residual;
  }
  let variance = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) variance += v[i] * s.covariance[i * N + j] * v[j];
  const h = HEAD.positiveHyperparameters;
  const within = (variance + 2 * h.qPerDay * (at - s.at) / 86400 + h.observationVariance) * h.varianceMultiplier;
  if (!(within > 0 && Number.isFinite(within))) throw new Error("Invalid NBA positive Margin variance");
  return { means, logWeights: s.logWeights, varianceWithin: within, sigmaBase: Math.sqrt(within / (.85 * .85 ** 2 + .15 * 2.5 ** 2)) };
}

export function advanceNbaPositiveMargin(state: NbaPositiveMarginState, o: NbaMarginFeedback): NbaPositiveMarginState {
  const at = Date.parse(o.availableAt) / 1000;
  if (!Number.isSafeInteger(o.id) || o.id <= 0 || ![at, o.baseMargin, o.referenceMean, o.actualMargin].every(Number.isFinite) || at < state.at) {
    throw new Error("Invalid NBA positive Margin finalization");
  }
  const v = coordinates(o.homeTeam, o.awayTeam), h = HEAD.positiveHyperparameters;
  const covariance = new Float64Array(state.covariance), means = new Float64Array(state.means), logWeights = new Float64Array(state.logWeights);
  const dt = (at - state.at) / 86400; for (let i = 1; i < N; i++) covariance[i * N + i] += h.qPerDay * dt;
  const cv = new Float64Array(N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) cv[i] += covariance[i * N + j] * v[j];
  let innovation = h.observationVariance; for (let j = 0; j < N; j++) innovation += v[j] * cv[j];
  if (!(innovation > 0)) throw new Error("Invalid NBA positive innovation variance");
  for (let p = 0; p < P; p++) {
    const point = HEAD.positivePoints[p], lambda = nbaNativeSigmoid(point[0] + point[1] * Math.abs(o.referenceMean) / 7);
    let expected = o.referenceMean + lambda * (o.baseMargin - o.referenceMean);
    for (let j = 0; j < N; j++) expected += means[p * N + j] * v[j];
    const error = o.actualMargin - expected;
    logWeights[p] += -.5 * (error * error / innovation + Math.log(2 * Math.PI * innovation));
    for (let j = 0; j < N; j++) means[p * N + j] += error * cv[j] / innovation;
  }
  const normalization = nbaNativeLogSum(logWeights); for (let p = 0; p < P; p++) logWeights[p] -= normalization;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) covariance[i * N + j] -= cv[i] * cv[j] / innovation;
  for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) covariance[i * N + j] = covariance[j * N + i] = (covariance[i * N + j] + covariance[j * N + i]) / 2;
  return { at, observations: state.observations + 1, means, covariance, logWeights };
}

export function nbaNativeGateMoments(state: NbaNativeGateState): { weight: number; variance: number } {
  const normalization = nbaNativeLogSum(state.logWeights); let weight = 0;
  for (let i = 0; i < HEAD.gatePoints.length; i++) weight += Math.exp(state.logWeights[i] - normalization) * nbaNativeSigmoid(HEAD.gatePoints[i]);
  let variance = 0; for (let i = 0; i < HEAD.gatePoints.length; i++) variance += Math.exp(state.logWeights[i] - normalization) * (nbaNativeSigmoid(HEAD.gatePoints[i]) - weight) ** 2;
  return { weight, variance };
}

export function nbaNativeGateFeedbackChecksum(f: Omit<NbaNativeGateFeedback, "sha256">): string {
  return createHash("sha256").update(JSON.stringify([f.release, f.headHash, f.evaluatedAt, f.eventId, f.homeLine,
    f.controlHomeWin, f.controlHomeCover, f.positiveHomeWin, f.positiveHomeCover])).digest("hex");
}

export function validateNbaNativeGateFeedback(f: NbaNativeGateFeedback): void {
  if (!f || f.release !== NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE || f.headHash !== HEAD.hash ||
      !Number.isFinite(Date.parse(f.evaluatedAt)) || Date.parse(f.evaluatedAt) < Date.parse(HEAD.availableBy) ||
      !Number.isSafeInteger(f.eventId) || f.eventId <= 0 || f.homeLine !== null && !Number.isFinite(f.homeLine) ||
      [f.controlHomeWin, f.positiveHomeWin].some(p => !Number.isFinite(p) || p <= 0 || p >= 1) ||
      f.sha256 !== nbaNativeGateFeedbackChecksum(f)) {
    throw new Error("Invalid NBA native gate original receipt");
  }
  if (f.homeLine === null) {
    if (f.controlHomeCover !== null || f.positiveHomeCover !== null) throw new Error("NBA native gate invented an unpriced Spread contract");
    return;
  }
  if ([f.controlHomeCover, f.positiveHomeCover].some(p => p === null || !Number.isFinite(p) || p <= 0 || p >= 1)) throw new Error("NBA native Spread probability is missing");
  const t = -f.homeLine;
  for (const [q, p] of [[f.controlHomeWin, f.controlHomeCover], [f.positiveHomeWin, f.positiveHomeCover]] as [number,number|null][]) {
    if (t > 0 && p! > q + 1e-12 || t < 0 && p! < q - 1e-12 || t === 0 && Math.abs(p! - q) > 1e-12) {
      throw new Error("NBA native original probabilities are not one law");
    }
  }
}

/** Validate the saved checksum exactly, then compare a recomputed law using
 * only a floating-point roundoff allowance. Never replace the saved receipt,
 * its probabilities, or its checksum with newly computed values. */
export function nbaNativeGateMatchesRecomputedLaw(saved:NbaNativeGateFeedback,expected:NbaNativeGateFeedback):boolean {
  validateNbaNativeGateFeedback(saved);
  if(saved.release!==expected.release||saved.headHash!==expected.headHash||saved.evaluatedAt!==expected.evaluatedAt||saved.eventId!==expected.eventId||saved.homeLine!==expected.homeLine)return false;
  return (["controlHomeWin","controlHomeCover","positiveHomeWin","positiveHomeCover"] as const).every(key=>{
    const a=saved[key],b=expected[key];
    return a===null||b===null?a===b:Math.abs(a-b)<=4*Number.EPSILON;
  });
}

export function advanceNbaNativeGate(state: NbaNativeGateState, feedback: NbaNativeGateFeedback, actualMargin: number): NbaNativeGateState {
  validateNbaNativeGateFeedback(feedback);
  if (!Number.isFinite(actualMargin) || actualMargin === 0) throw new Error("Invalid NBA native winner final");
  const t = feedback.homeLine === null ? null : -feedback.homeLine;
  const outcome = (q: number, p: number | null): number => {
    if (t === null || actualMargin === t || t === 0) return actualMargin > 0 ? q : 1 - q;
    if (p === null) throw new Error("NBA native gate lacks its original Spread probability");
    const values = t > 0 ? [1 - q, q - p, p] : [1 - p, p - q, q];
    const region = actualMargin <= Math.min(0, t) ? 0 : actualMargin <= Math.max(0, t) ? 1 : 2;
    return values[region];
  };
  const control = outcome(feedback.controlHomeWin, feedback.controlHomeCover), positive = outcome(feedback.positiveHomeWin, feedback.positiveHomeCover);
  const logWeights = new Float64Array(state.logWeights);
  for (let i = 0; i < HEAD.gatePoints.length; i++) {
    const weight = nbaNativeSigmoid(HEAD.gatePoints[i]), likelihood = (1 - weight) * control + weight * positive;
    if (!(likelihood > 0 && likelihood <= 1)) throw new Error("Invalid NBA native joint outcome likelihood");
    logWeights[i] += Math.log(likelihood);
  }
  const normalization = nbaNativeLogSum(logWeights); for (let i = 0; i < logWeights.length; i++) logWeights[i] -= normalization;
  return { observations: state.observations + 1, logWeights };
}
