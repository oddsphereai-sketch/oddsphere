import "server-only";
import {createHash} from "node:crypto";
import {gunzipSync} from "node:zlib";
import {isReaderStagingPreview} from "@/lib/config/readerExperience";
import capture from "./fixtures/nfl-starter-reconciliation-review.json";
import type {NflWeekOneHeldMemberFixture} from "./nflWeekOneHeldMemberFixture";
import {NFL_STARTER_RECONCILIATION_RELEASES as releases} from "./nflStarterReconciliationReleases";

type ReviewFixture=Omit<NflWeekOneHeldMemberFixture,"heldMemberFixtureRelease">&{heldMemberFixtureRelease:string};

/** Exact no-write output of the canonical writer. Never a live/locked overlay. */
export function readNflStarterReconciliationReview():ReviewFixture|null {
  if(!isReaderStagingPreview()&&!(process.env.READER_REVIEW_ENABLED==="true"&&process.env.VERCEL_ENV!=="production"))return null;
  const raw=gunzipSync(Buffer.from(capture.payload,"base64"),{maxOutputLength:4_000_000});
  if(createHash("sha256").update(raw).digest("hex")!==capture.sha256||!capture.shadowOnly||capture.databaseWrites!==0||
    capture.writerRelease!==releases.writer||capture.modelRelease!==releases.model)throw Error("Staging rehearsal source/release mismatch");
  const fixture=JSON.parse(raw.toString()) as ReviewFixture;
  if(fixture.heldMemberFixtureRelease!==releases.fixture||fixture.capturedAt!==capture.sourceCapturedAt||
    fixture.snapshot.games.some(g=>g.lockState!=="open"||g.lockedAt))throw Error("Staging rehearsal cannot replace locked evidence");
  return fixture;
}
