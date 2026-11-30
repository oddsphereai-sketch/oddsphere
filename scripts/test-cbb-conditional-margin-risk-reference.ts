import assert from "node:assert/strict";
import fs from "node:fs";
import { createCbbContextualScoreLaw } from "../lib/cbb/contextualScoreLawResearch";
import { createCbbRecommendationRiskEvaluator } from "../lib/cbb/contextualRecommendationRisk";
import { stableDownside } from "../lib/cbb/workingNormalDownside";
import { createCbbConditionalMarginLaw, type CbbConditionalMarginHead } from "../lib/research/cbb/cbbConditionalMarginLaw";
import { createCbbConditionalMarginRiskEvaluator } from "../lib/research/cbb/cbbConditionalMarginRisk";
import { createCbbConditionalMarginReference } from "../lib/research/cbb/cbbConditionalMarginReference";
import type { CbbQuote } from "../lib/cbb/types";

const frozen = JSON.parse(fs.readFileSync("docs/model-audits/evidence/2026-11-30-cbb-conditional-margin-frozen-head.json", "utf8")).head;
const head: CbbConditionalMarginHead = { release: frozen.release, fitHeadSha256: frozen.hash,
  coefficients: frozen.coefficients, covariance: frozen.covariance, trainingGames: frozen.trainingIds.length };
const latent = { marginMean: 3, totalMean: 140, marginSd: 12, totalSd: 17, correlation: .05 };
const context = { marginLocationSd: .4, totalLocationSd: .3, calibrationGames: 110 };
const original = createCbbContextualScoreLaw(latent), native = createCbbConditionalMarginLaw(original, head);
const withoutCovariance = { ...head, covariance: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
const zeroRisk = createCbbConditionalMarginRiskEvaluator({ nominalLaw: createCbbConditionalMarginLaw(original, withoutCovariance),
  originalKernel: original, baseLatent: latent, head: withoutCovariance, context });
const risk = createCbbConditionalMarginRiskEvaluator({ nominalLaw: native, originalKernel: original, baseLatent: latent, head, context });
const p = native.probabilitiesFast("spread", -3.5), selection: "first" | "second" = p.first >= p.second ? "first" : "second";
const win = selection === "first" ? p.first : p.second, loss = selection === "first" ? p.second : p.first;
const target = { line: -3.5, selection, price: -105, expectedValue: win * 100 / 105 - loss,
  resolvedMass: win + loss, numericalValueErrorEstimate: 1e-7, probabilityErrorEstimate: 1e-8 };
for (const tier of ["lean", "best"] as const) {
  const evaluated = risk(target, tier), unpenalized = zeroRisk(target, tier);
  assert.ok(evaluated.parameterValueSensitivity.standardError > 0);
  assert.ok(evaluated.decisionRiskExpectedValue <= unpenalized.decisionRiskExpectedValue + 1e-12);
  assert.ok(evaluated.confidence.stressedNetWinProbability <= unpenalized.confidence.stressedNetWinProbability + 1e-12);
  assert.equal(evaluated.scenarios.length, 8); assert.equal(evaluated.context.calibrationGames, 110);
}
const identityHead = { ...withoutCovariance, coefficients: [0, 0, 0] };
const identity = createCbbConditionalMarginLaw(original, identityHead);
const identityRisk = createCbbConditionalMarginRiskEvaluator({ nominalLaw: identity, originalKernel: original,
  baseLatent: latent, head: identityHead, context });
const ip = original.probabilitiesFast("spread", -3.5), identitySelection: "first" | "second" = ip.first >= ip.second ? "first" : "second";
const iw = identitySelection === "first" ? ip.first : ip.second, il = identitySelection === "first" ? ip.second : ip.first;
const identityTarget = { ...target, selection: identitySelection, expectedValue: iw * 100 / 105 - il, resolvedMass: iw + il };
const baseline = createCbbRecommendationRiskEvaluator({ latent, context, workingDownside: stableDownside })({ ...identityTarget, market: "spread" });
const same = identityRisk(identityTarget);
for (const key of ["workingValueSensitivityScale", "expectedDownsidePenalty", "riskAdjustedExpectedValue", "decisionRiskExpectedValue"] as const) {
  assert.ok(Math.abs(same[key] - baseline[key]) < 1e-9);
}
assert.equal(same.supported, baseline.supported);

const asOf = "2026-11-30T15:00:00Z";
const quote = (sportsbook: string, line: number, firstPrice = -110, secondPrice = -110): CbbQuote & { orientationVerified: true } => ({
  gameId: 1, sportsbook, market: "spread", line, firstPrice, secondPrice, provider: "owls", phase: "current", orientationVerified: true,
  requestedAt: "2026-11-30T14:58:00Z", fetchedAt: "2026-11-30T14:58:01Z", providerObservedAt: "2026-11-30T14:57:59Z" });
const reference = createCbbConditionalMarginReference({ gameId: 1, asOf, baseLatent: latent, nativeLaw: native });
const source = quote("circa", -3.5), offer = quote("fanduel", -3.5, 110, -130);
const direct = reference.evaluate({ source, target: offer, selection: "first" });
assert.equal(direct.status, "direct"); assert.equal(direct.sourceConditionalFairFirst, .5);
assert.ok(Math.abs(direct.targetExpectedValue! - .05) < 1e-15);
const integer = reference.evaluate({ source: quote("circa", -3), target: quote("fanduel", -3), selection: "first", integerPushAssumption: "borrow_final_joint_push" });
assert.equal(integer.probabilities!.push, native.probabilitiesFast("spread", -3).push);
const different = reference.evaluate({ source, target: quote("fanduel", -4.5), selection: "first" });
assert.equal(different.status, "assumption_based", different.reason);
assert.ok(different.targetExpectedValue! < direct.targetExpectedValue!);
assert.equal(different.root, null); assert.ok(different.nativeTransport);
for (const invalid of [{ ...source, gameId: 2 }, { ...source, fetchedAt: "2026-11-30T15:01:00Z" },
  { ...source, orientationVerified: false }, { ...source, sportsbook: "fanduel" }, { ...source, canonicalReceipt: null }]) {
  const rejected = reference.evaluate({ source: invalid as typeof source, target: offer, selection: "first" });
  assert.equal(rejected.status, "unidentifiable"); assert.equal(rejected.targetExpectedValue, null);
}
console.log("C18 family-preserving risk/reference: parameter uncertainty, original zero-update policy parity, native same/cross-contract pricing and receipt refusal passed.");
