import assert from "node:assert/strict";
import {proveNflCooperativeForecastRows} from './lib/nfl-cooperative-forecast-proof';
import {proveNflPreReviewRosterSources} from './lib/nfl-pre-review-roster-proof';
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
  determineNflForwardCollectionNeed,
  planNflForwardEvidenceCaptures,
  type NflForwardEvidencePayload,
  type NflForwardLegacyEvidencePayload,
  type NflForwardStoredEvidence,
} from "../lib/services/football/nflForwardEvidence";
import { buildTeamDepthSnapshot } from "../lib/services/football/balldontlieNflRoster";
import {
  __BALLDONTLIE_NFL_PREVIEW_SLATE_TEST__,
  isComparableNflSportsbook,
  type NflPreviewBookOdds,
  type NflPreviewGame,
} from "../lib/services/football/balldontlieNflPreviewSlate";
import { __NFL_VENUE_WEATHER_TEST__ } from "../lib/services/football/nflVenueWeather";
import { NFL_T60_MAX_CAPTURE_LAG_MINUTES } from "../lib/services/football/nflRegularDecisionEvidence";
import {
  NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
  NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
} from "../lib/services/football/nflV1ActionableGradeCandidate";
import {
  buildNflForwardContextMarket,
  NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
} from "../lib/services/football/nflForwardEvidenceCapture";
import { captureBooksWithSharpBooks } from "../lib/services/football/sharpApiFootballSharpOdds";
import {
  NFL_WEEK_ONE_EVIDENCE_BOARD_RELEASE,
  buildNflWeekOneEvidenceBoard,
} from "../lib/services/football/nflWeekOneEvidenceBoard";
import {
  hasImmutableNflLockedRecord,
  latestVerifiedInjuriesForGame,
  nflEvidenceCapturedAt,
  usableNflNamedPriceBooks,
  preserveVerifiedNflLockedGames,
  resolveNflOwlsCoverageHealth,
  runNflForwardEvidenceWriter,
} from "../lib/services/football/nflForwardEvidenceWriter";

const attestedReaction = (markets: Array<"moneyline" | "spread" | "total">) => Object.fromEntries(markets.map((market) => [market, {
  flows: [{
    authority: "source_contract_reaction_context_only",
    book: "circa",
    pairedQuoteObservedAt: "2026-11-05T12:45:00.000Z",
    reactionBaselineObservedAt: "2026-11-05T12:45:00.000Z",
  }],
}]));
assert.deepEqual(resolveNflOwlsCoverageHealth({
  initialHolds: ["owls_splits_model_partial_contract_coverage"],
  modelSplitCoverage: false,
  owlsCoverage: true,
  finalQualifiedMarkets: ["moneyline"],
  reactionContext: attestedReaction(["spread", "total"]),
}), [], "verified own-contract reaction paths must clear the false partial health flag");
assert.deepEqual(resolveNflOwlsCoverageHealth({
  initialHolds: ["owls_splits_model_partial_contract_coverage"],
  modelSplitCoverage: false,
  owlsCoverage: true,
  finalQualifiedMarkets: ["moneyline", "spread", "total"],
  reactionContext: null,
}), [], "the final evaluated contract, not the initial provisional contract, owns direct coverage health");
assert.deepEqual(resolveNflOwlsCoverageHealth({
  initialHolds: ["owls_splits_model_partial_contract_coverage"],
  modelSplitCoverage: false,
  owlsCoverage: true,
  finalQualifiedMarkets: ["moneyline"],
  reactionContext: { spread: { flows: [{ authority: "public_source_contract_reaction_context_only" }] } },
}), ["owls_splits_model_partial_contract_coverage"],
"retail context and an unattested named flow cannot stand in for professional source reaction evidence");
assert.deepEqual(resolveNflOwlsCoverageHealth({
  initialHolds: ["owls_splits_model_unqualified", "injury_report_unavailable"],
  modelSplitCoverage: false,
  owlsCoverage: false,
  finalQualifiedMarkets: [],
  reactionContext: attestedReaction(["moneyline", "spread", "total"]),
}), ["injury_report_unavailable", "named_book_splits_unavailable"],
"an old reaction receipt cannot manufacture current Owls feed availability or erase unrelated health findings");

void (async () => {
  await proveNflCooperativeForecastRows();
  await proveNflPreReviewRosterSources();
  await assert.rejects(
    runNflForwardEvidenceWriter({ apply: true, auditForceUnlockedCapture: true } as unknown as
      Parameters<typeof runNflForwardEvidenceWriter>[0]),
    /joint-impact audit options are forbidden on the authoritative writer/,
    "read-only rehearsal must never alter authoritative collection cadence",
  );
  await assert.rejects(
    runNflForwardEvidenceWriter({ apply: true, auditJointImpact: () => {} } as unknown as
      Parameters<typeof runNflForwardEvidenceWriter>[0]),
    /joint-impact audit options are forbidden on the authoritative writer/,
    "a no-write market-impact hook must never run inside the production writer",
  );
  await assert.rejects(
    runNflForwardEvidenceWriter({ apply: true, auditSemanticImpact: () => {} } as unknown as
      Parameters<typeof runNflForwardEvidenceWriter>[0]),
    /joint-impact audit options are forbidden on the authoritative writer/,
    "the same-input semantic-impact hook must never run inside the production writer",
  );
  await assert.rejects(
    runNflForwardEvidenceWriter({ apply: true, playbookAuditOnlySkip: true } as
      Parameters<typeof runNflForwardEvidenceWriter>[0]),
    /joint-impact audit options are forbidden on the authoritative writer/,
    "a locally missing Playbook key must never suppress production ingestion",
  );
})().catch((error: unknown) => {
  throw error;
});

