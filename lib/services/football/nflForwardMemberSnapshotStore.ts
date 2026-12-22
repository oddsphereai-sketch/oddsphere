import {NFL_STARTER_RECONCILIATION_RELEASES} from "./nflStarterReconciliationReleases";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE } from "./nflForwardEvidence";
import {
  NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE,
  type NflWeekOneHeldMemberFixture,
} from "./nflWeekOneHeldMemberFixture";
import {
  NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
  NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
} from "./nflV1ActionableGradeCandidate";

export const NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE = NFL_STARTER_RECONCILIATION_RELEASES.snapshot;
const NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_12_17_r77_current_price_receipt",
  fixture: "nfl_weekly_member_fixture_2026_12_17_r84_current_price_receipt",
  member: "nfl_v1_member_release_2026_12_17_r68_current_price_receipt",
  decision: "nfl_v1_daily_edge_decision_2026_12_17_r70_current_price_receipt",
} as const;
const NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_12_03_r76_complete_total_context",
  fixture: "nfl_weekly_member_fixture_2026_12_03_r83_complete_total_context",
  member: "nfl_v1_member_release_2026_12_03_r67_complete_total_context",
  decision: "nfl_v1_daily_edge_decision_2026_12_03_r69_complete_total_context",
} as const;
const NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_16_r74_known_starter_prior",
  fixture: "nfl_weekly_member_fixture_2026_11_16_r81_known_starter_prior",
  member: "nfl_v1_member_release_2026_11_16_r65_known_starter_prior",
  decision: "nfl_v1_daily_edge_decision_2026_11_16_r67_known_starter_prior",
} as const;
const NFL_KNOWN_STARTER_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_06_r73_publication_clock",
  fixture: "nfl_weekly_member_fixture_2026_11_06_r80_exact_player_availability_continuity",
  member: "nfl_v1_member_release_2026_11_06_r64_exact_player_availability_continuity",
  decision: "nfl_v1_daily_edge_decision_2026_11_06_r66_exact_player_availability_continuity",
} as const;
const NFL_PUBLICATION_CLOCK_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_06_r72_exact_player_availability_continuity",
  fixture: "nfl_weekly_member_fixture_2026_11_06_r80_exact_player_availability_continuity",
  member: "nfl_v1_member_release_2026_11_06_r64_exact_player_availability_continuity",
  decision: "nfl_v1_daily_edge_decision_2026_11_06_r66_exact_player_availability_continuity",
} as const;
const NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_06_r71_quarterback_regime_continuity",
  fixture: "nfl_weekly_member_fixture_2026_11_06_r79_quarterback_regime_continuity",
  member: "nfl_v1_member_release_2026_11_06_r63_quarterback_regime_continuity",
  decision: "nfl_v1_daily_edge_decision_2026_11_06_r65_quarterback_regime_continuity",
} as const;
const NFL_QUARTERBACK_CONTINUITY_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_05_r70_outcome_value_separation",
  fixture: "nfl_weekly_member_fixture_2026_11_05_r78_outcome_value_separation",
  member: "nfl_v1_member_release_2026_11_05_r62_outcome_value_separation",
  decision: "nfl_v1_daily_edge_decision_2026_11_05_r64_outcome_value_separation",
} as const;
const NFL_OUTCOME_VALUE_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_05_r69_source_reaction_health",
  fixture: "nfl_weekly_member_fixture_2026_11_05_r77_source_reaction_health",
  member: "nfl_v1_member_release_2026_11_05_r61_source_reaction_health",
  decision: "nfl_v1_daily_edge_decision_2026_11_05_r63_current_game_starter_authority",
} as const;
const NFL_SOURCE_REACTION_HEALTH_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_05_r68_current_game_starter_authority",
  fixture: "nfl_weekly_member_fixture_2026_11_05_r76_current_game_starter_authority",
  member: "nfl_v1_member_release_2026_11_05_r60_current_game_starter_authority",
  decision: "nfl_v1_daily_edge_decision_2026_11_05_r63_current_game_starter_authority",
} as const;
const NFL_CURRENT_GAME_STARTER_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_05_r67_conviction_risk_grade_cap",
  fixture: "nfl_weekly_member_fixture_2026_11_05_r75_conviction_risk_grade_cap",
  member: "nfl_v1_member_release_2026_11_05_r59_conviction_risk_grade_cap",
  decision: "nfl_v1_daily_edge_decision_2026_11_05_r62_conviction_risk_grade_cap",
} as const;
const NFL_CONVICTION_CAP_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_04_r66_per_market_source_qualification",
  fixture: "nfl_weekly_member_fixture_2026_11_04_r74_per_market_source_qualification",
  member: "nfl_v1_member_release_2026_11_04_r58_per_market_source_qualification",
  decision: "nfl_v1_daily_edge_decision_2026_11_04_r61_per_market_source_qualification",
} as const;
const NFL_PMF_MEAN_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_04_r65_pmf_mean_direction_diagnostic",
  fixture: "nfl_weekly_member_fixture_2026_11_04_r73_pmf_mean_direction_diagnostic",
  member: "nfl_v1_member_release_2026_11_04_r57_pmf_mean_direction_diagnostic",
  decision: "nfl_v1_daily_edge_decision_2026_11_04_r60_pmf_mean_direction_diagnostic",
} as const;
const NFL_UNCHANGED_ML_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_04_r64_unchanged_ml_confirmation",
  fixture: "nfl_weekly_member_fixture_2026_11_04_r72_unchanged_ml_confirmation",
  member: "nfl_v1_member_release_2026_11_04_r56_unchanged_ml_confirmation",
  decision: "nfl_v1_daily_edge_decision_2026_11_04_r59_unchanged_ml_confirmation",
} as const;
const NFL_ROUNDING_PRESSURE_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_02_r63_published_rounding_pressure",
  fixture: "nfl_weekly_member_fixture_2026_11_02_r71_published_rounding_pressure",
  member: "nfl_v1_member_release_2026_11_02_r55_published_rounding_pressure",
  decision: "nfl_v1_daily_edge_decision_2026_11_02_r58_published_rounding_pressure",
} as const;
const NFL_MARKET_CONVICTION_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_02_r62_market_conviction_grades",
  fixture: "nfl_weekly_member_fixture_2026_11_02_r70_market_conviction_grades",
  member: "nfl_v1_member_release_2026_11_02_r54_market_conviction_grades",
  decision: "nfl_v1_daily_edge_decision_2026_11_02_r57_market_conviction_grades",
} as const;
const NFL_SOURCE_QUALIFIED_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_02_r61_source_qualified_market_read",
  fixture: "nfl_weekly_member_fixture_2026_11_02_r69_source_qualified_market_read",
  member: "nfl_v1_member_release_2026_11_02_r53_source_qualified_market_read",
  decision: "nfl_v1_daily_edge_decision_2026_11_02_r56_source_qualified_market_read",
} as const;
const NFL_LOCK_CONTINUITY_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_01_r60_locked_fixture_continuity",
  fixture: "nfl_weekly_member_fixture_2026_11_01_r68_locked_fixture_continuity",
  member: "nfl_v1_member_release_2026_11_01_r52_relative_market_innovations",
  decision: "nfl_v1_daily_edge_decision_2026_11_01_r55_relative_market_innovations",
} as const;
const NFL_RELATIVE_INNOVATION_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_01_r59_relative_market_innovations",
  fixture: "nfl_weekly_member_fixture_2026_11_01_r67_relative_market_innovations",
  member: "nfl_v1_member_release_2026_11_01_r52_relative_market_innovations",
  decision: "nfl_v1_daily_edge_decision_2026_11_01_r55_relative_market_innovations",
} as const;
const NFL_MOVEMENT_CONTRACT_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_01_r58_movement_contract_separation",
  fixture: "nfl_weekly_member_fixture_2026_11_01_r66_movement_contract_separation",
  member: "nfl_v1_member_release_2026_11_01_r51_movement_contract_separation",
  decision: "nfl_v1_daily_edge_decision_2026_11_01_r54_movement_contract_separation",
} as const;
const NFL_INDEPENDENT_AXES_PREDECESSOR = {
  snapshot: "nfl_forward_member_snapshot_2026_11_01_r57_independent_market_axes",
  fixture: "nfl_weekly_member_fixture_2026_11_01_r65_independent_market_axes",
  member: "nfl_v1_member_release_2026_11_01_r50_independent_market_axes",
  decision: "nfl_v1_daily_edge_decision_2026_11_01_r53_independent_market_axes",
} as const;
const NFL_NAMED_PRICE_PREDECESSOR_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_26_r47_complete_signal_interpretation" as const;
const NFL_NAMED_PRICE_PREDECESSOR_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_26_r55_complete_signal_interpretation" as const;
const NFL_NAMED_PRICE_PREDECESSOR_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_26_r40_complete_signal_interpretation" as const;
const NFL_NAMED_PRICE_PREDECESSOR_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_26_r43_complete_signal_interpretation" as const;
const NFL_COMPLETE_SIGNAL_PREDECESSOR_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_26_r46_joint_side_market_arbitration" as const;
const NFL_COMPLETE_SIGNAL_PREDECESSOR_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_26_r54_joint_side_market_arbitration" as const;
const NFL_COMPLETE_SIGNAL_PREDECESSOR_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_26_r39_joint_side_market_arbitration" as const;
const NFL_COMPLETE_SIGNAL_PREDECESSOR_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_26_r42_joint_side_market_arbitration" as const;
const NFL_WINNER_COVER_PREDECESSOR_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_26_r44_nuanced_market_reader" as const;
const NFL_WINNER_COVER_PREDECESSOR_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_26_r52_nuanced_market_reader" as const;
const NFL_WINNER_COVER_PREDECESSOR_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_26_r37_nuanced_market_reader" as const;
const NFL_WINNER_COVER_PREDECESSOR_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_26_r40_nuanced_market_reader" as const;
const NFL_NUANCED_READER_PREDECESSOR_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_25_r43_unified_total_interpreter" as const;
const NFL_NUANCED_READER_PREDECESSOR_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_25_r51_unified_total_interpreter" as const;
const NFL_NUANCED_READER_PREDECESSOR_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_25_r36_unified_total_interpreter" as const;
const NFL_NUANCED_READER_PREDECESSOR_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_25_r39_unified_total_interpreter" as const;
const NFL_UNIFIED_TOTAL_PREDECESSOR_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_25_r42_two_source_flow_boundary" as const;
const NFL_UNIFIED_TOTAL_PREDECESSOR_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_25_r50_two_source_flow_boundary" as const;
const NFL_UNIFIED_TOTAL_PREDECESSOR_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_25_r35_two_source_flow_boundary" as const;
const NFL_UNIFIED_TOTAL_PREDECESSOR_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_25_r38_two_source_flow_boundary" as const;
const NFL_TWO_SOURCE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_25_r41_three_state_market_reader" as const;
const NFL_TWO_SOURCE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_25_r49_three_state_market_reader" as const;
const NFL_TWO_SOURCE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_25_r34_three_state_market_reader" as const;
const NFL_TWO_SOURCE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_25_r37_three_state_market_reader" as const;
const NFL_THREE_STATE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_22_r40_verified_full_market_trail" as const;
const NFL_THREE_STATE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_22_r48_verified_full_market_trail" as const;
const NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_15_r33_personnel_coverage_repair" as const;
const NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_15_r36_personnel_coverage_repair" as const;
const NFL_FULL_MARKET_TRAIL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_22_r39_current_market_cycle_opening" as const;
const NFL_FULL_MARKET_TRAIL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_22_r47_current_market_cycle_opening" as const;
const NFL_CURRENT_MARKET_CYCLE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_16_r38_availability_adjusted_starter_authority" as const;
const NFL_CURRENT_MARKET_CYCLE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_16_r46_availability_adjusted_starter_authority" as const;
const NFL_PERSONNEL_COVERAGE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_15_r37_personnel_coverage_repair" as const;
const NFL_PERSONNEL_COVERAGE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_15_r45_personnel_coverage_repair" as const;
const NFL_FOUNDATIONAL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_15_r36_foundational_no_weight_score" as const;
const NFL_FOUNDATIONAL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_15_r44_foundational_no_weight_score" as const;
const NFL_FOUNDATIONAL_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_15_r32_foundational_no_weight_score" as const;
const NFL_FOUNDATIONAL_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_15_r35_foundational_no_weight_score" as const;
const NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_15_r35_personnel_evidence_eligibility" as const;
const NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_15_r43_personnel_evidence_eligibility" as const;
const NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_15_r31_personnel_evidence_eligibility" as const;
const NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_15_r34_personnel_evidence_eligibility" as const;
const NFL_PERSONNEL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_09_r34_provider_feed_continuity" as const;
const NFL_PERSONNEL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_09_r42_provider_feed_continuity" as const;
const NFL_PERSONNEL_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_09_r30_provider_feed_continuity" as const;
const NFL_PERSONNEL_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_13_r33_moneyline_price_tier" as const;
const NFL_PRICE_TIER_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_09_r32_provider_feed_continuity" as const;
const NFL_PROFESSIONAL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_09_r33_professional_market_authority" as const;
const NFL_PROFESSIONAL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_09_r41_professional_market_authority" as const;
const NFL_PROFESSIONAL_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_09_r29_professional_market_authority" as const;
const NFL_PROFESSIONAL_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_09_r31_professional_market_authority" as const;
const NFL_MARKET_STATE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_09_r32_market_state_identity" as const;
const NFL_MARKET_STATE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_09_r40_market_state_identity" as const;
const NFL_MARKET_STATE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_09_r28_market_state_identity" as const;
const NFL_MARKET_STATE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_09_r30_market_state_identity" as const;
const NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_08_r31_named_sequence" as const;
const NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_08_r39_named_sequence" as const;
const NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_08_r27_named_sequence" as const;
const NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_08_r29_named_sequence" as const;
const NFL_NAMED_SEQUENCE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_07_r30_exact_quote_label_coherence" as const;
const NFL_NAMED_SEQUENCE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_07_r38_exact_quote_label_coherence" as const;
const NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_05_r26_winner_coherence" as const;
const NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_05_r28_winner_coherence" as const;
const NFL_EXACT_QUOTE_LABEL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_05_r29_winner_coherence" as const;
const NFL_EXACT_QUOTE_LABEL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_05_r37_winner_coherence" as const;
const NFL_SPREAD_GRADE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_10_02_r28_spread_grade_calibration" as const;
const NFL_SPREAD_GRADE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_10_02_r25_spread_grade_calibration" as const;
const NFL_SPREAD_GRADE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_10_02_r27_spread_grade_calibration" as const;
const NFL_SPREAD_GRADE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_10_02_r36_spread_grade_calibration" as const;
const NFL_JOINT_MONEYLINE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_29_r27_joint_moneyline_coherence" as const;
const NFL_JOINT_MONEYLINE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_29_r24_joint_moneyline_coherence" as const;
const NFL_JOINT_MONEYLINE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_29_r26_joint_moneyline_coherence" as const;
const NFL_JOINT_MONEYLINE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_29_r35_joint_moneyline_coherence" as const;
const NFL_MARKET_MARRIAGE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_28_r26_injury_continuity_tenths" as const;
const NFL_MARKET_MARRIAGE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_28_r23_market_marriage" as const;
const NFL_MARKET_MARRIAGE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_28_r25_market_marriage" as const;
const NFL_MARKET_MARRIAGE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_28_r34_expected_score_tenths" as const;
const NFL_PAID_SCORE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_27_r23_pressure_transition_continuity" as const;
const NFL_PAID_SCORE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_27_r21_pressure_direction" as const;
const NFL_PAID_SCORE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_27_r23_pressure_direction" as const;
const NFL_PAID_SCORE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_27_r31_pressure_transition_continuity" as const;
const NFL_PRESSURE_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_27_r22_pressure_direction" as const;
const NFL_PRESSURE_DIRECTION_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_27_r21_pressure_direction" as const;
const NFL_PRESSURE_DIRECTION_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_27_r23_pressure_direction" as const;
const NFL_PRESSURE_DIRECTION_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_27_r30_pressure_direction" as const;
const NFL_CURRENT_SEASON_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_25_r21_current_season_raw_signal" as const;
const NFL_CURRENT_SEASON_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_25_r20_current_season_raw_signal" as const;
const NFL_CURRENT_SEASON_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_25_r22_current_season_raw_signal" as const;
const NFL_CURRENT_SEASON_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_25_r29_current_season_raw_signal" as const;
const NFL_RAW_SIGNAL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_25_r20_marginal_likelihood_score" as const;
const NFL_SCORE_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_22_r19_nonpush_side_alignment" as const;
const NFL_NONPUSH_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_21_r18_locked_transition_continuity" as const;
const NFL_OPENING_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_21_r17_opening_market_direction" as const;
const NFL_LOCKED_TRANSITION_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_20_r16_locked_transition" as const;
const NFL_ML_TOTAL_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_20_r15_ml_total_coherence" as const;
const NFL_INJURY_PAGINATION_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_16_r14_injury_pagination" as const;
const NFL_SHARP_CONTRACT_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_16_r13_sharp_league_contract" as const;
const NFL_ONE_POINT_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_15_r12_one_point_pmf_boundary" as const;
const NFL_OPENING_FOLLOW_UP_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_15_r11_opening_follow_up" as const;
const NFL_PREDICTION_OWNED_PREVIOUS_SNAPSHOT_RELEASE =
  "nfl_forward_member_snapshot_2026_09_14_r10_prediction_owned_side" as const;
