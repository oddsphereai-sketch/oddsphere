import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CfbMemberFixture } from "../lib/services/football/cfbMemberFixture";
import { CFB_MEMBER_FIXTURE_RELEASE } from "../lib/services/football/cfbMemberFixture";
import { preserveCfbStoredLockedMembers } from "../lib/services/football/cfbLockedMemberContinuity";
import { buildCfbForwardMemberSnapshot, cfbForwardMemberSnapshotKey, decodeCfbForwardMemberSnapshotPayload, encodeCfbForwardMemberSnapshotPayload, readCfbForwardMemberSnapshot, writeCfbForwardMemberSnapshot, type CfbForwardMemberSnapshot } from "../lib/services/football/cfbForwardMemberSnapshotStore";

async function main() {
const legacy = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/cfb/r63-original-native-total-lock.json.gz")).toString());
const previous = legacy.expectedSnapshot as CfbForwardMemberSnapshot;
const original = previous.fixture.snapshot.games[0]!;
assert.ok(original.lockedAt);
const now = "2026-12-21T13:00:00.000Z";
const freshGame = { ...structuredClone(original), id: "cfb-999999", external_id: 999999, lockedAt: null, generatedAt: now, updatedAt: now };
freshGame.markets.first_inning.priceAmerican = -117;
const rebuilt = structuredClone(original);
rebuilt.markets.first_inning.oddsTrail = [];
rebuilt.markets.first_inning.lineTrail = [];
rebuilt.markets.total.oddsTrail = [];
rebuilt.markets.moneyline.priceAmerican = -999;
const fixture: CfbMemberFixture = { ...structuredClone(previous.fixture), fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE, capturedAt: now, snapshot: { ...previous.fixture.snapshot, games: [rebuilt, freshGame] }, provenance: { ...previous.fixture.provenance, sourceChecksum: "a".repeat(64) } };
const oldBytes = JSON.stringify(previous), candidateBytes = JSON.stringify(fixture);
const restored = preserveCfbStoredLockedMembers({ fixture, previous, season: 2026, publishedAt: now });
assert.equal(JSON.stringify(restored.snapshot.games[0]), JSON.stringify(original), "every literal legacy locked field, not just its pick, precedes a rebuilt game");
assert.deepEqual(restored.snapshot.games[1], freshGame, "unlocked predictions, evidence and current prices keep updating");
assert.equal(JSON.stringify(previous), oldBytes);
assert.equal(JSON.stringify(fixture), candidateBytes);
assert.notEqual(restored.provenance.sourceChecksum, fixture.provenance.sourceChecksum, "the composed receipt binds the stored DTO bytes");
assert.equal(restored.provenance.lockedMemberContinuity?.retained.length, 1);
const repeated = preserveCfbStoredLockedMembers({ fixture, previous: { ...previous, fixture: restored, publishedAt: now }, season: 2026, publishedAt: now });
assert.deepEqual(repeated, restored, "repeated refresh does not recursively hash or grow continuity metadata");
assert.equal(preserveCfbStoredLockedMembers({ fixture, previous: null, season: 2026, publishedAt: now }), fixture);
const firstLock = { ...structuredClone(previous), fixture: { ...previous.fixture, snapshot: { ...previous.fixture.snapshot, games: [{ ...original, lockedAt: null }] } } };
assert.equal(preserveCfbStoredLockedMembers({ fixture, previous: firstLock, season: 2026, publishedAt: now }), fixture, "an earlier draft cannot override a genuine first lock");
const expired = { ...fixture, snapshot: { ...fixture.snapshot, games: [freshGame] } };
assert.equal(preserveCfbStoredLockedMembers({ fixture: expired, previous, season: 2026, publishedAt: now }), expired, "do not reintroduce games outside the new slate");
for (const patch of [{ gameStartAt: "2026-12-22T20:00:00Z" }, { homeTeam: "OTHER" }, { awayTeam: "OTHER" }]) {
  assert.throws(() => preserveCfbStoredLockedMembers({ fixture: { ...fixture, snapshot: { ...fixture.snapshot, games: [{ ...rebuilt, ...patch }, freshGame] } }, previous, season: 2026, publishedAt: now }), /identity/);
}
assert.throws(() => preserveCfbStoredLockedMembers({ fixture, previous: { ...previous, season: 2025 }, season: 2026, publishedAt: now }), /season/);
assert.throws(() => preserveCfbStoredLockedMembers({ fixture, previous: { ...previous, publishedAt: "2026-12-22T00:00:00Z" }, season: 2026, publishedAt: now }), /clock/);
assert.throws(() => preserveCfbStoredLockedMembers({ fixture, previous: { ...previous, fixture: { ...previous.fixture, snapshot: { ...previous.fixture.snapshot, games: [original, original] } } }, season: 2026, publishedAt: now }), /identity/);

function clientFor(payload: unknown, failRead = false) {
  let written: unknown = null, upserts = 0;
  const client = { from(table: string) {
    assert.equal(table, "lab_response_snapshots"); let current = false;
    const q = { select() { return q; }, eq(key: string, value: unknown) { if (key === "snapshot_key" && value === cfbForwardMemberSnapshotKey({ season: 2026 })) current = true; return q; }, like() { return q; }, order() { return q; },
      maybeSingle() { return Promise.resolve({ data: written ? { payload: written } : null, error: failRead ? { message: "unavailable" } : null }); },
      limit() { return Promise.resolve({ data: payload ? [{ payload }] : [], error: failRead ? { message: "unavailable" } : null }); },
      upsert(row: { payload: unknown }) { assert.equal(current, false); upserts++; written = row.payload; return Promise.resolve({ error: null }); },
    }; return q;
  } } as unknown as SupabaseClient;
  return { client, getWritten: () => written, getUpserts: () => upserts };
}
const mocked = clientFor(legacy.expectedEnvelope);
const snapshot = buildCfbForwardMemberSnapshot({ fixture, season: 2026, publishedAt: now });
const result = await writeCfbForwardMemberSnapshot({ client: mocked.client, snapshot });
assert.equal(result.ok, true, "the actual publisher preserves valid stale original locks during an outage/release handoff");
assert.equal(mocked.getUpserts(), 1);
const stored = decodeCfbForwardMemberSnapshotPayload(mocked.getWritten());
assert.ok(stored);
assert.equal(JSON.stringify(stored.fixture.snapshot.games[0]), JSON.stringify(original));
assert.equal(stored.sourceChecksum, stored.fixture.provenance.sourceChecksum);
assert.deepEqual(encodeCfbForwardMemberSnapshotPayload(stored).checksum, (mocked.getWritten() as { checksum: string }).checksum);
const read = await readCfbForwardMemberSnapshot({ client: mocked.client, season: 2026, now });
assert.deepEqual(read, stored, "the actual member reader renders the stored composed snapshot without reconstruction");
for (const denied of [clientFor({ ...legacy.expectedEnvelope, checksum: "0".repeat(64) }), clientFor(legacy.expectedEnvelope, true)]) {
  const noWrite = await writeCfbForwardMemberSnapshot({ client: denied.client, snapshot });
  assert.equal(noWrite.ok, false);
  assert.equal(denied.getUpserts(), 0, "corrupt or unreadable original history cannot be overwritten");
}
assert.equal(JSON.stringify(previous), oldBytes);
assert.equal(JSON.stringify(fixture), candidateBytes);
console.log("CFB stored lock continuity: rolling-history loss, exact legacy DTOs, fresh/first-lock paths, identity/clock failures, stale handoff, publisher/reader transport and zero-write failures passed.");

}
main().catch(error => { console.error(error); process.exitCode = 1; });
