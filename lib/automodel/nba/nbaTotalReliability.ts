import { createHash } from "node:crypto";
import artifact from "./modelArtifacts/nbaTotalReliabilityR1.json";
import { decodeNbaNativeFrozen } from "./nbaNativeMarginCodec";
import { createNbaNativeTotalLaw, type NbaNativeTotalReceipt } from "./nbaNativeTotal";
import { nbaForecastTimestampKey as clock } from "./nbaForecastClock";
import {
  forecastNbaTotalReliability, advanceNbaTotalReliabilityCalibration,
  assertNbaTotalReliabilityCalibration,
  nbaReliabilityNormalCdf, NbaTotalReliabilityCoherenceError,
  type NbaTotalReliabilityCalibration, type NbaTotalReliabilityInput,
} from "./nbaTotalReliabilityNumerics";

export const NBA_TOTAL_RELIABILITY_RELEASE =
  "nba_total_reliability_2026_12_18_r1_continuous_source_calibration" as const;
/** Candidate activation in this unmerged branch. Live publication requires the
 * full release gates and explicit approval of any held-out validation exception. */
export const NBA_TOTAL_RELIABILITY_ENABLED = true;

type Point = { mean: number[]; covariance: number[][]; updates: number };
export type NbaTotalReliabilityState = {
  availableAt: string;
  point: Point;
  noise: { count: number; squared: number };
  calibration: NbaTotalReliabilityCalibration;
};
type Head = {
  release: string; availableBy: string; parentEpoch: string; pointReleases: string[];
  initial: NbaTotalReliabilityState & { consumedExternalIds: number[] };
};
const H = decodeNbaNativeFrozen<Head>(artifact);
if (H.release !== NBA_TOTAL_RELIABILITY_RELEASE || H.initial.point.updates !== 85 ||
    H.initial.consumedExternalIds.length !== 85 || new Set(H.initial.consumedExternalIds).size !== 85 ||
    H.pointReleases.length !== 6 || !H.pointReleases.includes(H.parentEpoch)) throw Error("NBA Total reliability bootstrap differs");
export const NBA_TOTAL_RELIABILITY_HEAD_HASH = artifact.sha256;
export const NBA_TOTAL_RELIABILITY_AVAILABLE_BY = H.availableBy;
export const NBA_TOTAL_RELIABILITY_INITIAL_IDS = Object.freeze([...H.initial.consumedExternalIds]);
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
function canonical(v: unknown): unknown {
  return Array.isArray(v) ? v.map(canonical) : v && typeof v === "object"
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canonical(x)])) : v;
}
export const nbaTotalReliabilityHash = (v: unknown) => createHash("sha256").update(JSON.stringify(canonical(v))).digest("hex");

export function initialNbaTotalReliabilityState(): NbaTotalReliabilityState {
  return structuredClone({ availableAt: H.initial.availableAt, point: H.initial.point,
    noise: H.initial.noise, calibration: H.initial.calibration });
}
export function assertNbaTotalReliabilityState(s: NbaTotalReliabilityState): void {
  assertNbaTotalReliabilityCalibration(s.calibration);
  const n = 4 + H.pointReleases.length;
  if (!Number.isFinite(Date.parse(s.availableAt)) || clock(s.availableAt) < clock(H.availableBy) ||
      s.point.mean.length !== n || s.point.covariance.length !== n ||
      [...s.point.mean, ...s.point.covariance.flat()].some(v => !Number.isFinite(v)) ||
      s.point.covariance.some(r => r.length !== n) ||
      !Number.isSafeInteger(s.point.updates) || s.point.updates < 85 ||
      !Number.isSafeInteger(s.noise.count) || s.noise.count < 15 || !Number.isFinite(s.noise.squared) || s.noise.squared < 4 ||
      !Number.isSafeInteger(s.calibration.updates) || s.calibration.updates < 85 ||
      s.calibration.updates > s.point.updates) throw Error("Invalid NBA Total reliability state");
  const l = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(s.point.covariance[i][j] - s.point.covariance[j][i]) > 1e-12) throw Error("Asymmetric NBA reliability point posterior");
    const value = s.point.covariance[i][j] - l[i].reduce((v, x, k) => k < j ? v + x * l[j][k] : v, 0);
    if (i === j) {
      if (value <= 0) throw Error("Indefinite NBA reliability point posterior");
      l[i][j] = Math.sqrt(value);
    } else l[i][j] = value / l[j][j];
  }
}

export type NbaTotalReliabilityReceipt = {
  schema: "nba-total-reliability-receipt-r1";
  release: typeof NBA_TOTAL_RELIABILITY_RELEASE;
  headHash: string;
  parentEpoch: string;
  parentReceiptHash: string;
  pointStateHash: string;
  pointFallback: boolean;
  eventId: number;
  tip: string;
  evaluatedAt: string;
  stateAvailableAt: string;
  sportsbook: string;
  parentExecutionSportsbook: string;
  quoteCapturedAt: string;
  independentTotal: number;
  input: NbaTotalReliabilityInput;
  mean: number;
  variance: number;
  overProbability: number;
};
export type NbaTotalReliabilityAudit = {
  status: "applied"; release: typeof NBA_TOTAL_RELIABILITY_RELEASE;
  headHash: string; evaluatedAt: string; stateAvailableAt: string;
  mean: number; variance: number; receipt: NbaTotalReliabilityReceipt;
  parentProjection: { home_score: number; away_score: number; total: number; spread_home: number };
  parentMarginReceiptHash: string;
};

