import { readFileSync } from "node:fs";
import {
  isWithinCronMinimumInterval,
  resolveCronLeaseJobName,
} from "../lib/cron/runCron";
import {
  buildMlbModelLayerVersions,
  MLB_DAILY_EDGE_DECISION_RELEASE_ID,
  MLB_FIRST_INNING_RELEASE_ID,
  MLB_MODEL_LAYER_VERSION_SCHEMA,
  MLB_PUBLIC_CALIBRATION_VERSION,
} from "../lib/automodel/mlbModelLayerVersions";
import {
  didFinalSideChange,
  snapshotHasFinalSideCorrection,
  snapshotHasTrueMoneylineInversion,
} from "../lib/services/finalSideDecision";
import {
  MLB_ML_CONFIDENCE_VALUE_CONTEXT_BEST_ANGLE_RULE_ID,
  MLB_ML_CONFIDENCE_VALUE_CONTEXT_LEAN_RULE_ID,
  ML_STRONG_WINNER_RESISTANCE_LEAN_RULE_ID,
  MLB_TOTAL_CONFIDENCE_VALUE_CONTEXT_LEAN_RULE_ID,
  resolveMlStrongWinnerResistanceLean,
  resolveMlbMoneylineConfidenceValueContextLean,
  resolveMlbTotalConfidenceValueContextLean,
  withPredictionGradeHistory,
} from "../lib/services/predictionRecordService";
import { assertMlbChampionRuntime } from "../lib/automodel/mlbChampionRuntime";
import {
  assertWnbaChampionRuntime,
  EXPECTED_WNBA_DISTRIBUTION_VERSION,
  EXPECTED_WNBA_GRADE_POLICY_VERSION,
  EXPECTED_WNBA_MODEL_VERSION,
} from "../lib/automodel/wnbaChampionRuntime";
import type { PredictionRecordRow } from "../lib/types/domain/Tracking";
import { normalizeGameStatus } from "../lib/providers/real_api/BallDontLieSlateProvider";
import {
  preserveAuthoritativeGameStatus,
  isSuccessfulOfficialMlbSchedulePayload,
  resolveCanonicalGameDate,
  resolveOfficialMlbScheduleGame,
  shouldSkipUnmatchedLowerAuthorityMlbGame,
} from "../lib/services/slateService";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean): void {
  if (condition) {
    passed++;
    console.log(`✓ ${label}`);
  } else {
    failed++;
    console.log(`✗ ${label}`);
  }
}

check(
  "different MLB writers resolve to one shared lease",
  resolveCronLeaseJobName("slate_cycle_automation", "mlb", "prediction_pipeline") ===
    resolveCronLeaseJobName("pregame_sweep", "mlb", "prediction_pipeline"),
);
check(
  "shared lease remains isolated by sport",
  resolveCronLeaseJobName("tracking_refresh", "mlb", "prediction_pipeline") !==
    resolveCronLeaseJobName("tracking_refresh", "wnba", "prediction_pipeline"),
);
const now = Date.parse("2026-07-21T12:00:00Z");
check(
  "duplicate run inside cooldown is suppressed",
  isWithinCronMinimumInterval(new Date(now - 9 * 60_000), 10, now),
);
check(
  "scheduled run outside cooldown proceeds",
  !isWithinCronMinimumInterval(new Date(now - 10 * 60_000), 10, now),
);
check(
  "successful official MLB schedule rejects an unmatched lower-authority conditional game",
  shouldSkipUnmatchedLowerAuthorityMlbGame({
    sport: "mlb",
    authoritativeOfficialScheduleAvailable: true,
    officialGameMatched: false,
  }),
);
check(
  "official MLB schedule gate preserves a matched game",
  !shouldSkipUnmatchedLowerAuthorityMlbGame({
    sport: "mlb",
    authoritativeOfficialScheduleAvailable: true,
    officialGameMatched: true,
  }),
);
check(
  "official MLB schedule gate does not affect another sport",
  !shouldSkipUnmatchedLowerAuthorityMlbGame({
    sport: "nfl",
    authoritativeOfficialScheduleAvailable: true,
    officialGameMatched: false,
  }),
);
check("official MLB schedule recognizes a successful empty slate", isSuccessfulOfficialMlbSchedulePayload({ dates: [] }));
check("malformed official MLB payload cannot erase provider games", !isSuccessfulOfficialMlbSchedulePayload({}));

