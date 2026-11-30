/** Inactive C18 family. Original kernel outside the finite grid is unchanged.
 * Never issue this non-Gaussian family as an original Gaussian native capture. */
import { CbbScoreLawNumericalError, type createCbbContextualScoreLaw } from "../../cbb/contextualScoreLawResearch";

export const CBB_CONDITIONAL_MARGIN_LAW_RELEASE = "cbb_conditional_margin_law_2026_11_30_r1_native_difference" as const;
export type CbbConditionalMarginHead = Readonly<{
  release: "cbb_conditional_winning_margin_2026_11_30_r1_native_strata";
  fitHeadSha256: string;
  coefficients: readonly number[];
  covariance: readonly (readonly number[])[];
  trainingGames: number;
}>;
type BaseLaw = ReturnType<typeof createCbbContextualScoreLaw>;
export type CbbConditionalNativeKernel = Pick<BaseLaw, "latent" | "pmf" | "summary" | "probabilitiesFast"> &
  Partial<Pick<BaseLaw, "cellProbability" | "diagnostics">>;
type Market = "moneyline" | "spread" | "total";
type NativeDiagnostics = Partial<ReturnType<BaseLaw["diagnostics"]>> & {
  originalDiagnosticsUnavailable?: boolean; conditionalMarginFamily: typeof CBB_CONDITIONAL_MARGIN_LAW_RELEASE;
  expandedConditionalGridBuilt: boolean; retainedWeightBytes: number;
};

