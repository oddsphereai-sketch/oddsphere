import {createCbbJointSourceReferencePricer,cbbNativeAdmissionMarket,type CbbSourceReferenceResult} from './contextualSourceReferenceResearch';
import {CbbScoreLawNumericalError} from './contextualScoreLawResearch';
import type {CbbQuote} from './types';
import type {CbbContextualConsumerQuote} from './contextualForecastFeatures';
import type {CbbContextualLatentGaussian,CbbScoreLawNumerics} from './contextualScoreLawResearch';
import type {createCbbConditionalTotalLaw} from './conditionalTotalLaw';
type Quote=CbbQuote&{orientationVerified?:boolean};
export const CBB_CONDITIONAL_TOTAL_REFERENCE_RELEASE = "cbb_conditional_total_reference_2026_12_03_r1_native_marginal" as const;
type NativeLaw=ReturnType<typeof createCbbConditionalTotalLaw>;

export function createCbbConditionalTotalReference(args: { gameId: number; asOf: string;
  baseLatent:CbbContextualLatentGaussian; nativeLaw: NativeLaw; numerics?:CbbScoreLawNumerics }) {
  // Preserve the existing complete source/event/receipt/target checks. Its
  // Gaussian cross-line numbers are NOT used as the new family's reference.
  const originalAdmission = createCbbJointSourceReferencePricer({ gameId: args.gameId, asOf: args.asOf,
    finalLatent: args.baseLatent, lawNumerics: args.numerics, nativeAdmissionMarket:cbbNativeAdmissionMarket('total') });
  const marginal = args.nativeLaw.finiteTotalMarginal(), mass = marginal.capturedMass;
  const error = args.nativeLaw.numerical.sourceError + args.nativeLaw.numerical.additionalErrorEstimate;
  if (!(mass > error) || !Number.isFinite(mass)) throw new Error("C93 native reference marginal is unresolved");
  const values = marginal.values, weights = marginal.probabilities.map(p => p / mass);
  const prefix=[0];for(const p of weights)prefix.push(prefix[prefix.length-1]+p);
  const cdf=(x:number)=>{let lo=0,hi=values.length;while(lo<hi){const mid=(lo+hi)>>>1;if(values[mid]+.5<=x)lo=mid+1;else hi=mid;}return (prefix[lo]+(lo<values.length&&x>values[lo]-.5?weights[lo]*(x-(values[lo]-.5)):0))/prefix[values.length];};
  const rawProbabilities=(line:number,shift:number)=>{
    if(!Number.isInteger(line*2)||line<1)throw new CbbScoreLawNumericalError('Total requires a legal integer/half contract');
    const invalid=cdf(.5-shift),conditioning=1-invalid,first=1-cdf(Math.floor(line)+.5-shift),second=cdf(Math.ceil(line)-.5-shift)-invalid,push=Number.isInteger(line)?cdf(line+.5-shift)-cdf(line-.5-shift):0;
    return{first,second,push,conditioning};
  };
  const probabilities=(line:number,shift:number)=>{const p=rawProbabilities(line,shift);if(!Object.values(p).every(Number.isFinite)||!(p.conditioning>error)||Math.min(p.first,p.second,p.push)<0)throw new CbbScoreLawNumericalError('Total source conditioning unresolved');return{first:p.first/p.conditioning,second:p.second/p.conditioning,push:p.push/p.conditioning,rawFirst:p.first,rawSecond:p.second};};

  const assumptions = Object.freeze([
    "borrow_new_native_Total_marginal_with_uniform_within_integer_bin_location_transport; not_identified_by_source_odds",
    "condition_shifted_Total_marginal_on_legal_positive_integer_Total; finite_grid_tail_and_numerical_error_retained; ancillary_marginal_transport_not_a_joint_score_claim",
  ]);
  const profit = (p: number) => p > 0 ? p / 100 : 100 / -p;
  const sign = (x: number) => x > 0 ? "positive" as const : x < 0 ? "negative" as const : "zero" as const;
  return {
    evaluate(input: { source: Quote; target: Quote; selection: "first" | "second";
      integerPushAssumption?: "borrow_final_joint_push"; targetOrientationProof?: CbbContextualConsumerQuote }): CbbSourceReferenceResult & { nativeTransport?: unknown } {
      const admitted = originalAdmission.evaluate(input);
      // This value is issued ONLY after the incumbent's complete factual
      // validation. A failure of its Gaussian inversion is not a failed receipt.
      if (input.target.market !== "total" || admitted.sourceConditionalFairFirst === null) return admitted;
      const price = input.selection === "first" ? input.target.firstPrice : input.target.secondPrice;
      if (input.source.line === input.target.line) {
        if (!Number.isInteger(input.target.line) && admitted.status === "direct") return admitted;
        const native = args.nativeLaw.probabilitiesFast("total", input.target.line), fair = admitted.sourceConditionalFairFirst;
        const p = { first: fair * (1 - native.push), second: (1 - fair) * (1 - native.push), push: native.push };
        const ev = (input.selection === "first" ? p.first : p.second) * profit(price) - (input.selection === "first" ? p.second : p.first);
        return { ...admitted, probabilities: p, targetExpectedValue: ev, targetValueSign: sign(ev),
          numerical: { omittedMassUpperBound: native.omittedMassUpperBound, quadratureErrorEstimate: native.quadratureErrorEstimate,
            normalizerErrorEstimate: native.normalizerErrorEstimate, summationRoundoffUpperBound: native.summationRoundoffUpperBound,
            errorInterpretation: native.errorInterpretation },
          assumptions: ["same_contract_integer_push_borrowed_from_C93_native_law; not_identified_by_source_odds"] };
      }
      try {
        const fair = admitted.sourceConditionalFairFirst, threshold = input.source.line!;
        const boundaries = [Math.floor(threshold) + .5, Math.ceil(threshold) - .5, .5, -.5];
        const knots = [...new Set(boundaries.flatMap(x => values.flatMap(m => [x - m - .5, x - m + .5])))].sort((a, b) => a - b);
        const equation = (shift: number) => {
          const p = rawProbabilities(input.source.line!, shift);
          return p.first - fair * (p.first + p.second);
        };
        // The unnormalised fair-price equation is affine between ALL native
        // bin boundaries. Enumerate every root rather than assume Gaussian
        // monotonicity or choose one root of a potentially ambiguous shape.
        const roots: { shift: number; slope: number }[] = [];
        let evaluations = 0;
        for (let i = 0; i + 1 < knots.length; i++) {
          const low = knots[i], high = knots[i + 1], a = equation(low), b = equation(high); evaluations += 2;
          const pl=rawProbabilities(input.source.line!,low),ph=rawProbabilities(input.source.line!,high);
          if(Math.max(pl.first+pl.second,ph.first+ph.second)<=error)continue;
          if (!Number.isFinite(a) || !Number.isFinite(b)) throw new CbbScoreLawNumericalError("native source equation is nonfinite");
          if (Math.abs(a) <= 64 * Number.EPSILON && Math.abs(b) <= 64 * Number.EPSILON) {
            throw new CbbScoreLawNumericalError("native source location plateau is not identified");
          }
          if (a === 0 || b === 0 || a * b < 0) {
            const slope = (b - a) / (high - low);
            if (slope === 0) continue;
            const shift = a === 0 ? low : b === 0 ? high : low - a / slope;
            const valid=rawProbabilities(input.source.line!,shift);
            if(valid.conditioning>error&&valid.first+valid.second>error&&!roots.some(r => Math.abs(r.shift - shift) <= 1e-6)) roots.push({ shift, slope });
          }
        }
        if (roots.length !== 1) throw new CbbScoreLawNumericalError("native source location has missing or multiple roots");
        const { shift, slope } = roots[0], source = probabilities(input.source.line!, shift);
        const residual = source.first / (source.first + source.second) - fair;
        if (!Number.isFinite(residual) || Math.abs(residual) > 1e-8 + 4 * error) throw new CbbScoreLawNumericalError("native source location residual is unresolved");
        const offsetError = (4 * error + 64 * Number.EPSILON) / Math.abs(slope);
        const p = probabilities(input.target.line!, shift);
        const ev = (input.selection === "first" ? p.first : p.second) * profit(price) - (input.selection === "first" ? p.second : p.first);
        const native = args.nativeLaw.probabilitiesFast("total", input.target.line);
        return { ...admitted, status: "assumption_based", reason: "cross_line_reference_under_C93_native_marginal_location",
          probabilities: p, targetExpectedValue: ev, targetValueSign: sign(ev), root: null, assumptions,
          numerical: { omittedMassUpperBound: native.omittedMassUpperBound,
            quadratureErrorEstimate: native.quadratureErrorEstimate + 4 * error / (mass - error),
            normalizerErrorEstimate: native.normalizerErrorEstimate, summationRoundoffUpperBound: native.summationRoundoffUpperBound,
            errorInterpretation: "Native finite-marginal interpolation plus original estimated numerical/tail errors; borrowed source shape is an assumption, not identified bookmaker belief." },
          nativeTransport: { release: CBB_CONDITIONAL_TOTAL_REFERENCE_RELEASE, coordinate: "native_Total_location_shift",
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
