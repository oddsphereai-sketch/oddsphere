import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import type { SupabaseClient } from "@supabase/supabase-js";
import { preserveCfbStoredLockedMembers } from "./cfbLockedMemberContinuity";
import { CFB_TOTAL_R4_FAMILY } from "./cfbConditionalTotalVersion";
import {
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  CFB_FORWARD_MEMBER_RELEASE,
} from "./cfbForwardEvidence";
import {
  CFB_MEMBER_FIXTURE_RELEASE,
  type CfbMemberFixture,
} from "./cfbMemberFixture";

export const CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_12_21_r67_team_margin" as const;
const CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_11_04_r62_causal_relative_innovation" as const;
const CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_11_04_r103_causal_relative_innovation" as const;
const CFB_PRESSURE_REACTION_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_11_04_r48_causal_reader_receipt" as const;
const CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_11_04_r65_causal_reader_receipt" as const;
const CFB_CAUSAL_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_11_04_r61_moneyline_resistance_guard" as const;
const CFB_CAUSAL_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_11_04_r102_recommendation_edge_units" as const;
const CFB_RESISTANCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_31_r60_market_evidence_integrity" as const;
const CFB_RESISTANCE_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_31_r100_market_evidence_integrity" as const;
const CFB_MARKET_EVIDENCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_30_r59_paired_price_context" as const;
const CFB_MARKET_EVIDENCE_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_30_r99_paired_price_context" as const;
const CFB_PRICE_CONTEXT_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_29_r58_immutable_lock_wave_handoff" as const;
const CFB_PRICE_CONTEXT_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_29_r98_immutable_lock_wave_handoff" as const;
const CFB_LOCK_WAVE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_29_r57_normalized_pmf_coherence" as const;
const CFB_LOCK_WAVE_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_29_r97_normalized_pmf_coherence" as const;
const CFB_NORMALIZED_PMF_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_29_r56_owls_grade_price_ingestion" as const;
const CFB_NORMALIZED_PMF_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_29_r96_owls_grade_price_ingestion" as const;
const CFB_OWLS_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_27_r55_pmf_coherence_transition" as const;
const CFB_OWLS_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_27_r95_pmf_coherence_transition" as const;
const CFB_PMF_COHERENCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_24_r54_same_schema_decision_transition" as const;
const CFB_PMF_COHERENCE_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_24_r94_same_schema_decision_transition" as const;
const CFB_PARLAY_TRANSITION_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_22_r53_current_market_cycle_opening" as const;
const CFB_PARLAY_TRANSITION_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_22_r93_current_market_cycle_opening" as const;
const CFB_CURRENT_MARKET_CYCLE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_15_r52_full_product_coordinator_compatibility" as const;
const CFB_CURRENT_MARKET_CYCLE_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_15_r92_full_product_coordinator_compatibility" as const;
export const CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_14_r51_precutoff_card_lock_recovery" as const;
export const CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_14_r91_precutoff_card_lock_recovery" as const;
export const CFB_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_14_r46_correct_qb_final_winner_coordinator" as const;
export const CFB_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_14_r63_correct_qb_final_winner_coordinator" as const;
export const CFB_MEMBER_SNAPSHOT_READER_RELEASE =
  "cfb_member_snapshot_reader_2026_12_21_r50_team_margin" as const;
const CFB_LATE_PREGAME_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_14_r50_late_pregame_lock_recovery" as const;
const CFB_LATE_PREGAME_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_14_r90_late_pregame_lock_recovery" as const;
const CFB_LATE_PREGAME_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_14_r46_correct_qb_final_winner_coordinator" as const;
const CFB_LATE_PREGAME_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_14_r63_correct_qb_final_winner_coordinator" as const;
const CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_11_r47_consensus_authority_split_specialization" as const;
const CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_11_r87_consensus_authority_split_specialization" as const;
const CFB_PROVIDER_IDENTITY_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_11_r44_consensus_authority_split_specialization" as const;
const CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_11_r61_consensus_authority_split_specialization" as const;
const CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_09_r45_provider_continuity_board_retention" as const;
const CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_09_r85_provider_continuity_board_retention" as const;
const CFB_PROVIDER_CONTINUITY_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_09_r43_joint_moneyline_spread_reconciliation" as const;
const CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r59_provider_continuity_board_retention" as const;
const CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_09_r44_provider_feed_continuity" as const;
const CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_09_r84_provider_feed_continuity" as const;
const CFB_INJURY_CONTRACT_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_09_r43_joint_moneyline_spread_reconciliation" as const;
const CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r58_provider_feed_continuity" as const;
const CFB_PROVIDER_FEED_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_09_r43_joint_moneyline_spread_reconciliation" as const;
const CFB_PROVIDER_FEED_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_09_r83_joint_moneyline_spread_reconciliation" as const;
const CFB_PROVIDER_FEED_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_09_r43_joint_moneyline_spread_reconciliation" as const;
const CFB_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_09_r57_joint_moneyline_spread_reconciliation" as const;
const CFB_COMPLETE_READER_PREVIOUS_MEMBER_SNAPSHOT_RELEASE =
  "cfb_forward_member_snapshot_2026_10_08_r39_independent_price_spread_lane" as const;
