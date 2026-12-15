import { createNbaConditionalMarginLaw, NBA_CONDITIONAL_MARGIN_HEAD, NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,
  NBA_CONDITIONAL_MARGIN_RELEASE, nbaConditionalMarginLogNormalTail } from "./nbaConditionalMargin";
import { nbaNormalCdf } from "./nbaNormalProbability";
import { decodeNbaFloat64, encodeNbaFloat64, nbaNativeLogSum, type NbaFloat64Block } from "./nbaNativeMarginCodec";
import { NBA_NATIVE_MARGIN_HEAD, NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE, nbaNativeGateMoments, projectNbaPositiveMargin, nbaNativeGateFeedbackChecksum,
  type NbaNativeGateFeedback, type NbaNativeMarginState } from "./nbaNativeMarginState";

export type NbaNativeMarginControl = {
  kind: "two_normal" | "winner_conditioned";
  parentHeadHash: string; parentMean: number; parentVariance: number; referenceMean: number; homeWinProbability: number;
};
export type NbaNativeMarginReceipt = {
  schema: "nba-native-margin-receipt-r1";
  release: typeof NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE; headHash: string; evaluatedAt: string; stateAvailableAt: string;
  eventId: number; total: number; control: NbaNativeMarginControl;
  positive: { means: NbaFloat64Block; logWeights: NbaFloat64Block; sigmaBase: number; referenceMean: number };
  positiveWeight: number; gateWeightVariance: number;
};
export type NbaNativeMarginAudit = {
  status: "applied"; release: typeof NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE; headHash: string; evaluatedAt: string;
  receipt: NbaNativeMarginReceipt; feedback: NbaNativeGateFeedback; mean: number; variance: number;
  effectivePositiveWeight: number; positiveConditionalApplied: boolean; wholeControlFallback: boolean;
};
const NORM = .85 * .85 ** 2 + .15 * 2.5 ** 2, LOG_CORE = Math.log(.85), LOG_TAIL = Math.log(.15);
const mixLog = (a: number, b: number): number => { const m = Math.max(a, b); return m + Math.log(Math.exp(a - m) + Math.exp(b - m)); };
const parentSurvival = (mean: number, sigma: number, threshold: number): number =>
  .85 * nbaNormalCdf((mean - threshold) / (.85 * sigma)) + .15 * nbaNormalCdf((mean - threshold) / (2.5 * sigma));

type NativeLaw = { mean: number; variance: number; survival: (threshold: number) => number };
type EnsembleLaw = NativeLaw & {
  receipt: NbaNativeMarginReceipt; effectivePositiveWeight: number; positiveConditionalApplied: boolean;
  wholeControlFallback: boolean; control: NativeLaw; positive: NativeLaw;
};
// Only receipts cloned and deeply frozen by this factory enter the cache.
// A mutable caller object is always revalidated, including after mutation.
const nativeLaws = new WeakMap<NbaNativeMarginReceipt, EnsembleLaw>();

function controlLaw(c: NbaNativeMarginControl): NativeLaw {
  if (c.parentHeadHash !== NBA_NATIVE_MARGIN_HEAD.controlParentHeadHash ||
      ![c.parentMean, c.parentVariance, c.referenceMean, c.homeWinProbability].every(Number.isFinite) ||
      c.parentVariance <= 0 || c.homeWinProbability <= 0 || c.homeWinProbability >= 1) throw new Error("Invalid NBA native control parent");
  if (c.kind === "winner_conditioned") return createNbaConditionalMarginLaw({
    release: NBA_CONDITIONAL_MARGIN_RELEASE, objectSha256: NBA_CONDITIONAL_MARGIN_OBJECT_SHA256,
    parentMean: c.parentMean, parentVariance: c.parentVariance, referenceMean: c.referenceMean,
    homeWinProbability: c.homeWinProbability, coreSigmaMultiplier: .85, tailSigmaMultiplier: 2.5, tailWeight: .15,
  });
  if (c.kind !== "two_normal") throw new Error("Unknown NBA native control family");
  const sigma = Math.sqrt(c.parentVariance / NORM);
  if (Math.abs(parentSurvival(c.parentMean, sigma, 0) - c.homeWinProbability) > 1e-12) throw new Error("NBA native control winner mass differs");
  return { mean: c.parentMean, variance: c.parentVariance,
    survival: threshold => threshold === 0 ? c.homeWinProbability : parentSurvival(c.parentMean, sigma, threshold) };
}

