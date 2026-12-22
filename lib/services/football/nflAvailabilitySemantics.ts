/** Practice workload and game eligibility are different provider facts. */
export const NFL_PLAYER_STATUS_RECONCILIATION_RELEASE =
  "nfl_player_status_reconciliation_2026_12_22_r1_practice_designation_separation" as const;

export function isNflPracticeParticipation(value:string):boolean {
  const status=value.trim().toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
  return /^(did not participate|dnp|limited(?: participation| practice)?|lp|full(?: participation| practice)?|fp)$/.test(status);
}

export function isExplicitNflGameDesignation(value:string):boolean {
  return /^(out|o|doubtful|d|questionable|q|available|active|inactive|did not play|ir|injured reserve|pup|nfi|suspended)$/.test(
    value.trim().toLowerCase().replace(/[_-]+/g," "));
}
