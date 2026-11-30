import assert from "node:assert/strict";
import { readNflForwardCollectionSlate, NFL_FORWARD_COLLECTION_SLATE_RELEASE, type NflCollectionSlateRow, type NflForwardSlateReadTelemetry } from "../lib/services/marketIntelligenceV2/nflForwardCollectionSlate";
import { NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE } from "../lib/services/football/nflForwardEvidence";

const capturedAt = "2026-11-29T16:00:00Z";
const row: NflCollectionSlateRow = { id: "latest", provider_game_id: "1392384", stage: "unlocked",
  captured_at: capturedAt, game_start_at: "2026-11-29T18:00:00Z", payload_schema: NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  payload_captured_at: capturedAt, payload_stage: "unlocked", game: { providerGameId: "1392384", providerWeek: 12, season: 2026,
    scheduledStart: "2026-11-29T18:00:00Z", status: "scheduled",
    home: { id: 1, abbreviation: "CIN", name: "Cincinnati Bengals" }, away: { id: 2, abbreviation: "NO", name: "New Orleans Saints" } } };
const args = { from: "2026-11-29", through: "2026-12-05", availableAt: "2026-11-29T17:00:00Z" };
const metadata = (r: NflCollectionSlateRow) => ({ id: r.id, provider_game_id: r.provider_game_id, stage: r.stage, captured_at: r.captured_at, game_start_at: r.game_start_at });
const older = { ...row, id: "older", captured_at: "2026-11-28T16:00:00Z" };
const before = JSON.stringify(row);
type Options = { hydrate?: NflCollectionSlateRow[]; latest?: ReturnType<typeof metadata>[]; failPayload?: boolean; empty?: boolean };
function database(options: Options = {}) {
  const queries: Array<{fields: string; ids?: string[]; event?: string; range?: number[]}> = [];
  let sourceRows = 0;
  const client = { from(table: string) {
    assert.equal(table, "nfl_forward_evidence_snapshots");
    const query = { fields: "" } as typeof queries[number]; queries.push(query);
    const builder = new Proxy({}, { get(_target, prop) {
      if (["insert", "update", "upsert", "delete"].includes(String(prop))) throw new Error("writer forbidden");
      if (prop === "select") return (fields: string) => { query.fields = fields; return builder; };
      if (prop === "eq") return (key: string, value: string) => { if (key === "provider_game_id") query.event=value; return builder; };
      if (prop === "in") return (key: string, values: string[]) => { assert.equal(key,"id");query.ids=values;return builder; };
      if (prop === "range") return (from: number, through: number) => { query.range=[from,through];return builder; };
      if (prop === "then") return (resolve: (v: unknown)=>unknown) => {
        if (query.fields.includes("payload")) {
          assert.deepEqual(query.ids,["latest"],"hydrate only the chosen immutable primary key");
          sourceRows += (options.hydrate ?? [row]).length;
          return resolve({data:options.hydrate ?? [row],error:options.failPayload ? {message:"source unavailable"}:null});
        }
        assert(!query.fields.includes("game:"),"no historical JSON decompression during discovery/latest resolution");
        const data = options.empty ? [] : query.event ? options.latest ?? [metadata(row),metadata(older)]
          : query.range?.[0] === 0 ? Array.from({length:1000},(_,i)=>({...metadata(older),id:"old-"+i})) : [metadata(older)];
        return resolve({data,error:null});
      };
      return () => builder;
    } });
    return builder;
  } };
  return {client,queries,get sourceRows(){return sourceRows;}};
}
export async function testNflForwardSlateMetadataRead() {
const db=database(),telemetry:NflForwardSlateReadTelemetry={dbQueries:0,dbRows:0,dbBytes:0};
const games=await readNflForwardCollectionSlate({...args,client:db.client as never,telemetry});
assert.equal(games.length,1);assert.equal(db.queries.length,4);assert.equal(db.sourceRows,1);
assert.equal(telemetry.readerRelease,NFL_FORWARD_COLLECTION_SLATE_RELEASE);assert.equal(telemetry.hydratedRows,1);
assert.equal(JSON.stringify(row),before,"read-path source immutability");
for(const mutate of [
  (r:NflCollectionSlateRow)=>({...r,id:"other"}),
  (r:NflCollectionSlateRow)=>({...r,provider_game_id:"wrong"}),
  (r:NflCollectionSlateRow)=>({...r,captured_at:"2026-11-29T16:01:00Z"}),
  (r:NflCollectionSlateRow)=>({...r,payload_schema:"foreign"}),
  (r:NflCollectionSlateRow)=>({...r,game:{...r.game,status:"canceled"}}),
  (r:NflCollectionSlateRow)=>({...r,game_start_at:"2026-12-10T18:00:00Z",game:{...r.game,scheduledStart:"2026-12-10T18:00:00Z"}}),
]) {
  const changed=mutate(structuredClone(row));
  if(changed.game.status==="canceled") {
    const d=database({hydrate:[changed]});assert.equal((await readNflForwardCollectionSlate({...args,client:d.client as never})).length,0);
  }else {
    const d=database({hydrate:[changed]});await assert.rejects(()=>readNflForwardCollectionSlate({...args,client:d.client as never}),/identity|inconsistent/);
  }
}
for(const options of [{hydrate:[]},{hydrate:[row,row]},{failPayload:true},{latest:[metadata(row),{...metadata(older),captured_at:capturedAt}]}]) {
  const d=database(options);await assert.rejects(()=>readNflForwardCollectionSlate({...args,client:d.client as never}),/identity|payload|ambiguous/);
}
const moved=structuredClone(row);
moved.game.scheduledStart=moved.game_start_at="2026-12-10T18:00:00Z";
const movedDb=database({latest:[metadata(moved)],hydrate:[moved]});
assert.deepEqual(await readNflForwardCollectionSlate({...args,client:movedDb.client as never}),[],
  "latest moved-week state is resolved outside discovery dates and cannot resurrect an older schedule");
const empty=database({empty:true});assert.deepEqual(await readNflForwardCollectionSlate({...args,client:empty.client as never}),[]);
assert.equal(empty.queries.length,1,"no payload request on an empty discovery");
console.log("PASS NFL metadata-first discovery/pagination/latest resolution, one immutable payload per event, exact clock/schema/identity/cancel guards, empty/no-write controls");

}
if (require.main === module) void testNflForwardSlateMetadataRead().catch(error => { console.error(error); process.exitCode=1; });
