import type { SupabaseClient } from "@supabase/supabase-js";
import { readCfbForwardMemberSnapshot } from "../lib/services/football/cfbForwardMemberSnapshotStore";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCfbMemberFixture, selectLatestCfbMemberEvidenceRows } from "../lib/services/football/cfbMemberFixture";
import { cfbLockPlanningEvidence } from "../lib/services/football/cfbForwardEvidenceWriter";
import { buildCfbOfficialTrackingRecords } from "../lib/services/football/cfbOfficialTrackingRecord";
import { hashCfbForwardEvidencePayload, type CfbForwardStoredEvidence } from "../lib/services/football/cfbForwardEvidence";
import { CFB_V1_DECISION_RELEASE } from "../lib/services/football/cfbV1Decision";

// Fully synthetic fixture exported with the unmodified R63 runtime at 90343bc.
// The expected DTO and records are literal old-runtime outputs, not new-head retags.
async function main() {
for (const originalRelease of ["r63", "r64", "r65"]) {
const fixture = JSON.parse(gunzipSync(readFileSync(`scripts/fixtures/cfb/${originalRelease}-original-native-total-lock.json.gz`)).toString());
const row = fixture.row as CfbForwardStoredEvidence;
const bytes = JSON.stringify(row);
assert.equal(hashCfbForwardEvidencePayload(row.payload), row.payloadSha256);
const rendered = buildCfbMemberFixture([row], fixture.asOf);
assert.deepEqual(rendered.snapshot.games, [fixture.expectedGame], "R63 member fields must remain exactly the original DTO");
assert.deepEqual(buildCfbOfficialTrackingRecords({payload:row.payload,gameId:9001}),fixture.expectedRecords,"original R4 Total calibration, prices, probabilities and grades stay literal");
assert.deepEqual(cfbLockPlanningEvidence([row]),[row],"new writer recognizes existing R63 locks");
const later = structuredClone(row);
later.id="synthetic-later-r64";
later.capturedAt=new Date(Date.parse(row.capturedAt)+60_000).toISOString();
later.payload.capturedAt=later.capturedAt;
later.payload.decisions.decisionRelease=CFB_V1_DECISION_RELEASE;
for(const decision of later.payload.decisions.evaluatedBets){decision.decisionRelease=CFB_V1_DECISION_RELEASE;decision.grade="No Play";decision.evaluatedAt=later.capturedAt;decision.lockedAt=later.capturedAt;}
later.payloadSha256=hashCfbForwardEvidencePayload(later.payload);
assert.deepEqual(selectLatestCfbMemberEvidenceRows([later,row],later.capturedAt),[row]);
assert.deepEqual(buildCfbMemberFixture([later,row],later.capturedAt).snapshot.games,[fixture.expectedGame]);
assert.equal(JSON.stringify(row),bytes,"reader and lock planning never mutate the original");
console.log("CFB sequential Total legacy lock: literal R63 native DTO, R4 record identities and original writer/reader precedence passed.");

const queries: string[] = [];
const snapshotClient={from(table:string){assert.equal(table,"lab_response_snapshots");const q={select(){return q;},eq(key:string){queries.push(key);return q;},like(){return q;},order(){return q;},async limit(){return {data:[{payload:fixture.expectedEnvelope}],error:null};},async maybeSingle(){return {data:null,error:null};}};return q;}} as unknown as SupabaseClient;
const originalSnapshot=await readCfbForwardMemberSnapshot({client:snapshotClient,season:2026,now:fixture.asOf});
assert.deepEqual(originalSnapshot,fixture.expectedSnapshot,"the stored R64 envelope is returned literally during release handoff");
assert.equal(JSON.stringify(row),bytes);
console.log(`CFB ${originalRelease}: exact original native Total DTO, records, lock planning and stored snapshot passed.`);
}
}
void main().catch(error=>{console.error(error);process.exitCode=1;});
