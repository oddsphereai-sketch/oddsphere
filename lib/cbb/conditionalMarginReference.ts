/** C18 ancillary source transport. It never updates a forecast or identifies
 * sharp bettors. Cross-line transport is an explicit native-marginal assumption. */
import { createCbbJointSourceReferencePricer, cbbNativeAdmissionMarket, type CbbSourceReferenceResult } from "./contextualSourceReferenceResearch";
import type { CbbContextualConsumerQuote } from "./contextualForecastFeatures";
import type { CbbQuote } from "./types";
import { CbbScoreLawNumericalError, type CbbContextualLatentGaussian, type CbbScoreLawNumerics } from "./contextualScoreLawResearch";
import type { createCbbConditionalMarginLaw } from "./conditionalMarginLaw";

export const CBB_CONDITIONAL_MARGIN_REFERENCE_RELEASE = "cbb_conditional_margin_reference_2026_11_30_r1_native_marginal" as const;
type NativeLaw = ReturnType<typeof createCbbConditionalMarginLaw>;
type Quote = CbbQuote & { orientationVerified?: boolean };
/** Prefix sums use the incumbent left-to-right additions exactly. The search
 * only locates the completed integer bins; no interpolation or root changes. */
export function createCbbMarginReferenceCdf(values: readonly number[], weights: readonly number[], exactPrefix = false) {
  if (exactPrefix && values.length > 0 && values.every((v, i) => Number.isInteger(v) && (i === 0 || v > values[i - 1]))) {
    const prefix = [0];
    for (const weight of weights) prefix.push(prefix[prefix.length - 1] + weight);
    return (x: number) => {
      if (x <= values[0] - .5) return 0;
      if (x >= values[values.length - 1] + .5) return 1;
      let low = 0, high = values.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (x >= values[mid] + .5) low = mid + 1; else high = mid;
      }
      let sum = prefix[low];
      if (low < values.length && x > values[low] - .5) sum += weights[low] * (x - (values[low] - .5));
      return sum;
    };
  }
  return (x: number) => {
    if (x <= values[0] - .5) return 0;
    if (x >= values[values.length - 1] + .5) return 1;
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      if (x >= values[i] + .5) sum += weights[i];
      else if (x > values[i] - .5) sum += weights[i] * (x - (values[i] - .5));
    }
    return sum;
  };
}