const CFB_COMPLETE_READER_PREVIOUS_MEMBER_FIXTURE_RELEASE =
  "cfb_v1_member_fixture_2026_10_08_r79_independent_price_spread_lane" as const;
const CFB_COMPLETE_READER_PREVIOUS_EVIDENCE_RELEASE =
  "cfb_forward_evidence_snapshot_2026_10_08_r39_independent_price_spread_lane" as const;
const CFB_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE =
  "cfb_v1_member_release_2026_10_08_r53_independent_price_spread_lane" as const;

export const CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES = 8_000_000;
export const CFB_FORWARD_MEMBER_SNAPSHOT_MAX_GZIP_BYTES = 1_000_000;
const CFB_FORWARD_MEMBER_SNAPSHOT_MAX_BASE64_CHARACTERS =
  4 * Math.ceil(CFB_FORWARD_MEMBER_SNAPSHOT_MAX_GZIP_BYTES / 3);

const SNAPSHOT_TTL_MS = 90 * 60 * 1000;
const SNAPSHOT_STALE_MS = 8 * 24 * 60 * 60 * 1000;
const TABLE_MISSING_RE = /relation .*lab_response_snapshots.* does not exist|schema cache/i;

export type CfbForwardMemberSnapshot = {
  snapshotRelease: typeof CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE;
  evidenceRelease: typeof CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE;
  memberRelease: typeof CFB_FORWARD_MEMBER_RELEASE;
  fixtureRelease: typeof CFB_MEMBER_FIXTURE_RELEASE;
  season: number;
  sourceCapturedAt: string;
  publishedAt: string;
  sourceChecksum: string;
  fixture: CfbMemberFixture;
};

type SnapshotRow = {
  payload: unknown;
};

const SUPPORTED_MEMBER_SNAPSHOT_RELEASES = [
  { snapshotRelease: "cfb_forward_member_snapshot_2026_12_21_r66_locked_member_continuity", fixtureRelease: "cfb_v1_member_fixture_2026_12_21_r107_locked_member_continuity", evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, memberRelease: CFB_FORWARD_MEMBER_RELEASE },
  { snapshotRelease: "cfb_forward_member_snapshot_2026_12_20_r65_sequential_total", fixtureRelease: "cfb_v1_member_fixture_2026_12_20_r106_sequential_total", evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE, memberRelease: CFB_FORWARD_MEMBER_RELEASE },
  {
    snapshotRelease: CFB_TOTAL_R4_FAMILY.snapshot,
    fixtureRelease: CFB_TOTAL_R4_FAMILY.fixture,
    evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
  },
  {
    snapshotRelease: "cfb_forward_member_snapshot_2026_11_05_r63_professional_pressure_reaction",
    fixtureRelease: "cfb_v1_member_fixture_2026_11_05_r104_professional_pressure_reaction",
    evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_PRESSURE_REACTION_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_PRESSURE_REACTION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_CAUSAL_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_CAUSAL_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_RESISTANCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_RESISTANCE_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_MARKET_EVIDENCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_MARKET_EVIDENCE_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PRICE_CONTEXT_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PRICE_CONTEXT_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_LOCK_WAVE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_LOCK_WAVE_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_NORMALIZED_PMF_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_NORMALIZED_PMF_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_OWLS_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_OWLS_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PMF_COHERENCE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PMF_COHERENCE_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PARLAY_TRANSITION_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PARLAY_TRANSITION_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_CURRENT_MARKET_CYCLE_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_CURRENT_MARKET_CYCLE_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_COORDINATOR_INTEGRATION_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_LATE_PREGAME_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_LATE_PREGAME_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_LATE_PREGAME_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_LATE_PREGAME_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_PROVIDER_IDENTITY_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_PROVIDER_IDENTITY_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_PROVIDER_CONTINUITY_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_PROVIDER_CONTINUITY_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_INJURY_CONTRACT_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_INJURY_CONTRACT_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_PROVIDER_FEED_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_PROVIDER_FEED_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_PROVIDER_FEED_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_PROVIDER_FEED_PREVIOUS_MEMBER_RELEASE,
  },
  {
    snapshotRelease: CFB_COMPLETE_READER_PREVIOUS_MEMBER_SNAPSHOT_RELEASE,
    fixtureRelease: CFB_COMPLETE_READER_PREVIOUS_MEMBER_FIXTURE_RELEASE,
    evidenceRelease: CFB_COMPLETE_READER_PREVIOUS_EVIDENCE_RELEASE,
    memberRelease: CFB_COMPLETE_READER_PREVIOUS_MEMBER_RELEASE,
  },
] as const;