const NFL_OPENING_FOLLOW_UP_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_14_r13_prediction_owned_side" as const;
const NFL_OPENING_FOLLOW_UP_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_14_r16_prediction_owned_side" as const;
const NFL_ONE_POINT_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_15_r14_one_point_pmf_boundary" as const;
const NFL_ONE_POINT_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_15_r17_one_point_pmf_boundary" as const;
const NFL_ONE_POINT_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_15_r20_one_point_pmf_boundary" as const;
const NFL_INJURY_PAGINATION_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_16_r16_injury_pagination" as const;
const NFL_INJURY_PAGINATION_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_16_r19_injury_pagination" as const;
const NFL_INJURY_PAGINATION_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_16_r22_injury_pagination" as const;
const NFL_ML_TOTAL_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_20_r17_ml_total_coherence" as const;
const NFL_ML_TOTAL_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_20_r20_ml_total_coherence" as const;
const NFL_ML_TOTAL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_20_r23_ml_total_coherence" as const;
const NFL_LOCKED_TRANSITION_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_20_r17_ml_total_coherence" as const;
const NFL_LOCKED_TRANSITION_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_20_r20_ml_total_coherence" as const;
const NFL_LOCKED_TRANSITION_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_20_r24_locked_transition" as const;
const NFL_OPENING_DIRECTION_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_21_r18_opening_market_direction" as const;
const NFL_OPENING_DIRECTION_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_21_r21_opening_market_direction" as const;
const NFL_OPENING_DIRECTION_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_21_r25_opening_market_direction" as const;
const NFL_SCORE_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_21_r18_opening_market_direction" as const;
const NFL_SCORE_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_21_r21_opening_market_direction" as const;
const NFL_SCORE_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_22_r27_nonpush_side_alignment" as const;
const NFL_RAW_SIGNAL_PREVIOUS_MEMBER_RELEASE =
  "nfl_v1_member_release_2026_09_25_r19_marginal_likelihood_score" as const;
