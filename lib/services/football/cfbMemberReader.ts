import "server-only";

import { unstable_cache } from "next/cache";
import { CFB_MEMBER_FIXTURE_RELEASE } from "./cfbMemberFixture";
import { CFB_MEMBER_CACHE_FRESHNESS_RELEASE, encodeCfbMemberFixtureCache, readFreshCfbMemberFixture } from "./cfbMemberFixtureCache";
import {
  CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
  CFB_MEMBER_SNAPSHOT_READER_RELEASE,
} from "./cfbForwardMemberSnapshotStore";

async function readUncachedCfbMemberFixture(season: number) {
  const [{ supabase }, { readCfbForwardMemberSnapshot }] = await Promise.all([
    import("@/lib/db/supabase"),
    import("./cfbForwardMemberSnapshotStore"),
  ]);
  const published = await readCfbForwardMemberSnapshot({ client: supabase, season });
  return published?.fixture ?? null;
}

const readCachedCompressedCfbMemberFixture = unstable_cache(
  async (season: number) => {
    const fixture = await readUncachedCfbMemberFixture(season);
    return { encoded: encodeCfbMemberFixtureCache(fixture), readAtMs: Date.now() };
  },
  [
    "cfb-current-member-fixture-gzip-v2",
    CFB_MEMBER_CACHE_FRESHNESS_RELEASE,
    CFB_MEMBER_FIXTURE_RELEASE,
    CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    CFB_MEMBER_SNAPSHOT_READER_RELEASE,
  ],
  { revalidate: 60, tags: [CFB_MEMBER_FIXTURE_RELEASE] },
);

export async function readCachedCfbMemberFixture(season: number) {
  return readFreshCfbMemberFixture({
    readCached: () => readCachedCompressedCfbMemberFixture(season),
    readAuthoritative: () => readCoalescedCfbSnapshot(season),
  });
}

export async function readResilientCfbMemberFixture(season: number) {
  return readCachedCfbMemberFixture(season);
}

// Coalesce foreground stale-cache recovery within each serving instance.
// Never rebuild evidence or issue a prediction/provider write on a member read.
const currentReads = new Map<number, ReturnType<typeof readUncachedCfbMemberFixture>>();
function readCoalescedCfbSnapshot(season: number) {
  const pending = currentReads.get(season);
  if (pending) return pending;
  const request = readUncachedCfbMemberFixture(season).finally(() => currentReads.delete(season));
  currentReads.set(season, request);
  return request;
}
