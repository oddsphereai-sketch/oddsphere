import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { advanceNbaTotalResidualState, predictNbaCalibratedTotal, NBA_TOTAL_CALIBRATION_RELEASE, type NbaTotalResidualState } from "../lib/automodel/nba/nbaTotalResidualState";
import { loadNbaTotalCalibrationContext, persistNbaTotalCalibrationContext, NBA_TOTAL_CALIBRATION_HEAD as head,
  encodeNbaConsumedPredictionIds, decodeNbaConsumedPredictionIds, decodeNbaTotalFrozenArtifact } from "../lib/services/nba/nbaTotalResidualFeedback";
import { selectNbaTotalCalibrationReference } from "../lib/services/nba/nbaTotalCalibrationReference";
import { buildNbaProfessionalCandidate } from "../lib/services/nba/nbaProfessionalCandidate";
import { NBA_PROFESSIONAL_MODEL_ARTIFACT as artifact } from "../lib/automodel/nba/nbaProfessionalRuntimeArtifacts";
import type { NbaReaderPriceRow } from "../lib/services/nba/nbaProfessionalMarketReader";
import frozen from "./fixtures/nba/total-calibration-r1.json";
import encodedHead from "../lib/automodel/nba/modelArtifacts/nbaMarketRelativeTotalR3.json";
import oldBootstrap from "../lib/automodel/nba/modelArtifacts/nbaTotalResidualBootstrapR1.json";
import newBootstrap from "../lib/automodel/nba/modelArtifacts/nbaTotalResidualBootstrapR2.json";

import previousEncodedHead from "../lib/automodel/nba/modelArtifacts/nbaMarketRelativeTotalR2.json";
import repairBootstrap from "../lib/automodel/nba/modelArtifacts/nbaTotalResidualBootstrapR3.json";
const decodedR2 = decodeNbaTotalFrozenArtifact<{ predecessorHeadHash: string }>({ ...previousEncodedHead, encoding: "canonical-json-sha256-v1" });

type Bootstrap = { state: NbaTotalResidualState; consumedPredictionIds: number[]; gradeCursor: number };
const oldSeed = decodeNbaTotalFrozenArtifact<Bootstrap>({ ...oldBootstrap, encoding: "canonical-json-sha256-v1" });
const newSeed = decodeNbaTotalFrozenArtifact<Bootstrap>({ ...newBootstrap, encoding: "canonical-json-sha256-v1" });
const repairedSeed = decodeNbaTotalFrozenArtifact<Bootstrap>({ ...repairBootstrap, encoding: "canonical-json-sha256-v1" });
assert.deepEqual(newSeed.state, oldSeed.state, "the prospective repair never substitutes the rejected historical-state replay");
assert.deepEqual(newSeed.consumedPredictionIds, oldSeed.consumedPredictionIds);
assert.equal(newSeed.gradeCursor, oldSeed.gradeCursor);

const encoded = { ...encodedHead, encoding: "canonical-json-sha256-v1" as const };
const decoded = decodeNbaTotalFrozenArtifact<Omit<typeof head, "hash">>(encoded);
assert.equal(decoded.betaVariance, 0.23029631473408554, "the original floating-point value survives artifact transport");
assert.deepEqual(JSON.parse(JSON.stringify(decoded)), decoded);
assert.throws(() => decodeNbaTotalFrozenArtifact({ ...encoded, body: encoded.body.replace("0.23029631473408554", "0.23029631473408552") }), /hash mismatch/);
assert.throws(() => decodeNbaTotalFrozenArtifact({ ...encoded, sha256: "0".repeat(64) }), /hash mismatch/);