const NFL_RAW_SIGNAL_PREVIOUS_DECISION_RELEASE =
  "nfl_v1_daily_edge_decision_2026_09_21_r21_opening_market_direction" as const;
const NFL_RAW_SIGNAL_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_25_r28_marginal_likelihood_score" as const;
const NFL_NONPUSH_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_21_r26_locked_transition_continuity" as const;
const NFL_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASES = [
  NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.snapshot,
  NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.snapshot,
  NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.snapshot,
  NFL_KNOWN_STARTER_PREDECESSOR.snapshot,
  NFL_PUBLICATION_CLOCK_PREDECESSOR.snapshot,
  NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.snapshot,
  NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.snapshot,
  NFL_OUTCOME_VALUE_PREDECESSOR.snapshot,
  NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.snapshot,
  NFL_CURRENT_GAME_STARTER_PREDECESSOR.snapshot,
  NFL_PMF_MEAN_PREDECESSOR.snapshot,
  NFL_UNCHANGED_ML_PREDECESSOR.snapshot,
  NFL_ROUNDING_PRESSURE_PREDECESSOR.snapshot,
  NFL_MARKET_CONVICTION_PREDECESSOR.snapshot,
  NFL_SOURCE_QUALIFIED_PREDECESSOR.snapshot,
  NFL_LOCK_CONTINUITY_PREDECESSOR.snapshot,
  NFL_RELATIVE_INNOVATION_PREDECESSOR.snapshot,
  NFL_MOVEMENT_CONTRACT_PREDECESSOR.snapshot,
  NFL_INDEPENDENT_AXES_PREDECESSOR.snapshot,
  NFL_NAMED_PRICE_PREDECESSOR_SNAPSHOT_RELEASE,
  NFL_COMPLETE_SIGNAL_PREDECESSOR_SNAPSHOT_RELEASE,
  NFL_WINNER_COVER_PREDECESSOR_SNAPSHOT_RELEASE,
  NFL_NUANCED_READER_PREDECESSOR_SNAPSHOT_RELEASE,
  NFL_UNIFIED_TOTAL_PREDECESSOR_SNAPSHOT_RELEASE,
  NFL_TWO_SOURCE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_THREE_STATE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_FULL_MARKET_TRAIL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_CURRENT_MARKET_CYCLE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PERSONNEL_COVERAGE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_FOUNDATIONAL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PERSONNEL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PROFESSIONAL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_MARKET_STATE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_NAMED_SEQUENCE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_EXACT_QUOTE_LABEL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_SPREAD_GRADE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_JOINT_MONEYLINE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_MARKET_MARRIAGE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PAID_SCORE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PRESSURE_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_CURRENT_SEASON_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_RAW_SIGNAL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_SCORE_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_NONPUSH_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_OPENING_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_LOCKED_TRANSITION_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_ML_TOTAL_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_INJURY_PAGINATION_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_SHARP_CONTRACT_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_ONE_POINT_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_OPENING_FOLLOW_UP_PREVIOUS_SNAPSHOT_RELEASE,
  NFL_PREDICTION_OWNED_PREVIOUS_SNAPSHOT_RELEASE,
  "nfl_forward_member_snapshot_2026_09_13_r9_bounded_continuity_read",
  "nfl_forward_member_snapshot_2026_09_13_r8_game_scoped_odds_gaps",
  "nfl_forward_member_snapshot_2026_09_03_r7_target_excluded_forecast",
] as const;
const NFL_PREVIOUS_MEMBER_RELEASE = "nfl_v1_member_release_2026_09_03_r12_target_excluded_forecast" as const;
const NFL_PREVIOUS_DECISION_RELEASE = "nfl_v1_daily_edge_decision_2026_09_03_r15_target_excluded_forecast" as const;
const NFL_PREDICTION_OWNED_PREVIOUS_FIXTURE_RELEASE =
  "nfl_weekly_member_fixture_2026_09_14_r18_prediction_owned_side" as const;
const NFL_PREVIOUS_FIXTURE_RELEASE = "nfl_weekly_member_fixture_2026_09_04_r17_split_history_window" as const;

const SNAPSHOT_TTL_MS = 30 * 60 * 1000;
const SNAPSHOT_STALE_MS = 8 * 60 * 60 * 1000;
const SNAPSHOT_CONTINUITY_MS = 8 * 24 * 60 * 60 * 1000;
const TABLE_MISSING_RE = /relation .*lab_response_snapshots.* does not exist|schema cache/i;

export type NflForwardMemberSnapshot = {
  snapshotRelease: typeof NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE;
  evidenceRelease: typeof NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE;
  memberRelease: typeof NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE;
  decisionRelease: typeof NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE;
  fixtureRelease: typeof NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE;
  season: number;
  week: number;
  sourceCapturedAt: string;
  publishedAt: string;
  sourceChecksum: string;
  fixture: NflWeekOneHeldMemberFixture;
};

export type NflForwardMemberSnapshotAudit = {
  healthy: boolean;
  critical: string[];
  warnings: string[];
  metrics: {
    games: number;
    predictions: number;
    pricedMarkets: number;
    openingTrailGames: number;
    minimumPriceObservations: number;
    sourceAgeMinutes: number | null;
    publishedAgeMinutes: number | null;
    maximumSourceAgeMinutes: number;
    grades: Record<string, number>;
  };
};

export function nflFlatBoardWarning(input: {
  grades: Record<string, number>;
  predictions: number;
}): string | null {
  const actionable = (input.grades.Lean ?? 0) + (input.grades["Best Angle"] ?? 0);
  const noPlays = input.grades["No Play"] ?? 0;
  if (actionable === 0) return "the current weekly slate contains no actionable play grades";
  if (input.predictions > 0 && actionable <= 1 && noPlays / input.predictions >= 0.75) {
    return `the current weekly slate is materially flat: ${actionable}/${input.predictions} actionable and ${noPlays} No Play grades`;
  }
  return null;
}

type SnapshotRow = {
  payload: unknown;
  generated_at: string;
  expires_at: string;
  stale_until: string;
};

export function nflForwardMemberSnapshotKey(input: { season: number; week: number }): string {
  return nflForwardMemberSnapshotKeyForRelease(input, NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE);
}