export function createCbbConditionalMarginLaw<T extends CbbConditionalNativeKernel>(base: T, head: CbbConditionalMarginHead) {
  if (head.release !== "cbb_conditional_winning_margin_2026_11_30_r1_native_strata" ||
      !/^[a-f0-9]{64}$/.test(head.fitHeadSha256) || head.trainingGames !== 190 ||
      head.coefficients.length !== 3 || !head.coefficients.every(Number.isFinite) ||
      head.covariance.length !== 3 || head.covariance.some(r => r.length !== 3 || !r.every(Number.isFinite))) {
    throw new Error("C18 requires its frozen complete conditional-margin head");
  }
  const theta = [...head.coefficients], covariance = head.covariance.map(r => [...r]);
  for (let i = 0; i < 3; i++) {
    if (covariance[i][i] < 0) throw new Error("C18 parameter covariance is not positive semidefinite");
    for (let j = 0; j < 3; j++) if (Math.abs(covariance[i][j] - covariance[j][i]) >
      32 * Number.EPSILON * Math.max(Math.abs(covariance[i][j]), Math.abs(covariance[j][i]), Math.sqrt(covariance[i][i] * covariance[j][j]))) {
      throw new Error("C18 parameter covariance is not symmetric");
    }
  }
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const a = covariance[i][i] * covariance[j][j], b = covariance[i][j] * covariance[j][i];
    if (a - b < -64 * Number.EPSILON * (Math.abs(a) + Math.abs(b))) throw new Error("C18 parameter covariance is not positive semidefinite");
  }
  const c = covariance, determinantTerms = [c[0][0] * c[1][1] * c[2][2], c[0][1] * c[1][2] * c[2][0],
    c[0][2] * c[1][0] * c[2][1], -c[0][2] * c[1][1] * c[2][0], -c[0][1] * c[1][0] * c[2][2], -c[0][0] * c[1][2] * c[2][1]];
  if (determinantTerms.reduce((s, v) => s + v, 0) < -64 * Number.EPSILON * determinantTerms.reduce((s, v) => s + Math.abs(v), 0)) {
    throw new Error("C18 parameter covariance is not positive semidefinite");
  }
  const grid = base.pmf(), cells = grid.cells, count = cells.length;
  const suppliedError = grid.omittedMassUpperBound + grid.quadratureErrorEstimate + grid.normalizerErrorEstimate + grid.summationRoundoffUpperBound;
  if (!count || !Number.isFinite(suppliedError) || suppliedError < 0 || !Number.isFinite(grid.mass) ||
      grid.mass <= 0 || Math.abs(grid.mass - 1) > suppliedError) throw new CbbScoreLawNumericalError("C18 original native grid is unresolved");
  const groups = new Map<number, number[]>();
  for (let i = 0; i < count; i++) {
    const c = cells[i];
    if (!Number.isFinite(c.probability) || c.probability < 0 || !Number.isSafeInteger(c.home) || !Number.isSafeInteger(c.away) ||
        Math.min(c.home, c.away) < 0 || c.home === c.away) throw new Error("Invalid original C18 native cell");
    if (c.probability === 0) continue;
    const key = 2 * (c.home + c.away) + Number(c.home > c.away);
    const group = groups.get(key) ?? [];
    group.push(i); groups.set(key, group);
  }
  const features = new Float64Array(count * 3), weights = new Float64Array(count), delta = new Float64Array(count);
  const identity = theta.every(x => x === 0);
  for (const indices of groups.values()) {
    indices.sort((i, j) => cells[i].home - cells[i].away - cells[j].home + cells[j].away);
    let mass = 0, cumulative = 0, maximum = -Infinity;
    for (const i of indices) mass += cells[i].probability;
    for (const i of indices) {
      const p = cells[i].probability;
      cumulative += p;
      const u = 2 * (cumulative - p / 2) / mass - 1;
      if (!Number.isFinite(u) || Math.abs(u) > 1 + 128 * Number.EPSILON) throw new CbbScoreLawNumericalError("C18 conditional rank unresolved");
      features[i * 3] = u; features[i * 3 + 1] = u * u; features[i * 3 + 2] = u * u * u;
      const logWeight = Math.log(p) + theta[0] * u + theta[1] * u * u + theta[2] * u * u * u;
      weights[i] = logWeight; maximum = Math.max(maximum, logWeight);
    }
    let normalizer = 0;
    for (const i of indices) { weights[i] = Math.exp(weights[i] - maximum); normalizer += weights[i]; }
    for (const i of indices) {
      weights[i] = identity ? cells[i].probability : weights[i] / normalizer * mass;
      delta[i] = weights[i] - cells[i].probability;
    }
  }
  const sourceError = grid.omittedMassUpperBound + grid.quadratureErrorEstimate + grid.normalizerErrorEstimate + grid.summationRoundoffUpperBound;
  const sensitivity = Math.abs(theta[0]) + 2 * Math.abs(theta[1]) + 3 * Math.abs(theta[2]);
  const amplification = Math.exp(2 * theta.reduce((s, v) => s + Math.abs(v), 0));
  const additionalErrorEstimate = identity ? 0 : sourceError * amplification * (2 + 16 * sensitivity) + 64 * Number.EPSILON * count;
  if (![sourceError, amplification, additionalErrorEstimate].every(Number.isFinite)) throw new CbbScoreLawNumericalError("C18 error propagation unresolved");
  const errorMeaning = "Original quadrature errors are estimates; conditional reweighting propagates aggregate cell/rank sensitivity under those estimates. No interval-arithmetic certification or posterior coverage is claimed. Original outside-grid kernel is unchanged.";
  const probabilityCache = new Map<string, ReturnType<BaseLaw["probabilitiesFast"]>>();
  function probabilitiesFast(market: Market, line: number | null = null) {
    // Exact mathematical invariants use the original unbounded native methods.
    if (market !== "spread" || identity) return base.probabilitiesFast(market, line);
    const key = String(line), cached = probabilityCache.get(key);
    if (cached) return cached;
    const original = base.probabilitiesFast(market, line);
    let first = original.first, second = original.second, push = original.push;
    for (let i = 0; i < count; i++) {
      const result = cells[i].home - cells[i].away + line!;
      if (result > 0) first += delta[i]; else if (result < 0) second += delta[i]; else push += delta[i];
    }
    if (![first, second, push].every(Number.isFinite) || Math.min(first, second, push) < 0 ||
        Math.abs(first + second + push - 1) > sourceError + additionalErrorEstimate) {
      throw new CbbScoreLawNumericalError("C18 native probability cannot be resolved without clipping");
    }
    const result = Object.freeze({ ...original, first, second, push,
      quadratureErrorEstimate: original.quadratureErrorEstimate + additionalErrorEstimate,
      errorInterpretation: errorMeaning });
    probabilityCache.set(key, result); return result;
  }
  let nativeGrid: ReturnType<BaseLaw["pmf"]> | null = null;
  function pmf() {
    if (identity) return grid;
    if (!nativeGrid) nativeGrid = Object.freeze({ ...grid,
      cells: Object.freeze(cells.map((c, i) => Object.freeze({ home: c.home, away: c.away, probability: weights[i] }))),
      mass: weights.reduce((s, p) => s + p, 0), quadratureErrorEstimate: grid.quadratureErrorEstimate + additionalErrorEstimate,
      errorInterpretation: errorMeaning });
    return nativeGrid;
  }
  let summaryCache: ReturnType<BaseLaw["summary"]> | null = null;
  function summary() {
    if (identity) return base.summary();
    if (summaryCache) return summaryCache;
    const original = base.summary();
    let dm = 0, dhh = 0, daa = 0, dha = 0;
    for (let i = 0; i < count; i++) {
      const { home: h, away: a } = cells[i], d = delta[i];
      dm += d * (h - a); dhh += d * h * h; daa += d * a * a; dha += d * h * a;
    }
    const marginMean = original.marginMean + dm, totalMean = original.totalMean;
    const homeMean = (totalMean + marginMean) / 2, awayMean = (totalMean - marginMean) / 2;
    const homeVariance = original.homeVariance + original.homeMean ** 2 + dhh - homeMean ** 2;
    const awayVariance = original.awayVariance + original.awayMean ** 2 + daa - awayMean ** 2;
    const homeAwayCovariance = original.homeAwayCovariance + original.homeMean * original.awayMean + dha - homeMean * awayMean;
    const marginVariance = homeVariance + awayVariance - 2 * homeAwayCovariance;
    const marginSd = Math.sqrt(marginVariance), totalSd = original.totalSd;
    const marginTotalCorrelation = (homeVariance - awayVariance) / (marginSd * totalSd);
    if (![homeMean, awayMean, marginSd, marginTotalCorrelation].every(Number.isFinite) ||
        Math.min(homeMean, awayMean, homeVariance, awayVariance, marginVariance) < 0 || Math.abs(marginTotalCorrelation) >= 1) {
      throw new CbbScoreLawNumericalError("C18 native moments unresolved");
    }
    summaryCache = { ...original, homeMean, awayMean, marginMean, totalMean, homeVariance, awayVariance,
      homeAwayCovariance, marginSd, totalSd, marginTotalCorrelation,
      homeWinProbability: original.homeWinProbability, quadratureErrorEstimate: original.quadratureErrorEstimate + additionalErrorEstimate,
      numericalMeanErrorEstimate: original.numericalMeanErrorEstimate +
        Math.max(grid.bounds.homeMax, grid.bounds.awayMax) * additionalErrorEstimate,
      numericalSecondMomentErrorEstimate: original.numericalSecondMomentErrorEstimate +
        Math.max(grid.bounds.homeMax, grid.bounds.awayMax) ** 2 * additionalErrorEstimate,
      errorInterpretation: errorMeaning };
    return summaryCache;
  }
  let cellIndex: Map<string, number> | null = null;
  function cellProbability(home: number, away: number) {
    if (identity && base.cellProbability) return base.cellProbability(home, away);
    if (!cellIndex) cellIndex = new Map(cells.map((c, i) => [c.home + ":" + c.away, i]));
    const index = cellIndex.get(home + ":" + away);
    if (index === undefined) {
      if (!base.cellProbability) throw new CbbScoreLawNumericalError("The actual native capture does not expose an outside-grid cell capability");
      return base.cellProbability(home, away);
    }
    return weights[index];
  }
  function payoffSensitivity(line: number, selection: "first" | "second", winPayoff: number, lossPayoff: number) {
    if (!Number.isFinite(line) || ![winPayoff, lossPayoff].every(Number.isFinite)) throw new Error("Invalid C18 payoff sensitivity");
    const gradient = [0, 0, 0];
    for (const indices of groups.values()) {
      let mass = 0, payoffMean = 0;
      for (const i of indices) {
        const x = cells[i].home - cells[i].away + line;
        const win = selection === "first" ? x > 0 : x < 0;
        const loss = selection === "first" ? x < 0 : x > 0;
        mass += weights[i]; payoffMean += weights[i] * (win ? winPayoff : loss ? lossPayoff : 0);
      }
      payoffMean /= mass;
      for (const i of indices) {
        const x = cells[i].home - cells[i].away + line;
        const win = selection === "first" ? x > 0 : x < 0;
        const loss = selection === "first" ? x < 0 : x > 0;
        const centered = (win ? winPayoff : loss ? lossPayoff : 0) - payoffMean;
        for (let j = 0; j < 3; j++) gradient[j] += weights[i] * centered * features[i * 3 + j];
      }
    }
    let variance = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) variance += gradient[i] * covariance[i][j] * gradient[j];
    if (!Number.isFinite(variance) || variance < 0) throw new CbbScoreLawNumericalError("C18 parameter sensitivity unresolved");
    return { gradient, variance, standardError: Math.sqrt(variance), meaning: "Laplace/delta working parameter sensitivity, not game noise or a coverage guarantee" as const };
  }
  let marginCache: Readonly<{ values: readonly number[]; probabilities: readonly number[]; capturedMass: number }> | null = null;
  function finiteMarginMarginal() {
    if (marginCache) return marginCache;
    const marginal = new Map<number, number>();
    for (let i = 0; i < count; i++) {
      const m = cells[i].home - cells[i].away;
      marginal.set(m, (marginal.get(m) ?? 0) + weights[i]);
    }
    const values = [...marginal.keys()].sort((a, b) => a - b), probabilities = values.map(v => marginal.get(v)!);
    marginCache = Object.freeze({ values: Object.freeze(values), probabilities: Object.freeze(probabilities),
      capturedMass: probabilities.reduce((s, p) => s + p, 0) });
    return marginCache;
  }
  return Object.freeze({ ...base, familyRelease: CBB_CONDITIONAL_MARGIN_LAW_RELEASE, fitHeadSha256: head.fitHeadSha256,
    latentRole: "base_Gaussian_kernel_coordinates_not_complete_calibrated_law" as const,
    baseLatent: Object.freeze({ ...base.latent }), probabilitiesFast, probabilities: probabilitiesFast,
    pmf, summary, cellProbability, logCellProbability: (h: number, a: number) => Math.log(cellProbability(h, a)),
    cellNll: (h: number, a: number) => -Math.log(cellProbability(h, a)), payoffSensitivity, finiteMarginMarginal,
    numerical: Object.freeze({ sourceError, additionalErrorEstimate, amplification, errorInterpretation: errorMeaning }),
    diagnostics: (): NativeDiagnostics => ({ ...(base.diagnostics?.() ?? { originalDiagnosticsUnavailable: true }), conditionalMarginFamily: CBB_CONDITIONAL_MARGIN_LAW_RELEASE,
      expandedConditionalGridBuilt: nativeGrid !== null, retainedWeightBytes: weights.byteLength + delta.byteLength + features.byteLength }) });
}