const game: NflPreviewGame = {
  providerGameId: "1001",
  providerWeek: 1,
  season: 2026,
  scheduledStart: "2026-09-10T00:20:00.000Z",
  status: "scheduled",
  away: { id: 1, abbreviation: "NE", name: "New England Patriots" },
  home: { id: 2, abbreviation: "SEA", name: "Seattle Seahawks" },
};
const finalGame = __BALLDONTLIE_NFL_PREVIEW_SLATE_TEST__.normalizeGame({
  id: 1001,
  season: 2026,
  week: 1,
  date: game.scheduledStart,
  status_state: "final",
  home_team_score: 27,
  visitor_team_score: 20,
  home_team: { id: 2, abbreviation: "SEA", full_name: "Seattle Seahawks" },
  visitor_team: { id: 1, abbreviation: "NE", full_name: "New England Patriots" },
});
assert.equal(finalGame?.status, "final");
assert.equal(finalGame?.homeScore, 27);
assert.equal(finalGame?.awayScore, 20);

function stored(stage: "opening" | "unlocked" | "t60", capturedAt: string): NflForwardStoredEvidence {
  return {
    id: `${stage}-${capturedAt}`,
    providerGameId: game.providerGameId,
    stage,
    capturedAt,
    gameStartAt: game.scheduledStart,
    payloadSha256: "a".repeat(64),
    payload: {
      slateGameCount: 1,
      collectorRelease: NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
      market: { comparableCurrentBooks: [{}, {}] },
    } as NflForwardEvidencePayload,
  };
}

const early = "2026-09-01T12:00:00.000Z";
assert.deepEqual(
  planNflForwardEvidenceCaptures({ games: [game], existing: [], capturedAt: early, unlockedCadenceMinutes: 360 })
    .map((plan) => plan.stage),
  ["opening"],
);
assert.equal(determineNflForwardCollectionNeed({ existing: [], now: early }).reason, "opening_seed");

const opening = stored("opening", early);
assert.equal(
  determineNflForwardCollectionNeed({ existing: [opening], now: "2026-09-01T12:14:59.000Z" }).reason,
  "opening_follow_up_wait",
);
assert.deepEqual(
  determineNflForwardCollectionNeed({ existing: [opening], now: "2026-09-01T12:15:00.000Z" }),
  { collect: true, reason: "opening_follow_up_due", cadenceMinutes: 15 },
);
const openingFollowUp = stored("unlocked", "2026-09-01T12:15:00.000Z");
assert.equal(
  determineNflForwardCollectionNeed({ existing: [opening, openingFollowUp], now: "2026-09-01T18:15:00.000Z" }).reason,
  "unlocked_refresh_due",
);
assert.deepEqual(
  planNflForwardEvidenceCaptures({
    games: [game], existing: [opening, openingFollowUp], capturedAt: "2026-09-01T18:15:00.000Z", unlockedCadenceMinutes: 360,
  }).map((plan) => plan.stage),
  ["unlocked"],
);

const beforeCadence = "2026-09-01T13:00:00.000Z";
assert.equal(
  determineNflForwardCollectionNeed({ existing: [opening, openingFollowUp], now: beforeCadence }).reason,
  "cadence_not_due",
);
const stalePublicReleaseOpening: NflForwardStoredEvidence = {
  ...opening,
  payload: {
    ...opening.payload,
    decisions: {
      evaluatedBets: [{ decisionRelease: "nfl_v1_daily_edge_decision_2026_08_24_r3_grading_tiers" }],
      outcomeConfidence: [],
      modelPromotionStatus: "nfl_v1_member_release_2026_08_24_r3_grading_tiers",
      publicationEnabled: true,
      trackingEnabled: false,
    },
  } as unknown as NflForwardEvidencePayload,
};
assert.deepEqual(
  determineNflForwardCollectionNeed({
    existing: [stalePublicReleaseOpening],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }),
  { collect: true, reason: "public_release_refresh_due", cadenceMinutes: 0 },
);
assert.deepEqual(
  planNflForwardEvidenceCaptures({
    games: [game], existing: [stalePublicReleaseOpening], capturedAt: beforeCadence, unlockedCadenceMinutes: 0,
  }).map((plan) => plan.stage),
  ["unlocked"],
);

const currentReleaseOpening: NflForwardStoredEvidence = {
  ...opening,
  payload: {
    ...opening.payload,
    decisions: {
      evaluatedBets: [],
      outcomeConfidence: [],
      modelPromotionStatus: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      publicationEnabled: true,
      trackingEnabled: false,
    },
  } as NflForwardEvidencePayload,
};
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [currentReleaseOpening],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }).reason,
  "public_release_refresh_due",
);