function nflForwardMemberSnapshotKeyForRelease(
  input: { season: number; week: number },
  snapshotRelease: string,
): string {
  if (snapshotRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.fixture, NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.member,
      NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.fixture, NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.member,
      NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.fixture, NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.member,
      NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_KNOWN_STARTER_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_KNOWN_STARTER_PREDECESSOR.fixture, NFL_KNOWN_STARTER_PREDECESSOR.member,
      NFL_KNOWN_STARTER_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_PUBLICATION_CLOCK_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_PUBLICATION_CLOCK_PREDECESSOR.fixture, NFL_PUBLICATION_CLOCK_PREDECESSOR.member,
      NFL_PUBLICATION_CLOCK_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.fixture, NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.member,
      NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.fixture, NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.member,
      NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_OUTCOME_VALUE_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_OUTCOME_VALUE_PREDECESSOR.fixture, NFL_OUTCOME_VALUE_PREDECESSOR.member,
      NFL_OUTCOME_VALUE_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.fixture, NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.member,
      NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_CURRENT_GAME_STARTER_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_CURRENT_GAME_STARTER_PREDECESSOR.fixture, NFL_CURRENT_GAME_STARTER_PREDECESSOR.member,
      NFL_CURRENT_GAME_STARTER_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_PMF_MEAN_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_PMF_MEAN_PREDECESSOR.fixture, NFL_PMF_MEAN_PREDECESSOR.member,
      NFL_PMF_MEAN_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_UNCHANGED_ML_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_UNCHANGED_ML_PREDECESSOR.fixture, NFL_UNCHANGED_ML_PREDECESSOR.member,
      NFL_UNCHANGED_ML_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_ROUNDING_PRESSURE_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_ROUNDING_PRESSURE_PREDECESSOR.fixture, NFL_ROUNDING_PRESSURE_PREDECESSOR.member,
      NFL_ROUNDING_PRESSURE_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_MARKET_CONVICTION_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_MARKET_CONVICTION_PREDECESSOR.fixture, NFL_MARKET_CONVICTION_PREDECESSOR.member,
      NFL_MARKET_CONVICTION_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_SOURCE_QUALIFIED_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_SOURCE_QUALIFIED_PREDECESSOR.fixture, NFL_SOURCE_QUALIFIED_PREDECESSOR.member,
      NFL_SOURCE_QUALIFIED_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_LOCK_CONTINUITY_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_LOCK_CONTINUITY_PREDECESSOR.fixture, NFL_LOCK_CONTINUITY_PREDECESSOR.member,
      NFL_LOCK_CONTINUITY_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_MOVEMENT_CONTRACT_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_MOVEMENT_CONTRACT_PREDECESSOR.fixture, NFL_MOVEMENT_CONTRACT_PREDECESSOR.member,
      NFL_MOVEMENT_CONTRACT_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_RELATIVE_INNOVATION_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_RELATIVE_INNOVATION_PREDECESSOR.fixture, NFL_RELATIVE_INNOVATION_PREDECESSOR.member,
      NFL_RELATIVE_INNOVATION_PREDECESSOR.decision].join("::");
  }
  if (snapshotRelease === NFL_INDEPENDENT_AXES_PREDECESSOR.snapshot) {
    return ["nfl", "daily-edge", input.season, input.week, snapshotRelease,
      NFL_INDEPENDENT_AXES_PREDECESSOR.fixture, NFL_INDEPENDENT_AXES_PREDECESSOR.member,
      NFL_INDEPENDENT_AXES_PREDECESSOR.decision].join("::");
  }
  const current = snapshotRelease === NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE;
  const namedPricePredecessor = snapshotRelease === NFL_NAMED_PRICE_PREDECESSOR_SNAPSHOT_RELEASE;
  const completeSignalPredecessor = snapshotRelease === NFL_COMPLETE_SIGNAL_PREDECESSOR_SNAPSHOT_RELEASE;
  const winnerCoverPredecessor = snapshotRelease === NFL_WINNER_COVER_PREDECESSOR_SNAPSHOT_RELEASE;
  const nuancedReaderPredecessor = snapshotRelease === NFL_NUANCED_READER_PREDECESSOR_SNAPSHOT_RELEASE;
  const unifiedTotalPredecessor = snapshotRelease === NFL_UNIFIED_TOTAL_PREDECESSOR_SNAPSHOT_RELEASE;
  const twoSourcePrevious = snapshotRelease === NFL_TWO_SOURCE_PREVIOUS_SNAPSHOT_RELEASE;
  const threeStatePrevious = snapshotRelease === NFL_THREE_STATE_PREVIOUS_SNAPSHOT_RELEASE;
  const fullMarketTrailPrevious = snapshotRelease === NFL_FULL_MARKET_TRAIL_PREVIOUS_SNAPSHOT_RELEASE;
  const currentMarketCyclePrevious = snapshotRelease === NFL_CURRENT_MARKET_CYCLE_PREVIOUS_SNAPSHOT_RELEASE;
  const personnelCoveragePrevious = snapshotRelease === NFL_PERSONNEL_COVERAGE_PREVIOUS_SNAPSHOT_RELEASE;
  const foundationalPrevious = snapshotRelease === NFL_FOUNDATIONAL_PREVIOUS_SNAPSHOT_RELEASE;
  const personnelEligibilityPrevious = snapshotRelease === NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_SNAPSHOT_RELEASE;
  const personnelPrevious = snapshotRelease === NFL_PERSONNEL_PREVIOUS_SNAPSHOT_RELEASE;
  const professionalPrevious = snapshotRelease === NFL_PROFESSIONAL_PREVIOUS_SNAPSHOT_RELEASE;
  const marketStatePrevious = snapshotRelease === NFL_MARKET_STATE_PREVIOUS_SNAPSHOT_RELEASE;
  const namedSequenceReleasePrevious = snapshotRelease === NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_SNAPSHOT_RELEASE;
  const namedSequencePrevious = snapshotRelease === NFL_NAMED_SEQUENCE_PREVIOUS_SNAPSHOT_RELEASE;
  const exactQuoteLabelPrevious = snapshotRelease === NFL_EXACT_QUOTE_LABEL_PREVIOUS_SNAPSHOT_RELEASE;
  const spreadGradePrevious = snapshotRelease === NFL_SPREAD_GRADE_PREVIOUS_SNAPSHOT_RELEASE;
  const jointMoneylinePrevious = snapshotRelease === NFL_JOINT_MONEYLINE_PREVIOUS_SNAPSHOT_RELEASE;
  const marketMarriagePrevious = snapshotRelease === NFL_MARKET_MARRIAGE_PREVIOUS_SNAPSHOT_RELEASE;
  const pressureDirectionPrevious = snapshotRelease === NFL_PRESSURE_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE;
  const currentSeasonPrevious = snapshotRelease === NFL_CURRENT_SEASON_PREVIOUS_SNAPSHOT_RELEASE;
  const rawSignalPrevious = snapshotRelease === NFL_RAW_SIGNAL_PREVIOUS_SNAPSHOT_RELEASE;
  const scorePrevious = snapshotRelease === NFL_SCORE_PREVIOUS_SNAPSHOT_RELEASE;
  const nonpushPrevious = snapshotRelease === NFL_NONPUSH_PREVIOUS_SNAPSHOT_RELEASE;
  const openingDirectionPrevious = snapshotRelease === NFL_OPENING_DIRECTION_PREVIOUS_SNAPSHOT_RELEASE;
  const lockedTransitionPrevious = snapshotRelease === NFL_LOCKED_TRANSITION_PREVIOUS_SNAPSHOT_RELEASE;
  const mlTotalPrevious = snapshotRelease === NFL_ML_TOTAL_PREVIOUS_SNAPSHOT_RELEASE;
  const injuryPaginationPrevious = snapshotRelease === NFL_INJURY_PAGINATION_PREVIOUS_SNAPSHOT_RELEASE;
  const onePointPrevious = snapshotRelease === NFL_ONE_POINT_PREVIOUS_SNAPSHOT_RELEASE;
  const openingFollowUpPrevious = snapshotRelease === NFL_OPENING_FOLLOW_UP_PREVIOUS_SNAPSHOT_RELEASE;
  const predictionOwnedPrevious = snapshotRelease === NFL_PREDICTION_OWNED_PREVIOUS_SNAPSHOT_RELEASE;
  return [
    "nfl",
    "daily-edge",
    input.season,
    input.week,
    snapshotRelease,
    current
      ? NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE
      : namedPricePredecessor
        ? NFL_NAMED_PRICE_PREDECESSOR_FIXTURE_RELEASE
      : completeSignalPredecessor
        ? NFL_COMPLETE_SIGNAL_PREDECESSOR_FIXTURE_RELEASE
      : winnerCoverPredecessor
        ? NFL_WINNER_COVER_PREDECESSOR_FIXTURE_RELEASE
      : nuancedReaderPredecessor
        ? NFL_NUANCED_READER_PREDECESSOR_FIXTURE_RELEASE
      : unifiedTotalPredecessor
        ? NFL_UNIFIED_TOTAL_PREDECESSOR_FIXTURE_RELEASE
      : twoSourcePrevious
        ? NFL_TWO_SOURCE_PREVIOUS_FIXTURE_RELEASE
      : threeStatePrevious
        ? NFL_THREE_STATE_PREVIOUS_FIXTURE_RELEASE
      : fullMarketTrailPrevious
        ? NFL_FULL_MARKET_TRAIL_PREVIOUS_FIXTURE_RELEASE
      : currentMarketCyclePrevious
        ? NFL_CURRENT_MARKET_CYCLE_PREVIOUS_FIXTURE_RELEASE
      : personnelCoveragePrevious
        ? NFL_PERSONNEL_COVERAGE_PREVIOUS_FIXTURE_RELEASE
      : foundationalPrevious
        ? NFL_FOUNDATIONAL_PREVIOUS_FIXTURE_RELEASE
      : personnelEligibilityPrevious
        ? NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_FIXTURE_RELEASE
      : personnelPrevious
        ? NFL_PERSONNEL_PREVIOUS_FIXTURE_RELEASE
      : professionalPrevious
        ? NFL_PROFESSIONAL_PREVIOUS_FIXTURE_RELEASE
      : marketStatePrevious
        ? NFL_MARKET_STATE_PREVIOUS_FIXTURE_RELEASE
      : namedSequenceReleasePrevious
        ? NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_FIXTURE_RELEASE
      : namedSequencePrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_FIXTURE_RELEASE
      : exactQuoteLabelPrevious
        ? NFL_EXACT_QUOTE_LABEL_PREVIOUS_FIXTURE_RELEASE
      : spreadGradePrevious
        ? NFL_SPREAD_GRADE_PREVIOUS_FIXTURE_RELEASE
      : jointMoneylinePrevious
        ? NFL_JOINT_MONEYLINE_PREVIOUS_FIXTURE_RELEASE
      : marketMarriagePrevious
        ? NFL_MARKET_MARRIAGE_PREVIOUS_FIXTURE_RELEASE
      : pressureDirectionPrevious
        ? NFL_PRESSURE_DIRECTION_PREVIOUS_FIXTURE_RELEASE
      : currentSeasonPrevious
        ? NFL_CURRENT_SEASON_PREVIOUS_FIXTURE_RELEASE
      : rawSignalPrevious
        ? NFL_RAW_SIGNAL_PREVIOUS_FIXTURE_RELEASE
      : scorePrevious
        ? NFL_SCORE_PREVIOUS_FIXTURE_RELEASE
      : nonpushPrevious
        ? NFL_NONPUSH_PREVIOUS_FIXTURE_RELEASE
      : openingDirectionPrevious
        ? NFL_OPENING_DIRECTION_PREVIOUS_FIXTURE_RELEASE
      : lockedTransitionPrevious
        ? NFL_LOCKED_TRANSITION_PREVIOUS_FIXTURE_RELEASE
      : mlTotalPrevious
        ? NFL_ML_TOTAL_PREVIOUS_FIXTURE_RELEASE
      : injuryPaginationPrevious
        ? NFL_INJURY_PAGINATION_PREVIOUS_FIXTURE_RELEASE
        : onePointPrevious
          ? NFL_ONE_POINT_PREVIOUS_FIXTURE_RELEASE
          : openingFollowUpPrevious
            ? "nfl_weekly_member_fixture_2026_09_15_r19_verified_first_observation"
            : predictionOwnedPrevious
              ? NFL_PREDICTION_OWNED_PREVIOUS_FIXTURE_RELEASE
              : NFL_PREVIOUS_FIXTURE_RELEASE,
    current
      ? NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE
      : namedPricePredecessor
        ? NFL_NAMED_PRICE_PREDECESSOR_MEMBER_RELEASE
      : completeSignalPredecessor
        ? NFL_COMPLETE_SIGNAL_PREDECESSOR_MEMBER_RELEASE
      : winnerCoverPredecessor
        ? NFL_WINNER_COVER_PREDECESSOR_MEMBER_RELEASE
      : nuancedReaderPredecessor
        ? NFL_NUANCED_READER_PREDECESSOR_MEMBER_RELEASE
      : unifiedTotalPredecessor
        ? NFL_UNIFIED_TOTAL_PREDECESSOR_MEMBER_RELEASE
      : twoSourcePrevious
        ? NFL_TWO_SOURCE_PREVIOUS_MEMBER_RELEASE
      : threeStatePrevious || fullMarketTrailPrevious || currentMarketCyclePrevious || personnelCoveragePrevious
        ? NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE
      : foundationalPrevious
        ? NFL_FOUNDATIONAL_PREVIOUS_MEMBER_RELEASE
      : personnelEligibilityPrevious
        ? NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_MEMBER_RELEASE
      : personnelPrevious
        ? NFL_PERSONNEL_PREVIOUS_MEMBER_RELEASE
      : professionalPrevious
        ? NFL_PROFESSIONAL_PREVIOUS_MEMBER_RELEASE
      : marketStatePrevious
        ? NFL_MARKET_STATE_PREVIOUS_MEMBER_RELEASE
      : namedSequenceReleasePrevious
        ? NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_MEMBER_RELEASE
      : namedSequencePrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE
      : exactQuoteLabelPrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE
      : spreadGradePrevious
        ? NFL_SPREAD_GRADE_PREVIOUS_MEMBER_RELEASE
      : jointMoneylinePrevious
        ? NFL_JOINT_MONEYLINE_PREVIOUS_MEMBER_RELEASE
      : marketMarriagePrevious
        ? NFL_MARKET_MARRIAGE_PREVIOUS_MEMBER_RELEASE
      : pressureDirectionPrevious
        ? NFL_PRESSURE_DIRECTION_PREVIOUS_MEMBER_RELEASE
      : currentSeasonPrevious
        ? NFL_CURRENT_SEASON_PREVIOUS_MEMBER_RELEASE
      : rawSignalPrevious
        ? NFL_RAW_SIGNAL_PREVIOUS_MEMBER_RELEASE
      : scorePrevious
        ? NFL_SCORE_PREVIOUS_MEMBER_RELEASE
      : nonpushPrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE
      : openingDirectionPrevious
        ? NFL_OPENING_DIRECTION_PREVIOUS_MEMBER_RELEASE
      : lockedTransitionPrevious
        ? NFL_LOCKED_TRANSITION_PREVIOUS_MEMBER_RELEASE
      : mlTotalPrevious
        ? NFL_ML_TOTAL_PREVIOUS_MEMBER_RELEASE
      : injuryPaginationPrevious
        ? NFL_INJURY_PAGINATION_PREVIOUS_MEMBER_RELEASE
        : onePointPrevious
          ? NFL_ONE_POINT_PREVIOUS_MEMBER_RELEASE
          : openingFollowUpPrevious || predictionOwnedPrevious
            ? NFL_OPENING_FOLLOW_UP_PREVIOUS_MEMBER_RELEASE
            : NFL_PREVIOUS_MEMBER_RELEASE,
    current
      ? NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE
      : namedPricePredecessor
        ? NFL_NAMED_PRICE_PREDECESSOR_DECISION_RELEASE
      : completeSignalPredecessor
        ? NFL_COMPLETE_SIGNAL_PREDECESSOR_DECISION_RELEASE
      : winnerCoverPredecessor
        ? NFL_WINNER_COVER_PREDECESSOR_DECISION_RELEASE
      : nuancedReaderPredecessor
        ? NFL_NUANCED_READER_PREDECESSOR_DECISION_RELEASE
      : unifiedTotalPredecessor
        ? NFL_UNIFIED_TOTAL_PREDECESSOR_DECISION_RELEASE
      : twoSourcePrevious
        ? NFL_TWO_SOURCE_PREVIOUS_DECISION_RELEASE
      : threeStatePrevious || fullMarketTrailPrevious || currentMarketCyclePrevious || personnelCoveragePrevious
        ? NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE
      : foundationalPrevious
        ? NFL_FOUNDATIONAL_PREVIOUS_DECISION_RELEASE
      : personnelEligibilityPrevious
        ? NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_DECISION_RELEASE
      : personnelPrevious
        ? NFL_PERSONNEL_PREVIOUS_DECISION_RELEASE
      : professionalPrevious
        ? NFL_PROFESSIONAL_PREVIOUS_DECISION_RELEASE
      : marketStatePrevious
        ? NFL_MARKET_STATE_PREVIOUS_DECISION_RELEASE
      : namedSequenceReleasePrevious
        ? NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_DECISION_RELEASE
      : namedSequencePrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE
      : exactQuoteLabelPrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE
      : spreadGradePrevious
        ? NFL_SPREAD_GRADE_PREVIOUS_DECISION_RELEASE
      : jointMoneylinePrevious
        ? NFL_JOINT_MONEYLINE_PREVIOUS_DECISION_RELEASE
      : marketMarriagePrevious
        ? NFL_MARKET_MARRIAGE_PREVIOUS_DECISION_RELEASE
      : pressureDirectionPrevious
        ? NFL_PRESSURE_DIRECTION_PREVIOUS_DECISION_RELEASE
      : currentSeasonPrevious
        ? NFL_CURRENT_SEASON_PREVIOUS_DECISION_RELEASE
      : rawSignalPrevious
        ? NFL_RAW_SIGNAL_PREVIOUS_DECISION_RELEASE
      : scorePrevious
        ? NFL_SCORE_PREVIOUS_DECISION_RELEASE
      : nonpushPrevious
        ? NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE
      : openingDirectionPrevious
        ? NFL_OPENING_DIRECTION_PREVIOUS_DECISION_RELEASE
      : lockedTransitionPrevious
        ? NFL_LOCKED_TRANSITION_PREVIOUS_DECISION_RELEASE
      : mlTotalPrevious
        ? NFL_ML_TOTAL_PREVIOUS_DECISION_RELEASE
      : injuryPaginationPrevious
        ? NFL_INJURY_PAGINATION_PREVIOUS_DECISION_RELEASE
        : onePointPrevious
          ? NFL_ONE_POINT_PREVIOUS_DECISION_RELEASE
          : openingFollowUpPrevious || predictionOwnedPrevious
            ? NFL_OPENING_FOLLOW_UP_PREVIOUS_DECISION_RELEASE
            : NFL_PREVIOUS_DECISION_RELEASE,
  ].join("::");
}

