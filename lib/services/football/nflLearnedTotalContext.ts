import { createHash } from "node:crypto";
import artifact from "./modelArtifacts/nflLearnedTotalContextR1.json";
import type { NflPaidProjectionShadow } from "./balldontlieNflWeeklyProjectionShadow";
import type { NflForwardWeatherSnapshot } from "./nflForwardEvidence";
import type { NflPreviewBookOdds } from "./balldontlieNflPreviewSlate";
import { nflPairedReferenceBooksAt, nflSportsbookFamily } from "./nflMarketQualification";
import { buildNflReconciledEvidenceDistributionForecast, type NflV1WeekOneOutcomeForecast } from "./nflV1WeekOneOutcome";

export const NFL_LEARNED_TOTAL_CONTEXT_RELEASE = "nfl_learned_total_context_2026_12_03_r1_complete_exposure" as const;
export const NFL_LEARNED_TOTAL_CONTEXT_HEAD = "aa2a5105c9a3c9b8c7e5308afe2a70985f5bc593361419d97a77e62ba7897d91" as const;
type Head = { release: string; coefficients: number[]; covariance: number[][];
  calibrationMultiplier: number; calibrationVariance: number };
if (artifact.encoding !== "nfl_learned_total_context_json_r1" || artifact.sha256 !== NFL_LEARNED_TOTAL_CONTEXT_HEAD ||
    createHash("sha256").update(artifact.body).digest("hex") !== artifact.sha256) throw Error("nfl_total_context_artifact_hash");
const head = JSON.parse(artifact.body) as Head;
const dimension = 6;
if (head.release !== NFL_LEARNED_TOTAL_CONTEXT_RELEASE || head.coefficients.length !== dimension ||
    !head.coefficients.every(Number.isFinite) || head.covariance.length !== dimension ||
    head.covariance.some(row => row.length !== dimension || !row.every(Number.isFinite)) ||
    !Number.isFinite(head.calibrationMultiplier) || !(head.calibrationVariance > 0)) throw Error("nfl_total_context_artifact_shape");
const cholesky = Array.from({ length: dimension }, () => Array<number>(dimension).fill(0));
for (let i = 0; i < dimension; i++) for (let j = 0; j <= i; j++) {
  if (Math.abs(head.covariance[i]![j]! - head.covariance[j]![i]!) > 1e-10) throw Error("nfl_total_context_covariance_symmetry");
  let value = head.covariance[i]![j]!;
  for (let k = 0; k < j; k++) value -= cholesky[i]![k]! * cholesky[j]![k]!;
  cholesky[i]![j] = i === j ? Math.sqrt(value) : value / cholesky[j]![j]!;
  if (!Number.isFinite(cholesky[i]![j]) || i === j && cholesky[i]![j]! <= 0) throw Error("nfl_total_context_covariance");
}
const coefficientPoints = Array.from({ length: 2 * dimension }, (_, k) => head.coefficients.map((value, i) =>
  value + (k % 2 ? 1 : -1) * Math.sqrt(dimension) * cholesky[i]![Math.floor(k / 2)]!));
const multipliers = [head.calibrationMultiplier - Math.sqrt(head.calibrationVariance),
  head.calibrationMultiplier + Math.sqrt(head.calibrationVariance)];
// The fitted reference corpus contains retail pairs. Named-book episodes stay
// in the upstream reader; they cannot silently substitute a different feature.
const priority = ["fanduel", "draftkings", "caesars", "betmgm", "fanatics", "betrivers"];
const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i]!, 0);
const sha = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

export type NflLearnedTotalContextReceipt = {
  release: typeof NFL_LEARNED_TOTAL_CONTEXT_RELEASE; headSha256: string;
  status: "applied" | "incumbent_fallback"; reason: string;
  informationOverlap: "not_attested"; upstreamForecastSha256: string;
  projectionSha256?: string; weatherSha256?: string; reference?: NflPreviewBookOdds;
  features?: number[]; finalTotal?: number; finalLawSha256?: string;
};

