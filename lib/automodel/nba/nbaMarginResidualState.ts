/** Pure team-strength feedback. One Margin law owns moneyline and spread. */
export const NBA_MARGIN_CALIBRATION_RELEASE = "nba_market_relative_margin_2026_12_15_r3_parent_receipt_feedback" as const;
export const NBA_MARGIN_MIXTURE_VARIANCE = .85 * .85 ** 2 + .15 * 2.5 ** 2;
const TEAM_ALIASES: Readonly<Record<string, string>> = { GS: "GSW", NO: "NOP", NY: "NYK", SA: "SAS", UTAH: "UTA", WSH: "WAS" };
export function canonicalNbaMarginTeam(value: string): string {
  const key = value.trim().toUpperCase(); return TEAM_ALIASES[key] ?? key;
}
export type NbaMarginResidualState = { at: number; mean: number[]; covariance: number[][]; observations: number; lastId: number | null };
export type NbaMarginCalibrationHead = {
  release: string; hash: string; candidateHeadHash: string; teams: string[];
  coefficients: number[]; coefficientCovariance: number[][]; trainingFeatureMean: number[]; qPerDay: number;
  observationVariance: number; varianceMultiplier: number;
};
export type NbaMarginFeedback = { id: number; availableAt: string; homeTeam: string; awayTeam: string; baseMargin: number; referenceMean: number; actualMargin: number };
export type NbaMarginCalibrationProjection = {
  status: "applied"; release: typeof NBA_MARGIN_CALIBRATION_RELEASE; headHash: string;
  evaluatedAt: string; homeTeam: string; awayTeam: string; baseMargin: number; referenceMean: number;
  residualState: number; stateAvailableAt: string; processedOutcomes: number;
  mean: number; variance: number; sigmaBase: number;
};
export function assertNbaMarginCalibrationHead(h: NbaMarginCalibrationHead): void {
  if (h.release !== NBA_MARGIN_CALIBRATION_RELEASE || !/^[a-f0-9]{64}$/.test(h.hash) || !/^[a-f0-9]{64}$/.test(h.candidateHeadHash) ||
      !Array.isArray(h.teams) || h.teams.length !== 30 || new Set(h.teams).size !== 30 ||
      h.teams.some(t => typeof t !== "string" || !/^[A-Z]{3}$/.test(t) || canonicalNbaMarginTeam(t) !== t) ||
      !Array.isArray(h.coefficients) || h.coefficients.length !== 3 || !h.coefficients.every(Number.isFinite) ||
      !Array.isArray(h.trainingFeatureMean) || h.trainingFeatureMean.length !== 3 || !h.trainingFeatureMean.every(Number.isFinite) ||
      !Array.isArray(h.coefficientCovariance) || h.coefficientCovariance.length !== 3 ||
      h.coefficientCovariance.some(r => !Array.isArray(r) || r.length !== 3 || !r.every(Number.isFinite)) ||
      ![h.qPerDay, h.observationVariance, h.varianceMultiplier].every(Number.isFinite) ||
      h.qPerDay <= 0 || h.observationVariance <= 0 || h.varianceMultiplier <= 0) throw new Error("Invalid NBA Margin head");
  // Sampling information must be a genuine symmetric nonnegative covariance.
  const p = h.coefficientCovariance, l = Array.from({ length: 3 }, () => Array<number>(3).fill(0));
  const tolerance = 256 * Number.EPSILON * Math.max(1, ...p.flat().map(Math.abs));
  for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(p[i]![j]! - p[j]![i]!) > tolerance) throw new Error("Asymmetric NBA Margin coefficient covariance");
    let v = p[i]![j]!;
    for (let k = 0; k < j; k++) v -= l[i]![k]! * l[j]![k]!;
    if (i === j) { if (v < -tolerance) throw new Error("Indefinite NBA Margin coefficient covariance"); l[i]![j] = Math.sqrt(Math.max(0, v)); }
    else if (l[j]![j]! > Math.sqrt(tolerance)) l[i]![j] = v / l[j]![j]!;
    else if (Math.abs(v) > tolerance) throw new Error("Invalid NBA Margin coefficient information");
  }
}
function strengthFeatures(baseMargin: number, referenceMean: number): number[] {
  const delta = baseMargin - referenceMean;
  return [delta, referenceMean, delta * Math.abs(referenceMean) / 7];
}
/** Exact derivative in the independent/R7 coordinate with the source fixed. */
export function nbaMarginIndependentDeviationSlope(head: NbaMarginCalibrationHead, referenceMean: number): number {
  assertNbaMarginCalibrationHead(head);
  if (!Number.isFinite(referenceMean)) throw new Error("Invalid NBA Margin reference");
  return head.coefficients[0]! + head.coefficients[2]! * Math.abs(referenceMean) / 7;
}
function scoringResidual(h: NbaMarginCalibrationHead, features: number[]): number {
  return features.reduce((sum, value, i) => sum + value * h.coefficients[i]!, 0);
}
function samplingVariance(h: NbaMarginCalibrationHead, features: number[]): number {
  const centered = features.map((v, i) => v - h.trainingFeatureMean[i]!);
  return Math.max(0, centered.reduce((sum, value, i) => sum + value * h.coefficientCovariance[i]!
    .reduce((part, coefficient, j) => part + coefficient * centered[j]!, 0), 0));
}
export function assertNbaMarginResidualState(s: NbaMarginResidualState, h: NbaMarginCalibrationHead): void {
  const n = h.teams.length + 1;
  if (!Number.isFinite(s.at) || !Array.isArray(s.mean) || s.mean.length !== n || !s.mean.every(Number.isFinite) ||
      !Array.isArray(s.covariance) || s.covariance.length !== n || s.covariance.some(r => !Array.isArray(r) || r.length !== n || !r.every(Number.isFinite)) ||
      !Number.isSafeInteger(s.observations) || s.observations < 0 || s.lastId !== null && (!Number.isSafeInteger(s.lastId) || s.lastId <= 0)) throw new Error("Invalid NBA Margin state");
  const scale = Math.max(1, ...s.covariance.map((r, i) => Math.abs(r[i]!))), tolerance = 256 * Number.EPSILON * scale;
  const l = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(s.covariance[i]![j]! - s.covariance[j]![i]!) > tolerance) throw new Error("Asymmetric NBA Margin covariance");
    let v = s.covariance[i]![j]!;
    for (let k = 0; k < j; k++) v -= l[i]![k]! * l[j]![k]!;
    if (i === j) { if (v < -tolerance) throw new Error("Indefinite NBA Margin covariance"); l[i]![j] = Math.sqrt(Math.max(0, v)); }
    else if (l[j]![j]! > Math.sqrt(tolerance)) l[i]![j] = v / l[j]![j]!;
    else if (Math.abs(v) > tolerance) throw new Error("Singular invalid NBA Margin covariance");
  }
}
function coordinates(h: NbaMarginCalibrationHead, home: string, away: string) {
  const homeTeam = canonicalNbaMarginTeam(home), awayTeam = canonicalNbaMarginTeam(away);
  const hi = h.teams.indexOf(homeTeam) + 1, ai = h.teams.indexOf(awayTeam) + 1;
  if (hi <= 0 || ai <= 0 || hi === ai) throw new Error("Unknown or identical NBA Margin teams");
  return { homeTeam, awayTeam, hi, ai };
}
function residual(s: NbaMarginResidualState, hi: number, ai: number) { return s.mean[0]! + s.mean[hi]! - s.mean[ai]!; }
function variance(s: NbaMarginResidualState, hi: number, ai: number) {
  const p = s.covariance;
  return p[0]![0]! + p[hi]![hi]! + p[ai]![ai]! + 2 * p[0]![hi]! - 2 * p[0]![ai]! - 2 * p[hi]![ai]!;
}
export function advanceNbaMarginResidualState(args: { head: NbaMarginCalibrationHead; state: NbaMarginResidualState; observation: NbaMarginFeedback }): NbaMarginResidualState {
  const { head: h, state: s, observation: o } = args;
  assertNbaMarginCalibrationHead(h); assertNbaMarginResidualState(s, h);
  const at = Date.parse(o.availableAt) / 1000, { hi, ai } = coordinates(h, o.homeTeam, o.awayTeam);
  if (!Number.isSafeInteger(o.id) || o.id <= 0 || o.id === s.lastId || ![at, o.baseMargin, o.referenceMean, o.actualMargin].every(Number.isFinite) || at < s.at) throw new Error("Invalid NBA Margin final observation");
  const covariance = s.covariance.map((r, i) => r.map((v, j) => v + (i === j && i > 0 ? h.qPerDay * (at - s.at) / 86400 : 0)));
  const prior = { ...s, covariance }, v = covariance.map(r => r[0]! + r[hi]! - r[ai]!);
  const denominator = variance(prior, hi, ai) + h.observationVariance;
  if (!(denominator > 0)) throw new Error("Invalid NBA Margin innovation variance");
  // Calibration was absorbed once into the bootstrap's global state. The
  // observation targets that complete state; no permanent offset is added.
  const error = o.actualMargin - o.referenceMean - scoringResidual(h, strengthFeatures(o.baseMargin, o.referenceMean)) - residual(s, hi, ai);
  const next = { at, mean: s.mean.map((m, i) => m + v[i]! / denominator * error),
    covariance: covariance.map((r, i) => r.map((p, j) => p - v[i]! * v[j]! / denominator)),
    observations: s.observations + 1, lastId: o.id };
  assertNbaMarginResidualState(next, h); return next;
}
export function predictNbaCalibratedMargin(args: { head: NbaMarginCalibrationHead; state: NbaMarginResidualState; homeTeam: string; awayTeam: string; baseMargin: number; referenceMean: number; evaluatedAt: string }): NbaMarginCalibrationProjection {
  const { head: h, state: s, baseMargin, referenceMean } = args;
  assertNbaMarginCalibrationHead(h); assertNbaMarginResidualState(s, h);
  const at = Date.parse(args.evaluatedAt) / 1000, { homeTeam, awayTeam, hi, ai } = coordinates(h, args.homeTeam, args.awayTeam);
  if (![at, baseMargin, referenceMean].every(Number.isFinite) || at < s.at) throw new Error("Invalid NBA Margin prediction cutoff");
  const features = strengthFeatures(baseMargin, referenceMean), state = residual(s, hi, ai);
  const v = (variance(s, hi, ai) + 2 * h.qPerDay * (at - s.at) / 86400 + h.observationVariance + samplingVariance(h, features)) * h.varianceMultiplier;
  const mean = referenceMean + scoringResidual(h, features) + state;
  if (!Number.isFinite(mean) || !Number.isFinite(v) || v <= 0) throw new Error("Invalid NBA calibrated Margin law");
  return { status: "applied", release: NBA_MARGIN_CALIBRATION_RELEASE, headHash: h.hash, evaluatedAt: args.evaluatedAt,
    homeTeam, awayTeam, baseMargin, referenceMean, residualState: state,
    stateAvailableAt: new Date(s.at * 1000).toISOString(), processedOutcomes: s.observations,
    mean, variance: v, sigmaBase: Math.sqrt(v / NBA_MARGIN_MIXTURE_VARIANCE) };
}
