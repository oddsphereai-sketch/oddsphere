import type { NflPlayerPropPriceObservation } from "./nflPlayerPropsContract";

/** Native ID seeds are lookup keys, never current team or participation facts.
 * Every use requires a new response in the ordinary collector. */
export const NFL_PROPS_IDENTITY_METADATA_RELEASE = "nfl_props_identity_metadata_2026_12_27_r1_fresh_bounded_lookup" as const;
const seeds = [{ id: "586135", name: "Jawhar Jordan" }] as const;
const nameKey = (name: string) => name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
export type NflPropsCapturedIdentity = {
  release: typeof NFL_PROPS_IDENTITY_METADATA_RELEASE;
  provider: "balldontlie";
  playerId: string;
  playerName: string;
  team: string;
  availableAt: string;
};

/** Use spare capacity in the already necessary <=100-ID batches only. No
 * source ID is removed and no additional metadata request is permitted. */
export function nflPropsMetadataLookupIds(nativeIds: readonly string[], enabled: boolean): string[] {
  const ids = [...nativeIds];
  if (!enabled || ids.length === 0) return ids;
  const capacity = Math.min(768, Math.ceil(ids.length / 100) * 100);
  for (const seed of seeds) if (!ids.includes(seed.id) && ids.length < capacity) ids.push(seed.id);
  return ids;
}

export function nflPropsCapturedMetadata(args: {
  requestedIds: readonly string[];
  rows: readonly { id: string; name: string; team: string | null }[];
  availableAt: string;
}): NflPropsCapturedIdentity[] {
  return seeds.flatMap(seed => {
    if (!args.requestedIds.includes(seed.id)) return [];
    const rows = args.rows.filter(row => row.id === seed.id);
    if (!rows.length || rows.some(row => nameKey(row.name) !== nameKey(seed.name) || !row.team)) return [];
    const teams = new Set(rows.map(row => row.team!.trim().toUpperCase()));
    if (teams.size !== 1) return [];
    return [{ release: NFL_PROPS_IDENTITY_METADATA_RELEASE, provider: "balldontlie" as const,
      playerId: seed.id, playerName: rows[0].name, team: [...teams][0], availableAt: args.availableAt }];
  });
}

export function capturedNflPropsIdentity(row: NflPlayerPropPriceObservation, sourceAt: number): NflPropsCapturedIdentity | null {
  const value = row.capturedPlayerIdentity;
  if (!value || row.provider !== "owls" || row.providerPlayerId || !row.playerName || row.isOpening || row.isLive
    || value.release !== NFL_PROPS_IDENTITY_METADATA_RELEASE || value.provider !== "balldontlie"
    || typeof value.playerId !== "string" || typeof value.playerName !== "string"
    || !seeds.some(seed => seed.id === value.playerId && nameKey(seed.name) === nameKey(value.playerName)
      && nameKey(seed.name) === nameKey(row.playerName!))
    || typeof value.team !== "string" || !value.team.trim() || !/(?:Z|[+-]\d\d:\d\d)$/.test(value.availableAt)
    || !Number.isFinite(Date.parse(value.availableAt)) || Date.parse(value.availableAt) > sourceAt
    || Date.parse(value.availableAt) < Date.parse(row.fetchedAt)) return null;
  return value;
}