export type CfbForwardMemberSnapshotEnvelope = {
  kind: "cfb_forward_member_snapshot_v1";
  envelopeRelease: typeof CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE;
  encoding: "gzip-base64";
  checksum: string;
  snapshotRelease: typeof CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE;
  season: number;
  publishedAt: string;
  uncompressedBytes: number;
  compressedBytes: number;
  payload: string;
};

export function cfbForwardMemberSnapshotKey(input: { season: number }): string {
  return [
    "cfb",
    "daily-edge",
    input.season,
    CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    CFB_MEMBER_FIXTURE_RELEASE,
    CFB_FORWARD_MEMBER_RELEASE,
  ].join("::");
}

export function buildCfbForwardMemberSnapshot(input: {
  fixture: CfbMemberFixture;
  season: number;
  publishedAt: string;
}): CfbForwardMemberSnapshot {
  if (input.fixture.fixtureRelease !== CFB_MEMBER_FIXTURE_RELEASE) {
    throw new Error("CFB compact member snapshot fixture release mismatch.");
  }
  if (input.fixture.snapshot.sport !== "cfb" || input.fixture.snapshot.games.length === 0) {
    throw new Error("CFB compact member snapshot must contain a CFB slate.");
  }
  if (!/^[a-f0-9]{64}$/.test(input.fixture.provenance.sourceChecksum)) {
    throw new Error("CFB compact member snapshot source checksum is invalid.");
  }
  const requestedPublishedAt = Date.parse(input.publishedAt);
  const sourceCapturedAt = Date.parse(input.fixture.capturedAt);
  if (!Number.isFinite(requestedPublishedAt) || !Number.isFinite(sourceCapturedAt)) {
    throw new Error("CFB compact member snapshot timestamps are invalid.");
  }
  return {
    snapshotRelease: CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE,
    season: input.season,
    sourceCapturedAt: input.fixture.capturedAt,
    publishedAt: new Date(Math.max(requestedPublishedAt, sourceCapturedAt)).toISOString(),
    sourceChecksum: input.fixture.provenance.sourceChecksum,
    fixture: input.fixture,
  };
}

export async function writeCfbForwardMemberSnapshot(input: {
  client: SupabaseClient;
  snapshot: CfbForwardMemberSnapshot;
}): Promise<{ ok: true; snapshotKey: string } | { ok: false; snapshotKey: string; error: string }> {
  const snapshotKey = cfbForwardMemberSnapshotKey(input.snapshot);
  const publishedAtMs = Date.parse(input.snapshot.publishedAt);
  let snapshot = input.snapshot;
  try {
    const previous = await readCfbForwardMemberSnapshot({ client: input.client, season: snapshot.season, now: snapshot.publishedAt, forLockedContinuity: true });
    const fixture = preserveCfbStoredLockedMembers({ fixture: snapshot.fixture, previous, season: snapshot.season, publishedAt: snapshot.publishedAt });
    snapshot = { ...snapshot, fixture, sourceChecksum: fixture.provenance.sourceChecksum };
  } catch (error) {
    return { ok: false, snapshotKey, error: error instanceof Error ? error.message : "CFB stored member continuity unavailable" };
  }
  const payload = encodeCfbForwardMemberSnapshotPayload(snapshot);
  const { error } = await input.client.from("lab_response_snapshots").upsert({
    snapshot_key: snapshotKey,
    kind: "daily_edge",
    sport: "cfb",
    slate_date: input.snapshot.fixture.snapshot.date,
    payload,
    payload_version: CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    source: "cfb_forward_evidence_writer",
    generated_at: input.snapshot.publishedAt,
    expires_at: new Date(publishedAtMs + SNAPSHOT_TTL_MS).toISOString(),
    stale_until: new Date(publishedAtMs + SNAPSHOT_STALE_MS).toISOString(),
    updated_at: input.snapshot.publishedAt,
  }, { onConflict: "snapshot_key" });
  if (error) return { ok: false, snapshotKey, error: error.message };
  return { ok: true, snapshotKey };
}