assert.equal(frozen.headHash, decodedR2.predecessorHeadHash, "original R1 coordinates stay original evidence, never relabeled R2 results");
assert.equal(head.predecessorHeadHash, previousEncodedHead.sha256);
assert.equal(repairedSeed.state.observations, 204);
assert.ok(newSeed.consumedPredictionIds.every(id => repairedSeed.consumedPredictionIds.includes(id)));
assert.deepEqual(repairedSeed.consumedPredictionIds.filter(id => !newSeed.consumedPredictionIds.includes(id)), [682924,682927,682930,682933,682936,682939,682942,682945]);
assert.equal(frozen.rows.length, 45);
for (const row of frozen.rows) {
  const actual = predictNbaCalibratedTotal({ head, ...row });
  assert.ok(Math.abs(actual.mean - row.expectedMean) < 1e-10 && Math.abs(actual.sigma - row.expectedSigma) < 1e-10,
    "every frozen research coordinate reproduces through the authoritative runtime");
}

const state = { at: Date.parse("2026-12-01T08:00:00Z") / 1000, mean: -1.2, variance: 2.4, observations: 196, lastId: 678346 };
const observation = { id: 9000001, availableAt: "2026-12-01T13:30:00Z", baseTotal: 220, referenceMean: 218, actualTotal: 215 };
const before = structuredClone({ head, state, observation });
const next = advanceNbaTotalResidualState({ head, state, observation });
const p = state.variance + head.qPerDay * 5.5 / 24, gain = p / (p + head.observationVariance);
assert.ok(Math.abs(next.mean - (state.mean + gain * ((215 - 218 - head.beta * 2 - head.meanCorrection) - state.mean))) < 1e-12);
assert.ok(Math.abs(next.variance - (1 - gain) * p) < 1e-12);
assert.deepEqual({ head, state, observation }, before);
assert.throws(() => advanceNbaTotalResidualState({ head, state, observation: { ...observation, availableAt: "2026-11-30T00:00:00Z" } }));
assert.throws(() => predictNbaCalibratedTotal({ head, state, evaluatedAt: "2026-11-30T00:00:00Z", baseTotal: 220, referenceMean: 220 }));
const under = predictNbaCalibratedTotal({ head, state, evaluatedAt: "2026-12-01T14:00:00Z", baseTotal: 222, referenceMean: 220 });
const over = predictNbaCalibratedTotal({ head, state: { ...state, mean: 15 }, evaluatedAt: "2026-12-01T14:00:00Z", baseTotal: 222, referenceMean: 220 });
assert.ok(under.mean < 220 && over.mean > 220, "the fitted rule can author either side; no Under quota");
assert.equal(under.status, "applied"); assert.equal(under.headHash, head.hash);
// Current-state predictions retain the qualified R1 coordinates exactly. New
// finalized observations target the final calibrated forecast, so calibration
// cannot leave a permanent error after the state catches stationary truth.
let stationary: NbaTotalResidualState = { ...state };
for (let i = 1; i <= 4000; i++) {
  stationary = advanceNbaTotalResidualState({ head, state: stationary, observation: {
    id: 10000000 + i, availableAt: new Date((state.at + i * 86400) * 1000).toISOString(),
    baseTotal: 220, referenceMean: 220, actualTotal: 220,
  } });
}
const stationaryForecast = predictNbaCalibratedTotal({ head, state: stationary,
  evaluatedAt: new Date(stationary.at * 1000).toISOString(), baseTotal: 220, referenceMean: 220 });
assert.ok(Math.abs(stationaryForecast.mean - 220) < 1e-8, "future learning removes the calibration offset instead of retaining directional bias");


const eventId = "401910999", at = "2026-12-01T14:00:00Z";
const pair = (book: string, capturedAt: string, line = 220): NbaReaderPriceRow[] => ["over", "under"].map(side => ({
  provider: "canonical_lines", providerEventId: eventId, ingestionRunId: `run:${capturedAt}`,
  sportsbook: book, sharpBook: book === "pinnacle", market: "total", selectionKey: `${eventId}:total:${side}`,
  americanPrice: -110, line, providerTimestamp: capturedAt, fetchedAt: capturedAt,
}));
const context = { eventId, inputFingerprint: "test", evaluatedAt: at, priceRows: pair("pinnacle", "2026-12-01T13:59:00Z"),
  splitRows: [], pricesTrusted: true, splitsTrusted: true };
