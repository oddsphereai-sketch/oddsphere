import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { visitNbaFinalizedFeedbackRows } from "../lib/services/nba/nbaFinalizedFeedbackDiscovery";

type Row = { id: number; graded_at: string };
const since = "2026-12-02T13:00:00.000Z", through = "2026-12-02T14:00:00.000Z";
class Db {
  calls = 0;
  filters: string[] = [];
  duplicate = false;
  constructor(readonly rows: Row[]) {}
  from(table: string) {
    assert.equal(table,"prediction_grades");
    let lower="",upper="",cursor="",size=0;
    const query = {
      select() { return query; }, eq: (key:string,value:string) => { this.filters.push(`${key}:${value}`);return query; },
      in: (key:string,values:string[]) => { for(const value of values)this.filters.push(`${key}:${value}`);return query; },
      gte(_key:string,value:string) { lower=value;return query; }, lte(_key:string,value:string) { upper=value;return query; },
      abortSignal() { return query; }, order() { return query; }, limit(value:number) { size=value;return query; }, or(value:string) { cursor=value;return query; },
      then: (done:(value:{data:Row[];error:null})=>unknown) => {
        this.calls++;
        // Simulated PostgreSQL timestamp order retains microseconds, including
        // adjacent rows whose IDs decrease while their timestamps increase.
        const normal=(s:string)=>s.replace("+00:00","Z").replace(/\.(\d+)Z$/,(_,v:string)=>"."+v.padEnd(9,"0")+"Z");
        let result=this.rows.filter(r=>normal(r.graded_at)>=normal(lower)&&normal(r.graded_at)<=normal(upper));
        if(cursor&&!this.duplicate){const m=/^graded_at.gt.(.+),and\(graded_at.eq.(.+),id.gt.(\d+)\)$/.exec(cursor);assert.ok(m);assert.equal(m[1],m[2]);result=result.filter(r=>normal(r.graded_at)>normal(m[1]!)||normal(r.graded_at)===normal(m[1]!)&&r.id>Number(m[3]));}
        result=result.slice(0,size);return Promise.resolve(done({data:result,error:null}));
      },
    };return query;
  }
}
async function run() {
  const rows:Row[] = Array.from({length:251},(_,i)=>({id:1000+i,graded_at:"2026-12-02T13:10:00.000001+00:00"}));
  rows.unshift({id:4,graded_at:"2026-12-02T12:59:59.999999Z"});
  rows.push({id:1,graded_at:"2026-12-02T13:10:00.000002+00:00"});
  rows.push({id:2,graded_at:through});
  rows.push({id:3,graded_at:"2026-12-02T14:00:00.000001+00:00"});
  const db=new Db(rows),seen:number[]=[];
  await visitNbaFinalizedFeedbackRows({client:db as unknown as SupabaseClient,market:"spread",columns:"id,graded_at",calibrationRelease:"test-current-release",since,through,consume:(r:Row)=>seen.push(r.id)});
  assert.equal(db.calls,2);assert.equal(seen.length,254);assert.ok(seen.includes(4),"an in-flight upsert with a timestamp behind the previous request clock is recovered");assert.ok(seen.includes(1),"finalizing an older row ID is discoverable");assert.ok(seen.includes(2),"the inclusive boundary is never lost");assert.ok(!seen.includes(3),"a future finalization cannot enter current learning");
  assert.ok(db.filters.includes("prediction_records.sport:nba"));assert.ok(db.filters.includes("prediction_records.market:spread"));
  const bad=new Db(rows);bad.duplicate=true;
  await assert.rejects(()=>visitNbaFinalizedFeedbackRows({client:bad as unknown as SupabaseClient,market:"total",columns:"id,graded_at",calibrationRelease:"test-current-release",since,through,consume:()=>{}}),/identity\/order/);
  const huge=new Db(Array.from({length:5000},(_,i)=>({id:i+1,graded_at:"2026-12-02T13:30:00Z"})));
  await assert.rejects(()=>visitNbaFinalizedFeedbackRows({client:huge as unknown as SupabaseClient,market:"total",columns:"id,graded_at",calibrationRelease:"test-current-release",since,through,consume:()=>{}}),/page budget/);
  assert.equal(huge.calls,20,"work is bounded even when exhaustion cannot be proven");
  await assert.rejects(()=>visitNbaFinalizedFeedbackRows({client:db as unknown as SupabaseClient,market:"total",columns:"id,graded_at",calibrationRelease:"test-current-release",since:through,through:since,consume:()=>{}}),/window/);
  const six=new Db([]);await visitNbaFinalizedFeedbackRows({client:six as unknown as SupabaseClient,market:"spread",columns:"id,graded_at",calibrationRelease:"test",compatibleRootReleases:Array.from({length:6},(_,i)=>`root-${i}`),since,through,consume:()=>{}});assert.equal(six.calls,1);assert.equal(six.filters.filter(v=>v.startsWith("prediction_records.calibration_version:")).length,6);
  await assert.rejects(()=>visitNbaFinalizedFeedbackRows({client:six as unknown as SupabaseClient,market:"spread",columns:"id,graded_at",calibrationRelease:"test",compatibleRootReleases:Array.from({length:7},(_,i)=>`root-${i}`),since,through,consume:()=>{}}),/root membership/);assert.equal(six.calls,1);
  console.log("PASS NBA finalization discovery: older IDs, same-clock pages, microsecond order, future refusal, duplicate refusal and bounded fail-closed reads; zero writes/providers.");
}
void run();
