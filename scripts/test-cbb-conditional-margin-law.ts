import assert from "node:assert/strict";
import fs from "node:fs";
import { createCbbContextualScoreLaw } from "../lib/cbb/contextualScoreLawResearch";
import { createCbbConditionalMarginLaw, type CbbConditionalMarginHead } from "../lib/research/cbb/cbbConditionalMarginLaw";

const frozen = JSON.parse(fs.readFileSync("docs/model-audits/evidence/2026-11-30-cbb-conditional-margin-frozen-head.json", "utf8"));
const head: CbbConditionalMarginHead = { release: frozen.head.release, fitHeadSha256: frozen.head.hash,
  coefficients: frozen.head.coefficients, covariance: frozen.head.covariance, trainingGames: frozen.head.trainingIds.length };
const fixtures = JSON.parse(fs.readFileSync("scripts/fixtures/cbb-conditional-margin-native-parity.json", "utf8")).fixtures;
for (const fixture of fixtures) {
  const base = createCbbContextualScoreLaw(fixture.latent), originalGrid = base.pmf(), originalSummary = base.summary();
  const before = JSON.stringify(originalGrid), beforeHead = JSON.stringify(head);
  const calibrated = createCbbConditionalMarginLaw(base, head), summary = calibrated.summary();
  assert.equal(summary.totalMean, originalSummary.totalMean);
  assert.equal(summary.totalSd, originalSummary.totalSd);
  assert.equal(summary.homeWinProbability, originalSummary.homeWinProbability);
  assert.ok(Math.abs(summary.marginMean - fixture.expected.margin) < 1e-8);
  assert.ok(Math.abs(summary.totalMean - fixture.expected.total) < 1e-8);
  const transformed = calibrated.pmf(), sourceStrata = new Map<number, number>(), targetStrata = new Map<number, number>();
  for (let i = 0; i < originalGrid.cells.length; i++) {
    const a = originalGrid.cells[i], b = transformed.cells[i];
    assert.equal(a.home, b.home); assert.equal(a.away, b.away); assert.ok(b.probability >= 0);
    const key = 2 * (a.home + a.away) + Number(a.home > a.away);
    sourceStrata.set(key, (sourceStrata.get(key) ?? 0) + a.probability);
    targetStrata.set(key, (targetStrata.get(key) ?? 0) + b.probability);
  }
  for (const [key, p] of sourceStrata) assert.ok(Math.abs(p - targetStrata.get(key)!) <= 256 * Number.EPSILON * p);
  for (const target of fixture.targets) {
    const p = calibrated.probabilitiesFast(target.market, target.line);
    const reference = fixture.expected.contracts.find((c: { market: string }) => c.market === target.market);
    for (const key of ["first", "second", "push"] as const) assert.ok(Math.abs(p[key] - reference[key]) < 1e-9);
    if (target.market !== "spread") assert.strictEqual(p, base.probabilitiesFast(target.market, target.line));
  }
  const identity = createCbbConditionalMarginLaw(base, { ...head, coefficients: [0, 0, 0] });
  assert.deepEqual(identity.summary(), base.summary()); assert.strictEqual(identity.pmf(), originalGrid);
  assert.strictEqual(identity.probabilitiesFast("spread", -3.5), base.probabilitiesFast("spread", -3.5));
  const line = fixture.targets.find((t: { market: string }) => t.market === "spread").line;
  const sensitivity = calibrated.payoffSensitivity(line, "first", .95, -1), step = 1e-5;
  for (let j = 0; j < 3; j++) {
    const left = [...head.coefficients], right = [...head.coefficients]; left[j] -= step; right[j] += step;
    const l = createCbbConditionalMarginLaw(base, { ...head, coefficients: left }).probabilitiesFast("spread", line);
    const r = createCbbConditionalMarginLaw(base, { ...head, coefficients: right }).probabilitiesFast("spread", line);
    assert.ok(Math.abs(((r.first - l.first) * .95 - (r.second - l.second)) / (2 * step) - sensitivity.gradient[j]) < 1e-8);
  }
  assert.ok(sensitivity.standardError > 0);
  assert.equal(JSON.stringify(originalGrid), before); assert.equal(JSON.stringify(head), beforeHead);
  assert.throws(() => createCbbConditionalMarginLaw(base, { ...head, covariance: [[1, 2, 0], [2, 1, 0], [0, 0, 1]] }), /positive semidefinite/);
}
console.log("C18 native conditional family: independent Python parity, exact Total/winner preservation, original-kernel immutability, parameter gradients and covariance refusal passed.");
