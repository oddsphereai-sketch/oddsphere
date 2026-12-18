import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import fixture from "./fixtures/nba-total-reliability-r73.json";
import {
  forecastNbaTotalReliability, makeNbaTotalReliabilityItem,
  nbaReliabilityNormalCdf, nbaTotalReliabilityProbability,
  __NBA_TOTAL_RELIABILITY_NUMERICS__,
  type NbaTotalReliabilityInput,
} from "../lib/automodel/nba/nbaTotalReliabilityNumerics";

const start = performance.now();
let normalError = 0, nodeError = 0, weightError = 0, meanError = 0,
  varianceError = 0, probabilityError = 0, itemError = 0, lineChecks = 0;
for (const { z, p } of fixture.normal) {
  const error = Math.abs(nbaReliabilityNormalCdf(z) - p);
  normalError = Math.max(normalError, error);
  assert(error < 2e-15, `New Normal CDF ${z}: ${error}`);
}
for (const oracle of fixture.gamma) {
  const q = __NBA_TOTAL_RELIABILITY_NUMERICS__.gammaQuadrature(oracle.shape, oracle.n);
  for (let i = 0; i < q.points.length; i++) {
    nodeError = Math.max(nodeError, Math.abs(q.points[i] - oracle.points[i]));
    weightError = Math.max(weightError, Math.abs(q.weights[i] - oracle.weights[i]));
  }
  assert(nodeError < 2e-10, `Gamma nodes: ${nodeError}`);
  assert(weightError < 2e-13, `Gamma weights: ${weightError}`);
}
for (const f of [...fixture.rows, ...fixture.forwardRows]) {
  const input = f.input as NbaTotalReliabilityInput, before = JSON.stringify(input);
  const out = forecastNbaTotalReliability(input), expected = f.expected;
  meanError = Math.max(meanError, Math.abs(out.mean - expected.mean));
  varianceError = Math.max(varianceError, Math.abs(out.variance - expected.variance));
  probabilityError = Math.max(probabilityError, Math.abs(out.calibratedOver - expected.calibratedOver));
  itemError = Math.max(itemError, Math.abs(out.item.offset - expected.offset), ...out.item.x.map((v, i) => Math.abs(v - expected.x[i])));
  let previous = 1;
  for (const row of expected.lines) {
    const p = out.survival(row.line);
    probabilityError = Math.max(probabilityError, Math.abs(p - row.probability));
    assert(p >= 0 && p <= 1 && p <= previous + 1e-12);
    previous = p;
    lineChecks++;
  }
  assert(meanError < 2e-7, `Mean ${f.id}: ${meanError}`);
  assert(varianceError < 1e-7, `Variance ${f.id}: ${varianceError}`);
  assert(probabilityError < 2e-9, `Probability ${f.id}: ${probabilityError}`);
  assert(itemError < 2e-9, `Item ${f.id}: ${itemError}`);
  assert.equal(JSON.stringify(input), before, "Source/checkpoint mutated");
}
const state = fixture.rows.at(-1)!.input.calibration;
let continuityError = 0;
for (const [over, under] of [[-110, -110], [-105, -115], [100, -120]]) {
  const lo = nbaTotalReliabilityProbability(makeNbaTotalReliabilityItem(.4999999, over, under), state);
  const hi = nbaTotalReliabilityProbability(makeNbaTotalReliabilityItem(.5000001, over, under), state);
  continuityError = Math.max(continuityError, Math.abs(hi - lo));
  assert(Math.abs(hi - lo) < 1e-6, "Near-tie confidence jumps");
}
const input = structuredClone(fixture.rows[0].input) as NbaTotalReliabilityInput;
const zero = { ...input.calibration, mean: [0, 0, 0, 0], covariance: input.calibration.prior.map((v, i) => input.calibration.prior.map((_, j) => i === j ? v : 0)), updates: 0 };
for (const p of [.4, .4999999, .5, .5000001, .6]) {
  assert.equal(nbaTotalReliabilityProbability(makeNbaTotalReliabilityItem(p, -105, -115), zero), p, "Prior identity differs");
}
for (const bad of [
  { ...input, pointVariance: -1 },
  { ...input, noise: { count: -1, squared: 4 } },
  { ...input, weights: [1, 1, 1] },
  { ...input, overPrice: 0 },
  { ...input, calibration: { ...zero, covariance: [[1, 2, 0, 0], [2, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] } },
]) assert.throws(() => forecastNbaTotalReliability(bad));
// Coherence protections retain the complete source law; they never invent a
// side, suppress a market, or round away disagreement in an asymmetric law.
const asymmetric = { ...input, means: [200, 240, 240], weights: [.4, .3, .3], sigmas: [5, 5, 5],
  line: 225, pointDelta: 0, pointVariance: 0, pointTeachers: 0,
  noise: { count: 0, squared: 4 }, calibration: zero };
assert.throws(() => forecastNbaTotalReliability(asymmetric), /coherence/);
const pure = { ...input, means: [230], weights: [1], sigmas: [10], line: 229,
  pointDelta: 0, pointVariance: 0, pointTeachers: 0, noise: { count: 0, squared: 4 },
  sourceMargin: 229.9, calibration: { ...input.calibration, updates: 85, mean: [-3, 0, 0, 0] } };
const fallback = forecastNbaTotalReliability(pure);
assert(fallback.calibrationFallback && fallback.rawCalibratedOver < .5);
assert.equal(fallback.mean, 230);
assert(fallback.calibratedOver > .5);
assert.equal(fallback.shift, 0);
const uncertaintyFallback = forecastNbaTotalReliability({ ...pure, sourceMargin: 0,
  calibration: zero, pointTeachers: 85, noise: { count: 15, squared: 100 }, uncertaintyFallback: true });
assert.equal(uncertaintyFallback.variance, 100);
assert(Math.abs(uncertaintyFallback.calibratedOver - nbaReliabilityNormalCdf(.1)) < 1e-12);
assert.throws(() => nbaReliabilityNormalCdf(NaN));
const result = { sourceFixtures: fixture.rows.length, prospectiveFixtures: fixture.forwardRows.length, normalChecks: fixture.normal.length,
  gammaShapes: fixture.gamma.length, lineChecks, normalError, nodeError, weightError,
  meanError, varianceError, probabilityError, itemError, maxNearTieProbabilityChange: continuityError,
  allInputsImmutable: true, numericalQualificationOnly: true, productionWrites: 0,
  elapsedMs: performance.now() - start };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(result));
