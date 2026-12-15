import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NBA_MARGIN_CALIBRATION_RELEASE, advanceNbaMarginResidualState, predictNbaCalibratedMargin, nbaMarginIndependentDeviationSlope, assertNbaMarginResidualState, canonicalNbaMarginTeam, type NbaMarginResidualState } from "../lib/automodel/nba/nbaMarginResidualState";
import { NBA_MARGIN_CALIBRATION_HEAD as head, loadNbaMarginCalibrationContext, persistNbaMarginCalibrationContext } from "../lib/services/nba/nbaMarginResidualFeedback";
import { selectNbaMarginCalibrationReference } from "../lib/services/nba/nbaMarginCalibrationReference";
import { buildNbaProfessionalCandidate } from "../lib/services/nba/nbaProfessionalCandidate";
import { NBA_PROFESSIONAL_MODEL_ARTIFACT as artifact } from "../lib/automodel/nba/nbaProfessionalRuntimeArtifacts";
import type { NbaReaderPriceRow } from "../lib/services/nba/nbaProfessionalMarketReader";
import frozen from "./fixtures/nba/margin-calibration-r2.json";

assert.equal(head.candidateHeadHash, frozen.candidateHeadHash);
assert.equal(head.teams.length, 30);
for (const [a,b] of [["GS","GSW"],["NO","NOP"],["NY","NYK"],["SA","SAS"],["UTAH","UTA"],["WSH","WAS"]]) assert.equal(canonicalNbaMarginTeam(a!),b);
let state: NbaMarginResidualState = structuredClone(frozen.calibrationEndState);
const observations = frozen.rows.slice().sort((a,b)=>Date.parse(a.finalAvailableAt)-Date.parse(b.finalAvailableAt)||a.id-b.id);
let j=0;
for (const r of frozen.rows.slice().sort((a,b)=>Date.parse(a.asOf)-Date.parse(b.asOf)||a.id-b.id)) {
  while (j<observations.length && Date.parse(observations[j]!.finalAvailableAt)<=Date.parse(r.asOf)) {
    const o=observations[j++]!;
    state=advanceNbaMarginResidualState({head,state,observation:{id:o.id,availableAt:o.finalAvailableAt,homeTeam:o.home,awayTeam:o.away,baseMargin:o.baseMargin,referenceMean:o.referenceMean,actualMargin:o.actualMargin}});
  }
  const p=predictNbaCalibratedMargin({head,state,homeTeam:r.home,awayTeam:r.away,baseMargin:r.baseMargin,referenceMean:r.referenceMean,evaluatedAt:r.asOf});
  assert.ok(Math.abs(p.mean-r.expectedMean)<1e-10,`Python-derived mean ${r.id}`);
  assert.ok(Math.abs(p.variance-r.expectedVariance)<1e-8,`Python-derived variance ${r.id}`);
  assert.ok(Date.parse(p.stateAvailableAt)<=Date.parse(p.evaluatedAt));
}
while(j<observations.length){const o=observations[j++]!;state=advanceNbaMarginResidualState({head,state,observation:{id:o.id,availableAt:o.finalAvailableAt,homeTeam:o.home,awayTeam:o.away,baseMargin:o.baseMargin,referenceMean:o.referenceMean,actualMargin:o.actualMargin}});}
assert.equal(state.observations,204);
for(const r of frozen.current){const p=predictNbaCalibratedMargin({head,state,homeTeam:r.home,awayTeam:r.away,baseMargin:r.baseMargin,referenceMean:r.referenceMean,evaluatedAt:r.asOf});assert.ok(Math.abs(p.mean-r.mean)<1e-10);assert.ok(Math.abs(p.variance-r.variance)<1e-8);}
const originalState=structuredClone(state);
const at="2026-12-03T14:00:00Z";
assert.throws(()=>predictNbaCalibratedMargin({head,state,homeTeam:"QQQ",awayTeam:"ATL",baseMargin:1,referenceMean:1,evaluatedAt:at}),/Unknown/);
assert.throws(()=>predictNbaCalibratedMargin({head,state,homeTeam:"ATL",awayTeam:"ATL",baseMargin:1,referenceMean:1,evaluatedAt:at}),/identical/);
assert.throws(()=>predictNbaCalibratedMargin({head,state,homeTeam:"ATL",awayTeam:"BOS",baseMargin:1,referenceMean:1,evaluatedAt:"2026-11-20T00:00:00Z"}),/cutoff/);
const corrupt=structuredClone(state);corrupt.covariance[0]![0]=-1;assert.throws(()=>assertNbaMarginResidualState(corrupt,head),/covariance/);
const asymmetric=structuredClone(state);asymmetric.covariance[0]![1]+=1;assert.throws(()=>assertNbaMarginResidualState(asymmetric,head),/covariance/);
assert.deepEqual(state,originalState);
let stationary: NbaMarginResidualState={...structuredClone(state),mean:Array(31).fill(0)};
for(let k=1;k<=500;k++)stationary=advanceNbaMarginResidualState({head,state:stationary,observation:{id:9900000+k,availableAt:new Date((state.at+k*86400)*1000).toISOString(),homeTeam:"ATL",awayTeam:"BOS",baseMargin:3,referenceMean:3,actualMargin:5}});
assert.ok(Math.abs(predictNbaCalibratedMargin({head,state:stationary,homeTeam:"ATL",awayTeam:"BOS",baseMargin:3,referenceMean:3,evaluatedAt:new Date(stationary.at*1000).toISOString()}).mean-5)<1e-7,"future observations replace the one-time bootstrap correction");
const zero={...structuredClone(state),mean:Array(31).fill(0)};
for (const referenceMean of [-8,0,8]) {
  const args={head,state:zero,homeTeam:"ATL",awayTeam:"BOS",referenceMean,evaluatedAt:at};
  const without=predictNbaCalibratedMargin({...args,baseMargin:referenceMean});
  const withReader=predictNbaCalibratedMargin({...args,baseMargin:referenceMean+2});
  assert.ok(Math.abs(withReader.mean-without.mean-2*nbaMarginIndependentDeviationSlope(head,referenceMean))<1e-12,"reader consumption uses the full fitted interaction rather than the old scalar beta");
}
for(const referenceMean of [-5,5])assert.equal(Math.sign(predictNbaCalibratedMargin({head,state:zero,homeTeam:"ATL",awayTeam:"BOS",baseMargin:referenceMean,referenceMean,evaluatedAt:at}).mean),Math.sign(referenceMean));
const eventId="12345";
const pair=(book:string,capturedAt:string,line=-3):NbaReaderPriceRow[]=>["home","away"].map(side=>({provider:"owls",providerEventId:eventId,ingestionRunId:`run:${capturedAt}`,sportsbook:book,sharpBook:book==="pinnacle",market:"spread",selectionKey:`${eventId}:spread:${side}`,americanPrice:-110,line:side==="home"?line:-line,providerTimestamp:capturedAt,fetchedAt:capturedAt}));
const context={eventId,inputFingerprint:"test",evaluatedAt:at,priceRows:pair("pinnacle","2026-12-03T13:59:00Z"),splitRows:[],pricesTrusted:true,splitsTrusted:true};
const law={marginSigma:12.964104634449086,totalSigma:18.251616651383458,marginMixture:{core_sigma_multiplier:.85,tail_weight:.15,tail_sigma_multiplier:2.5}};
const reference=selectNbaMarginCalibrationReference({context,law});assert.ok(reference);assert.equal(reference.mean,3);
for(const patch of [{pricesTrusted:false},{priceRows:pair("pinnacle","2026-12-03T14:01:00Z")},{priceRows:pair("pinnacle","2026-12-03T10:00:00Z")},{priceRows:context.priceRows.slice(0,1)},{priceRows:pair("betmgm","2026-12-03T13:59:00Z")},{excludedSportsbooksByMarket:{spread:["pinnacle"]}},{disabledMarkets:["spread"]as const},{disabledMarkets:["moneyline"]as const}])assert.equal(selectNbaMarginCalibrationReference({context:{...context,...patch},law}),null);
const independent={marginHome:5,total:222,homeScore:113.5,awayScore:108.5};
const args={artifact,featureRow:{},lines:[],history:[],externalGameId:Number(eventId),independentOverride:independent,marketContext:context};const argsBefore=structuredClone(args);
const base=buildNbaProfessionalCandidate(args),calibrated=buildNbaProfessionalCandidate({...args,marginCalibration:{head,state,homeTeam:"ATL",awayTeam:"BOS",evaluatedAt:at,reference}});
assert.equal(calibrated.final.total,base.final.total);assert.equal(calibrated.probabilities.total_over_prob,base.probabilities.total_over_prob);
assert.equal(calibrated.final.marginHome,calibrated.marginCalibration!.mean);
assert.ok(Math.abs(calibrated.final.homeScore+calibrated.final.awayScore-calibrated.final.total)<1e-10);
assert.ok(Math.abs(calibrated.final.homeScore-calibrated.final.awayScore-calibrated.final.marginHome)<1e-10);
assert.equal(calibrated.probabilities.margin_sd_used,calibrated.marginCalibration!.sigmaBase);assert.deepEqual(args,argsBefore);
assert.ok(Number.isFinite(calibrated.marginCalibration!.readerMarginContribution) && calibrated.marginCalibration!.readerMarginContribution === 0,"a neutral R7 read stays a finite exact zero contribution");
type Row = Record<string, unknown>;
const cursor = 3173705;
const grade = (id: number, recordId: number, gradedAt = "2026-12-16T11:00:00Z"): Row => ({ id, prediction_record_id: recordId,
  result: "win", grade_source: "auto_score_ingest", graded_at: gradedAt, actual_home_score: 110, actual_away_score: 105,
  prediction_records: { id: recordId, sport: "nba", market: "spread", calibration_version: NBA_MARGIN_CALIBRATION_RELEASE, game_date: "2026-12-16T08:30:00Z", locked_at: "2026-12-16T08:15:00Z", correction: null,
    calibration: { status: "applied", release: NBA_MARGIN_CALIBRATION_RELEASE, headHash: head.hash, baseMargin: 3, referenceMean: 2, homeTeam: "ATL", awayTeam: "BOS",
      evaluatedAt: "2026-12-16T08:01:00Z", stateAvailableAt: "2026-12-16T08:00:00Z", reference: { capturedAt: "2026-12-16T08:00:00Z" } } } });