/** Fitted residual calibration after the factual market read. It is neither a
 * market-free independent score nor an attestation of sharp information. */
export function applyNflLearnedTotalContext(args: {
  forecast: NflV1WeekOneOutcomeForecast; projection: NflPaidProjectionShadow | null;
  weather: NflForwardWeatherSnapshot | null; books: NflPreviewBookOdds[];
  evaluatedAt: string; gameStartsAt: string; excludedFamilies: readonly string[];
  existingLockedRecord?: boolean;
}): { forecast: NflV1WeekOneOutcomeForecast; receipt: NflLearnedTotalContextReceipt } {
  const f = args.forecast;
  const receipt: NflLearnedTotalContextReceipt = { release: NFL_LEARNED_TOTAL_CONTEXT_RELEASE,
    headSha256: NFL_LEARNED_TOTAL_CONTEXT_HEAD, status: "incumbent_fallback", reason: "unqualified_inputs",
    informationOverlap: "not_attested", upstreamForecastSha256: sha(f) };
  const fallback = (reason: string) => ({ forecast: f, receipt: { ...receipt, reason } });
  if (args.existingLockedRecord) return fallback("existing_locked_record");
  const at = Date.parse(args.evaluatedAt), tip = Date.parse(args.gameStartsAt);
  const known = (s: string) => Number.isFinite(Date.parse(s)) && Date.parse(s) <= at;
  if (!Number.isFinite(at) || !Number.isFinite(tip) || at >= tip) return fallback("invalid_evaluation_clock");
  const p = args.projection, w = args.weather;
  if (!p || p.source !== "balldontlie_weekly_projections" || p.providerGameId !== f.providerGameId ||
      p.awayTeam !== f.awayTeam || p.homeTeam !== f.homeTeam || !known(p.fetchedAt) || !known(p.providerCollectedAt) ||
      Date.parse(p.providerCollectedAt) > Date.parse(p.fetchedAt) ||
      ![p.projectedTotal, p.expectedAwayScore, p.expectedHomeScore].every(Number.isFinite) ||
      p.expectedAwayScore <= 0 || p.expectedHomeScore <= 0 ||
      Math.abs(p.projectedTotal - p.expectedHomeScore - p.expectedAwayScore) > 1e-8) return fallback("projection_unqualified");
  if (!w || w.venueTeam !== f.homeTeam || !known(w.capturedAt)) return fallback("exposure_unqualified");
  let weatherFeatures: number[];
  if (w.roofType === "fixed" && w.status === "controlled_indoor") weatherFeatures = [0, 0, 0];
  else {
    const weather = w.forecast;
    if (w.roofType !== "outdoor" || w.status !== "forecast_available" || !weather || !known(weather.fetched_at) ||
        !Number.isFinite(Date.parse(weather.forecast_for)) || Math.abs(Date.parse(weather.forecast_for) - tip) > 90 * 60_000 ||
        ![weather.wind_speed_mph, weather.temperature_f, weather.precipitation_mm].every(Number.isFinite) ||
        weather.wind_speed_mph! < 0 || weather.precipitation_mm! < 0) return fallback("weather_unqualified");
    weatherFeatures = [(weather.wind_speed_mph! / 10) ** 2, (65 - weather.temperature_f!) / 20,
      Math.log1p(weather.precipitation_mm!)];
  }
  const excluded = new Set(args.excludedFamilies.map(nflSportsbookFamily));
  const choices = nflPairedReferenceBooksAt({ books: args.books, market: "total", providerGameId: f.providerGameId,
    evaluatedAt: args.evaluatedAt, gameStartsAt: args.gameStartsAt }).filter(book =>
    !excluded.has(nflSportsbookFamily(book.sportsbook)) && priority.includes(nflSportsbookFamily(book.sportsbook)) &&
    !!book.availableAt && known(book.availableAt) && (!book.requestedAt || known(book.requestedAt) &&
      Date.parse(book.requestedAt) <= Date.parse(book.availableAt)));
  choices.sort((a, b) => priority.indexOf(nflSportsbookFamily(a.sportsbook)) - priority.indexOf(nflSportsbookFamily(b.sportsbook)));
  const reference = choices[0];
  if (!reference?.total) return fallback("nonexecuting_reference_unavailable");
  try {
    const values = f.totalDistribution.values, probabilities = f.totalDistribution.probabilities;
    if (values.length < 2 || values.length > 4096 || values.length !== probabilities.length ||
        !values.every((v, i) => Number.isFinite(v) && (i === 0 || v > values[i - 1]!)) ||
        !probabilities.every(v => Number.isFinite(v) && v >= 0) || Math.abs(probabilities.reduce((a, b) => a + b, 0) - 1) > 1e-8) return fallback("native_law_unqualified");
    const mean = dot(values, probabilities), sd = Math.sqrt(values.reduce((sum, v, i) => sum + (v - mean) ** 2 * probabilities[i]!, 0));
    if (!(sd > 0)) return fallback("native_law_degenerate");
    const z = values.map(v => (v - mean) / sd), logs = probabilities.map(p => p > 0 ? Math.log(p) : -Infinity);
    const tilt = (t: number) => {
      const logits = logs.map((v, i) => v + t * z[i]!), max = Math.max(...logits);
      const weights = logits.map(v => Math.exp(v - max)), sum = weights.reduce((a, b) => a + b, 0);
      return weights.map(v => v / sum);
    };
    const inverse = (target: number, value: (t: number) => number) => {
      let lo = -1, hi = 1;
      while (value(lo) > target && lo > -64) lo *= 2;
      while (value(hi) < target && hi < 64) hi *= 2;
      if (!(value(lo) <= target && value(hi) >= target)) throw Error("native_inverse_unattainable");
      for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (value(mid) > target) hi = mid; else lo = mid; }
      return (lo + hi) / 2;
    };
    const implied = (price: number) => price < 0 ? -price / (100 - price) : 100 / (100 + price);
    const pair = reference.total;
    const fairOver = implied(pair.overPrice) / (implied(pair.overPrice) + implied(pair.underPrice));
    const sourceTilt = inverse(fairOver, t => {
      const weights = tilt(t); let over = 0, under = 0;
      values.forEach((v, i) => { if (v > pair.line) over += weights[i]!; else if (v < pair.line) under += weights[i]!; });
      return over / (over + under);
    });
    const projectionTilt = inverse(p.projectedTotal, t => dot(values, tilt(t)));
    const features = [1, sourceTilt, projectionTilt, ...weatherFeatures];
    const posterior = values.map(() => 0);
    for (const multiplier of multipliers) for (const point of coefficientPoints) {
      const weights = tilt(multiplier * dot(features, point));
      weights.forEach((v, i) => { posterior[i]! += v / (multipliers.length * coefficientPoints.length); });
    }
    const reconciled = buildNflReconciledEvidenceDistributionForecast({ baseForecast: f,
      marginProbabilities: [...f.marginDistribution.probabilities], totalProbabilities: posterior });
    // The Margin PMF is byte-for-byte unchanged. Preserve its original public
    // floating representation rather than recomputing a conditional winner.
    const forecast = { ...reconciled, homeWinProbability: f.homeWinProbability,
      awayWinProbability: f.awayWinProbability, tieProbability: f.tieProbability };
    return { forecast, receipt: { ...receipt, status: "applied", reason: "complete_source_context",
      projectionSha256: sha(p), weatherSha256: sha(w), reference, features,
      finalTotal: forecast.expectedHomeScore + forecast.expectedAwayScore, finalLawSha256: sha(forecast) } };
  } catch { return fallback("native_calibration_unavailable"); }
}