const layers = buildMlbModelLayerVersions("total", {});
const fiLayers = buildMlbModelLayerVersions("first_inning", {});
check("missing model env stamps resolved v2_2", layers.runtime_env.automodel_version === "v2_2");
check("missing FI env stamps resolved fi_v2", layers.runtime_env.first_inning_model_version === "fi_v2");
check(
  "grade policy stamps the r92 unified two-layer Total release",
  layers.grade_policy === "mlb_public_grade_policy_v61_unified_two_layer_total_2026_10_16",
);
check(
  "FI r85 stamps the scoped independent-only uncertainty correction without changing the full-game tuple",
  fiLayers.first_inning_release_id === MLB_FIRST_INNING_RELEASE_ID &&
    fiLayers.first_inning_probability_head === "mlb_first_inning_fi_v10_independent_uncertainty_target_excluded_2026_09_04" &&
    fiLayers.first_inning_market_calibration_policy === "mlb_first_inning_market_calibration_v7_independent_uncertainty_2026_09_04" &&
    fiLayers.first_inning_member_tuple_contract === "mlb_first_inning_member_tuple_contract_v3_authoritative_toss_null_persistence_2026_09_03" &&
    layers.first_inning_release_id === undefined &&
    layers.first_inning_probability_head === "mlb_first_inning_fi_v6_evaluated_quote_exclusion_2026_09_02" &&
    layers.first_inning_market_calibration_policy === "mlb_first_inning_market_calibration_v3_evaluated_quote_exclusion_2026_09_02" &&
    layers.first_inning_member_tuple_contract === "mlb_first_inning_member_tuple_contract_v1_current_authoritative_r78_2026_09_01",
);
check(
  "tracking contract carries the priority-retry minute-lock release",
  layers.tracking_contract === "member_facing_lock_v8_priority_retry_minute_cadence_2026_08_11",
);
check(
  "MLB layer stamp carries one immutable decision release",
  layers.decision_release_id === MLB_DAILY_EDGE_DECISION_RELEASE_ID &&
    layers.calibration_version === MLB_PUBLIC_CALIBRATION_VERSION,
);
check(
  "MLB r92 stamps the unified distribution while preserving the Moneyline and FI heads",
  MLB_DAILY_EDGE_DECISION_RELEASE_ID === "mlb_daily_edge_decision_2026_10_16_r92_unified_game_distribution" &&
    MLB_MODEL_LAYER_VERSION_SCHEMA === "mlb_model_layer_versions_v21_unified_game_distribution" &&
    layers.rule_bundle_version === "mlb_daily_edge_rule_bundle_v77_unified_game_distribution_2026_10_16" &&
    layers.total_market_support_lean === "total_sharpapi_money_over_tickets_support_lean_v2_under_only_2026_09_04" &&
    layers.calibration_version === "mlb_public_calibration_v38_unified_game_distribution_2026_10_16" &&
    layers.projection_core === "mlb_projection_core_v2_7_unified_total_preserve_margin_2026_10_16" &&
    layers.score_distribution === "mlb_score_distribution_factorized_margin_total_v1_2026_10_16" &&
    layers.market_input_snapshot === "mlb_market_input_snapshot_v5_owls_provider_cutover_2026_10_28" &&
    layers.moneyline_probability_head === "mlb_moneyline_structural_coherence_probability_v3_2026_09_02" &&
    layers.moneyline_confidence_value_context_lean === "mlb_ml_confidence_value_context_best_angle_v1_2026_10_09" &&
    layers.moneyline_neutral_consensus_grade === "ml_sharpapi_consensus_grade_continuity_v3_exact_price_tier_2026_10_09" &&
    layers.total_probability_head === "mlb_total_score_gap_probability_v6_unified_distribution_2026_10_16" &&
    layers.run_line_probability_head === "mlb_run_line_shadow_probability_v1_unified_margin_distribution_2026_10_16" &&
    layers.coherent_market_price_map === "mlb_coherent_market_price_map_v1_2026_09_01" &&
    layers.market_calibration_policy === "mlb_model_market_calibration_v6_unified_game_distribution_2026_10_16" &&
    layers.moneyline_action_promotion_stability === "daily_edge_action_promotion_stability_2026_08_29_r1" &&
    layers.source_aware_split_pair_selector === "mlb_source_aware_split_pair_selector_v2_recency_coherent_2026_08_31" &&
    layers.moneyline_evaluation_price_policy === "mlb_ml_fresh_coherent_best_playable_price_same_book_movement_v4_sharp_source_recovery_2026_09_01" &&
    layers.moneyline_sharp_price_source === "mlb_sharp_moneyline_source_v2_targeted_complete_pair_recovery_2026_09_01" &&
    layers.correction_policy === "mlb_prediction_corrections_v26_unified_total_reader_reconciliation_2026_10_16" &&
    layers.first_inning_probability_head === "mlb_first_inning_fi_v6_evaluated_quote_exclusion_2026_09_02" &&
    layers.first_inning_market_price_map === "mlb_first_inning_named_book_price_map_v1_2026_09_01" &&
    layers.first_inning_market_calibration_policy === "mlb_first_inning_market_calibration_v3_evaluated_quote_exclusion_2026_09_02" &&
    layers.first_inning_member_tuple_contract === "mlb_first_inning_member_tuple_contract_v1_current_authoritative_r78_2026_09_01" &&
    layers.schedule_time_policy === "mlb_official_schedule_time_v1_2026_07_30",
);
check(
  "MLB layer stamp records official short-slate starter continuity eligibility",
  layers.input_eligibility_policy ===
    "mlb_input_eligibility_v3_official_short_slate_single_starter_continuity_2026_10_16",
);
const strongWinnerResistanceLean = resolveMlStrongWinnerResistanceLean({
  blocked: false,
  signedMarketResistance: true,
  side: "home",
  modelProbability: 0.638,
  oddsAmerican: -186,
  sameSideProjectionGap: 1.1,
  lineDirection: "toward_pick",
  publicSplitConflict: false,
});
check(
  "strong coherent winner can retain a resistance-capped Lean",
  strongWinnerResistanceLean.lean &&
    strongWinnerResistanceLean.reason === ML_STRONG_WINNER_RESISTANCE_LEAN_RULE_ID,
);
check(
  "strong-winner exception fails closed on adverse same-book movement",
  !resolveMlStrongWinnerResistanceLean({
    blocked: false,
    signedMarketResistance: true,
    side: "home",
    modelProbability: 0.71,
    oddsAmerican: -265,
    sameSideProjectionGap: 2.2,
    lineDirection: "against_pick",
    publicSplitConflict: false,
  }).lean,
);
check(
  "strong-winner exception cannot manufacture Best Angle semantics",
  strongWinnerResistanceLean.reason !== null &&
    !strongWinnerResistanceLean.reason.includes("best_angle"),
);
const mlConfidenceValueLean = resolveMlbMoneylineConfidenceValueContextLean({
  blocked: false,
  side: "home",
  modelProbability: 0.635,
  oddsAmerican: -182,
  sameSideProjectionGap: 0.8,
  lineDirection: "against_pick",
  publicSplitConflict: false,
});
check(
  "ML confidence/value/context hierarchy promotes a coherent expensive favorite to Best Angle",
  mlConfidenceValueLean.lean &&
    mlConfidenceValueLean.bestAngle &&
    mlConfidenceValueLean.reason === MLB_ML_CONFIDENCE_VALUE_CONTEXT_BEST_ANGLE_RULE_ID &&
    MLB_ML_CONFIDENCE_VALUE_CONTEXT_LEAN_RULE_ID ===
      "mlb_ml_confidence_value_context_lean_v1_2026_08_17",
);
check(
  "ML confidence/value/context hierarchy blocks a neutral market and excessive offered-price gap",
  !resolveMlbMoneylineConfidenceValueContextLean({
    blocked: false,
    side: "home",
    modelProbability: 0.698,
    oddsAmerican: -295,
    sameSideProjectionGap: 1.4,
    lineDirection: "neutral",
    publicSplitConflict: false,
  }).lean,
);
check(
  "ML confidence/value/context hierarchy preserves public/sharp conflict as a blocker",
  !resolveMlbMoneylineConfidenceValueContextLean({
    blocked: false,
    side: "home",
    modelProbability: 0.65,
    oddsAmerican: -180,
    sameSideProjectionGap: 1,
    lineDirection: "toward_pick",
    publicSplitConflict: true,
  }).lean,
);
const totalConfidenceValueLean = resolveMlbTotalConfidenceValueContextLean({
  blocked: false,
  side: "over",
  modelProbability: 0.538,
  oddsAmerican: -110,
  sameSideProjectionGap: 0.7,
  lineDirection: "neutral",
  publicSplitConflict: false,
});
check(
  "Total confidence/value/context hierarchy promotes the validated midband projection cohort to Lean",
  totalConfidenceValueLean.lean &&
    totalConfidenceValueLean.reason === MLB_TOTAL_CONFIDENCE_VALUE_CONTEXT_LEAN_RULE_ID,
);
check(
  "Total confidence/value/context hierarchy retires the failed 55%+ sleeve",
  !resolveMlbTotalConfidenceValueContextLean({
    blocked: false,
    side: "over",
    modelProbability: 0.558,
    oddsAmerican: -110,
    sameSideProjectionGap: 0.7,
    lineDirection: "neutral",
    publicSplitConflict: false,
  }).lean,
);
check(
  "Total confidence/value/context hierarchy requires the validated half-run projection gap",
  !resolveMlbTotalConfidenceValueContextLean({
    blocked: false,
    side: "over",
    modelProbability: 0.538,
    oddsAmerican: -110,
    sameSideProjectionGap: 0.49,
    lineDirection: "neutral",
    publicSplitConflict: false,
  }).lean,
);
check(
  "Total confidence/value/context hierarchy preserves adverse movement as a blocker",
  !resolveMlbTotalConfidenceValueContextLean({
    blocked: false,
    side: "under",
    modelProbability: 0.54,
    oddsAmerican: -120,
    sameSideProjectionGap: 0.8,
    lineDirection: "against_pick",
    publicSplitConflict: false,
  }).lean,
);
check("different final sides are a true correction", didFinalSideChange("home", "away"));
check("same final side is not a correction", !didFinalSideChange("home", "home"));
check(
  "legacy intermediate ML flip reversed downstream is not a final correction",
  !snapshotHasFinalSideCorrection({
    ml_flip: { flipped: true, original_side: "home", flipped_side: "home" },
  }, "moneyline"),
);
check(
  "legacy genuine ML flip remains a final correction",
  snapshotHasFinalSideCorrection({
    ml_flip: { flipped: true, original_side: "home", flipped_side: "away" },
  }, "moneyline"),
);
check(
  "market-aware ML correction is not mislabeled as inversion",
  !snapshotHasTrueMoneylineInversion({
    market_aware_side_correction: {
      applied: true,
      market: "moneyline",
      original_side: "home",
      corrected_side: "away",
    },
  }),
);
check(
  "legacy genuine ML inversion is recognized",
  snapshotHasTrueMoneylineInversion({
    ml_flip: { flipped: true, original_side: "home", flipped_side: "away" },
  }),
);
check("champion runtime accepts resolved defaults", (() => {
  try { assertMlbChampionRuntime({}); return true; } catch { return false; }
})());
check("champion runtime refuses an explicit old model", (() => {
  try { assertMlbChampionRuntime({ AUTOMODEL_VERSION: "v1" }); return false; } catch { return true; }
})());
check(
  "WNBA model family is single-sourced",
  EXPECTED_WNBA_MODEL_VERSION === "wnba_v1_8_owls_current_odds",
);
check(
  "WNBA distribution version is explicit",
  EXPECTED_WNBA_DISTRIBUTION_VERSION ===
    "wnba_coherent_normal_2026_10_06_v8_independent_first_decision_crossing",
);
check(
  "WNBA independent-first decision-crossing grade policy is immutable",
  EXPECTED_WNBA_GRADE_POLICY_VERSION ===
    "wnba_grade_policy_v12_provenance_qualified_market_context_2026_10_09",
);
const wnbaModelSource = readFileSync("lib/services/wnba/buildWnbaDailyEdgePreview.ts", "utf8");
const wnbaModelWriterSource = readFileSync("lib/services/wnba/runWnbaModel.ts", "utf8");
const wnbaRecordWriterSource = readFileSync("lib/services/wnba/buildWnbaPredictionRecords.ts", "utf8");
const wnbaReaderSource = readFileSync("lib/services/wnba/buildWnbaDailyEdgeAdapted.ts", "utf8");
check(
  "WNBA preview fallback delegates to the canonical compute",
  wnbaModelSource.includes("return computeWnbaPrediction(M, g, r);") &&
    (wnbaModelSource.match(/let finalP =/g) ?? []).length === 1,
);
check(
  "WNBA canonical compute cannot drift with preview or dry-run environment flags",
  wnbaModelSource.includes("= EXPECTED_WNBA_CALIBRATION_FLAGS") &&
    !wnbaModelSource.includes("readWnbaCoreModelCalibrationFlagsFromEnv()"),
);
check(
  "WNBA moneyline identity is canonical across model writer, record writer, and reader",
  [wnbaModelWriterSource, wnbaRecordWriterSource, wnbaReaderSource]
    .every((source) => source.includes("resolveWnbaMoneylineSide")),
);
check(
  "WNBA reader gives locked records unconditional priority and gates unlocked v3 fallback by exact compatibility",
  wnbaReaderSource.includes("if (r.locked_at !== null)") &&
    wnbaReaderSource.includes("if (isWnbaDecisionTuple(lockedTuple)) return lockedTuple") &&
    wnbaReaderSource.includes("record.locked_at !== null") &&
    wnbaReaderSource.includes("return retainCompatibleWnbaDecisionTuple(candidate, input.currentDecision)"),
);
check(
  "WNBA tracking writer fails closed on stale source release identifiers",
  wnbaRecordWriterSource.includes("wnbaPredictionReleaseMismatches(ss)") &&
    wnbaRecordWriterSource.includes("prediction release mismatch"),
);
check(
  "WNBA member reader hides only stale unlocked source releases",
  wnbaReaderSource.includes("lockedAt === null && wnbaPredictionReleaseMismatches(ss).length > 0"),
);
const wnbaChampionEnv = {
  WNBA_CORE_MODEL_CALIBRATION_ENABLED: "true",
  WNBA_TOTAL_PROJECTION_CALIBRATION_ENABLED: "true",
  WNBA_SPREAD_MARGIN_CALIBRATION_ENABLED: "true",
  WNBA_TOTAL_RECOMMENDATION_USES_CALIBRATED_PROJECTION_ENABLED: "false",
  WNBA_SPREAD_RECOMMENDATION_USES_CALIBRATED_MARGIN_ENABLED: "true",
  WNBA_GRADE_CALIBRATION_ENABLED: "true",
};
check("WNBA champion runtime accepts the production calibration", (() => {
  try { assertWnbaChampionRuntime(wnbaChampionEnv); return true; } catch { return false; }
})());
check("WNBA champion runtime refuses calibration drift", (() => {
  try {
    assertWnbaChampionRuntime({
      ...wnbaChampionEnv,
      WNBA_TOTAL_RECOMMENDATION_USES_CALIBRATED_PROJECTION_ENABLED: "true",
    });
    return false;
  } catch { return true; }
})());
check(
  "WNBA daily refresh joins the shared prediction lease",
  resolveCronLeaseJobName("wnba_daily_refresh", "wnba", "prediction_pipeline") ===
    resolveCronLeaseJobName("tracking_refresh", "wnba", "prediction_pipeline"),
);
const dailyEdgeHealthSource = readFileSync("app/api/cron/daily-edge-data-health/route.ts", "utf8");
check(
  "Daily Edge auto-repair joins the required shared prediction lease",
  dailyEdgeHealthSource.includes('leaseGroup: "prediction_pipeline"') &&
    dailyEdgeHealthSource.includes("requireLease: true"),
);
check("BDL maps postponed explicitly", normalizeGameStatus("Postponed") === "STATUS_POSTPONED");
check("BDL maps canceled explicitly", normalizeGameStatus("Cancelled") === "STATUS_CANCELED");
check(
  "slate refresh cannot regress postponed to scheduled",
  preserveAuthoritativeGameStatus("STATUS_POSTPONED", "STATUS_SCHEDULED") === "STATUS_POSTPONED",
);
check(
  "slate refresh cannot regress final to scheduled",
  preserveAuthoritativeGameStatus("STATUS_FINAL", "STATUS_SCHEDULED") === "STATUS_FINAL",
);
check(
  "slate refresh can advance scheduled to live",
  preserveAuthoritativeGameStatus("STATUS_SCHEDULED", "STATUS_IN_PROGRESS") === "STATUS_IN_PROGRESS",
);
const officialScheduleGames = [
  {
    gamePk: 824894,
    gameDate: "2026-07-30T23:15:00Z",
    gameNumber: 1,
    doubleHeader: "N" as const,
    status: "scheduled" as const,
    homeTeamId: 144,
    awayTeamId: 120,
    homeProbable: null,
    awayProbable: null,
  },
];
check(
  "official MLB schedule time overrides a lower-authority exact team match",
  resolveOfficialMlbScheduleGame({
    providerGameDate: "2026-07-30T23:00:00Z",
    homeMlbTeamId: 144,
    awayMlbTeamId: 120,
    officialScheduleGames,
  })?.gameDate === "2026-07-30T23:15:00Z",
);
check(
  "official schedule matching fails closed for a different matchup",
  resolveOfficialMlbScheduleGame({
    providerGameDate: "2026-07-30T23:00:00Z",
    homeMlbTeamId: 144,
    awayMlbTeamId: 121,
    officialScheduleGames,
  }) === null,
);
check(
  "malformed official schedule time cannot replace the provider time",
  resolveOfficialMlbScheduleGame({
    providerGameDate: "2026-07-30T23:00:00Z",
    homeMlbTeamId: 144,
    awayMlbTeamId: 120,
    officialScheduleGames: [{ ...officialScheduleGames[0]!, gameDate: "" }],
  }) === null,
);
check(
  "doubleheader reconciliation chooses the official game nearest the provider time",
  resolveOfficialMlbScheduleGame({
    providerGameDate: "2026-07-30T23:00:00Z",
    homeMlbTeamId: 144,
    awayMlbTeamId: 120,
    officialScheduleGames: [
      {
        ...officialScheduleGames[0]!,
        gamePk: 824893,
        gameDate: "2026-07-30T17:10:00Z",
        gameNumber: 1,
        doubleHeader: "Y",
      },
      {
        ...officialScheduleGames[0]!,
        gamePk: 824894,
        gameDate: "2026-07-30T23:15:00Z",
        gameNumber: 2,
        doubleHeader: "Y",
      },
    ],
  })?.gamePk === 824894,
);
check(
  "ambiguous doubleheader with invalid provider time fails closed",
  resolveOfficialMlbScheduleGame({
    providerGameDate: "invalid",
    homeMlbTeamId: 144,
    awayMlbTeamId: 120,
    officialScheduleGames: [
      officialScheduleGames[0]!,
      { ...officialScheduleGames[0]!, gamePk: 824895, gameDate: "2026-07-31T02:00:00Z" },
    ],
  }) === null,
);
check(
  "lower-authority MLB refresh cannot overwrite an existing verified game time",
  resolveCanonicalGameDate({
    providerGameDate: "2026-07-30T23:00:00Z",
    officialGameDate: null,
    existingGameDate: "2026-07-30T23:15:00Z",
    preserveExistingWithoutOfficialMatch: true,
  }) === "2026-07-30T23:15:00Z",
);
check(
  "official MLB time can advance an existing lower-authority game time",
  resolveCanonicalGameDate({
    providerGameDate: "2026-07-30T23:00:00Z",
    officialGameDate: "2026-07-30T23:15:00Z",
    existingGameDate: "2026-07-30T23:00:00Z",
    preserveExistingWithoutOfficialMatch: true,
  }) === "2026-07-30T23:15:00Z",
);