const completeCurrentReleaseOpening: NflForwardStoredEvidence = {
  ...currentReleaseOpening,
  payload: {
    ...currentReleaseOpening.payload,
    decisions: {
      ...currentReleaseOpening.payload.decisions,
      evaluatedBets: [1, 2, 3].map(() => ({
        decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      })) as NflForwardEvidencePayload["decisions"]["evaluatedBets"],
    },
  } as NflForwardEvidencePayload,
};
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }).reason,
  "opening_follow_up_due",
);
const completeCurrentReleaseFollowUp: NflForwardStoredEvidence = {
  ...openingFollowUp,
  payload: completeCurrentReleaseOpening.payload,
};
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening, completeCurrentReleaseFollowUp],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }).reason,
  "cadence_not_due",
);
const staleContextCaptureFollowUp: NflForwardStoredEvidence = {
  ...completeCurrentReleaseFollowUp,
  payload: {
    ...completeCurrentReleaseFollowUp.payload,
    contextualEvidenceCapture: {
      release: "nfl_daily_edge_forward_context_capture_2026_09_26_r3_public_split_provenance",
    },
  } as unknown as NflForwardEvidencePayload,
};
assert.deepEqual(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening, staleContextCaptureFollowUp],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
      contextCaptureRelease: NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
    },
  }),
  { collect: true, reason: "context_capture_release_refresh_due", cadenceMinutes: 0 },
);
const currentContextCaptureFollowUp: NflForwardStoredEvidence = {
  ...completeCurrentReleaseFollowUp,
  payload: {
    ...completeCurrentReleaseFollowUp.payload,
    contextualEvidenceCapture: {
      release: NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
    },
  } as unknown as NflForwardEvidencePayload,
};
const preMarketBrainLineageFollowUp: NflForwardStoredEvidence = {
  ...currentContextCaptureFollowUp,
  payload: {
    ...currentContextCaptureFollowUp.payload,
    collectorRelease: "nfl_forward_evidence_collector_2026_10_27_r29_owls_capture_only",
  } as unknown as NflForwardEvidencePayload,
};
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening, preMarketBrainLineageFollowUp],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
      contextCaptureRelease: NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
      collectorRelease: NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
    },
  }).reason,
  "collector_release_refresh_due",
  "the prior r29 collector must refresh for the prospective failed-lock and source-qualified r30 contract",
);
const staleCollectorReleaseFollowUp: NflForwardStoredEvidence = {
  ...currentContextCaptureFollowUp,
  payload: {
    ...currentContextCaptureFollowUp.payload,
    collectorRelease: "nfl_forward_evidence_collector_2026_10_06_r17_hourly_market_freshness",
  } as unknown as NflForwardEvidencePayload,
};
assert.deepEqual(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening, staleCollectorReleaseFollowUp],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
      contextCaptureRelease: NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
      collectorRelease: NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
    },
  }),
  { collect: true, reason: "collector_release_refresh_due", cadenceMinutes: 0 },
);
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [completeCurrentReleaseOpening, currentContextCaptureFollowUp],
    now: beforeCadence,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
      contextCaptureRelease: NFL_FORWARD_CONTEXT_CAPTURE_RELEASE,
      collectorRelease: NFL_FORWARD_EVIDENCE_COLLECTOR_RELEASE,
    },
  }).reason,
  "cadence_not_due",
);

const t60Time = "2026-09-09T23:30:00.000Z";
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [stalePublicReleaseOpening],
    now: t60Time,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }).reason,
  "t60_due",
);
assert.deepEqual(
  planNflForwardEvidenceCaptures({ games: [game], existing: [], capturedAt: t60Time, unlockedCadenceMinutes: 60 })
    .map((plan) => [plan.stage, plan.captureTiming]),
  [["opening", "late_first_observation"], ["t60", "on_time"]],
);
assert.deepEqual(
  planNflForwardEvidenceCaptures({ games: [game], existing: [opening], capturedAt: t60Time, unlockedCadenceMinutes: 60 })
    .map((plan) => plan.stage),
  ["t60"],
);
assert.deepEqual(
  planNflForwardEvidenceCaptures({ games: [game], existing: [opening], capturedAt: game.scheduledStart, unlockedCadenceMinutes: 60 }),
  [],
);
assert.equal(
  determineNflForwardCollectionNeed({
    existing: [stalePublicReleaseOpening],
    now: game.scheduledStart,
    requiredPublicRelease: {
      memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
      evaluatedBetCount: 3,
    },
  }).reason,
  "no_unlocked_games_due",
);

const depth = buildTeamDepthSnapshot({
  team: "SEA",
  capturedAt: early,
  sourceSnapshotId: null,
  rows: [
    { player: { id: 10, first_name: "Starter", last_name: "Quarterback", position_abbreviation: "QB" }, depth: "QB1" },
    { player: { id: 11, first_name: "Backup", last_name: "Quarterback", position_abbreviation: "QB" }, depth: "QB2" },
  ],
});
assert.equal(depth.starterStatus, "projected");
assert.equal(depth.expectedStartingQuarterback?.name, "Starter Quarterback");
assert.equal(depth.quarterbackDepth.length, 2);

for (const abbreviation of [
  "ARI", "ATL", "BAL", "BUF", "CAR", "CHI", "CIN", "CLE", "DAL", "DEN", "DET", "GB", "HOU", "IND", "JAX", "KC",
  "LAC", "LAR", "LV", "MIA", "MIN", "NE", "NO", "NYG", "NYJ", "PHI", "PIT", "SEA", "SF", "TB", "TEN", "WAS",
]) assert.ok(__NFL_VENUE_WEATHER_TEST__.NFL_VENUES[abbreviation], `missing NFL venue ${abbreviation}`);

const route = readFileSync(path.resolve("app/api/cron/nfl-forward-evidence/route.ts"), "utf8");
assert.match(route, /leaseGroup: "prediction_pipeline"/);
assert.match(route, /requireLease: true/);
assert.match(route, /publication_attempted/);
assert.match(route, /tracking_attempted: result\.trackingAttempted/);
assert.match(route, /resolveNflForwardWeek/);
assert.match(route, /exactProviderCandidate: true/,
  "production must explicitly activate the foundational independent score");
