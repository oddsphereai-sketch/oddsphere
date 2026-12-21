export const CFB_CONDITIONAL_TOTAL_RELEASE = "cfb_conditional_total_2026_12_20_r5_sequential_reader" as const;
export const CFB_CONDITIONAL_TOTAL_CALIBRATION_RELEASE = "cfb_total_contract_calibration_2026_12_20_r5_sequential_reader" as const;
export const CFB_TOTAL_LEARNING_RELEASE = "cfb_total_learning_2026_12_20_r1_grade_clocked_gaussian" as const;
export const CFB_CONDITIONAL_TOTAL_SCIENTIFIC_HEAD_SHA256 = "844c723fe39549942d0723a0cdf6fe86c5d774db3d8cad73ae0f5237b498b997" as const;
export const CFB_CONDITIONAL_TOTAL_RUNTIME_HEAD_SHA256 = "0107205895430db6a8d8d828de229a6f09c185bb5ec410da76c2830ab305639c" as const;

/** Literal historical family; never reinterpret an R63 member lock as R64. */
export const CFB_TOTAL_R4_FAMILY = {
  decision: "cfb_v1_daily_edge_decision_2026_12_01_r63_conditional_total",
  model: "cfb_v1_professional_score_model_2026_12_01_r29_conditional_total",
  artifact: "cfb_v1_joint_score_runtime_2026_12_01_r30_conditional_total",
  distribution: "cfb_v1_professional_joint_distribution_2026_12_01_r27_conditional_total",
  probability: "cfb_v1_professional_joint_probability_2026_12_01_r31_conditional_total",
  representative: "cfb_v1_professional_reachable_score_2026_12_01_r27_conditional_total",
  production: "cfb_market_sharp_aware_production_2026_12_01_r45_conditional_total",
  conditional: "cfb_conditional_total_2026_12_01_r4_native_contract",
  calibration: "cfb_total_contract_calibration_2026_12_01_r4_native_contract",
  scientificHead: "627e0e1b1dba58017381ca0f367e1cd2a608182cfdf68fa259f589a86ab532d5",
  runtimeHead: "3b01eacde843931f3906862d093a8b6d514790c1f83d067998307fc7fffb8f1e",
  fixture: "cfb_v1_member_fixture_2026_12_01_r105_conditional_total",
  snapshot: "cfb_forward_member_snapshot_2026_12_01_r64_conditional_total",
  tracking: "cfb_official_tracking_record_2026_12_01_r55_conditional_total",
  publicContract: "cfb_market_sharp_public_outcome_contract_2026_12_01_r84_native_total_contract",
} as const;

/** Literal R64/R5 family: the original reader and native probability stay exact. */
export const CFB_TOTAL_R5_FAMILY = {
  decision: "cfb_v1_daily_edge_decision_2026_12_20_r64_sequential_total",
  model: "cfb_v1_professional_score_model_2026_12_20_r30_sequential_total",
  artifact: "cfb_v1_joint_score_runtime_2026_12_20_r31_sequential_total",
  distribution: "cfb_v1_professional_joint_distribution_2026_12_20_r28_sequential_total",
  probability: "cfb_v1_professional_joint_probability_2026_12_20_r32_sequential_total",
  representative: "cfb_v1_professional_reachable_score_2026_12_20_r28_sequential_total",
  production: "cfb_market_sharp_aware_production_2026_12_20_r46_sequential_total",
  conditional: "cfb_conditional_total_2026_12_20_r5_sequential_reader",
  calibration: "cfb_total_contract_calibration_2026_12_20_r5_sequential_reader",
  scientificHead: "844c723fe39549942d0723a0cdf6fe86c5d774db3d8cad73ae0f5237b498b997",
  runtimeHead: "0107205895430db6a8d8d828de229a6f09c185bb5ec410da76c2830ab305639c",
  fixture: "cfb_v1_member_fixture_2026_12_20_r106_sequential_total",
  snapshot: "cfb_forward_member_snapshot_2026_12_20_r65_sequential_total",
  tracking: "cfb_official_tracking_record_2026_12_20_r56_sequential_total",
  publicContract: "cfb_market_sharp_public_outcome_contract_2026_12_20_r85_sequential_total",
} as const;

/** Literal R65/R5 family; source and complete locked DTOs remain original. */
export const CFB_TOTAL_R65_FAMILY = {
  ...CFB_TOTAL_R5_FAMILY,
  decision: "cfb_v1_daily_edge_decision_2026_12_21_r65_resolved_margin_prices",
  model: "cfb_v1_professional_score_model_2026_12_21_r31_resolved_margin_prices",
  artifact: "cfb_v1_joint_score_runtime_2026_12_21_r32_resolved_margin_prices",
  distribution: "cfb_v1_professional_joint_distribution_2026_12_21_r29_resolved_margin_prices",
  probability: "cfb_v1_professional_joint_probability_2026_12_21_r33_resolved_margin_prices",
  representative: "cfb_v1_professional_reachable_score_2026_12_21_r29_resolved_margin_prices",
  production: "cfb_market_sharp_aware_production_2026_12_21_r47_resolved_margin_prices",
  fixture: "cfb_v1_member_fixture_2026_12_21_r107_locked_member_continuity",
  snapshot: "cfb_forward_member_snapshot_2026_12_21_r66_locked_member_continuity",
  tracking: "cfb_official_tracking_record_2026_12_21_r57_resolved_margin_prices",
  publicContract: "cfb_market_sharp_public_outcome_contract_2026_12_21_r86_resolved_margin_prices",
} as const;

export function cfbLegacyTotalFamily(decision: string) {
  return decision === CFB_TOTAL_R4_FAMILY.decision ? CFB_TOTAL_R4_FAMILY : decision === CFB_TOTAL_R5_FAMILY.decision ? CFB_TOTAL_R5_FAMILY : decision === CFB_TOTAL_R65_FAMILY.decision ? CFB_TOTAL_R65_FAMILY : null;
}