function nflForwardMemberSnapshotKeyForPreviousCurrentDecision(input: { season: number; week: number }): string {
  return [
    "nfl",
    "daily-edge",
    input.season,
    input.week,
    NFL_PERSONNEL_PREVIOUS_SNAPSHOT_RELEASE,
    NFL_PERSONNEL_PREVIOUS_FIXTURE_RELEASE,
    NFL_PERSONNEL_PREVIOUS_MEMBER_RELEASE,
    NFL_PRICE_TIER_PREVIOUS_DECISION_RELEASE,
  ].join("::");
}

export function buildNflForwardMemberSnapshot(input: {
  fixture: NflWeekOneHeldMemberFixture;
  season: number;
  week: number;
  publishedAt: string;
}): NflForwardMemberSnapshot {
  const sourceChecksum = input.fixture.provenance.sourceChecksum;
  if (input.fixture.heldMemberFixtureRelease !== NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE) {
    throw new Error("NFL compact member snapshot fixture release mismatch.");
  }
  if (input.fixture.sport !== "nfl" || input.fixture.snapshot.sport !== "nfl") {
    throw new Error("NFL compact member snapshot must be NFL-scoped.");
  }
  if (input.fixture.week.week !== input.week || input.fixture.snapshot.games.length === 0) {
    throw new Error("NFL compact member snapshot week or slate is invalid.");
  }
  if (input.fixture.snapshot.games.some((game) => Object.values(game.markets).length !== 3)) {
    throw new Error("NFL compact member snapshot contains an incomplete market contract.");
  }
  if (!/^[a-f0-9]{64}$/.test(sourceChecksum)) {
    throw new Error("NFL compact member snapshot source checksum is invalid.");
  }
  const publishedAt = checkedPublicationClock(input.fixture.capturedAt, input.publishedAt);

  return {
    snapshotRelease: NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE,
    evidenceRelease: NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
    memberRelease: NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE,
    decisionRelease: NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE,
    fixtureRelease: NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE,
    season: input.season,
    week: input.week,
    sourceCapturedAt: input.fixture.capturedAt,
    publishedAt,
    sourceChecksum,
    fixture: input.fixture,
  };
}

