import type { Sport } from "../types/domain/Sport";
import { currentSlateDate } from "../dates/slateDate";
import { LOCK_WINDOW_MINUTES_DEFAULT } from "../automodel/lockState";

export const PREGAME_SWEEP_COVERAGE_RELEASE =
  "pregame_sweep_coverage_2026_12_16_r1_all_utc" as const;

export type PregameCoverageWindow = {
  from: string;
  through: string;
  dates: string[];
  sports: readonly Sport[];
};

export type PregameCoveragePlan = {
  dates: string[];
  skip: boolean;
  reason: string;
  lookupError?: string;
};

/** Keep the original hours' behavior. New hours use one bounded fixture read
 * before acquiring writer leases or creating durable per-sport run logs. */
export async function planPregameSweepCoverage(opts: {
  now: Date;
  date: string;
  sports: readonly Sport[];
  lockOnly: boolean;
  dryRun: boolean;
  gateActive: boolean;
  explicitDate: boolean;
  lookup: (window: PregameCoverageWindow) => Promise<{
    dates: Array<string | null>;
    complete: boolean;
  }>;
}): Promise<PregameCoveragePlan> {
  const original = { dates: [opts.date], skip: false };
  if (!opts.lockOnly || opts.dryRun || !opts.gateActive || opts.explicitDate) {
    return { ...original, reason: "explicit_or_read_only_run" };
  }
  const hour = opts.now.getUTCHours();
  if (hour <= 2 || hour >= 14) {
    return { ...original, reason: "original_schedule_window" };
  }
  if (opts.sports.length === 0) {
    return { dates: [], skip: true, reason: "no_active_sports" };
  }
  const windowMs = LOCK_WINDOW_MINUTES_DEFAULT * 60_000;
  const horizon = new Date(opts.now.getTime() + windowMs);
  // A game just after Eastern midnight enters T-60 on the previous slate.
  const dates = [...new Set([opts.date, currentSlateDate("nba", horizon)])];
  try {
    const result = await opts.lookup({
      from: new Date(opts.now.getTime() - windowMs).toISOString(),
      through: horizon.toISOString(),
      dates,
      sports: opts.sports,
    });
    if (!result.complete || result.dates.some((date) => date === null || !dates.includes(date))) {
      throw new Error("Incomplete or invalid nearby-fixture lookup");
    }
    const dueDates = dates.filter((date) => result.dates.includes(date));
    return {
      dates: dueDates,
      skip: dueDates.length === 0,
      reason: dueDates.length ? "nearby_fixtures" : "no_nearby_fixtures",
    };
  } catch (error) {
    // A failed cheap read must never suppress the authoritative sweep.
    return {
      dates,
      skip: false,
      reason: "fixture_lookup_unavailable",
      lookupError: (error instanceof Error ? error.message : String(error)).slice(0, 500),
    };
  }
}