function geometry(input: Pick<NbaTotalReliabilityInput, "means" | "sigmas" | "weights">) {
  const mean = dot(input.means, input.weights);
  const variance = input.means.reduce((s, v, i) => s + input.weights[i] * (v * v + input.sigmas[i] ** 2), 0) - mean * mean;
  if (!(variance > 0)) throw Error("NBA reliability native variance differs");
  return { mean, variance };
}
function features(input: Pick<NbaTotalReliabilityInput, "means" | "sigmas" | "weights" | "line">, independentTotal: number) {
  const { mean, variance } = geometry(input), sd = Math.sqrt(variance);
  const x = [1, (mean - 230) / sd, (independentTotal - mean) / sd, (input.line - mean) / sd, ...H.pointReleases.map(r => Number(r === H.parentEpoch))];
  if (x.some(v => !Number.isFinite(v))) throw Error("Invalid NBA reliability source features");
  return x;
}

type Law = ReturnType<typeof forecastNbaTotalReliability> & { receipt: NbaTotalReliabilityReceipt };
const cache = new Map<string, Law>();
function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export function createNbaTotalReliabilityLaw(receipt: NbaTotalReliabilityReceipt): Law {
  const r = receipt, at = Date.parse(r.evaluatedAt), stateAt = Date.parse(r.stateAvailableAt), tip = Date.parse(r.tip), quote = Date.parse(r.quoteCapturedAt);
  if (r.schema !== "nba-total-reliability-receipt-r1" || r.release !== NBA_TOTAL_RELIABILITY_RELEASE ||
      r.headHash !== artifact.sha256 || r.parentEpoch !== H.parentEpoch || !/^[a-f0-9]{64}$/.test(r.parentReceiptHash) ||
      !/^[a-f0-9]{64}$/.test(r.pointStateHash) || !Number.isSafeInteger(r.eventId) || r.eventId <= 0 ||
      ![at, stateAt, tip, quote, r.independentTotal, r.mean, r.variance, r.overProbability].every(Number.isFinite) ||
      clock(r.evaluatedAt) < clock(H.availableBy) || clock(r.stateAvailableAt) > clock(r.evaluatedAt) ||
      clock(r.stateAvailableAt) < clock(H.availableBy) || clock(r.evaluatedAt) >= clock(r.tip) || clock(r.quoteCapturedAt) > clock(r.evaluatedAt) ||
      !r.sportsbook || !r.parentExecutionSportsbook || ["circa", "pinnacle", "bookmaker"].includes(r.sportsbook.toLowerCase()) ||
      r.input.means.length !== 3 || r.input.pointTeachers < 85 || r.input.noise.count !== r.input.pointTeachers - 70 ||
      r.input.calibration.updates < 85 || r.input.calibration.updates > r.input.pointTeachers ||
      typeof r.input.sourceMargin !== "number" || !Number.isFinite(r.input.sourceMargin) ||
      typeof r.pointFallback !== "boolean" || r.pointFallback && (r.input.pointDelta !== 0 || r.input.pointVariance !== 0)) throw Error("Invalid NBA Total reliability receipt");
  const key = nbaTotalReliabilityHash(r), old = cache.get(key);
  if (old) return old;
  const saved = structuredClone(r), law = forecastNbaTotalReliability(saved.input);
  if (Math.abs(law.mean - r.mean) > 1e-9 || Math.abs(law.variance - r.variance) > 1e-8 ||
      Math.abs(law.calibratedOver - r.overProbability) > 1e-10) throw Error("NBA Total reliability stored probability/score differs");
  const result = freeze({ ...law, receipt: saved });
  if (cache.size >= 64) cache.delete(cache.keys().next().value!);
  cache.set(key, result);
  return result;
}

export function assertNbaTotalReliabilityParent(receipt: NbaTotalReliabilityReceipt, parent: NbaNativeTotalReceipt): void {
  createNbaNativeTotalLaw(parent);
  if (receipt.parentReceiptHash !== nbaTotalReliabilityHash(parent) || receipt.eventId !== parent.eventId ||
      receipt.tip !== parent.tip || receipt.evaluatedAt !== parent.evaluatedAt || receipt.independentTotal !== parent.independent.total ||
      receipt.input.line !== parent.evaluatedLine ||
      ["means", "sigmas", "weights"].some(k => JSON.stringify(receipt.input[k as "means"]) !== JSON.stringify(parent[k as "means"]))) throw Error("NBA reliability receipt belongs to another native parent");
}

