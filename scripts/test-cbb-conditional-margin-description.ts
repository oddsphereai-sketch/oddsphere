import assert from "node:assert/strict";
import fs from "node:fs";
import { createCbbContextualScoreLaw } from "../lib/cbb/contextualScoreLawResearch";
import { createCbbConditionalMarginLaw, type CbbConditionalMarginHead } from "../lib/research/cbb/cbbConditionalMarginLaw";
import { describeCbbConditionalMarginLaw, openCbbConditionalMarginDescription } from "../lib/research/cbb/cbbConditionalMarginLawDescription";

const fit = JSON.parse(fs.readFileSync("docs/model-audits/evidence/2026-11-30-cbb-conditional-margin-frozen-head.json", "utf8"));
const head: CbbConditionalMarginHead = { release: fit.head.release, fitHeadSha256: fit.head.hash,
  coefficients: fit.head.coefficients, covariance: fit.head.covariance, trainingGames: fit.head.trainingIds.length };
const artifact = { head, availableBy: fit.frozenAt };
const fixtures = JSON.parse(fs.readFileSync("scripts/fixtures/cbb-conditional-margin-native-parity.json", "utf8")).fixtures;
let largestDescription = 0;
for (const f of fixtures) {
  const original = createCbbContextualScoreLaw(f.latent), candidate = createCbbConditionalMarginLaw(original, head);
  const fixture = { gameId: f.gameId, homeId: 1, awayId: 2, asOf: "2026-11-24T18:00:00Z", startsAt: "2026-11-24T20:00:00Z" };
  // Native query work advances its diagnostic evaluation counter. Stored
  // mathematical fields and input data must remain exact.
  const sourceState = () => JSON.stringify({ head, latent: original.latent, score: { ...original.summary(), evaluations: undefined } });
  const before = sourceState();
  const description = describeCbbConditionalMarginLaw({ fixture, sourceModel: "cbb_contextual_outcome_2026_11_18_r8_grouped_native_residual",
    sourceContextualSha256: "1".repeat(64), artifact, originalKernel: original, temporalUse: "retrospective" });
  const serialized = JSON.stringify(description); largestDescription = Math.max(largestDescription, Buffer.byteLength(serialized));
  const args = { description: JSON.parse(serialized), expectedSha256: description.sha256,
    expectedFixture: fixture, expectedSourceContextualSha256: "1".repeat(64), artifact };
  const reopened = openCbbConditionalMarginDescription(args);
  assert.equal(reopened.productionQualified, false);
  assert.equal(reopened.authority, "private_research_description");
  assert.equal(reopened.temporalUse, "retrospective");
  assert.deepEqual(reopened.law.summary(), candidate.summary());
  for (const t of f.targets) assert.deepEqual(reopened.law.probabilitiesFast(t.market, t.line), candidate.probabilitiesFast(t.market, t.line));
  assert.deepEqual(description.body.baseLatent, original.latent);
  assert.notEqual(description.body.baseLatent.marginMean, candidate.summary().marginMean, "New moments are never serialized as old Gaussian parameters");
  assert.ok(Object.isFrozen(description) && Object.isFrozen(description.body.head.covariance[0]));
  assert.equal(sourceState(), before);
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, expectedFixture: { ...fixture, homeId: 2, awayId: 1 } }), /binding/);
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, expectedSourceContextualSha256: "2".repeat(64) }), /binding/);
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, expectedSha256: "2".repeat(64) }), /binding/);
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, artifact: { ...artifact, head: { ...head, coefficients: [0, 0, 0] } } }), /binding/);
  const tampered = JSON.parse(serialized); tampered.body.baseLatent.marginMean += 1;
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, description: tampered }), /checksum/);
  const unknown = JSON.parse(serialized); unknown.body.release = "future";
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, description: unknown }), /version/);
  const malformed = JSON.parse(serialized); malformed.body.head.coefficients = [[[1]], 0, 0];
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, description: malformed }), /numerical shape/);
  const nonfinite = JSON.parse(serialized); nonfinite.body.baseLatent.marginSd = NaN;
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, description: nonfinite }), /numerical shape/);
  assert.throws(() => openCbbConditionalMarginDescription({ ...args, description: { latent: f.latent } }), /shape/);
  assert.throws(() => describeCbbConditionalMarginLaw({ fixture, sourceModel: "composed_ai_r8", sourceContextualSha256: "1".repeat(64), artifact, originalKernel: original, temporalUse: "retrospective" }), /plain R8/);
  assert.throws(() => describeCbbConditionalMarginLaw({ fixture, sourceModel: "cbb_contextual_outcome_2026_11_18_r8_grouped_native_residual", sourceContextualSha256: "1".repeat(64), artifact, originalKernel: candidate, temporalUse: "retrospective" }), /plain R8/);
  assert.throws(() => describeCbbConditionalMarginLaw({ fixture, sourceModel: "cbb_contextual_outcome_2026_11_18_r8_grouped_native_residual", sourceContextualSha256: "1".repeat(64), artifact, originalKernel: original, temporalUse: "new_pregame" }), /head\/lock/);
}
assert.ok(largestDescription < 4096, "Description stores no expanded grid");
console.log(`C18 compact description: ${fixtures.length} native round trips, parent/head/source/tamper/legacy/composed-base refusal, immutable source and <=${largestDescription} bytes; no issued capture or production activation.`);