export async function writeNflForwardMemberSnapshot(input: {
  client: SupabaseClient;
  snapshot: NflForwardMemberSnapshot;
}): Promise<{ ok: true; snapshotKey: string } | { ok: false; snapshotKey: string; error: string }> {
  if (input.snapshot.snapshotRelease !== NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE) {
    throw new Error("Only a newly built current NFL snapshot may be published; legacy snapshots are read-only.");
  }
  checkedPublicationClock(input.snapshot.sourceCapturedAt, input.snapshot.publishedAt);
  const snapshotKey = nflForwardMemberSnapshotKey(input.snapshot);
  const now = Date.parse(input.snapshot.publishedAt);
  const { error } = await input.client
    .from("lab_response_snapshots")
    .upsert({
      snapshot_key: snapshotKey,
      kind: "daily_edge",
      sport: "nfl",
      slate_date: input.snapshot.fixture.snapshot.date,
      payload: input.snapshot,
      payload_version: NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE,
      source: "nfl_forward_evidence_writer",
      generated_at: input.snapshot.publishedAt,
      expires_at: new Date(now + SNAPSHOT_TTL_MS).toISOString(),
      stale_until: new Date(now + SNAPSHOT_STALE_MS).toISOString(),
      updated_at: input.snapshot.publishedAt,
    }, { onConflict: "snapshot_key" });

  if (error) {
    return { ok: false, snapshotKey, error: error.message };
  }
  return { ok: true, snapshotKey };
}

export async function readNflForwardMemberSnapshot(input: {
  client: SupabaseClient;
  season: number;
  week: number;
  now?: string;
}): Promise<NflForwardMemberSnapshot | null> {
  const now = input.now ? new Date(input.now).toISOString() : new Date().toISOString();
  const snapshotKeys = [...new Set([
    nflForwardMemberSnapshotKeyForRelease(input, NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE),
    nflForwardMemberSnapshotKeyForRelease(input, NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.snapshot),
    nflForwardMemberSnapshotKeyForRelease(input, NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.snapshot),
    nflForwardMemberSnapshotKeyForRelease(input, NFL_KNOWN_STARTER_PREDECESSOR.snapshot),
    nflForwardMemberSnapshotKeyForRelease(input, NFL_PUBLICATION_CLOCK_PREDECESSOR.snapshot),
    nflForwardMemberSnapshotKeyForPreviousCurrentDecision(input),
    ...NFL_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASES.map((release) =>
      nflForwardMemberSnapshotKeyForRelease(input, release)),
  ])];
  for (const snapshotKey of snapshotKeys) {
    const { data, error } = await input.client
      .from("lab_response_snapshots")
      .select("payload,generated_at,expires_at,stale_until")
      .eq("snapshot_key", snapshotKey)
      .maybeSingle();
    if (error) {
      if (TABLE_MISSING_RE.test(error.message)) return null;
      throw new Error(`NFL compact member snapshot read failed: ${error.message}`);
    }
    if (!data) continue;
    const snapshot = validateNflForwardMemberSnapshot((data as SnapshotRow).payload, input);
    if (!snapshot || Date.parse(now) - Date.parse(snapshot.publishedAt) > SNAPSHOT_CONTINUITY_MS) continue;
    return snapshot;
  }
  return null;
}

export function auditNflForwardMemberSnapshot(input: {
  snapshot: NflForwardMemberSnapshot;
  now?: Date;
}): NflForwardMemberSnapshotAudit {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();
  const games = input.snapshot.fixture.snapshot.games;
  const markets = games.flatMap((game) => [
    game.markets.moneyline,
    game.markets.total,
    game.markets.first_inning,
  ]);
  // The collector now refreshes every unlocked game hourly. Auditing a
  // six-hour far-window here would let a compact republish hide a stalled
  // provider collection, so health uses one source-age contract everywhere.
  const maximumSourceAgeMinutes = 90;
  const ageMinutes = (value: string): number | null => {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? Math.max(0, (nowMs - parsed) / 60_000) : null;
  };
  const sourceAgeMinutes = ageMinutes(input.snapshot.sourceCapturedAt);
  const publishedAgeMinutes = ageMinutes(input.snapshot.publishedAt);
  const pricedMarkets = markets.filter((market) => Number.isFinite(market.currentPriceAmerican)).length;
  const openingTrailGames = games.filter((game) => [
    game.markets.moneyline,
    game.markets.total,
    game.markets.first_inning,
  ].every((market) => Array.isArray(market.oddsTrail)
    && market.oddsTrail.some((point) => point.label === "open" || point.label === "first")
    && market.oddsTrail.some((point) => point.label === "current" || point.label === "locked"))).length;
  const minimumPriceObservations = markets.length
    ? Math.min(...markets.map((market) => market.oddsTrail?.length ?? 0))
    : 0;
  const grades = markets.reduce<Record<string, number>>((counts, market) => {
    const grade = market.verdict?.label ?? "Missing";
    counts[grade] = (counts[grade] ?? 0) + 1;
    return counts;
  }, {});
  const critical = [
    games.length === 0 ? "weekly slate is empty" : null,
    markets.length !== games.length * 3 ? `market contract is ${markets.length}/${games.length * 3}` : null,
    pricedMarkets !== markets.length ? `current-price coverage is ${pricedMarkets}/${markets.length}` : null,
    openingTrailGames !== games.length ? `Opening/current trail coverage is ${openingTrailGames}/${games.length}` : null,
    minimumPriceObservations < 2 ? `minimum same-book price observations is ${minimumPriceObservations}/2` : null,
    sourceAgeMinutes === null || sourceAgeMinutes > maximumSourceAgeMinutes
      ? `provider snapshot age is ${sourceAgeMinutes === null ? "invalid" : `${sourceAgeMinutes.toFixed(1)}m`}`
      : null,
    publishedAgeMinutes === null || publishedAgeMinutes > 60
      ? `compact member snapshot age is ${publishedAgeMinutes === null ? "invalid" : `${publishedAgeMinutes.toFixed(1)}m`}`
      : null,
    (grades.Missing ?? 0) > 0 ? `${grades.Missing} markets are missing a play grade` : null,
  ].filter((value): value is string => value !== null);
  const flatBoardWarning = nflFlatBoardWarning({ grades, predictions: markets.length });
  const warnings = flatBoardWarning ? [flatBoardWarning] : [];
  return {
    healthy: critical.length === 0,
    critical,
    warnings,
    metrics: {
      games: games.length,
      predictions: markets.length,
      pricedMarkets,
      openingTrailGames,
      minimumPriceObservations,
      sourceAgeMinutes,
      publishedAgeMinutes,
      maximumSourceAgeMinutes,
      grades,
    },
  };
}

/** New publications cannot predate their input. Legacy records keep their original clocks. */
function checkedPublicationClock(sourceCapturedAt: string, publishedAt: string): string {
  const source = Date.parse(sourceCapturedAt), publication = Date.parse(publishedAt);
  if (!Number.isFinite(source) || !Number.isFinite(publication) || publication < source) {
    throw new Error("NFL publication must have a valid clock at or after its source capture.");
  }
  return new Date(publication).toISOString();
}