const writer = readFileSync(path.resolve("lib/services/football/nflForwardEvidenceWriter.ts"), "utf8");
const evidenceRuntime = readFileSync(path.resolve("lib/services/football/nflForwardEvidence.ts"), "utf8");
const coherenceIndex = writer.indexOf("assertFootballCrossMarketCoherence({");
const appendIndex = writer.lastIndexOf("appendNflForwardEvidence({");
assert.ok(coherenceIndex >= 0 && appendIndex > coherenceIndex, "the sole NFL writer must pass coherence before its append boundary");
assert.equal((writer.match(/assertFootballCrossMarketCoherence\(\{/g) ?? []).length, 1, "the NFL writer must use one shared per-payload coherence gate");
assert.doesNotMatch(writer, /writeCurrentNflPublishedMemberSnapshot|buildNflTrackingProposals\(/);
assert.equal((writer.match(/buildNflV1ActionableGradeBundle\(\{/g) ?? []).length, 1,
  "direct grading may seed only the market-free target-selection baseline");
assert.match(writer, /semanticBaseProduction = independentInnovationEnabled \? buildNflV1ActionableGradeBundle/);
assert.match(writer, /const \{ outcome, production, marketImpliedMargin, marketImpliedTotal \} = semantic;/,
  "publication must use the stabilized target-excluded semantic result, never its statistical baseline");
assert.match(writer, /stabilizeNflFullGameEvidenceTargets/);
assert.match(writer, /resolveNflTargetExcludedProduction/);
assert.match(writer, /buildNflNoWeightMarketEvidenceOutcomeForecast/);
assert.equal((writer.match(/buildNflThreeStateMarketAuthority\(\{/g) ?? []).length, 1,
  "three-state authority must run only inside the existing target-excluded writer path");
assert.match(writer, /threeStateMarketAuthorityFactory: exactProviderScore/);
assert.match(writer, /fallbackOutcome: baseOutcome/,
  "missing target-free market evidence must preserve the independent score");
assert.equal((writer.match(/buildNflProfessionalMarketAuthority\(\{/g) ?? []).length, 1,
  "professional authority must be built only inside the evaluated-family exclusion loop");
assert.equal((writer.match(/buildNflNamedMarketSequenceAuthority\(\{/g) ?? []).length, 1,
  "named authority must be built only inside the evaluated-family exclusion loop");
assert.match(writer, /forecastTargetExclusion: outcome\.targetExclusion \?\? resolved\.targetExclusion/);
assert.match(writer, /buildNflMarketState\(\{[\s\S]*?excludedFamilies: excludedFamiliesByMarket\[market\]/,
  "the evaluated sportsbook must be excluded before named-book direction and resistance are formed");
assert.match(writer, /outcomeForecast: outcome/);
assert.match(writer, /evaluatedBets: production\.evaluatedBets/);
assert.match(writer, /writeOfficialTrackingFromPayloads/);
assert.match(writer, /buildNflOfficialTrackingRecords/);
assert.match(writer, /buildNflImmutableT60RecoveryRecords/);
assert.match(writer, /\.from\("prediction_records"\)/);
assert.match(writer, /isPublicallyTracked/);
assert.match(writer, /currentBooks/);
assert.match(writer, /comparableCurrentBooks/);
assert.match(writer, /multibook_consensus_unavailable/);
assert.doesNotMatch(writer, /readLegacyNflForwardEvidence|readPriorNflForwardEvidence|readPreviousNflForwardEvidence/, "the live writer must not scan superseded large JSON releases");
assert.match(writer, /NFL_FORWARD_WRITER_RELEASE = NFL_STARTER_RECONCILIATION_RELEASES\.writer/);
assert.match(writer, /fetchBalldontlieNflSlateAvailability\(availabilityMatchups, \{[\s\S]*?reportPolicy: NFL_VERIFIED_AVAILABILITY_FALLBACK_RELEASE/);
assert.match(writer, /buildNflMarketBrainShadow/);
assert.match(writer, /readNflOwlsMarketBrainSplitEvidence/,
  "the NFL shadow must consume the canonical Owls evidence lane");
assert.match(writer, /identifiedSplitEvidence: marketBrainOwlsSplitByGame/,
  "Owls named-book evidence must be bound to the exact shadow case");
assert.doesNotMatch(writer, /new OwlsInsightClient/,
  "the NFL writer must not duplicate the provider task's Owls API request");
assert.match(writer, /!existingLockedRecord[\s\S]*buildNflMarketBrainShadow/,
  "Market Brain capture must never reinterpret a pre-existing locked record");
assert.ok(writer.lastIndexOf("buildNflMarketBrainShadow({") > writer.indexOf("const payload: NflForwardEvidencePayload"),
  "Market Brain capture must be downstream of the completed production payload");
assert.match(writer, /catch \(error\) \{[\s\S]*nflMarketBrainCaptureFailure/,
  "a Market Brain capture failure must become inert audit evidence instead of holding production");
assert.match(writer, /const authoritativePayloads = payloads\.map\(withoutMarketBrainShadow\)/,
  "the research tape must be removed before the authoritative evidence append");
assert.ok(writer.indexOf("appendNflMarketBrainShadows({") > writer.lastIndexOf("appendNflForwardEvidence({"),
  "research persistence must run only after the authoritative append succeeds");
for (const readerPath of [
  "lib/services/football/nflWeekOneHeldMemberFixture.ts",
  "lib/services/football/nflForwardMemberSnapshotStore.ts",
  "lib/services/football/nflOfficialTrackingRecord.ts",
]) {
  assert.doesNotMatch(readFileSync(path.resolve(readerPath), "utf8"), /marketBrainShadow/,
    `${readerPath} must not consume the shadow tape`);
}
assert.match(writer, /exactProviderScoreShadow: exactProviderScore/);
assert.doesNotMatch(writer, /availabilityArbitrationShadow|buildNflAvailabilityArbitrationShadow/,
  "future rows must not persist an unused shadow that calls movement direction a market winner");
assert.match(writer, /mergeNflAvailabilityWithPrior/);
assert.match(
  writer,
  /const opening = operationalOpening\(\{[\s\S]*providerOpening: slate\.openingOddsByGame[\s\S]*allowProviderUpgrade: plan\.stage === "unlocked"[\s\S]*\}\);/,
  "verified provider openers may enter market reading only for an unlocked pregame release",
);
assert.match(writer, /selectNflOutcomeBaseAuthority/);
const outcomeBaseAuthority = readFileSync(
  path.resolve("lib/services/football/nflOutcomeBaseAuthority.ts"),
  "utf8",
);
assert.match(outcomeBaseAuthority, /buildNflPaidTeamScoreBaseForecast/);
assert.match(outcomeBaseAuthority, /accepts no line, price, probability edge, EV, split or sportsbook input/);
assert.doesNotMatch(
  outcomeBaseAuthority,
  /args\.(?:line|price|edge|ev|split|sportsbook)/i,
  "price attractiveness and value inputs must remain structurally unavailable to outcome-base selection",
);
assert.doesNotMatch(
  writer,
  /source:\s*["']target_excluded_paired_price_score["']/,
  "an absolute current-price coordinate must not be submitted as an outcome forecast candidate",
);
assert.match(writer, /paidTeamScore: paidProjectionShadow/);
assert.match(writer, /previous\.provenance === "first_observed"/);
assert.doesNotMatch(writer, /allowProviderUpgrade: plan\.stage === "t60"/,
  "the opening upgrade must never reinterpret an immutable T-60 tuple");
assert.match(
  writer,
  /const memberSnapshot = await refreshCompactMemberSnapshot\([\s\S]*?const tracking = await writeOfficialTrackingFromPayloads\(/,
  "member publication must not be downstream of tracking serialization",
);
assert.equal((writer.match(/readNflPlayerPropsCurrentSeasonState\(/g) ?? []).length, 1, "the NFL writer must read current-season state once per cycle");
assert.match(writer, /currentSeasonState\.completeThroughWeek < args\.week - 1/);
assert.match(writer, /buildNflWeeklyPossessionMargin/);
assert.match(writer, /weeklyRawSignal/);
const targetExcluded = readFileSync(path.resolve("lib/services/football/nflTargetExcludedMarketOutcome.ts"), "utf8");
assert.match(targetExcluded, /movementCurrent: targetFreeMovementCurrent\(args\.current, excluded\)/);
assert.match(targetExcluded, /const marginExcluded = excluded\.margin\.includes\(family\)/);
assert.match(targetExcluded, /const totalExcluded = excluded\.total\.includes\(family\)/);
assert.match(targetExcluded, /spread: marginExcluded \? null : current\.spread/);
assert.match(targetExcluded, /total: totalExcluded \? null : current\.total/);
assert.match(writer, /nflAvailabilityRequestBudgetMaximum/);
assert.match(writer, /publicScoreDirectionTolerancePoints: NFL_PUBLIC_SCORE_DIRECTION_TOLERANCE_POINTS/);
assert.match(writer, /decisionSideProbabilityConvention: "exclude_push"/);
const nflSlateSource = readFileSync(path.resolve("lib/services/football/balldontlieNflPreviewSlate.ts"), "utf8");
assert.doesNotMatch(nflSlateSource, /BALLDONTLIE regular odds missing/, "completed-game odds removal must not reject the verified weekly schedule before per-game isolation");
assert.doesNotMatch(
  writer,
  /const \[existing, previousExisting, priorExisting, legacyExisting\] = await Promise\.all/,
  "large cross-release evidence reads must remain serialized to avoid self-induced statement timeouts",
);
assert.match(writer, /const existing = await readNflForwardEvidence[\s\S]*const historicalExisting = existing/);
assert.match(evidenceRuntime, /public_release_refresh_due/);
assert.match(evidenceRuntime, /context_capture_release_refresh_due/);
assert.equal(NFL_T60_MAX_CAPTURE_LAG_MINUTES, 20);
assert.match(writer, /NFL_T60_MAX_CAPTURE_LAG_MINUTES/);
assert.doesNotMatch(writer, /t60LagMinutes[^\n]*> 20/);
const migration = readFileSync(path.resolve("lib/db/schema-migration-v38-nfl-forward-evidence.sql"), "utf8");
const executableMigration = migration.replace(/--.*$/gm, "");
assert.match(migration, /GRANT SELECT, INSERT ON TABLE public\.nfl_forward_evidence_snapshots TO service_role/);
assert.match(
  migration,
  /REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER\s+ON TABLE public\.nfl_forward_evidence_snapshots FROM service_role/,
);
assert.doesNotMatch(executableMigration, /GRANT[^;]*(UPDATE|DELETE)[^;]*nfl_forward_evidence_snapshots/i);
const vercel = JSON.parse(readFileSync(path.resolve("vercel.json"), "utf8")) as { crons: Array<{ path: string }> };
assert.equal(vercel.crons.filter((cron) => cron.path === "/api/cron/nfl-forward-evidence").length, 1);

const completePayload = (capturedAt: string, homePrice: number): NflForwardLegacyEvidencePayload => ({
  schemaRelease: "nfl_forward_evidence_snapshot_2026_08_22_r2_multibook",
  collectorRelease: "nfl_forward_evidence_collector_2026_08_22_r2_multibook",
  runId: `run-${capturedAt}`,
  season: 2026,
  week: 1,
  slateGameCount: 1,
  stage: capturedAt === early ? "opening" : "unlocked",
  captureTiming: "on_time",
  capturedAt,
  cutoffAt: null,
  t60LagMinutes: null,
  game,
  market: {
    current: {
      providerGameId: game.providerGameId,
      sportsbook: "fanduel",
      observedAt: capturedAt,
      moneyline: { awayPrice: 120, homePrice },
      spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -110, homePrice: -110 },
      total: { line: 44.5, overPrice: -110, underPrice: -110 },
    },
    currentBooks: [
      {
        providerGameId: game.providerGameId,
        sportsbook: "fanduel",
        observedAt: capturedAt,
        moneyline: { awayPrice: 120, homePrice },
        spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -110, homePrice: -110 },
        total: { line: 44.5, overPrice: -110, underPrice: -110 },
      },
      {
        providerGameId: game.providerGameId,
        sportsbook: "draftkings",
        observedAt: capturedAt,
        moneyline: { awayPrice: 122, homePrice: homePrice - 2 },
        spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -108, homePrice: -112 },
        total: { line: 44.5, overPrice: -108, underPrice: -112 },
      },
      {
        providerGameId: game.providerGameId,
        sportsbook: "kalshi",
        observedAt: capturedAt,
        moneyline: { awayPrice: 118, homePrice: homePrice + 2 },
        spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -110, homePrice: -110 },
        total: { line: 44.5, overPrice: -110, underPrice: -110 },
      },
    ],
    comparableCurrentBooks: [
      {
        providerGameId: game.providerGameId,
        sportsbook: "fanduel",
        observedAt: capturedAt,
        moneyline: { awayPrice: 120, homePrice },
        spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -110, homePrice: -110 },
        total: { line: 44.5, overPrice: -110, underPrice: -110 },
      },
      {
        providerGameId: game.providerGameId,
        sportsbook: "draftkings",
        observedAt: capturedAt,
        moneyline: { awayPrice: 122, homePrice: homePrice - 2 },
        spread: { awayLine: 2.5, homeLine: -2.5, awayPrice: -108, homePrice: -112 },
        total: { line: 44.5, overPrice: -108, underPrice: -112 },
      },
    ],
    providerOpening: null,
    providerOpeningBooks: [],
    comparableProviderOpeningBooks: [],
    operationalOpening: {
      provenance: "first_observed",
      capturedAt: early,
      quote: {
        providerGameId: game.providerGameId,
        sportsbook: "fanduel",
        observedAt: early,
        moneyline: { awayPrice: 125, homePrice: -145 },
        spread: { awayLine: 3, homeLine: -3, awayPrice: -110, homePrice: -110 },
        total: { line: 45, overPrice: -110, underPrice: -110 },
      },
    },
    playbookLine: null,
    playbookSplits: {
      moneyline: { provider: "playbook", capturedAt, booksUsed: 9, homeMoneyPct: 55, awayMoneyPct: 45, homeBetsPct: 52, awayBetsPct: 48, overMoneyPct: null, underMoneyPct: null, overBetsPct: null, underBetsPct: null },
      spread: { provider: "playbook", capturedAt, booksUsed: 9, homeMoneyPct: 54, awayMoneyPct: 46, homeBetsPct: 51, awayBetsPct: 49, overMoneyPct: null, underMoneyPct: null, overBetsPct: null, underBetsPct: null },
      total: { provider: "playbook", capturedAt, booksUsed: 10, homeMoneyPct: null, awayMoneyPct: null, homeBetsPct: null, awayBetsPct: null, overMoneyPct: 57, underMoneyPct: 43, overBetsPct: 53, underBetsPct: 47 },
    },
    sharpApiSplits: null,
  },
  startersAndDepth: {
    away: { ...depth, team: "NE" },
    home: { ...depth, team: "SEA" },
  },
  injuries: {
    eventId: game.providerGameId,
    awayTeam: "NE",
    homeTeam: "SEA",
    source: "BALLDONTLIE",
    sourceLabel: "BALLDONTLIE NFL injuries",
    sourceUrl: null,
    reportUpdatedAt: capturedAt,
    teams: [
      { abbreviation: "NE", teamName: "New England Patriots", players: [] },
      { abbreviation: "SEA", teamName: "Seattle Seahawks", players: [] },
    ],
  },
  weather: { venueTeam: "SEA", venueName: "Lumen Field", roofType: "outdoor", status: "outside_forecast_window", capturedAt, forecast: null },
  decisions: { evaluatedBets: [], outcomeConfidence: [], modelPromotionStatus: "blocked_pending_independent_validation", publicationEnabled: false, trackingEnabled: false },
  coverage: { currentOdds: true, currentBookCount: 3, comparableCurrentBookCount: 2, multibookConsensusReady: true, operationalOpening: true, rosterAndDepth: true, expectedQuarterbacks: true, injuries: true, playbookSplits: true, sharpApiSplits: false, weather: true, healthHolds: ["sharpapi_splits_unavailable"] },
  requestBudget: { balldontlieSlate: 1, balldontlieRoster: 2, balldontlieInjuriesMaximum: 4, playbook: 2, sharpApi: 1, weather: 0, totalMaximum: 10 },
});
const evidenceRows: NflForwardStoredEvidence[] = [
  { ...stored("opening", early), payload: completePayload(early, -140) },
  { ...stored("unlocked", "2026-09-01T18:00:00.000Z"), payload: completePayload("2026-09-01T18:00:00.000Z", -150) },
];

const verifiedInjuries = {
  eventId: game.providerGameId,
  homeTeamId: game.home.id,
  awayTeamId: game.away.id,
  teams: [],
} as unknown as NflForwardEvidencePayload["injuries"];
const injuryContinuityRows = [
  {
    ...stored("unlocked", "2026-09-09T18:00:00.000Z"),
    payload: {
      ...completePayload("2026-09-09T18:00:00.000Z", -150),
      injuries: verifiedInjuries,
    },
  },
  {
    ...stored("unlocked", "2026-09-09T22:00:00.000Z"),
    payload: {
      ...completePayload("2026-09-09T22:00:00.000Z", -150),
      injuries: null,
    },
  },
] as NflForwardStoredEvidence[];
assert.equal(
  latestVerifiedInjuriesForGame(injuryContinuityRows, game.providerGameId),
  verifiedInjuries,
  "an empty refresh retains the latest verified injury payload for the exact game",
);
assert.equal(
  latestVerifiedInjuriesForGame(injuryContinuityRows, "different-game"),
  null,
  "injury continuity must never cross provider game identity",
);
const explicitStoredLock = {
  ...stored("t60", "2026-09-10T00:00:00.000Z"),
  payload: {
    ...completePayload("2026-09-10T00:00:00.000Z", -150),
    stage: "t60",
    decisions: {
      evaluatedBets: ["moneyline", "spread", "total"].map((market) => ({
        market,
        stage: "t60_locked",
        lockedAt: "2026-09-10T00:00:00.000Z",
      })),
      outcomeConfidence: [],
      modelPromotionStatus: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
      publicationEnabled: true,
      trackingEnabled: true,
    },
  },
} as unknown as NflForwardStoredEvidence;
assert.equal(hasImmutableNflLockedRecord([explicitStoredLock], game.providerGameId), true,
  "the writer must recognize an exact three-market stored T-60 lock before semantic publication");
assert.equal(hasImmutableNflLockedRecord([explicitStoredLock], "different-game"), false,
  "stored-lock precedence must remain exact-game scoped");
assert.equal(
  nflEvidenceCapturedAt("2026-09-09T23:20:00.000Z", [{
    ...completePayload("2026-09-09T23:20:00.000Z", -150).market.current,
    observedAt: "2026-09-09T23:20:01.250Z",
  }]),
  "2026-09-09T23:20:01.250Z",
  "the evidence timestamp must include a provider quote that lands just after cron invocation",
);
assert.equal(nflEvidenceCapturedAt("2026-09-09T23:20:00.000Z", [{
  ...completePayload("2026-09-09T23:20:00.000Z", -150).market.current,
  observedAt: "2026-09-09T23:19:00.000Z", availableAt: "2026-09-09T23:20:10.000Z",
}]), "2026-09-09T23:20:10.000Z", "a real offer receipt cannot be newer than the no-write or production decision");
const candidateRecoveryFixture = {
  snapshot: { games: [{ id: "nfl-1001", lockState: "open", status: { linesLocked: false } }] },
} as unknown as Parameters<typeof preserveVerifiedNflLockedGames>[0]["candidate"];
const previousRecoveryFixture = {
  snapshot: { games: [{ id: "nfl-1001", lockState: "locked", status: { linesLocked: true } }] },
} as unknown as Parameters<typeof preserveVerifiedNflLockedGames>[0]["previous"];
assert.equal(
  preserveVerifiedNflLockedGames({
    candidate: candidateRecoveryFixture,
    previous: previousRecoveryFixture,
    invalidT60GameIds: new Set(["1001"]),
  }).snapshot.games[0]?.lockState,
  "locked",
  "a verified member lock survives a later refresh of the audited zero-decision T-60 evidence",
);
const board = buildNflWeekOneEvidenceBoard(evidenceRows);
assert.equal(board.release, NFL_WEEK_ONE_EVIDENCE_BOARD_RELEASE);
assert.equal(board.games.length, 1);
assert.equal(board.games[0]?.current.moneyline.homePrice, -150);
assert.equal(board.games[0]?.opening.moneyline.homePrice, -145);
assert.equal(board.coverage.playbookSplitGames, 1);
assert.equal(board.coverage.sharpSplitGames, 0);
assert.equal(board.publicationEnabled, false);
assert.equal(board.trackingEnabled, false);

assert.equal(isComparableNflSportsbook("FanDuel"), true);
assert.equal(isComparableNflSportsbook("fanatics"), true);
assert.equal(isComparableNflSportsbook("kalshi"), false);
assert.equal(isComparableNflSportsbook("polymarket"), false);
const rawOdds = (vendor: string, observedAt: string): Record<string, unknown> => ({
  game_id: game.providerGameId,
  vendor,
  updated_at: observedAt,
  moneyline_home_odds: -140,
  moneyline_away_odds: 120,
  spread_home_value: -2.5,
  spread_home_odds: -110,
  spread_away_value: 2.5,
  spread_away_odds: -110,
  total_value: 44.5,
  total_over_odds: -110,
  total_under_odds: -110,
});
const allBooks = __BALLDONTLIE_NFL_PREVIEW_SLATE_TEST__.groupBooksByGame([
  rawOdds("FanDuel", "2026-08-22T12:00:00.000Z"),
  rawOdds("FanDuel", "2026-08-22T13:00:00.000Z"),
  rawOdds("DraftKings", "2026-08-22T13:00:00.000Z"),
  rawOdds("Kalshi", "2026-08-22T13:00:00.000Z"),
], new Set([game.providerGameId]));
assert.equal(allBooks[game.providerGameId]?.length, 3);
assert.equal(allBooks[game.providerGameId]?.find((row: NflPreviewBookOdds) => row.sportsbook === "FanDuel")?.observedAt, "2026-08-22T13:00:00.000Z");
const comparableBooks = __BALLDONTLIE_NFL_PREVIEW_SLATE_TEST__.comparableBooksByGame(allBooks);
assert.deepEqual(comparableBooks[game.providerGameId]?.map((row: NflPreviewBookOdds) => row.sportsbook), ["FanDuel", "DraftKings"]);
const sharpEvidenceBook: NflPreviewBookOdds = {
  ...comparableBooks[game.providerGameId]![0]!,
  sportsbook: "circa", provider: "sharpapi", targetEligible: false,
};
const mergedEvidence = captureBooksWithSharpBooks(comparableBooks[game.providerGameId]!, [sharpEvidenceBook]);
assert.deepEqual(mergedEvidence.map((row) => row.sportsbook), ["circa", "FanDuel", "DraftKings"]);
assert.equal(sharpEvidenceBook.targetEligible, false,
  "named-book evidence remains ineligible as an executable member quote");
const mixedClockSharpBook: NflPreviewBookOdds = {
  ...sharpEvidenceBook,
  observedAt: "2026-08-22T13:31:00.000Z",
  marketObservedAt: {
    moneyline: "2026-08-22T13:00:00.000Z",
    spread: "2026-08-22T11:00:00.000Z",
    total: "2026-08-22T13:31:00.000Z",
  },
};
const scopedSharp = usableNflNamedPriceBooks([mixedClockSharpBook], "2026-08-22T13:30:00.000Z")[0]!;
assert.ok(scopedSharp.moneyline);
assert.equal(scopedSharp.spread, null, "an old Spread quote cannot be refreshed by a newer ML quote");
assert.equal(scopedSharp.total, null, "a future provider Total quote cannot enter a pregame decision");
assert.equal(scopedSharp.targetEligible, false);
const scopedContext = buildNflForwardContextMarket({
  market: "moneyline", capturedAt: "2026-08-22T13:30:00.000Z",
  currentBooks: [scopedSharp], openingBooks: [], operationalOpening: scopedSharp,
  decision: null, homeTeam: "SEA", publicEvidence: null, sharpEvidence: null,
});
assert.equal(scopedContext.families[0]?.[5][0], "2026-08-22T13:00:00.000Z",
  "the reader must use the market-specific source timestamp, not another market's latest timestamp");

const candidatePage = readFileSync(path.resolve("app/lab/daily-edge/CandidateDailyEdgePage.tsx"), "utf8");
const nflMemberReader = readFileSync(path.resolve("lib/services/football/nflMemberReader.ts"), "utf8");
assert.match(candidatePage, /isNflWeekOneEvidenceBoardEnabled/);
assert.match(candidatePage, /readCurrentNflWeekOneHeldMemberFixture/);
assert.match(candidatePage, /readCachedNflMemberFixture/);
assert.match(nflMemberReader, /readNflForwardMemberSnapshot/);
assert.match(nflMemberReader, /revalidate: 15/);
assert.match(nflMemberReader, /nflFixtureAlreadyHasModelEvidence/);
assert.match(candidatePage, /initialAvailability=\{visibleNflAvailability\}/);
assert.match(candidatePage, /projectNflSnapshotForInitialBoard/);
assert.match(candidatePage, /deferredNflGameIds=\{nflBoardProjection\?\.deferredGameIds\}/);
assert.match(candidatePage, /game\.id\.startsWith\("cfb-"\) \? game\.id\.slice\(4\) : game\.id/);
assert.match(candidatePage, /cfbFixture\.availability\?\.\[providerGameId\]/);
assert.match(candidatePage, /readCurrentNflWeekOneHeldMemberFixture/);
assert.doesNotMatch(candidatePage, /nflWeekOneEvidenceBoard=\{/);
assert.doesNotMatch(candidatePage, /nflPublishedMemberSnapshotStore|readCurrentNflPublishedMemberSnapshot/);
const writerSource = readFileSync(path.resolve("lib/services/football/nflForwardEvidenceWriter.ts"), "utf8");
const nflCronSource = readFileSync(path.resolve("app/api/cron/nfl-forward-evidence/route.ts"), "utf8");
assert.doesNotMatch(nflCronSource, /sharpApiKey: process\.env\.SHARPAPI_KEY\?\.trim\(\)/);
assert.match(writerSource, /readNflOwlsNamedPriceHistory/);
assert.doesNotMatch(writerSource, /fetchSharpApiNflSharpOdds/);
assert.match(writerSource, /const contextCurrentBooks = captureBooksWithSharpBooks\(/);
assert.match(writerSource, /captureCurrentBooks: contextCurrentBooks/);
assert.match(writerSource, /namedPriceCapture:/);
assert.match(writerSource, /nfl_named_price_history_partial/);
assert.equal(
  writerSource.match(/nflForwardT60TrackingEligibility\(\{[^}]*outcomeConfidence:/g)?.length,
  2,
  "both the payload-time and write-time tracking gates must receive the complete forecast manifest",
);
const reader = readFileSync(path.resolve("app/dev/experience-preview/ActualDailyEdgePreview.tsx"), "utf8");
assert.match(reader, /No score forecast is being published yet/);
assert.match(reader, /Counts show games containing at least one market with each grade/);
assert.match(reader, /Missing validation keeps the Bet grade at No Play with its reason while preserving the model forecast\./);
assert.doesNotMatch(reader, /Week 1 market is live[^\n]*Best Angle/);

const heldFixture = readFileSync(path.resolve("lib/services/football/nflWeekOneHeldMemberFixture.ts"), "utf8");
assert.match(heldFixture, /readNflForwardEvidence/);
assert.match(heldFixture, /applyPublishedDecision/);
assert.match(heldFixture, /nfl_r9_exact_price_moneyline_best_angle/);
assert.doesNotMatch(heldFixture, /client\.from|supabase\.from|\.insert\(|\.upsert\(/);

console.log("NFL forward evidence planner, cadence, roster/QB, immutable DB, member decisions, lease, and result normalization passed.");
