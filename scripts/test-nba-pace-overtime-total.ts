import { nbaTotalPriceQuantile } from "../lib/automodel/nba/nbaPriceAwareTotal";
import { NBA_TOTAL_SOURCE_CORE_HASH,NBA_TOTAL_SOURCE_CORE_RELEASE,NBA_TOTAL_SOURCE_FEATURE_RELEASE } from "../lib/automodel/nba/nbaPaceOvertimeSource";
import assert from "node:assert/strict";
import type {SupabaseClient} from "@supabase/supabase-js";
import {readFileSync} from "node:fs";
import {NBA_PACE_OVERTIME_TOTAL_RELEASE,predictNbaPaceOvertimeTotal,advanceNbaPaceOvertimeTotalState,assertNbaPaceOvertimeTotalState} from "../lib/automodel/nba/nbaPaceOvertimeTotal";
import {loadNbaPaceOvertimeTotalContext,persistNbaPaceOvertimeTotalContext,NBA_PACE_OVERTIME_TOTAL_HEAD as head} from "../lib/services/nba/nbaPaceOvertimeTotalFeedback";
for(const [p,q]of [[.01,-2.3263478740408408],[.1,-1.2815515655446004],[.49,-.02506890825871106],[.5,0],[.51,.02506890825871106],[.9,1.2815515655446004],[.99,2.3263478740408408]])assert(Math.abs(nbaTotalPriceQuantile(p)-q)<1e-12);
for(const p of[0,1,NaN,Infinity])assert.throws(()=>nbaTotalPriceQuantile(p));
const state={at:Date.parse("2026-12-11T08:00:00Z")/1000,mean:[-1,.1,30],covariance:[[2,.1,.3],[.1,.3,-.2],[.3,-.2,90]],observations:218,lastId:42};
const source={release:NBA_TOTAL_SOURCE_CORE_RELEASE,featureRelease:NBA_TOTAL_SOURCE_FEATURE_RELEASE,headHash:NBA_TOTAL_SOURCE_CORE_HASH,gameId:42,featureCutoff:"2026-12-11T08:30:00Z",rawTotal:220,sourceTotal:221,sourceDelta:1,overtimeProbability:.05};
const args={head,state,source,baseTotal:222,referenceMean:220,referenceFairOver:.5,evaluatedAt:"2026-12-11T08:00:00Z"};
const before=structuredClone(args),p=predictNbaPaceOvertimeTotal(args),x=[1,3-head.trainingDeltaMean,-head.trainingPriceMean];
const expectedMean=220+x.reduce((a,v,i)=>a+v*state.mean[i],0),expectedVariance=head.observationVariance+x.reduce((a,v,i)=>a+v*state.covariance[i].reduce((b,w,j)=>b+w*x[j],0),0);
assert(Math.abs(p.mean-expectedMean)<1e-12);assert(Math.abs(p.variance-expectedVariance)<1e-12);assert.deepEqual(args,before);
const under=predictNbaPaceOvertimeTotal({...args,referenceFairOver:.45}),over=predictNbaPaceOvertimeTotal({...args,referenceFairOver:.55});assert(under.mean<220&&over.mean>220,"price evidence can justify either direction without quotas");
const observation={id:9000001,availableAt:args.evaluatedAt,baseTotal:222,referenceMean:220,priceCoordinate:nbaTotalPriceQuantile(.55),actualTotal:240,source,evaluatedAt:args.evaluatedAt};
const next=advanceNbaPaceOvertimeTotalState({head,state,observation});assertNbaPaceOvertimeTotalState(next);assert.notEqual(next.mean[1],state.mean[1]);assert.notEqual(next.mean[2],state.mean[2]);assert.equal(next.observations,219);assert.deepEqual(args,before);
assert.throws(()=>predictNbaPaceOvertimeTotal({...args,evaluatedAt:"2026-12-10T08:00:00Z"}));assert.throws(()=>advanceNbaPaceOvertimeTotalState({head,state,observation:{...observation,priceCoordinate:NaN}}));assert.throws(()=>assertNbaPaceOvertimeTotalState({...state,covariance:[[1,2,0],[2,1,0],[0,0,1]]}));
const writer=readFileSync("lib/services/nba/buildNbaPredictionRecords.ts","utf8");assert(writer.indexOf("existing.locked_at !== null")<writer.indexOf("assertNbaPaceOvertimeTotalMember(g)"),"legacy locked payload wins before new authoring validation");
type Row = Record<string, unknown>;
const cursor = 2638986;
const feedbackAt = "2026-12-11T14:00:00Z";
const grade = (id: number, recordId: number, gradedAt = "2026-12-11T11:00:00Z"): Row => ({ id, prediction_record_id: recordId,
  result: "win", grade_source: "auto_score_ingest", graded_at: gradedAt, actual_home_score: 110, actual_away_score: 105,
  prediction_records: { id: recordId, external_id:recordId, sport: "nba", market: "total", game_date: "2026-12-11T08:30:00Z", locked_at: "2026-12-11T08:15:00Z", correction: null,
    calibration: { status: "applied", release: NBA_PACE_OVERTIME_TOTAL_RELEASE, headHash: head.hash, source:{...source,gameId:recordId},effectiveTotalInput:221,baseReaderTotal:220,baseTotal: 220, referenceMean: 218, priceCoordinate:0,
      evaluatedAt: "2026-12-11T08:01:00Z", stateAvailableAt: "2026-12-11T08:00:00Z", reference: { capturedAt: "2026-12-11T08:00:00Z", fairOver:.5 } } } });
