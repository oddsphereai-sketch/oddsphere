import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {NextRequest} from "next/server";
import {isReaderExperienceEnabled} from "../lib/config/readerExperience";
import {applyReaderStats} from "../app/lab/components/daily-edge/reader/statsSupplement";
import type {ReviewDataset} from "../app/lab/components/daily-edge/reader/contracts";
async function main(){
 assert.equal(isReaderExperienceEnabled({NODE_ENV:"production"}),false);
 assert.equal(isReaderExperienceEnabled({NODE_ENV:"production",VERCEL_ENV:"production",VERCEL_GIT_COMMIT_REF:"codex/reader-staging-20261222"}),false);
 assert.equal(isReaderExperienceEnabled({VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"other-branch"}),false);
 assert.equal(isReaderExperienceEnabled({VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"codex/reader-staging-20261222"}),true);
 assert.equal(isReaderExperienceEnabled({READER_EXPERIENCE_ENABLED:"false",VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"codex/reader-staging-20261222"}),false);
 const dataset=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/review.json","utf8")) as ReviewDataset;
 const freeze=(v:unknown)=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}};
 for(const sport of dataset.sports)for(const sample of sport.samples){
  const before=JSON.stringify(sample);freeze(sample);
  const supplemented=applyReaderStats(sample,{history:{},availability:null,game:{projected:{away:999,home:999}},originalRecords:[]} as never);
  assert.equal(supplemented.game,sample.game);assert.equal(supplemented.originalRecords,sample.originalRecords);assert.equal(supplemented.history,sample.history);
  assert.equal(JSON.stringify(sample),before);
 }
 process.env.NEXT_PUBLIC_SUPABASE_URL||="http://127.0.0.1";process.env.SUPABASE_SERVICE_ROLE_KEY||="test";
 const originalFetch=globalThis.fetch;let sent=0;globalThis.fetch=async()=>{sent++;throw Error("Network forbidden in auth/paid-off tests")};
 try{
  const {GET}=await import("../app/api/lab/reader-stats/route");
  process.env.READER_EXPERIENCE_ENABLED="false";
  assert.equal((await GET(new NextRequest("http://localhost/api/lab/reader-stats"))).status,404);
  process.env.READER_EXPERIENCE_ENABLED="true";
  assert.equal((await GET(new NextRequest("http://localhost/api/lab/reader-stats"))).status,401);
  const {expectedCookieValue}=await import("../lib/auth/betaSession");process.env.LAB_BETA_PASSWORD="test-only-reader-auth";
  const cookie=`oddsphere_beta_session=${await expectedCookieValue()}`;
  assert.equal((await GET(new NextRequest("http://localhost/api/lab/reader-stats?sport=nba&game=bad/start",{headers:{cookie}}))).status,400);
  const {attachLiveStats,bdlRows}=await import("../lib/services/dailyEdge/reader/liveStats");
  for(const sport of ["mlb","wnba"] as const){const sample=structuredClone(dataset.sports.find(row=>row.samples.length)!.samples[0]);freeze(sample);await attachLiveStats(sample,sport,new Date().toISOString());await assert.rejects(()=>bdlRows(`${sport}/v1/stats`,{}),/Offseason/)}
  assert.equal(sent,0,"Unauthenticated/invalid reads and disabled offseason providers never reach a source or writer");
 }finally{globalThis.fetch=originalFetch}
 console.log("PASS member wiring: explicit production rollout, branch-scoped staging, authenticated fail-closed API, immutable original evidence, supplement allowlist and zero offseason paid requests.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