export async function readCfbForwardMemberSnapshot(input: {
  client: SupabaseClient;
  season: number;
  now?: string;
  /** Writer-only: retain valid original locks even after an extended outage. */
  forLockedContinuity?: boolean;
}): Promise<CfbForwardMemberSnapshot | null> {
  const now = input.now ? new Date(input.now).toISOString() : new Date().toISOString();
  const { data, error } = await input.client
    .from("lab_response_snapshots")
    .select("payload")
    .eq("snapshot_key", cfbForwardMemberSnapshotKey(input))
    .maybeSingle();
  if (error) {
    if (TABLE_MISSING_RE.test(error.message)) return null;
    throw new Error(`CFB compact member snapshot read failed: ${error.message}`);
  }
  if (data) {
    const snapshot = decodeCfbForwardMemberSnapshotPayload((data as SnapshotRow).payload);
    const current = validateCfbForwardMemberSnapshot(snapshot, {
      ...input,
      now: input.forLockedContinuity ? snapshot?.publishedAt ?? now : now,
      snapshotRelease: CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
      fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE,
      evidenceRelease: CFB_FORWARD_EVIDENCE_SCHEMA_RELEASE,
      memberRelease: CFB_FORWARD_MEMBER_RELEASE,
    });
    if (current) return current;
    if (input.forLockedContinuity) throw new Error("CFB current stored member continuity payload is invalid");
  }

  // A release deploys before its first scheduled writer run. Keep the board
  // available during that handoff by accepting only the explicitly supported
  // immediately previous release from the same sole writer. This is a reader
  // continuity fallback; it never rebuilds predictions or changes a grade.
  const { data: candidates, error: fallbackError } = await input.client
    .from("lab_response_snapshots")
    .select("payload")
    .eq("kind", "daily_edge")
    .eq("sport", "cfb")
    .eq("source", "cfb_forward_evidence_writer")
    .like("snapshot_key", `cfb::daily-edge::${input.season}::%`)
    .order("generated_at", { ascending: false })
    .limit(SUPPORTED_MEMBER_SNAPSHOT_RELEASES.length);
  if (fallbackError) {
    if (TABLE_MISSING_RE.test(fallbackError.message)) return null;
    throw new Error(`CFB compact member snapshot fallback read failed: ${fallbackError.message}`);
  }
  for (const row of (candidates ?? []) as SnapshotRow[]) {
    for (const release of SUPPORTED_MEMBER_SNAPSHOT_RELEASES) {
      const snapshot = decodeCfbForwardMemberSnapshotPayloadForRelease(row.payload, release.snapshotRelease);
      const compatible = validateCfbForwardMemberSnapshot(snapshot, {
        ...input,
        now: input.forLockedContinuity ? snapshot?.publishedAt ?? now : now,
        snapshotRelease: release.snapshotRelease,
        fixtureRelease: release.fixtureRelease,
        evidenceRelease: release.evidenceRelease,
        memberRelease: release.memberRelease,
      });
      if (compatible) return compatible;
      if (input.forLockedContinuity && row.payload && typeof row.payload === "object" &&
          (row.payload as Record<string, unknown>).snapshotRelease === release.snapshotRelease) {
        throw new Error("CFB previous stored member continuity payload is invalid");
      }
    }
  }
  if (input.forLockedContinuity && (data || (candidates?.length ?? 0) > 0)) {
    throw new Error("CFB stored locked member continuity payload is invalid or unsupported");
  }
  return null;
}

export function encodeCfbForwardMemberSnapshotPayload(
  snapshot: CfbForwardMemberSnapshot,
): CfbForwardMemberSnapshotEnvelope {
  const json = JSON.stringify(snapshot);
  const uncompressedBytes = Buffer.byteLength(json);
  if (uncompressedBytes > CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES) {
    throw new Error(
      `CFB compact member snapshot exceeds the ${CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES}-byte JSON limit.`,
    );
  }
  const compressed = gzipSync(Buffer.from(json), { level: 9 });
  if (compressed.byteLength > CFB_FORWARD_MEMBER_SNAPSHOT_MAX_GZIP_BYTES) {
    throw new Error(
      `CFB compact member snapshot exceeds the ${CFB_FORWARD_MEMBER_SNAPSHOT_MAX_GZIP_BYTES}-byte gzip limit.`,
    );
  }
  return {
    kind: "cfb_forward_member_snapshot_v1",
    envelopeRelease: CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    encoding: "gzip-base64",
    checksum: createHash("sha256").update(json).digest("hex"),
    snapshotRelease: snapshot.snapshotRelease,
    season: snapshot.season,
    publishedAt: snapshot.publishedAt,
    uncompressedBytes,
    compressedBytes: compressed.byteLength,
    payload: compressed.toString("base64"),
  };
}