class FakeDb {
  payload: unknown = null; rows: Row[] = [grade(cursor - 100, 9000001), grade(cursor - 99, 9000002, "2026-12-12T11:00:00Z")]; writes = 0;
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
  const first = await loadNbaPaceOvertimeTotalContext({ client, evaluatedAt: feedbackAt });
  assert.equal(first.diagnostics.applied, 1); assert.equal(first.state.observations, 235); assert.equal(fake.writes, 0);
  assert.equal(first.checkpoint.pendingGradeIds.length, 0, "future finalization clocks are excluded until available");
  fake.payload = first.checkpoint;
  const second = await loadNbaPaceOvertimeTotalContext({ client, evaluatedAt: feedbackAt });
{
    assert.deepEqual(second.state, first.state, "replayed cursor/pending read cannot double count a final");
    assert.equal(second.diagnostics.applied, 0); assert.equal(fake.writes, 0);
  }
  fake.leaseRun = "another-writer";
  await assert.rejects(() => persistNbaPaceOvertimeTotalContext({ client, context: second, writerRunId: "test-run" }));
  assert.equal(fake.writes, 0);
  fake.leaseRun = "test-run";
  await persistNbaPaceOvertimeTotalContext({ client, context: second, writerRunId: "test-run" });
  assert.equal(fake.writes, 1);
  const ready = await loadNbaPaceOvertimeTotalContext({ client, evaluatedAt: "2026-12-12T14:00:00Z" });
  assert.equal(ready.diagnostics.applied, 1);
  assert.equal(ready.state.observations, 236, "deferred final is learned only after its own receipt clock");
  assert.equal(ready.checkpoint.pendingGradeIds.length, 0);
  for (const field of ["headHash","gameId","sourceDelta"] as const) {
    const bad = new FakeDb();
    const record = bad.rows[0]!.prediction_records as { calibration: { source: Record<string,unknown> } };
    record.calibration.source[field] = field === "headHash" ? "f".repeat(64) : -100;
    await assert.rejects(() => loadNbaPaceOvertimeTotalContext({client:bad as unknown as SupabaseClient,evaluatedAt:feedbackAt}), /source|receipt/);
    assert.equal(bad.writes,0,"bad source cannot advance persisted feedback");
  }
  const malformed = new FakeDb();
  const malformedRecord = malformed.rows[0]!.prediction_records as { calibration: Record<string, unknown> };
  malformedRecord.calibration.stateAvailableAt = "2026-12-13T08:00:00Z";
  await assert.rejects(() => loadNbaPaceOvertimeTotalContext({ client: malformed as unknown as SupabaseClient, evaluatedAt: feedbackAt }), /Invalid NBA finalized feedback receipt/);
}
void testFeedback().then(() => console.log("NBA joint Total: full covariance, both directions, source prices, immutable legacy writer order, finalization discovery, duplicate/future refusal and leased-only persistence passed; mocked DB, zero providers/production writes."));
