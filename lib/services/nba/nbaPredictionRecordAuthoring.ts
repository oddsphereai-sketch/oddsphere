export const NBA_PREDICTION_RECORD_WRITER_RELEASE =
  "nba_prediction_record_writer_2026_12_29_r4_unpriced_future_admission" as const;
export function isSupportedNbaPregameWriter(release:unknown):boolean {
  return release===NBA_PREDICTION_RECORD_WRITER_RELEASE||release==="nba_prediction_record_writer_2026_12_24_r3_atomic_game_scope"||release==="nba_prediction_record_writer_2026_12_22_r2_joint_contract"||release==="nba_prediction_record_writer_2026_12_05_r1_pregame_boundary";
}

/** All clocks are actual observations; never infer a pregame forecast from
 * the slate date or accept a post-tip fallback merely because no lock exists. */
export function nbaRecordAuthoringFailure(input: {
  tip: string | null | undefined;
  sourceAsOf: string | null | undefined;
  now: Date;
}): string | null {
  const tip = Date.parse(input.tip ?? "");
  const source = Date.parse(input.sourceAsOf ?? "");
  const now = input.now.getTime();
  if (![tip, source, now].every(Number.isFinite)) return "invalid or missing pregame clock";
  if (now >= tip) return "scheduled tip reached; preserve original records, do not reconstruct a missed lock";
  if (source >= tip || source > now) return "source capture is not an observed pregame forecast";
  return null;
}