function validateNflForwardMemberSnapshot(
  value: unknown,
  expected: { season: number; week: number },
): NflForwardMemberSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const snapshot = value as Partial<NflForwardMemberSnapshot>;
  const memberRelease = snapshot.memberRelease as string | undefined;
  const decisionRelease = snapshot.decisionRelease as string | undefined;
  const fixtureRelease = snapshot.fixtureRelease as string | undefined;
  const heldMemberFixtureRelease = snapshot.fixture?.heldMemberFixtureRelease as string | undefined;
  const independentAxesPredecessorContract =
    memberRelease === NFL_INDEPENDENT_AXES_PREDECESSOR.member &&
    decisionRelease === NFL_INDEPENDENT_AXES_PREDECESSOR.decision &&
    fixtureRelease === NFL_INDEPENDENT_AXES_PREDECESSOR.fixture &&
    heldMemberFixtureRelease === NFL_INDEPENDENT_AXES_PREDECESSOR.fixture;
  const currentContract =
    (memberRelease === NFL_V1_ACTIONABLE_GRADE_MEMBER_RELEASE &&
    decisionRelease === NFL_V1_ACTIONABLE_GRADE_DECISION_RELEASE &&
    fixtureRelease === NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_WEEK_ONE_HELD_MEMBER_FIXTURE_RELEASE) ||
    (memberRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.member &&
      decisionRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.decision &&
      fixtureRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.fixture) ||
    (memberRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.member &&
      decisionRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.decision &&
      fixtureRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.fixture) ||
    (memberRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.member &&
      decisionRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.decision &&
      fixtureRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.fixture) ||
    (memberRelease === NFL_KNOWN_STARTER_PREDECESSOR.member &&
      decisionRelease === NFL_KNOWN_STARTER_PREDECESSOR.decision &&
      fixtureRelease === NFL_KNOWN_STARTER_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_KNOWN_STARTER_PREDECESSOR.fixture) ||
    (memberRelease === NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.member &&
      decisionRelease === NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.decision &&
      fixtureRelease === NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_EXACT_PLAYER_AVAILABILITY_PREDECESSOR.fixture) ||
    (memberRelease === NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.member &&
      decisionRelease === NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.decision &&
      fixtureRelease === NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_QUARTERBACK_CONTINUITY_PREDECESSOR.fixture) ||
    (memberRelease === NFL_OUTCOME_VALUE_PREDECESSOR.member &&
      decisionRelease === NFL_OUTCOME_VALUE_PREDECESSOR.decision &&
      fixtureRelease === NFL_OUTCOME_VALUE_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_OUTCOME_VALUE_PREDECESSOR.fixture) ||
    (memberRelease === NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.member &&
      decisionRelease === NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.decision &&
      fixtureRelease === NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_SOURCE_REACTION_HEALTH_PREDECESSOR.fixture) ||
    (memberRelease === NFL_CURRENT_GAME_STARTER_PREDECESSOR.member &&
      decisionRelease === NFL_CURRENT_GAME_STARTER_PREDECESSOR.decision &&
      fixtureRelease === NFL_CURRENT_GAME_STARTER_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_CURRENT_GAME_STARTER_PREDECESSOR.fixture) ||
    (memberRelease === NFL_CONVICTION_CAP_PREDECESSOR.member &&
      decisionRelease === NFL_CONVICTION_CAP_PREDECESSOR.decision &&
      fixtureRelease === NFL_CONVICTION_CAP_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_CONVICTION_CAP_PREDECESSOR.fixture) ||
    independentAxesPredecessorContract ||
    (memberRelease === NFL_PMF_MEAN_PREDECESSOR.member &&
      decisionRelease === NFL_PMF_MEAN_PREDECESSOR.decision &&
      fixtureRelease === NFL_PMF_MEAN_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_PMF_MEAN_PREDECESSOR.fixture) ||
    (memberRelease === NFL_UNCHANGED_ML_PREDECESSOR.member &&
      decisionRelease === NFL_UNCHANGED_ML_PREDECESSOR.decision &&
      fixtureRelease === NFL_UNCHANGED_ML_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_UNCHANGED_ML_PREDECESSOR.fixture) ||
    (memberRelease === NFL_ROUNDING_PRESSURE_PREDECESSOR.member &&
      decisionRelease === NFL_ROUNDING_PRESSURE_PREDECESSOR.decision &&
      fixtureRelease === NFL_ROUNDING_PRESSURE_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_ROUNDING_PRESSURE_PREDECESSOR.fixture) ||
    (memberRelease === NFL_MARKET_CONVICTION_PREDECESSOR.member &&
      decisionRelease === NFL_MARKET_CONVICTION_PREDECESSOR.decision &&
      fixtureRelease === NFL_MARKET_CONVICTION_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_MARKET_CONVICTION_PREDECESSOR.fixture) ||
    (memberRelease === NFL_SOURCE_QUALIFIED_PREDECESSOR.member &&
      decisionRelease === NFL_SOURCE_QUALIFIED_PREDECESSOR.decision &&
      fixtureRelease === NFL_SOURCE_QUALIFIED_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_SOURCE_QUALIFIED_PREDECESSOR.fixture) ||
    (memberRelease === NFL_LOCK_CONTINUITY_PREDECESSOR.member &&
      decisionRelease === NFL_LOCK_CONTINUITY_PREDECESSOR.decision &&
      fixtureRelease === NFL_LOCK_CONTINUITY_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_LOCK_CONTINUITY_PREDECESSOR.fixture) ||
    (memberRelease === NFL_RELATIVE_INNOVATION_PREDECESSOR.member &&
      decisionRelease === NFL_RELATIVE_INNOVATION_PREDECESSOR.decision &&
      fixtureRelease === NFL_RELATIVE_INNOVATION_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_RELATIVE_INNOVATION_PREDECESSOR.fixture) ||
    (memberRelease === NFL_MOVEMENT_CONTRACT_PREDECESSOR.member &&
      decisionRelease === NFL_MOVEMENT_CONTRACT_PREDECESSOR.decision &&
      fixtureRelease === NFL_MOVEMENT_CONTRACT_PREDECESSOR.fixture &&
      heldMemberFixtureRelease === NFL_MOVEMENT_CONTRACT_PREDECESSOR.fixture);
  const namedPricePredecessorContract =
    memberRelease === NFL_NAMED_PRICE_PREDECESSOR_MEMBER_RELEASE &&
    decisionRelease === NFL_NAMED_PRICE_PREDECESSOR_DECISION_RELEASE &&
    fixtureRelease === NFL_NAMED_PRICE_PREDECESSOR_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_NAMED_PRICE_PREDECESSOR_FIXTURE_RELEASE;
  const completeSignalPredecessorContract =
    memberRelease === NFL_COMPLETE_SIGNAL_PREDECESSOR_MEMBER_RELEASE &&
    decisionRelease === NFL_COMPLETE_SIGNAL_PREDECESSOR_DECISION_RELEASE &&
    fixtureRelease === NFL_COMPLETE_SIGNAL_PREDECESSOR_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_COMPLETE_SIGNAL_PREDECESSOR_FIXTURE_RELEASE;
  const winnerCoverPredecessorContract =
    memberRelease === NFL_WINNER_COVER_PREDECESSOR_MEMBER_RELEASE &&
    decisionRelease === NFL_WINNER_COVER_PREDECESSOR_DECISION_RELEASE &&
    fixtureRelease === NFL_WINNER_COVER_PREDECESSOR_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_WINNER_COVER_PREDECESSOR_FIXTURE_RELEASE;
  const nuancedReaderPredecessorContract =
    memberRelease === NFL_NUANCED_READER_PREDECESSOR_MEMBER_RELEASE &&
    decisionRelease === NFL_NUANCED_READER_PREDECESSOR_DECISION_RELEASE &&
    fixtureRelease === NFL_NUANCED_READER_PREDECESSOR_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_NUANCED_READER_PREDECESSOR_FIXTURE_RELEASE;
  const unifiedTotalPredecessorContract =
    memberRelease === NFL_UNIFIED_TOTAL_PREDECESSOR_MEMBER_RELEASE &&
    decisionRelease === NFL_UNIFIED_TOTAL_PREDECESSOR_DECISION_RELEASE &&
    fixtureRelease === NFL_UNIFIED_TOTAL_PREDECESSOR_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_UNIFIED_TOTAL_PREDECESSOR_FIXTURE_RELEASE;
  const twoSourcePreviousContract =
    memberRelease === NFL_TWO_SOURCE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_TWO_SOURCE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_TWO_SOURCE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_TWO_SOURCE_PREVIOUS_FIXTURE_RELEASE;
  const threeStatePreviousContract =
    memberRelease === NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_THREE_STATE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_THREE_STATE_PREVIOUS_FIXTURE_RELEASE;
  const fullMarketTrailPreviousContract =
    memberRelease === NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_FULL_MARKET_TRAIL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_FULL_MARKET_TRAIL_PREVIOUS_FIXTURE_RELEASE;
  const currentMarketCyclePreviousContract =
    memberRelease === NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_CURRENT_MARKET_CYCLE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_CURRENT_MARKET_CYCLE_PREVIOUS_FIXTURE_RELEASE;
  const personnelCoveragePreviousContract =
    memberRelease === NFL_THREE_STATE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_THREE_STATE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PERSONNEL_COVERAGE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PERSONNEL_COVERAGE_PREVIOUS_FIXTURE_RELEASE;
  const foundationalPreviousContract =
    memberRelease === NFL_FOUNDATIONAL_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_FOUNDATIONAL_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_FOUNDATIONAL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_FOUNDATIONAL_PREVIOUS_FIXTURE_RELEASE;
  const personnelEligibilityPreviousContract =
    memberRelease === NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PERSONNEL_ELIGIBILITY_PREVIOUS_FIXTURE_RELEASE;
  const personnelPreviousContract =
    memberRelease === NFL_PERSONNEL_PREVIOUS_MEMBER_RELEASE &&
    (decisionRelease === NFL_PERSONNEL_PREVIOUS_DECISION_RELEASE ||
      decisionRelease === NFL_PRICE_TIER_PREVIOUS_DECISION_RELEASE) &&
    fixtureRelease === NFL_PERSONNEL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PERSONNEL_PREVIOUS_FIXTURE_RELEASE;
  const professionalPreviousContract =
    memberRelease === NFL_PROFESSIONAL_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_PROFESSIONAL_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PROFESSIONAL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PROFESSIONAL_PREVIOUS_FIXTURE_RELEASE;
  const marketStatePreviousContract =
    memberRelease === NFL_MARKET_STATE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_MARKET_STATE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_MARKET_STATE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_MARKET_STATE_PREVIOUS_FIXTURE_RELEASE;
  const namedSequenceReleasePreviousContract =
    memberRelease === NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_NAMED_SEQUENCE_RELEASE_PREVIOUS_FIXTURE_RELEASE;
  const namedSequencePreviousContract =
    memberRelease === NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_NAMED_SEQUENCE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_NAMED_SEQUENCE_PREVIOUS_FIXTURE_RELEASE;
  const exactQuoteLabelPreviousContract =
    memberRelease === NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_EXACT_QUOTE_LABEL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_EXACT_QUOTE_LABEL_PREVIOUS_FIXTURE_RELEASE;
  const spreadGradePreviousContract =
    memberRelease === NFL_SPREAD_GRADE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_SPREAD_GRADE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_SPREAD_GRADE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_SPREAD_GRADE_PREVIOUS_FIXTURE_RELEASE;
  const jointMoneylinePreviousContract =
    memberRelease === NFL_JOINT_MONEYLINE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_JOINT_MONEYLINE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_JOINT_MONEYLINE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_JOINT_MONEYLINE_PREVIOUS_FIXTURE_RELEASE;
  const marketMarriagePreviousContract =
    memberRelease === NFL_MARKET_MARRIAGE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_MARKET_MARRIAGE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_MARKET_MARRIAGE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_MARKET_MARRIAGE_PREVIOUS_FIXTURE_RELEASE;
  const paidScorePreviousContract =
    memberRelease === NFL_PAID_SCORE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_PAID_SCORE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PAID_SCORE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PAID_SCORE_PREVIOUS_FIXTURE_RELEASE;
  const pressureDirectionPreviousContract =
    memberRelease === NFL_PRESSURE_DIRECTION_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_PRESSURE_DIRECTION_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PRESSURE_DIRECTION_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PRESSURE_DIRECTION_PREVIOUS_FIXTURE_RELEASE;
  const currentSeasonPreviousContract =
    memberRelease === NFL_CURRENT_SEASON_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_CURRENT_SEASON_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_CURRENT_SEASON_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_CURRENT_SEASON_PREVIOUS_FIXTURE_RELEASE;
  const rawSignalPreviousContract =
    memberRelease === NFL_RAW_SIGNAL_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_RAW_SIGNAL_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_RAW_SIGNAL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_RAW_SIGNAL_PREVIOUS_FIXTURE_RELEASE;
  const scorePreviousContract =
    memberRelease === NFL_SCORE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_SCORE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_SCORE_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_SCORE_PREVIOUS_FIXTURE_RELEASE;
  const nonpushPreviousContract =
    memberRelease === NFL_NAMED_SEQUENCE_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_NAMED_SEQUENCE_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_NONPUSH_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_NONPUSH_PREVIOUS_FIXTURE_RELEASE;
  const openingDirectionPreviousContract =
    memberRelease === NFL_OPENING_DIRECTION_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_OPENING_DIRECTION_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_OPENING_DIRECTION_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_OPENING_DIRECTION_PREVIOUS_FIXTURE_RELEASE;
  const lockedTransitionPreviousContract =
    memberRelease === NFL_LOCKED_TRANSITION_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_LOCKED_TRANSITION_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_LOCKED_TRANSITION_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_LOCKED_TRANSITION_PREVIOUS_FIXTURE_RELEASE;
  const mlTotalPreviousContract =
    memberRelease === NFL_ML_TOTAL_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_ML_TOTAL_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_ML_TOTAL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_ML_TOTAL_PREVIOUS_FIXTURE_RELEASE;
  const injuryPaginationPreviousContract =
    memberRelease === NFL_INJURY_PAGINATION_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_INJURY_PAGINATION_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_INJURY_PAGINATION_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_INJURY_PAGINATION_PREVIOUS_FIXTURE_RELEASE;
  const onePointPreviousContract =
    memberRelease === NFL_ONE_POINT_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_ONE_POINT_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_ONE_POINT_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_ONE_POINT_PREVIOUS_FIXTURE_RELEASE;
  const openingFollowUpPreviousContract =
    memberRelease === NFL_OPENING_FOLLOW_UP_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_OPENING_FOLLOW_UP_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === "nfl_weekly_member_fixture_2026_09_15_r19_verified_first_observation" &&
    heldMemberFixtureRelease === "nfl_weekly_member_fixture_2026_09_15_r19_verified_first_observation";
  const predictionOwnedPreviousContract =
    memberRelease === NFL_OPENING_FOLLOW_UP_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_OPENING_FOLLOW_UP_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PREDICTION_OWNED_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PREDICTION_OWNED_PREVIOUS_FIXTURE_RELEASE;
  const previousContract =
    memberRelease === NFL_PREVIOUS_MEMBER_RELEASE &&
    decisionRelease === NFL_PREVIOUS_DECISION_RELEASE &&
    fixtureRelease === NFL_PREVIOUS_FIXTURE_RELEASE &&
    heldMemberFixtureRelease === NFL_PREVIOUS_FIXTURE_RELEASE;
  if (
    ![NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE, ...NFL_FORWARD_PREVIOUS_MEMBER_SNAPSHOT_RELEASES].includes(snapshot.snapshotRelease as typeof NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE) ||
    snapshot.evidenceRelease !== NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE ||
    (!currentContract && !namedPricePredecessorContract && !completeSignalPredecessorContract && !winnerCoverPredecessorContract && !nuancedReaderPredecessorContract && !unifiedTotalPredecessorContract && !twoSourcePreviousContract && !threeStatePreviousContract && !fullMarketTrailPreviousContract && !currentMarketCyclePreviousContract && !personnelCoveragePreviousContract && !foundationalPreviousContract && !personnelEligibilityPreviousContract && !personnelPreviousContract && !professionalPreviousContract && !marketStatePreviousContract && !namedSequenceReleasePreviousContract && !namedSequencePreviousContract && !exactQuoteLabelPreviousContract && !spreadGradePreviousContract && !jointMoneylinePreviousContract && !marketMarriagePreviousContract && !paidScorePreviousContract && !pressureDirectionPreviousContract && !currentSeasonPreviousContract && !rawSignalPreviousContract && !scorePreviousContract && !nonpushPreviousContract && !openingDirectionPreviousContract && !lockedTransitionPreviousContract && !mlTotalPreviousContract && !injuryPaginationPreviousContract && !onePointPreviousContract && !openingFollowUpPreviousContract && !predictionOwnedPreviousContract && !previousContract) ||
    snapshot.season !== expected.season ||
    snapshot.week !== expected.week ||
    snapshot.fixture?.week?.week !== expected.week ||
    snapshot.fixture?.sport !== "nfl" ||
    snapshot.fixture?.snapshot?.sport !== "nfl" ||
    snapshot.fixture?.snapshot?.games?.length === 0 ||
    snapshot.fixture?.capturedAt !== snapshot.sourceCapturedAt ||
    snapshot.fixture?.provenance?.sourceChecksum !== snapshot.sourceChecksum ||
    !Number.isFinite(Date.parse(snapshot.sourceCapturedAt ?? "")) ||
    !Number.isFinite(Date.parse(snapshot.publishedAt ?? "")) ||
    ((snapshot.snapshotRelease === NFL_FORWARD_MEMBER_SNAPSHOT_RELEASE ||
      snapshot.snapshotRelease === NFL_CURRENT_PRICE_RECEIPT_PREDECESSOR.snapshot ||
      snapshot.snapshotRelease === NFL_COMPLETE_TOTAL_CONTEXT_PREDECESSOR.snapshot ||
      snapshot.snapshotRelease === NFL_VERIFIED_INJURY_FALLBACK_PREDECESSOR.snapshot ||
      snapshot.snapshotRelease === NFL_KNOWN_STARTER_PREDECESSOR.snapshot) &&
      Date.parse(snapshot.publishedAt!) < Date.parse(snapshot.sourceCapturedAt!)) ||
    !/^[a-f0-9]{64}$/.test(snapshot.sourceChecksum ?? "")
  ) {
    return null;
  }
  return snapshot as NflForwardMemberSnapshot;
}