const base: PredictionRecordRow = {
  game_prediction_id: 1,
  game_id: 1,
  external_id: 1,
  sport: "mlb",
  slate_date: "2026-07-21",
  game_date: "2026-07-21T23:00:00Z",
  matchup: "AWY@HME",
  market: "total",
  pick: "over",
  side: "over",
  line_value: 8.5,
  odds_american: -110,
  odds_decimal: null,
  model_used: "v2_2",
  model_version: "auto_v2.2_mlb_full_game_projection",
  calibration_version: MLB_PUBLIC_CALIBRATION_VERSION,
  prediction_source: "auto_model",
  confidence: 58,
  model_probability: 0.58,
  market_probability: 0.52,
  edge: 6,
  expected_value: null,
  play_grade: "best_angle",
  prediction_type: "best_angle",
  best_angle: true,
  no_bet: false,
  no_bet_reason: null,
  market_aligned: false,
  data_quality_tier: "high",
  source_quality: null,
  provisional: false,
  held: false,
  hold_reason: null,
  launch_day: false,
  manual_outcome_expected: false,
  locked_at: null,
  published_at: null,
  snapshot_json: {},
};
const changed = withPredictionGradeHistory(
  { ...base, play_grade: "lean", best_angle: false },
  base,
  "2026-07-21T12:00:00Z",
);
const history = changed.snapshot_json?.prediction_grade_history_v1;
check("grade change preserves previous public decision", Array.isArray(history) && history.length === 1);
check(
  "grade history records the previous Best Angle",
  Array.isArray(history) && history[0]?.play_grade === "best_angle" && history[0]?.best_angle === true,
);

