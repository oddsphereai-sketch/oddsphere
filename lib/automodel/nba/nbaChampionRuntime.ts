export const NBA_JOINT_EVIDENCE_ENABLED=true;
export const NBA_JOINT_EVIDENCE_MODEL_RELEASE="nba_professional_unified_2026_12_22_r52_joint_winner_total" as const;
export const NBA_TOTAL_RELIABILITY_MODEL_RELEASE =
  "nba_professional_unified_2026_12_18_r51_continuous_total_reliability" as const;
export const NBA_MODEL_RELEASE = NBA_JOINT_EVIDENCE_MODEL_RELEASE;
export const NBA_PREVIOUS_MODEL_RELEASE = NBA_TOTAL_RELIABILITY_MODEL_RELEASE;
/** Exact compatible input-only predecessors; never an arbitrary release search. */
export const NBA_COMPATIBLE_KNOWLEDGE_MODEL_RELEASES = [NBA_PREVIOUS_MODEL_RELEASE,
  "nba_professional_unified_2026_12_15_r50_complete_game_learning",
  "nba_professional_unified_2026_12_15_r48_parent_receipt_feedback",
  "nba_professional_unified_2026_12_10_r47_split_source_integrity",
  "nba_professional_unified_2026_12_10_r46_pace_overtime_total",
  "nba_professional_unified_2026_12_04_r45_price_aware_total",
  "nba_professional_unified_2026_12_04_r44_conditional_margin",
  "nba_professional_unified_2026_12_02_r43_reference_strength_feedback",
  "nba_professional_unified_2026_12_01_r42_team_margin_residual",
  "nba_professional_unified_2026_12_01_r41_calibrated_total_feedback",
  "nba_professional_unified_2026_12_01_r40_market_relative_total",
  "nba_professional_unified_2026_11_23_r39_request_scoped_roster",
  "nba_professional_unified_2026_11_20_r38_event_scoped_split_evidence",
  "nba_professional_unified_2026_11_20_r37_event_scoped_evidence",
  "nba_professional_unified_2026_11_04_r36_paid_consumer_book_coverage",
  "nba_professional_unified_2026_11_04_r35_native_consumer_pairs",
  "nba_professional_unified_2026_11_04_r34_own_book_pressure"] as const;
export const NBA_MARKET_MARRIAGE_RELEASE =
  "nba_market_marriage_2026_12_22_r54_joint_winner_total" as const;
export const NBA_GRADE_POLICY_RELEASE =
  "nba_grade_policy_2026_11_06_r31_moneyline_wager_price_boundaries" as const;
export const NBA_PREDICTION_RECORD_RELEASE = NBA_MODEL_RELEASE;

export function assertNbaChampionRuntime(): void {
  if (NBA_PREDICTION_RECORD_RELEASE !== NBA_MODEL_RELEASE) {
    throw new Error("NBA runtime release mismatch");
  }
}

/** Downstream calibrations change final score laws; the pristine R15/rosterR2 input and
 * factual R7 knowledge epoch remain exactly the original R43 fingerprint. */
export const NBA_INDEPENDENT_INPUT_RELEASE="nba_professional_unified_2026_12_02_r43_reference_strength_feedback" as const;