export function buildNbaTotalReliabilityReceipt(args: {
  parent: NbaNativeTotalReceipt; state: NbaTotalReliabilityState;
  sportsbook: string; parentExecutionSportsbook: string; sourceMargin: number; quoteCapturedAt: string; overPrice: number; underPrice: number;
}): NbaTotalReliabilityReceipt {
  const { parent, state } = args;
  createNbaNativeTotalLaw(parent);
  assertNbaTotalReliabilityState(state);
  const raw = { means: [...parent.means], sigmas: [...parent.sigmas], weights: [...parent.weights], line: parent.evaluatedLine };
  const x = features(raw, parent.independent.total), { variance } = geometry(raw);
  const input: NbaTotalReliabilityInput = { ...raw,
    pointDelta: dot(x, state.point.mean) * Math.sqrt(variance),
    pointVariance: dot(x, state.point.covariance.map(r => dot(r, x))),
    pointTeachers: state.point.updates, noise: structuredClone(state.noise),
    calibration: structuredClone(state.calibration), overPrice: args.overPrice, underPrice: args.underPrice, sourceMargin: args.sourceMargin };
  const sourceMean = geometry(raw).mean, proposedMean = sourceMean + input.pointDelta;
  const pointProbability = raw.means.reduce((s, v, i) => s + raw.weights[i] * nbaReliabilityNormalCdf((v + input.pointDelta - raw.line) / raw.sigmas[i]), 0);
  const pointFallback = proposedMean <= Math.abs(args.sourceMargin) || (proposedMean >= raw.line) !== (pointProbability >= .5);
  if(pointFallback){input.pointDelta=0;input.pointVariance=0;}
  let law: ReturnType<typeof forecastNbaTotalReliability>;
  try { law=forecastNbaTotalReliability(input); }
  catch(error){
    if(!(error instanceof NbaTotalReliabilityCoherenceError))throw error;
    input.pointVariance=0;input.uncertaintyFallback=true;
    law=forecastNbaTotalReliability(input);
  }
  const receipt: NbaTotalReliabilityReceipt = {
    schema: "nba-total-reliability-receipt-r1", release: NBA_TOTAL_RELIABILITY_RELEASE,
    headHash: artifact.sha256, parentEpoch: H.parentEpoch,
    parentReceiptHash: nbaTotalReliabilityHash(parent), pointStateHash: nbaTotalReliabilityHash(state.point), pointFallback,
    eventId: parent.eventId, tip: parent.tip, evaluatedAt: parent.evaluatedAt,
    stateAvailableAt: state.availableAt, sportsbook: args.sportsbook, parentExecutionSportsbook: args.parentExecutionSportsbook, quoteCapturedAt: args.quoteCapturedAt,
    independentTotal: parent.independent.total, input, mean: law.mean, variance: law.variance, overProbability: law.calibratedOver,
  };
  assertNbaTotalReliabilityParent(receipt, parent);
  return createNbaTotalReliabilityLaw(receipt).receipt;
}

/** Caller enforces once-only external game identity and source/final clocks.
 * Every target comes from the genuine score; every feature stays source-frozen. */
export function advanceNbaTotalReliabilityState(args: {
  state: NbaTotalReliabilityState; receipt: NbaTotalReliabilityReceipt; actualTotal: number; availableAt: string;
}): NbaTotalReliabilityState {
  const { state, receipt: r, actualTotal } = args;
  assertNbaTotalReliabilityState(state);
  const law = createNbaTotalReliabilityLaw(r), at = Date.parse(args.availableAt);
  if (!Number.isInteger(actualTotal) || actualTotal <= 0 || actualTotal > 600 || !Number.isFinite(at) ||
      clock(args.availableAt) < clock(new Date(Date.parse(r.tip)+5*3600000).toISOString()) ||
      clock(args.availableAt) < clock(state.availableAt)) throw Error("Invalid NBA reliability final availability");
  const x = features(r.input, r.independentTotal), source = geometry(r.input), sd = Math.sqrt(source.variance);
  const y = (actualTotal - source.mean) / sd, vx = state.point.covariance.map(row => dot(row, x));
  const gain = vx.map(v => v / (1 + dot(x, vx))), error = y - dot(x, state.point.mean);
  const covariance = state.point.covariance.map((row, i) => row.map((v, j) => v - gain[i] * vx[j]));
  for (let i = 0; i < x.length; i++) for (let j = 0; j < i; j++) covariance[i][j] = covariance[j][i] = (covariance[i][j] + covariance[j][i]) / 2;
  const label = actualTotal === r.input.line ? null : actualTotal > r.input.line;
  // A push still teaches scoring/noise, but has no binary Over/Under label.
  const calibration = label === null ? state.calibration : advanceNbaTotalReliabilityCalibration(law.item, label, state.calibration);
  const next: NbaTotalReliabilityState = {
    availableAt: args.availableAt,
    point: { mean: state.point.mean.map((v, i) => v + gain[i] * error), covariance, updates: state.point.updates + 1 },
    noise: { count: state.noise.count + 1, squared: state.noise.squared + ((actualTotal - law.pointMean) / sd) ** 2 },
    calibration,
  };
  // Binary updates can trail scoring observations by real pushes.
  if (label === null) return next;
  assertNbaTotalReliabilityState(next);
  return next;
}
