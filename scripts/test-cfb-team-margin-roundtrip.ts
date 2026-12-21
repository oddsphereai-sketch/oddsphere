import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { buildCfbMemberFixture } from "../lib/services/football/cfbMemberFixture";
import { buildCfbOfficialTrackingRecords } from "../lib/services/football/cfbOfficialTrackingRecord";
import { hashCfbForwardEvidencePayload, type CfbForwardStoredEvidence } from "../lib/services/football/cfbForwardEvidence";
import { cfbTeamMarginFeedbackObservation } from "../lib/services/football/cfbTeamMarginContext";
import { CFB_TEAM_MARGIN_CALIBRATION_RELEASE } from "../lib/services/football/cfbTeamMarginVersion";
import { CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE } from "../lib/services/football/cfbConditionalTotalVersion";

const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/cfb/r66-candidate-native-margin-lock.json.gz")).toString());
const row = fixture.row as CfbForwardStoredEvidence, bytes = JSON.stringify(row);
assert.equal(hashCfbForwardEvidencePayload(row.payload), row.payloadSha256);
assert(row.payload.authoritativeForecast?.teamMarginReceipt?.applied);
assert.deepEqual(buildCfbMemberFixture([row], fixture.asOf).snapshot.games, [fixture.expectedGame]);
const records = buildCfbOfficialTrackingRecords({ payload: row.payload, gameId: 9001 });
assert.deepEqual(records, fixture.expectedRecords);
assert.equal(records.length, 3);
for (const record of records) assert.equal(record.calibration_version, record.market === "total" ? CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE : CFB_TEAM_MARGIN_CALIBRATION_RELEASE);
assert.equal(JSON.stringify(row), bytes);
const spread = records.find(r => r.market === "spread")!;
const snap = spread.snapshot_json as Record<string, unknown>;
const receipt = row.payload.authoritativeForecast!.teamMarginReceipt!;
const parsed = cfbTeamMarginFeedbackObservation({ ...spread, id: 9001, identity: snap.team_margin_identity_at_lock, receipt, created_at: row.capturedAt, prediction_grades: { result: (spread.side === "home" ? 8 : -8) + spread.line_value! > 0 ? "win" : "loss", actual_home_score: 28, actual_away_score: 20, grade_source: "auto_score_ingest", graded_at: "2026-12-21T22:00:00Z" } }, "2026-12-22T00:00:00Z");
assert(parsed.observation, parsed.refused);
assert.equal(parsed.observation.originalMean, receipt.originalMean);
assert.equal(parsed.observation.originalVariance, receipt.originalVariance);
assert.equal(parsed.observation.actualMargin, 8);
for (const patch of [{ homeId: 99999 }, { artifactSha256: "wrong" }, { originalMean: 999 }]) {
  const bad = structuredClone(row);
  Object.assign(bad.payload.authoritativeForecast!.teamMarginReceipt!, patch);
  bad.payloadSha256 = hashCfbForwardEvidencePayload(bad.payload);
  assert.throws(() => buildCfbMemberFixture([bad], fixture.asOf), /team Margin/);
  assert.throws(() => buildCfbOfficialTrackingRecords({ payload: bad.payload, gameId: 9001 }), /team Margin/);
}
console.log("CFB team Margin: native source/member/three-market records, original feedback binding and wrong team/head/moment refusal passed.");