const law = { marginSigma: 12.964104634449086, totalSigma: 18.251616651383458 };
const reference = selectNbaTotalCalibrationReference({ context, law });
assert.ok(reference); assert.equal(reference.mean, 220); assert.equal(reference.role, "named_book_reference");
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, pricesTrusted: false }, law }), null);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, priceRows: pair("pinnacle", "2026-12-01T14:01:00Z") }, law }), null);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, priceRows: [context.priceRows[0]!] }, law }), null);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, priceRows: pair("pinnacle", "2026-12-01T10:00:00Z") }, law }), null);
const malformedOld = pair("pinnacle", "2026-12-01T12:00:00Z").slice(0, 1);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, priceRows: [...malformedOld, ...context.priceRows] }, law })?.mean, 220);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, priceRows: pair("betmgm", "2026-12-01T13:59:00Z") }, law }), null);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, excludedSportsbooksByMarket: { total: ["pinnacle"] } }, law }), null);
assert.equal(selectNbaTotalCalibrationReference({ context: { ...context, disabledMarkets: ["total"] }, law }), null);

const independent = { marginHome: 3, total: 222, homeScore: 112.5, awayScore: 109.5 };
const lines = ["fanduel", "draftkings"].flatMap(sportsbook => ["over", "under"].map(side => ({
  sportsbook, market_type: "total", side, line_value: 220, odds_american: -110, fetched_at: at,
})));
const args = { artifact, featureRow: {}, lines, history: [], externalGameId: Number(eventId), independentOverride: independent, marketContext: context };
const inputs = structuredClone(args);
const base = buildNbaProfessionalCandidate(args);
const calibrated = buildNbaProfessionalCandidate({ ...args, totalCalibration: { head, state, evaluatedAt: at, reference } });
assert.equal(base.final.marginHome, calibrated.final.marginHome);
assert.equal(base.probabilities.ml_home_win_prob, calibrated.probabilities.ml_home_win_prob);
assert.equal(base.probabilities.spread_home_cover_prob, calibrated.probabilities.spread_home_cover_prob);
assert.equal(calibrated.picks.total, "under");
assert.ok(Math.abs(calibrated.final.homeScore + calibrated.final.awayScore - calibrated.final.total) < 1e-10);
assert.equal(calibrated.probabilities.total_sd_used, calibrated.totalCalibration!.sigma);
assert.equal(calibrated.readerDecisionAudit.effects.total, "calibrated_after_market_reader");
assert.deepEqual(args, inputs);

const ids = Array.from({ length: 12000 }, (_, i) => i * 7 + 1);
const packed = encodeNbaConsumedPredictionIds(ids);
assert.deepEqual(decodeNbaConsumedPredictionIds(packed), ids);
assert.ok(Buffer.byteLength(packed) < 50000, "ten seasons of identities stay compact");
assert.throws(() => decodeNbaConsumedPredictionIds("not-gzip"));

type Row = Record<string, unknown>;
const cursor = 2638986;
const feedbackAt = "2026-12-03T14:00:00Z";
const grade = (id: number, recordId: number, gradedAt = "2026-12-03T11:00:00Z"): Row => ({ id, prediction_record_id: recordId,
  result: "win", grade_source: "auto_score_ingest", graded_at: gradedAt, actual_home_score: 110, actual_away_score: 105,
  prediction_records: { id: recordId, sport: "nba", market: "total", game_date: "2026-12-03T08:30:00Z", locked_at: "2026-12-03T08:15:00Z", correction: null,
    calibration: { status: "applied", release: NBA_TOTAL_CALIBRATION_RELEASE, headHash: head.hash, baseTotal: 220, referenceMean: 218,
      evaluatedAt: "2026-12-03T08:01:00Z", stateAvailableAt: "2026-12-03T08:00:00Z", reference: { capturedAt: "2026-12-03T08:00:00Z" } } } });
