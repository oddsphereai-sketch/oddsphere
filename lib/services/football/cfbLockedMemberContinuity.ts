import { createHash } from "node:crypto";
import type { CfbMemberFixture } from "./cfbMemberFixture";
import type { CfbForwardMemberSnapshot } from "./cfbForwardMemberSnapshotStore";

export const CFB_LOCKED_MEMBER_CONTINUITY_RELEASE = "cfb_locked_member_continuity_2026_12_21_r1_stored_dto" as const;

/** A rolling evidence window must never rebuild an already published lock. */
export function preserveCfbStoredLockedMembers(args: {
  fixture: CfbMemberFixture;
  previous: CfbForwardMemberSnapshot | null;
  season: number;
  publishedAt: string;
}): CfbMemberFixture {
  if (!args.previous) return args.fixture;
  if (args.previous.season !== args.season || !Number.isFinite(Date.parse(args.previous.publishedAt)) || Date.parse(args.previous.publishedAt) > Date.parse(args.publishedAt)) {
    throw new Error("CFB stored member continuity season/clock mismatch");
  }
  const locked = new Map<string, CfbMemberFixture["snapshot"]["games"][number]>();
  for (const game of args.previous.fixture.snapshot.games) {
    if (!game.lockedAt) continue;
    const key = String(game.external_id);
    if (locked.has(key) || game.sport !== "cfb" || !Number.isSafeInteger(game.external_id) || !Number.isFinite(Date.parse(game.lockedAt)) || !Number.isFinite(Date.parse(game.gameStartAt ?? "")) || Date.parse(game.lockedAt) >= Date.parse(game.gameStartAt!) || Date.parse(game.lockedAt) > Date.parse(args.previous.publishedAt)) {
      throw new Error("CFB stored locked member identity/clock mismatch");
    }
    locked.set(key, game);
  }
  const retained: Array<{ providerGameId: string; lockedAt: string; dtoSha256: string }> = [];
  const games = args.fixture.snapshot.games.map(game => {
    const original = locked.get(String(game.external_id));
    if (!original) return game;
    if (game.sport !== original.sport || Date.parse(game.gameStartAt ?? "") !== Date.parse(original.gameStartAt!) || game.awayTeam !== original.awayTeam || game.homeTeam !== original.homeTeam) {
      throw new Error("CFB stored locked member conflicts with current fixture identity");
    }
    const json = JSON.stringify(original);
    retained.push({ providerGameId: String(original.external_id), lockedAt: original.lockedAt!, dtoSha256: createHash("sha256").update(json).digest("hex") });
    return JSON.parse(json) as typeof original;
  });
  if (!retained.length) return args.fixture;
  retained.sort((a, b) => a.providerGameId.localeCompare(b.providerGameId));
  const continuity = { release: CFB_LOCKED_MEMBER_CONTINUITY_RELEASE, retained };
  const sourceChecksum = createHash("sha256").update(JSON.stringify({ currentEvidence: args.fixture.provenance.sourceChecksum, lockedMemberContinuity: continuity })).digest("hex");
  return { ...args.fixture, snapshot: { ...args.fixture.snapshot, games }, provenance: { ...args.fixture.provenance, sourceChecksum, lockedMemberContinuity: continuity } };
}
