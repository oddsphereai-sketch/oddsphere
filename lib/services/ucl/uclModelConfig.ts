/** Shared released likelihood parameters; retained evidence uses the same
 * relevance horizon as observed goals. No independent aging configuration. */
export type UclModelConfig = {
  readonly halfLifeDays: number;
  readonly shrinkageMatches: number;
  readonly xgWeight: number;
  readonly dixonColesTau: number;
};

export const UCL_LEGACY_MODEL_CONFIG = {
  halfLifeDays: 365,
  shrinkageMatches: 4,
  xgWeight: 0.35,
  dixonColesTau: -0.1,
} as const;

/** R25 uses the paid chance-quality observations more strongly; missing xG
 * still falls back to the observed regulation goals, never a held forecast. */
export const UCL_MODEL_CONFIG = {
  ...UCL_LEGACY_MODEL_CONFIG,
  xgWeight: 0.65,
} as const;