function positiveLaw(r: NbaNativeMarginReceipt): NativeLaw & { conditionalApplied: boolean } {
  const p = r.positive, count = NBA_NATIVE_MARGIN_HEAD.positivePoints.length;
  if (!Number.isFinite(p.sigmaBase) || p.sigmaBase <= 0 || p.referenceMean !== r.control.referenceMean) throw new Error("Invalid NBA positive native source");
  const means = decodeNbaFloat64(p.means, [count]), logWeights = decodeNbaFloat64(p.logWeights, [count]);
  const normalization = nbaNativeLogSum(logWeights);
  if (Math.abs(normalization) > 1e-9) throw new Error("NBA positive posterior mass differs");
  const weights = Float64Array.from(logWeights, value => Math.exp(value - normalization));
  let parentMean = 0, parentSecond = 0, win = 0;
  const points = NBA_CONDITIONAL_MARGIN_HEAD.points;
  const length = count * points.length;
  const shapeMeans = new Float64Array(length), coreScales = new Float64Array(length), tailScales = new Float64Array(length);
  const logNegative = new Float64Array(length), logPositive = new Float64Array(length), negativeMass = new Float64Array(length), positiveMass = new Float64Array(length);
  let mean = 0, second = 0;
  for (let i = 0; i < count; i++) {
    const mu = means[i], weight = weights[i], q = parentSurvival(mu, p.sigmaBase, 0);
    if (!(q > 0 && q < 1)) throw new Error("NBA positive component winner mass unresolved");
    parentMean += weight * mu; parentSecond += weight * (NORM * p.sigmaBase ** 2 + mu * mu); win += weight * q;
    for (let j = 0; j < points.length; j++) {
      const [b, g, t] = points[j], k = i * points.length + j;
      const m = mu + 5 * b + g * (mu - p.referenceMean), core = p.sigmaBase * .85 * Math.exp(t), tail = p.sigmaBase * 2.5 * Math.exp(t);
      shapeMeans[k] = m; coreScales[k] = core; tailScales[k] = tail;
      const ln = mixLog(LOG_CORE + nbaConditionalMarginLogNormalTail(m / core), LOG_TAIL + nbaConditionalMarginLogNormalTail(m / tail));
      const lp = mixLog(LOG_CORE + nbaConditionalMarginLogNormalTail(-m / core), LOG_TAIL + nbaConditionalMarginLogNormalTail(-m / tail));
      logNegative[k] = ln; logPositive[k] = lp;
      negativeMass[k] = weight * (1 - q) / points.length; positiveMass[k] = weight * q / points.length;
      let fn = 0, fp = 0, sn = 0, sp = 0;
      for (const [w, sd] of [[.85, core], [.15, tail]]) {
        const z = m / sd, phi = Math.exp(-.5 * z * z) / Math.sqrt(2 * Math.PI);
        const n = Math.exp(nbaConditionalMarginLogNormalTail(z)), pos = Math.exp(nbaConditionalMarginLogNormalTail(-z));
        fn += w * (m * n - sd * phi); fp += w * (m * pos + sd * phi);
        sn += w * ((m * m + sd * sd) * n - m * sd * phi); sp += w * ((m * m + sd * sd) * pos + m * sd * phi);
      }
      mean += negativeMass[k] * fn / Math.exp(ln) + positiveMass[k] * fp / Math.exp(lp);
      second += negativeMass[k] * sn / Math.exp(ln) + positiveMass[k] * sp / Math.exp(lp);
    }
  }
  const variance = second - mean * mean;
  if (![mean, variance, win].every(Number.isFinite) || variance <= 0) throw new Error("NBA positive native moments unresolved");
  if ((mean >= 0) !== (win >= .5) || Math.abs(mean) >= r.total) {
    return { mean: parentMean, variance: parentSecond - parentMean * parentMean, conditionalApplied: false,
      survival: threshold => threshold === 0 ? win : means.reduce((sum, mu, i) => sum + weights[i] * parentSurvival(mu, p.sigmaBase, threshold), 0) };
  }
  return { mean, variance, conditionalApplied: true,
    survival: threshold => {
      if (!Number.isFinite(threshold)) throw new Error("NBA native contract threshold is not finite");
      if (threshold === 0) return win;
      let value = 0;
      for (let k = 0; k < length; k++) {
        const m = shapeMeans[k], core = coreScales[k], tail = tailScales[k];
        if (threshold > 0) {
          const numerator = mixLog(LOG_CORE + nbaConditionalMarginLogNormalTail((threshold - m) / core), LOG_TAIL + nbaConditionalMarginLogNormalTail((threshold - m) / tail));
          value += positiveMass[k] * Math.exp(numerator - logPositive[k]);
        } else {
          const numerator = mixLog(LOG_CORE + nbaConditionalMarginLogNormalTail((m - threshold) / core), LOG_TAIL + nbaConditionalMarginLogNormalTail((m - threshold) / tail));
          value += negativeMass[k] * Math.exp(numerator - logNegative[k]);
        }
      }
      return threshold > 0 ? value : 1 - value;
    } };
}

