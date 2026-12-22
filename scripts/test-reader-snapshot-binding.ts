import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {DailyEdgeResponse} from "../app/lab/lib/labTypes";
import {rememberLiveBoard,recalledLiveBoard} from "../app/dev/reader-design-review/live/snapshotRegistry";
async function main(){
 Object.assign(process.env,{NODE_ENV:"development",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1",SUPABASE_SERVICE_ROLE_KEY:"reader-binding-test"});
 const sample=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/live-nfl-sample.json","utf8"));
 const board={sport:"nfl",as_of:"2020-01-01T00:00:00.000Z",games:[structuredClone(sample.game)]} as DailyEdgeResponse,original=JSON.stringify(board),context={history:{},availability:{}};
 const source=rememberLiveBoard("nfl",board,context);
 board.games[0].projected.away=-100;assert(JSON.stringify(recalledLiveBoard("nfl",board.as_of,source)?.snapshot)===original);
 const copy=recalledLiveBoard("nfl",board.as_of,source)!;copy.snapshot.games[0].projected.home=-100;assert(JSON.stringify(recalledLiveBoard("nfl",board.as_of,source)?.snapshot)===original);
 assert.equal(recalledLiveBoard("nba",board.as_of,source),null);assert.equal(recalledLiveBoard("nfl","different-version",source),null);assert.equal(recalledLiveBoard("nfl",board.as_of,"missing-source"),null);
 const before=globalThis.fetch;let sent=0;globalThis.fetch=async()=>{sent++;throw Error("Unexpected network read")};
 try{
  const {loadLiveSample,LiveVersionMismatch}=await import("../app/dev/reader-design-review/live/liveData");
  const market=await loadLiveSample("nfl",sample.game.id,board.as_of,sample.game.lockedAt??"none","market",source);
  assert(JSON.stringify(market?.game)===JSON.stringify(sample.game));assert.equal(market?.asOf,board.as_of);assert.equal(sent,0);
  // A lock can be written without advancing the board timestamp. Each page must keep its own source.
  const next=JSON.parse(original) as DailyEdgeResponse;next.games[0].lockState="locked";next.games[0].lockedAt="2020-01-01T00:01:00.000Z";
  const nextSource=rememberLiveBoard("nfl",next,context);assert.notEqual(nextSource,source);
  const locked=await loadLiveSample("nfl",sample.game.id,board.as_of,next.games[0].lockedAt!,"market",nextSource);assert.equal(locked?.game.lockedAt,next.games[0].lockedAt);
  assert.equal(market?.game.lockedAt,sample.game.lockedAt);assert(JSON.stringify(recalledLiveBoard("nfl",board.as_of,source)?.snapshot)===original);
  await assert.rejects(loadLiveSample("nfl",sample.game.id,board.as_of,next.games[0].lockedAt!,"market",source),LiveVersionMismatch);
  const clock=Date.now;try{const now=clock();Date.now=()=>now+120_001;await assert.rejects(loadLiveSample("nfl",sample.game.id,board.as_of,sample.game.lockedAt??"none","market",source),LiveVersionMismatch);assert.equal(recalledLiveBoard("nfl",board.as_of,source),null)}finally{Date.now=clock}
  assert.equal(sent,0,"Page-bound markets and invalid source/lock requests cannot re-read newer SWR data or wait for optional providers");
 }finally{globalThis.fetch=before}
 Object.assign(process.env,{NODE_ENV:"production"});assert.equal(recalledLiveBoard("nfl",board.as_of,source),null);assert.throws(()=>rememberLiveBoard("nfl",board,context),/development-only/);
 console.log("PASS exact page-source binding: immutable copies, independent locks under the same board timestamp, source-aware cache identity, zero provider/network reads, strict expiry/lock rejection and production disabled.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
