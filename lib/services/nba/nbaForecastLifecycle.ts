import type { NbaDailyEdgeGameDto } from "./buildNbaDailyEdgeDto";
import {
  applyNbaLockedMemberSnapshotPrecedence,
  applyNbaRetainedPregameSnapshotPrecedence,
  type NbaLockedMemberRecord,
} from "./nbaLockedMemberSnapshot";

export const NBA_FORECAST_LIFECYCLE_RELEASE =
  "nba_forecast_lifecycle_2026_12_13_r1_original_before_model" as const;

/** Restore an original frozen game before evaluating any new pregame model.
 * An early game's strict source clock must not block the rest of the slate.
 * Missing originals never authorize a new late forecast or lock. */
export function resolveNbaForecastLifecycle(args: {
  externalId: number;
  tip: string | null;
  now: Date;
  dbIdByExternalId: ReadonlyMap<number, number>;
  rows: readonly NbaLockedMemberRecord[];
}): { kind: "forecast" } | { kind: "retained"; game: NbaDailyEdgeGameDto } | { kind: "unavailable" } {
  const id = args.dbIdByExternalId.get(args.externalId);
  const hasLock = id !== undefined && args.rows.some(row => row.game_id === id && row.locked_at !== null);
  const tip = Date.parse(args.tip ?? "");
  if (!hasLock && Number.isFinite(tip) && args.now.getTime() < tip) return { kind: "forecast" };
  const placeholder = {
    game_external_id: args.externalId,
    tip_iso_utc: args.tip,
  } as NbaDailyEdgeGameDto;
  const locked = applyNbaLockedMemberSnapshotPrecedence({
    games: [placeholder], dbIdByExternalId: args.dbIdByExternalId, rows: args.rows,
  });
  const retained = applyNbaRetainedPregameSnapshotPrecedence({
    games: locked.games, dbIdByExternalId: args.dbIdByExternalId, rows: args.rows, now: args.now,
  });
  const game = retained.games[0];
  return game && game !== placeholder ? { kind: "retained", game } : { kind: "unavailable" };
}