export function createNbaNativeMarginEnsembleLaw(receipt: NbaNativeMarginReceipt): EnsembleLaw {
  const cached = nativeLaws.get(receipt);
  if (cached) return cached;
  const r = structuredClone(receipt);
  if (!r || r.schema !== "nba-native-margin-receipt-r1" || r.release !== NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE ||
      r.headHash !== NBA_NATIVE_MARGIN_HEAD.hash || Date.parse(r.evaluatedAt) < Date.parse(NBA_NATIVE_MARGIN_HEAD.availableBy) ||
      !Number.isFinite(Date.parse(r.evaluatedAt)) || !Number.isFinite(Date.parse(r.stateAvailableAt)) || Date.parse(r.stateAvailableAt) > Date.parse(r.evaluatedAt) ||
      !Number.isSafeInteger(r.eventId) || r.eventId <= 0 || !Number.isFinite(r.total) || r.total < 120 || r.total > 350 ||
      !Number.isFinite(r.positiveWeight) || r.positiveWeight <= 0 || r.positiveWeight >= 1 ||
      !Number.isFinite(r.gateWeightVariance) || r.gateWeightVariance < 0 || r.gateWeightVariance > .25 ||
      NBA_NATIVE_MARGIN_HEAD.conditionalObjectHash !== NBA_CONDITIONAL_MARGIN_OBJECT_SHA256) throw new Error("Invalid NBA native ensemble receipt");
  Object.freeze(r.control);
  for (const block of [r.positive.means, r.positive.logWeights]) { Object.freeze(block.shape); Object.freeze(block); }
  Object.freeze(r.positive); Object.freeze(r);
  const control = Object.freeze(controlLaw(r.control)), positive = Object.freeze(positiveLaw(r));
  let weight = r.positiveWeight;
  let mean = (1 - weight) * control.mean + weight * positive.mean;
  const win = (1 - weight) * control.survival(0) + weight * positive.survival(0);
  const wholeControlFallback = (mean >= 0) !== (win >= .5) || Math.abs(mean) >= r.total;
  if (wholeControlFallback) { weight = 0; mean = control.mean; }
  const variance = (1 - weight) * (control.variance + control.mean ** 2) + weight * (positive.variance + positive.mean ** 2) - mean ** 2;
  if (![mean, variance].every(Number.isFinite) || variance <= 0) throw new Error("NBA complete native variance unresolved");
  const survival = (threshold: number): number => {
    if (!Number.isFinite(threshold)) throw new Error("NBA native threshold is not finite");
    const value = (1 - weight) * control.survival(threshold) + weight * positive.survival(threshold);
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error("NBA complete native probability unresolved");
    return value;
  };
  const law = Object.freeze({ receipt: r, mean, variance, survival, effectivePositiveWeight: weight,
    positiveConditionalApplied: positive.conditionalApplied, wholeControlFallback, control, positive });
  nativeLaws.set(r, law);
  return law;
}

export function buildNbaNativeMarginEnsembleReceipt(args: {
  state: NbaNativeMarginState; evaluatedAt: string; homeTeam: string; awayTeam: string; baseMargin: number;
  referenceMean: number; total: number; eventId: number; control: NbaNativeMarginControl;
}): NbaNativeMarginReceipt {
  const projection = projectNbaPositiveMargin({ state: args.state.positive, homeTeam: args.homeTeam, awayTeam: args.awayTeam,
    baseMargin: args.baseMargin, referenceMean: args.referenceMean, evaluatedAt: args.evaluatedAt });
  const moments = nbaNativeGateMoments(args.state.gate);
  return { schema: "nba-native-margin-receipt-r1", release: NBA_NATIVE_MARGIN_ENSEMBLE_RELEASE, headHash: NBA_NATIVE_MARGIN_HEAD.hash,
    evaluatedAt: args.evaluatedAt, stateAvailableAt: new Date(args.state.positive.at * 1000).toISOString(), eventId: args.eventId,
    total: args.total, control: args.control, positive: { means: encodeNbaFloat64(projection.means, [projection.means.length]),
      logWeights: encodeNbaFloat64(projection.logWeights, [projection.logWeights.length]), sigmaBase: projection.sigmaBase, referenceMean: args.referenceMean },
    positiveWeight: moments.weight, gateWeightVariance: moments.variance };
}

export function nbaNativeMarginFeedback(receipt: NbaNativeMarginReceipt, homeLine: number | null): NbaNativeGateFeedback {
  const law = createNbaNativeMarginEnsembleLaw(receipt);
  const value = { release: receipt.release, headHash: receipt.headHash, evaluatedAt: receipt.evaluatedAt, eventId: receipt.eventId,
    homeLine, controlHomeWin: law.control.survival(0), controlHomeCover: homeLine === null ? null : law.control.survival(-homeLine),
    positiveHomeWin: law.positive.survival(0), positiveHomeCover: homeLine === null ? null : law.positive.survival(-homeLine) };
  return { ...value, sha256: nbaNativeGateFeedbackChecksum(value) };
}