class FakeDb {
  payload: unknown = null; rows: Row[] = [grade(cursor - 100, 9000001), grade(cursor - 99, 9000002, "2026-12-04T11:00:00Z")]; writes = 0;
  leaseRun = "test-run";
  from(table: string) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const db = this; let fields = "", low = -1, high = Infinity, since = -Infinity, through = Infinity, wanted: number[] | null = null;
    const resolve = (single = false): { data: unknown; error: null } => {
      if (table === "lab_response_snapshots") return { data: db.payload === null ? null : { payload: db.payload }, error: null };
      if (table === "cron_job_leases") return { data: { run_id: db.leaseRun, lease_expires_at: new Date(Date.now() + 60000).toISOString() }, error: null };
      if (fields === "id") return { data: { id: Math.max(cursor, ...db.rows.map(r => Number(r.id))) }, error: null };
      const rows = db.rows.filter(r => Number(r.id) > low && Number(r.id) <= high && Date.parse(String(r.graded_at)) >= since && Date.parse(String(r.graded_at)) <= through && (!wanted || wanted.includes(Number(r.id))));
      return { data: single ? rows[0] ?? null : rows, error: null };
    };
    const query = { select(value: string) { fields = value; return query; }, eq() { return query; }, order() { return query; }, limit() { return query; },
      gt(_key: string, value: number) { low = value; return query; },
      gte(key: string, value: string) { if(key === "graded_at") since = Date.parse(value); return query; },
      lte(key: string, value: number | string) { if(key === "graded_at") through = Date.parse(String(value)); else high = Number(value); return query; },
      or() { return query; }, abortSignal() { return query; },
      in(_key: string, value: number[]) { wanted = value; return query; }, maybeSingle() { return Promise.resolve(resolve(true)); },
      upsert(row: { payload: unknown }) { db.writes++; db.payload = row.payload; return Promise.resolve({ error: null }); },
      then(done: (value: { data: unknown; error: null }) => unknown) { return Promise.resolve(resolve()).then(done); } };
    return query;
  }
}
async function testFeedback() {
  const fake = new FakeDb(), client = fake as unknown as SupabaseClient;
  const first = await loadNbaTotalCalibrationContext({ client, evaluatedAt: feedbackAt });
  assert.equal(first.diagnostics.applied, 1); assert.equal(first.state.observations, 205); assert.equal(fake.writes, 0);
  assert.equal(first.checkpoint.pendingGradeIds.length, 0, "future finalization clocks are excluded until available");
  fake.payload = first.checkpoint;
  const second = await loadNbaTotalCalibrationContext({ client, evaluatedAt: feedbackAt });
{
    assert.deepEqual(second.state, first.state, "replayed cursor/pending read cannot double count a final");
    assert.equal(second.diagnostics.applied, 0); assert.equal(fake.writes, 0);
  }
  fake.leaseRun = "another-writer";
  await assert.rejects(() => persistNbaTotalCalibrationContext({ client, context: second, writerRunId: "test-run" }));
  assert.equal(fake.writes, 0);
  fake.leaseRun = "test-run";
  await persistNbaTotalCalibrationContext({ client, context: second, writerRunId: "test-run" });
  assert.equal(fake.writes, 1);
  const ready = await loadNbaTotalCalibrationContext({ client, evaluatedAt: "2026-12-04T14:00:00Z" });
  assert.equal(ready.diagnostics.applied, 1);
  assert.equal(ready.state.observations, 206, "deferred final is learned only after its own receipt clock");
  assert.equal(ready.checkpoint.pendingGradeIds.length, 0);
  const malformed = new FakeDb();
  const malformedRecord = malformed.rows[0]!.prediction_records as { calibration: Record<string, unknown> };
  malformedRecord.calibration.stateAvailableAt = "2026-12-05T08:00:00Z";
  await assert.rejects(() => loadNbaTotalCalibrationContext({ client: malformed as unknown as SupabaseClient, evaluatedAt: feedbackAt }), /Invalid NBA finalized feedback receipt/);
}
void testFeedback().then(() => console.log("NBA Total calibration: independent scalar arithmetic, both directions, source pairs/clocks/target exclusion, unchanged Margin, input immutability, compact lifetime identity storage, cursor replay/future admission and leased-only persistence passed; mocked DB, zero providers/production writes."));