class FakeDb {
  payload: unknown = null; rows: Row[] = [grade(cursor - 100, 9000001), grade(cursor - 99, 9000002, "2026-12-17T11:00:00Z")]; writes = 0;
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
      in(key: string, value: number[] | string[]) { if (key === "id") wanted = value as number[]; return query; }, maybeSingle() { return Promise.resolve(resolve(true)); },
      upsert(row: { payload: unknown }) { db.writes++; db.payload = row.payload; return Promise.resolve({ error: null }); },
      then(done: (value: { data: unknown; error: null }) => unknown) { return Promise.resolve(resolve()).then(done); } };
    return query;
  }
}
async function testFeedback() {
  const fake = new FakeDb(), client = fake as unknown as SupabaseClient;
  const first = await loadNbaMarginCalibrationContext({ client, evaluatedAt: "2026-12-16T14:00:00Z" });
  assert.equal(first.diagnostics.applied, 1); assert.equal(first.state.observations, 260); assert.equal(fake.writes, 0);
  assert.equal(first.checkpoint.pendingGradeIds.length, 0, "future finalization clocks are excluded until available");
  fake.payload = first.checkpoint;
  const second = await loadNbaMarginCalibrationContext({ client, evaluatedAt: "2026-12-16T14:00:00Z" });
{
    assert.deepEqual(second.state, first.state, "replayed cursor/pending read cannot double count a final");
    assert.equal(second.diagnostics.applied, 0); assert.equal(fake.writes, 0);
  }
  fake.leaseRun = "another-writer";
  await assert.rejects(() => persistNbaMarginCalibrationContext({ client, context: second, writerRunId: "test-run" }));
  assert.equal(fake.writes, 0);
  fake.leaseRun = "test-run";
  await persistNbaMarginCalibrationContext({ client, context: second, writerRunId: "test-run" });
  assert.equal(fake.writes, 1);
  const ready = await loadNbaMarginCalibrationContext({ client, evaluatedAt: "2026-12-17T14:00:00Z" });
  assert.equal(ready.diagnostics.applied, 1);
  assert.equal(ready.state.observations, 261, "deferred final is learned only after its own receipt clock");
  assert.equal(ready.checkpoint.pendingGradeIds.length, 0);
  const malformed = new FakeDb();
  const malformedRecord = malformed.rows[0]!.prediction_records as { calibration: Record<string, unknown> };
  malformedRecord.calibration.stateAvailableAt = "2026-12-18T08:00:00Z";
  await assert.rejects(() => loadNbaMarginCalibrationContext({ client: malformed as unknown as SupabaseClient, evaluatedAt: "2026-12-16T14:00:00Z" }), /Invalid NBA finalized feedback receipt/);
}
void testFeedback().then(()=>console.log("NBA Margin calibration: 53 independent coordinates, team identity/PSD/clock/source controls, both directions, native score coherence, bounded cursor feedback and leased-only persistence passed; mocked DB, zero providers/production writes."));
