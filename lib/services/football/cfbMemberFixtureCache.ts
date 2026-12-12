import { gzipSync, gunzipSync } from "node:zlib";
import type { CfbMemberFixture } from "./cfbMemberFixture";
import { CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES } from "./cfbForwardMemberSnapshotStore";

/** Cache transport only. Keep every stored reader/lock field byte-for-byte
 * equivalent as JSON while fitting Next's 2 MB data-cache entry limit. */
export function encodeCfbMemberFixtureCache(fixture: CfbMemberFixture | null): string {
  return gzipSync(JSON.stringify(fixture)).toString("base64");
}

export function decodeCfbMemberFixtureCache(encoded: string): CfbMemberFixture | null {
  return JSON.parse(gunzipSync(Buffer.from(encoded, "base64"), {
    maxOutputLength: CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES,
  }).toString("utf8")) as CfbMemberFixture | null;
}

export const CFB_MEMBER_CACHE_FRESHNESS_RELEASE =
  "cfb_member_cache_freshness_2026_12_12_r1_bounded_read_age" as const;
export const CFB_MEMBER_CACHE_MAX_READ_AGE_MS = 60_000;
export type CfbMemberFixtureCacheEntry = { readAtMs: number; encoded: string };

/** Next may return a stale entry while revalidating it in the background.
 * Validate the actual database-read clock before delivering that entry. The
 * source's observation clock can legitimately predate the cache read. */
export async function readFreshCfbMemberFixture(args: {
  readCached: () => Promise<CfbMemberFixtureCacheEntry>;
  readAuthoritative: () => Promise<CfbMemberFixture | null>;
  now?: () => number;
}): Promise<CfbMemberFixture | null> {
  const entry = await args.readCached().catch(() => null);
  const ageMs = entry ? (args.now ?? Date.now)() - entry.readAtMs : NaN;
  if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < CFB_MEMBER_CACHE_MAX_READ_AGE_MS) {
    try {
      const fixture = decodeCfbMemberFixtureCache(entry!.encoded);
      if (fixture) return fixture;
    } catch {
      // A damaged cache is never an alternative to the writer-owned snapshot.
    }
  }
  return args.readAuthoritative();
}