export function decodeCfbForwardMemberSnapshotPayload(
  value: unknown,
): CfbForwardMemberSnapshot | null {
  return decodeCfbForwardMemberSnapshotPayloadForRelease(value, CFB_FORWARD_MEMBER_SNAPSHOT_RELEASE);
}

function decodeCfbForwardMemberSnapshotPayloadForRelease(
  value: unknown,
  snapshotRelease: string,
): CfbForwardMemberSnapshot | null {
  if (!isCfbForwardMemberSnapshotEnvelope(value, snapshotRelease)) return null;
  if (
    value.uncompressedBytes > CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES ||
    value.compressedBytes > CFB_FORWARD_MEMBER_SNAPSHOT_MAX_GZIP_BYTES ||
    value.payload.length > CFB_FORWARD_MEMBER_SNAPSHOT_MAX_BASE64_CHARACTERS ||
    value.payload.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value.payload)
  ) return null;
  try {
    const compressed = Buffer.from(value.payload, "base64");
    if (compressed.byteLength !== value.compressedBytes) return null;
    const decoded = gunzipSync(compressed, {
      maxOutputLength: CFB_FORWARD_MEMBER_SNAPSHOT_MAX_JSON_BYTES,
    });
    if (decoded.byteLength !== value.uncompressedBytes) return null;
    const json = decoded.toString("utf8");
    if (createHash("sha256").update(json).digest("hex") !== value.checksum) return null;
    const snapshot = JSON.parse(json) as Partial<CfbForwardMemberSnapshot>;
    if (
      !snapshot ||
      typeof snapshot !== "object" ||
      snapshot.snapshotRelease !== value.snapshotRelease ||
      snapshot.season !== value.season ||
      snapshot.publishedAt !== value.publishedAt
    ) return null;
    return snapshot as CfbForwardMemberSnapshot;
  } catch {
    return null;
  }
}

function isCfbForwardMemberSnapshotEnvelope(
  value: unknown,
  snapshotRelease: string,
): value is CfbForwardMemberSnapshotEnvelope {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const envelope = value as Partial<CfbForwardMemberSnapshotEnvelope>;
  return envelope.kind === "cfb_forward_member_snapshot_v1" &&
    envelope.envelopeRelease === snapshotRelease &&
    envelope.encoding === "gzip-base64" &&
    envelope.snapshotRelease === snapshotRelease &&
    typeof envelope.checksum === "string" &&
    /^[a-f0-9]{64}$/.test(envelope.checksum) &&
    typeof envelope.season === "number" &&
    Number.isInteger(envelope.season) &&
    typeof envelope.publishedAt === "string" &&
    typeof envelope.uncompressedBytes === "number" &&
    Number.isInteger(envelope.uncompressedBytes) &&
    envelope.uncompressedBytes >= 0 &&
    typeof envelope.compressedBytes === "number" &&
    Number.isInteger(envelope.compressedBytes) &&
    envelope.compressedBytes >= 0 &&
    typeof envelope.payload === "string";
}

function validateCfbForwardMemberSnapshot(
  value: unknown,
  expected: { season: number; now: string; snapshotRelease: string; fixtureRelease: string; evidenceRelease: string; memberRelease: string },
): CfbForwardMemberSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const snapshot = value as Partial<CfbForwardMemberSnapshot>;
  if (
    snapshot.snapshotRelease !== expected.snapshotRelease ||
    snapshot.evidenceRelease !== expected.evidenceRelease ||
    snapshot.memberRelease !== expected.memberRelease ||
    snapshot.fixtureRelease !== expected.fixtureRelease ||
    snapshot.season !== expected.season ||
    snapshot.fixture?.fixtureRelease !== expected.fixtureRelease ||
    snapshot.fixture?.snapshot?.sport !== "cfb" ||
    snapshot.fixture?.snapshot?.games?.length === 0 ||
    snapshot.fixture?.capturedAt !== snapshot.sourceCapturedAt ||
    snapshot.fixture?.provenance?.sourceChecksum !== snapshot.sourceChecksum ||
    !Number.isFinite(Date.parse(snapshot.sourceCapturedAt ?? "")) ||
    !Number.isFinite(Date.parse(snapshot.publishedAt ?? "")) ||
    Date.parse(expected.now) - Date.parse(snapshot.publishedAt ?? "") > SNAPSHOT_STALE_MS ||
    !/^[a-f0-9]{64}$/.test(snapshot.sourceChecksum ?? "")
  ) return null;
  return snapshot as CfbForwardMemberSnapshot;
}