export function createCbbConditionalMarginReference(args: { gameId: number; asOf: string;
  baseLatent: CbbContextualLatentGaussian; nativeLaw: NativeLaw; numerics?: CbbScoreLawNumerics }) {
  // Preserve the existing complete source/event/receipt/target checks. Its
  // Gaussian cross-line numbers are NOT used as the new family's reference.
  const originalAdmission = createCbbJointSourceReferencePricer({ gameId: args.gameId, asOf: args.asOf,
    finalLatent: args.baseLatent, lawNumerics: args.numerics, nativeAdmissionMarket:cbbNativeAdmissionMarket('spread') });
  const marginal = args.nativeLaw.finiteMarginMarginal(), mass = marginal.capturedMass;
  const error = args.nativeLaw.numerical.sourceError + args.nativeLaw.numerical.additionalErrorEstimate;
  if (!(mass > error) || !Number.isFinite(mass)) throw new Error("C18 native reference marginal is unresolved");
  const values = marginal.values, weights = marginal.probabilities.map(p => p / mass);
  const cdf = createCbbMarginReferenceCdf(values, weights, cbbNativeAdmissionMarket('spread') === 'spread');
  const probabilities = (line: number, shift: number) => {
    if (!Number.isInteger(line * 2)) throw new CbbScoreLawNumericalError("C18 native source transport requires an integer/half-point contract");
    const threshold = -line, tie = cdf(.5 - shift) - cdf(-.5 - shift), conditioning = 1 - tie;
    let first = 1 - cdf(Math.floor(threshold) + .5 - shift), second = cdf(Math.ceil(threshold) - .5 - shift);
    if (threshold < 0) first -= tie; else if (threshold > 0) second -= tie;
    const push = threshold === 0 ? 0 : Number.isInteger(threshold) ?
      cdf(threshold + .5 - shift) - cdf(threshold - .5 - shift) : 0;
    if (![tie, conditioning, first, second, push].every(Number.isFinite) || tie < 0 || !(conditioning > error) || Math.min(first, second, push) < 0) {
      throw new CbbScoreLawNumericalError("C18 source conditioning cannot be resolved");
    }
    return { first: first / conditioning, second: second / conditioning, push: push / conditioning,
      rawFirst: first, rawSecond: second };
  };
  const assumptions = Object.freeze([
    "borrow_new_native_Margin_marginal_with_uniform_within_integer_bin_location_transport; not_identified_by_source_odds",
    "condition_shifted_marginal_on_unequal_basketball_scores; finite_grid_tail_and_numerical_error_retained",
  ]);
  const profit = (p: number) => p > 0 ? p / 100 : 100 / -p;
  const sign = (x: number) => x > 0 ? "positive" as const : x < 0 ? "negative" as const : "zero" as const;
  return {
    evaluate(input: { source: Quote; target: Quote; selection: "first" | "second";
      integerPushAssumption?: "borrow_final_joint_push"; targetOrientationProof?: CbbContextualConsumerQuote }): CbbSourceReferenceResult & { nativeTransport?: unknown } {
      const admitted = originalAdmission.evaluate(input);
      // This value is issued ONLY after the incumbent's complete factual
      // validation. A failure of its Gaussian inversion is not a failed receipt.
      if (input.target.market !== "spread" || admitted.sourceConditionalFairFirst === null) return admitted;
      const price = input.selection === "first" ? input.target.firstPrice : input.target.secondPrice;
      if (input.source.line === input.target.line) {
        if (admitted.status === "direct" || admitted.status === "direct_conditional_only") return admitted;
        const native = args.nativeLaw.probabilitiesFast("spread", input.target.line), fair = admitted.sourceConditionalFairFirst;
        const p = { first: fair * (1 - native.push), second: (1 - fair) * (1 - native.push), push: native.push };
        const ev = (input.selection === "first" ? p.first : p.second) * profit(price) - (input.selection === "first" ? p.second : p.first);
        return { ...admitted, probabilities: p, targetExpectedValue: ev, targetValueSign: sign(ev),
          numerical: { omittedMassUpperBound: native.omittedMassUpperBound, quadratureErrorEstimate: native.quadratureErrorEstimate,
            normalizerErrorEstimate: native.normalizerErrorEstimate, summationRoundoffUpperBound: native.summationRoundoffUpperBound,
            errorInterpretation: native.errorInterpretation },
          assumptions: ["same_contract_integer_push_borrowed_from_C18_native_law; not_identified_by_source_odds"] };
      }
      try {
        const fair = admitted.sourceConditionalFairFirst, threshold = -input.source.line!;
        const boundaries = [Math.floor(threshold) + .5, Math.ceil(threshold) - .5, .5, -.5];
        const knots = [...new Set(boundaries.flatMap(x => values.flatMap(m => [x - m - .5, x - m + .5])))].sort((a, b) => a - b);
        const equation = (shift: number) => {
          const p = probabilities(input.source.line!, shift);
          return p.rawFirst - fair * (p.rawFirst + p.rawSecond);
        };
        // The unnormalised fair-price equation is affine between ALL native
        // bin boundaries. Enumerate every root rather than assume Gaussian
        // monotonicity or choose one root of a potentially ambiguous shape.
        const roots: { shift: number; slope: number }[] = [];
        let evaluations = 0;
        for (let i = 0; i + 1 < knots.length; i++) {
          const low = knots[i], high = knots[i + 1], a = equation(low), b = equation(high); evaluations += 2;
          if (!Number.isFinite(a) || !Number.isFinite(b)) throw new CbbScoreLawNumericalError("native source equation is nonfinite");
          if (Math.abs(a) <= 64 * Number.EPSILON && Math.abs(b) <= 64 * Number.EPSILON) {
            throw new CbbScoreLawNumericalError("native source location plateau is not identified");
          }
          if (a === 0 || b === 0 || a * b < 0) {
            const slope = (b - a) / (high - low);
            if (slope === 0) continue;
            const shift = a === 0 ? low : b === 0 ? high : low - a / slope;
            if (!roots.some(r => Math.abs(r.shift - shift) <= 1e-6)) roots.push({ shift, slope });
          }
        }
        if (roots.length !== 1) throw new CbbScoreLawNumericalError("native source location has missing or multiple roots");
        const { shift, slope } = roots[0], source = probabilities(input.source.line!, shift);
        const residual = source.first / (source.first + source.second) - fair;
        if (!Number.isFinite(residual) || Math.abs(residual) > 1e-8 + 4 * error) throw new CbbScoreLawNumericalError("native source location residual is unresolved");
        const offsetError = (4 * error + 64 * Number.EPSILON) / Math.abs(slope);
        const p = probabilities(input.target.line!, shift);
        const ev = (input.selection === "first" ? p.first : p.second) * profit(price) - (input.selection === "first" ? p.second : p.first);
        const native = args.nativeLaw.probabilitiesFast("spread", input.target.line);
        return { ...admitted, status: "assumption_based", reason: "cross_line_reference_under_C18_native_marginal_location",
          probabilities: p, targetExpectedValue: ev, targetValueSign: sign(ev), root: null, assumptions,
          numerical: { omittedMassUpperBound: native.omittedMassUpperBound,
            quadratureErrorEstimate: native.quadratureErrorEstimate + 4 * error / (mass - error),
            normalizerErrorEstimate: native.normalizerErrorEstimate, summationRoundoffUpperBound: native.summationRoundoffUpperBound,
            errorInterpretation: "Native finite-marginal interpolation plus original estimated numerical/tail errors; borrowed source shape is an assumption, not identified bookmaker belief." },
          nativeTransport: { release: CBB_CONDITIONAL_MARGIN_REFERENCE_RELEASE, coordinate: "native_Margin_location_shift",
            shift, interval: [shift - offsetError, shift + offsetError], fairResidual: residual, evaluations,
            rootMethod: "exhaustive_piecewise_native_bin_equation", sourceTailAndNumericalErrorEstimate: error,
            interpretation: "numerical_offset_under_declared_borrowed_native_marginal_not_a_statistical_interval" } };
      } catch (error) {
        if (!(error instanceof CbbScoreLawNumericalError)) throw error;
        return { ...admitted, status: "unidentifiable", reason: error instanceof Error ? error.message : "native source transport unresolved",
          targetExpectedValue: null, targetValueSign: "unidentified", probabilities: null, numerical: null, root: null, assumptions };
      }
    },
  };
}