const sweepSource = readFileSync("app/api/cron/pregame-sweep/route.ts", "utf8");
check(
  "T-60 lock defers games with failed model refresh",
  sweepSource.includes("locks_deferred_after_model_failure") &&
    sweepSource.includes("failedEnteringLockExternalIds"),
);
check(
  "pregame duplicate cooldown preserves the minute lock cadence",
  sweepSource.includes("minIntervalMinutes: !dryRun && gateActive ? (sequentialSlate ? 0 : 0.75) : undefined") &&
    sweepSource.includes("leaseRetryMaxWaitMs: !dryRun && gateActive ? 20_000 : undefined"),
);
const enteringLockRefreshStart = sweepSource.indexOf(
  "if (partition.entering_lock.length > 0 && sport === \"mlb\")",
);
const preLockModelIndex = sweepSource.indexOf(
  "// ── 2. Final pre-lock auto-model pass",
  enteringLockRefreshStart,
);
const enteringLockRefreshBlock = sweepSource.slice(
  enteringLockRefreshStart,
  preLockModelIndex,
);
check(
  "one-game lock-only sweep cannot trigger full-slate Market Intelligence or Sharp history",
  enteringLockRefreshStart >= 0 &&
    preLockModelIndex > enteringLockRefreshStart &&
    enteringLockRefreshBlock.includes("externalIdsFilter: enteringExternalIds") &&
    enteringLockRefreshBlock.includes("if (!lockOnly)") &&
    enteringLockRefreshBlock.indexOf("if (!lockOnly)") <
      enteringLockRefreshBlock.indexOf("runScheduledMarketIntelligenceV2Collection") &&
    !enteringLockRefreshBlock.includes("includeSharpApiHistory: true"),
);
check(
  "unlocked pregame refresh republishes coherent member records and snapshot",
  sweepSource.includes("member_record_sync") &&
    sweepSource.includes('source: "pregame_sweep_refresh"') &&
    sweepSource.includes("createPredictionRecords({"),
);
const lineupWatchSource = readFileSync("app/api/cron/lineup-watch/route.ts", "utf8");
check(
  "lineup watch synchronizes member records after its automodel write",
  lineupWatchSource.includes("createPredictionRecords({") &&
    lineupWatchSource.indexOf("createPredictionRecords({") >
      lineupWatchSource.indexOf("generatePredictionsForSlate("),
);
check(
  "lineup watch republishes the Daily Edge response snapshot after record sync",
  lineupWatchSource.includes('source: "lineup_watch"') &&
    lineupWatchSource.includes("response_snapshot: responseSnapshot"),
);
const dailyEdgeSource = readFileSync("app/api/lab/daily-edge/route.ts", "utf8");
check(
  "Daily Edge uses a stored prediction record as writer authority before lock",
  dailyEdgeSource.includes("const hasStoredPredictionRecord") &&
    dailyEdgeSource.includes("input.hasPredictionRecord === true"),
);
check(
  "Daily Edge keeps the stored pick and probability tuple together before lock",
  dailyEdgeSource.includes("storedModelProbability: lockedMl?.modelProbability") &&
    dailyEdgeSource.includes("storedMarketProbability: lockedOu?.marketProbability") &&
    dailyEdgeSource.includes("if (hasStoredPredictionRecord)"),
);

const vercelSource = readFileSync("vercel.json", "utf8");
check(
  "AI shadow completes well before the first full props build",
  vercelSource.includes('"45 8 * * *"') &&
    vercelSource.includes('"27 9,13,17,21 * * *"') &&
    !vercelSource.includes('"22 9 * * *"'),
);
check(
  "full props rebuilds stay bounded to four staggered runs per day",
  vercelSource.includes('"27 9,13,17,21 * * *"') &&
    !vercelSource.includes('"27 * * * *"'),
);
check(
  "WNBA refreshes are offset from five-minute MLB lock sweeps",
  vercelSource.includes('"23 11 * * *"') &&
    vercelSource.includes('"23 4-10,12 * * *"') &&
    vercelSource.includes('"23,53 0-3,13-23 * * *"') &&
    !vercelSource.includes('"20,50 13-23 * * *"') &&
    !vercelSource.includes('"20,50 0-3 * * *"'),
);
check(
  "props settlement is offset from WNBA and fast props writers",
  vercelSource.includes('"27,57 0-8 * * *"') &&
    vercelSource.includes('"27 12 * * *"') &&
    !vercelSource.includes('"20,50 0-8 * * *"') &&
    !vercelSource.includes('"20 12 * * *"'),
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
