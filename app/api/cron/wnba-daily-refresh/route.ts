/**
 * WNBA Phase 2 — state-aware WNBA daily-refresh cron.
 *
 * Full mode prepares today..+2 once daily. Intraday mode limits date-scoped
 * work to today's ET slate while preserving the same authoritative writer,
 * providers, model, tracking records, and member snapshot.
 *
 * Runs the DB-backed loop in order:
 *   1. seedWnbaGames    → upsert teams + games (sport='wnba') for today..+2
 *   2. refreshWnbaLines → Owls odds → lines / line_history / sharp_signals
 *                          + real tip times (games.game_date)
 *   3. runWnbaModel     → Elo+Platt + sharp-preferred decision → game_predictions
 *   4. buildWnbaPredictionRecords → prediction_records for tracking/audit
 *
 * Auth: cronHandler validates the CRON_SECRET bearer token. The route also
 * requires WNBA_CRON_ENABLED=true. Default OFF: when unset, the wrapper still
 * runs (lock + data_refresh_log) but the handler returns success immediately
 * with records_updated=0 and disabled:true — so the Vercel cron entry can land
 * without firing any writes until the flag is explicitly flipped.
 *
 * Safety: writes ONLY sport='wnba' rows; NEVER touches another sport. NEVER
 * overwrites a locked game_predictions row (runWnbaModel's locked guard) or a
 * locked prediction_records row (buildWnbaPredictionRecords locked guard). Does
 * NOT flip live:true. NEVER logs the API keys.
 */

import { cronHandler } from "@/lib/cron/runCron";
import { supabase } from "@/lib/db/supabase";
import { seedWnbaGames } from "@/lib/services/wnba/seedWnbaGames";
import { refreshWnbaLines } from "@/lib/services/wnba/refreshWnbaLines";
import { refreshWnbaPlaybookSplits } from "@/lib/services/wnba/refreshWnbaPlaybookSplits";
import { runWnbaModel } from "@/lib/services/wnba/runWnbaModel";
import { buildWnbaPredictionRecords } from "@/lib/services/wnba/buildWnbaPredictionRecords";
import { runScheduledMarketIntelligenceV2Collection } from "@/lib/services/marketIntelligenceV2/scheduledCollection";
import { addDaysToSlate, currentSlateDate } from "@/lib/dates/slateDate";
import { refreshDailyEdgeResponseSnapshot } from "@/lib/services/labResponseSnapshotWriter";
import { assertWnbaChampionRuntime } from "@/lib/automodel/wnbaChampionRuntime";
import {
  summarizeWnbaDailyRefreshErrors,
  type WnbaDailyRefreshStageError,
} from "@/lib/cron/wnbaDailyRefreshTelemetry";

const WNBA_CRON_ENV = "WNBA_CRON_ENABLED";
const WNBA_DAILY_REFRESH_RELEASE = "wnba_daily_refresh_schedule_2026_11_29_r3_empty_slate_history_guard";
export const maxDuration = 300;

function slateDateOffset(days: number): string {
  return addDaysToSlate(currentSlateDate("wnba"), days);
}

export async function GET(request: Request): Promise<Response> {
  const intraday = new URL(request.url).searchParams.get("intraday") === "true";
  return cronHandler(
    request,
    "wnba_daily_refresh",
    async () => {
      // ─── Gate 1: WNBA_CRON_ENABLED (default off → no writes) ───────
      if (process.env[WNBA_CRON_ENV] !== "true") {
        return { records_updated: 0, details: { disabled: true, reason: `${WNBA_CRON_ENV}!=true` } };
      }
      assertWnbaChampionRuntime();
      // ─── Gate 2: required keys (config errors, not data conditions) ─
      if (!process.env.BALLDONTLIE_API_KEY) throw new Error("BALLDONTLIE_API_KEY missing from env");
      const owlsApiKey = process.env.OWLS_INSIGHT_API_KEY;
      if (!owlsApiKey) throw new Error("OWLS_INSIGHT_API_KEY missing from env");

      const log = (label: string) => (msg: string) => console.log(`[wnba-daily-refresh:${label}] ${msg}`);
      const errors: string[] = [];
      const stageErrors: WnbaDailyRefreshStageError[] = [];
      const slateOffsets = intraday ? [0] : [0, 1, 2];
      const details: Record<string, unknown> = {
        refresh_release: WNBA_DAILY_REFRESH_RELEASE,
        mode: intraday ? "intraday_current_slate" : "daily_full_three_day_seed",
        slate_offsets: slateOffsets,
      };
      const addStageErrors = (stage: string, messages: readonly string[]): void => {
        errors.push(...messages);
        stageErrors.push(...messages.map((message) => ({ stage, message })));
      };
      const addStageException = (stage: string, detailMessage: string, error: unknown): void => {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(`${detailMessage}: ${message}`);
        stageErrors.push({ stage, message });
      };

      // ─── Step 1: seed the upcoming slate window (today..+2) ─────────
      let teamsUpserted = 0, gamesUpserted = 0;
      for (const n of slateOffsets) {
        const slate = slateDateOffset(n);
        try {
          const s = await seedWnbaGames({ supabase, slateDate: slate, apply: true, logger: log("seed") });
          teamsUpserted = Math.max(teamsUpserted, s.teamsUpserted);
          gamesUpserted += s.gamesUpserted;
          addStageErrors(`seed:${slate}`, s.errors);
        } catch (e) {
          addStageException(`seed:${slate}`, `seed ${slate}`, e);
        }
      }
      details.seed = { teamsUpserted, gamesUpserted };

      // ─── Step 2: refresh odds + tip times ──────────────────────────
      let linesWritten = 0, lineHistoryWritten = 0, sharpSignalsWritten = 0, tipTimesUpdated = 0;
      try {
        const l = await refreshWnbaLines({ supabase, apply: true, owlsApiKey, logger: log("lines") });
        linesWritten = l.linesWritten; lineHistoryWritten = l.lineHistoryWritten;
        sharpSignalsWritten = l.sharpSignalsWritten; tipTimesUpdated = l.tipTimesUpdated;
        addStageErrors("lines", l.errors);
        details.lines = { gamesMatched: l.gamesMatched, linesWritten, lineHistoryWritten, sharpSignalsWritten, tipTimesUpdated, unmatched: l.unmatchedOddsRows, missingTips: l.missingTipTimes };
      } catch (e) {
        addStageException("lines", "lines", e);
      }

      // ─── Step 2b: Playbook public splits (pregame, display context only) ──
      // Fills sharp_signals.public_betting_pct/public_money_pct for the existing
      // UI. WNBA-only. NEVER touches +EV/steam/RLM/Pinnacle/CLV/grades/model.
      // Skipped (not fatal) if PLAYBOOK_API_KEY is absent, so the cron keeps
      // running during rollout.
      let publicSplitsUpdated = 0, publicSplitsInserted = 0;
      if (process.env.PLAYBOOK_API_KEY) {
        for (const n of slateOffsets) {
          const slate = slateDateOffset(n);
          try {
            const p = await refreshWnbaPlaybookSplits({ supabase, slateDate: slate, apply: true, logger: log("splits") });
            publicSplitsUpdated += p.rowsUpdated; publicSplitsInserted += p.rowsInserted;
            addStageErrors(`playbook-splits:${slate}`, p.errors);
          } catch (e) {
            addStageException(`playbook-splits:${slate}`, `playbook-splits ${slate}`, e);
          }
        }
        details.playbookSplits = { updated: publicSplitsUpdated, inserted: publicSplitsInserted };
      } else {
        details.playbookSplits = { skipped: "PLAYBOOK_API_KEY missing" };
      }

      // ─── Step 3: run model → game_predictions (locked guard) ───────
      let predictionsWritten = 0, skippedLocked = 0;
      try {
        const m = await runWnbaModel({ supabase, apply: true, logger: log("model") });
        predictionsWritten = m.written; skippedLocked = m.skippedLocked;
        addStageErrors("model", m.errors);
        details.model = { gamesPredicted: m.gamesPredicted, predictionsWritten, skippedLocked, missingMarkets: m.missingMarkets };
      } catch (e) {
        addStageException("model", "model", e);
      }

      // ─── Step 4: prediction_records for WNBA public tracking/audit ──
      // Mirrors the displayed ML / O-U / Spread picks into the durable tracking
      // substrate. Locked records are preserved by the writer; grading happens
      // in tracking-refresh after final scores land.
      let predictionRecordsWritten = 0, predictionRecordsLockedSkipped = 0;
      const recordDetails: Array<Record<string, unknown>> = [];
      for (const n of slateOffsets) {
        const slate = slateDateOffset(n);
        try {
          const r = await buildWnbaPredictionRecords({
            supabase,
            apply: true,
            slateDate: slate,
            windowDays: 0,
            logger: log("records"),
          });
          predictionRecordsWritten += r.written;
          predictionRecordsLockedSkipped += r.lockedSkipped;
          addStageErrors(`records:${slate}`, r.errors);
          recordDetails.push({
            slate,
            eligibleGames: r.eligibleGames,
            written: r.written,
            lockedSkipped: r.lockedSkipped,
            counts: r.counts,
            withheld: r.withheld.slice(0, 20),
            missingLinePrice: r.missingLinePrice,
          });
        } catch (e) {
          addStageException(`records:${slate}`, `records ${slate}`, e);
        }
      }
      details.records = recordDetails;

      // ─── Step 5: Market Intelligence v2 collection substrate ───────
      // Member-facing v2 UI remains gated elsewhere. This keeps WNBA evidence
      // fresh for validation without restoring the old broad sport cron set.
      // Only source/model/record errors gate member publication. Market
      // Intelligence v2 is an audit substrate and cannot hide an otherwise
      // coherent board during its own outage.
      const memberPipelineHealthy = errors.length === 0;
      const marketIntelligenceRuns = [];
      for (const n of slateOffsets) {
        const slate = slateDateOffset(n);
        const run = await runScheduledMarketIntelligenceV2Collection({
          supabase,
          sport: "wnba",
          slateDate: slate,
          phase: "wnba_daily_refresh",
        });
        marketIntelligenceRuns.push(run);
        const marketIntelligenceErrors = run.errors.map((err) => `market intelligence ${slate}: ${err}`);
        errors.push(...marketIntelligenceErrors);
        stageErrors.push(...run.errors.map((message) => ({ stage: `market-intelligence:${slate}`, message })));
      }
      const marketIntelligenceV2 = {
        enabled: marketIntelligenceRuns.some((run) => run.enabled),
        sport: "wnba",
        slateDates: marketIntelligenceRuns.map((run) => run.slateDate),
        phase: "wnba_daily_refresh",
        runs: marketIntelligenceRuns,
        recordsUpdated: marketIntelligenceRuns.reduce((sum, run) => sum + run.recordsUpdated, 0),
        apiCallsMade: marketIntelligenceRuns.reduce((sum, run) => sum + run.apiCallsMade, 0),
        errors: marketIntelligenceRuns.flatMap((run) => run.errors),
      };
      details.marketIntelligenceV2 = marketIntelligenceV2;

      const dailyEdgeSnapshot = memberPipelineHealthy
        ? await refreshDailyEdgeResponseSnapshot({
            sport: "wnba",
            date: currentSlateDate("wnba"),
            source: "wnba_daily_refresh",
          })
        : {
            ok: false,
            skipped: true,
            error: "incomplete_member_pipeline",
          };
      details.dailyEdgeSnapshot = dailyEdgeSnapshot;
      if (!dailyEdgeSnapshot.ok && !("skipped" in dailyEdgeSnapshot)) {
        addStageErrors("response-snapshot", [dailyEdgeSnapshot.error ?? "unknown snapshot error"]);
      }

      const recordsUpdated = teamsUpserted + gamesUpserted + linesWritten + lineHistoryWritten + sharpSignalsWritten + publicSplitsUpdated + publicSplitsInserted + predictionsWritten + predictionRecordsWritten + marketIntelligenceV2.recordsUpdated + (dailyEdgeSnapshot.ok ? 1 : 0);
      console.log(`[wnba-daily-refresh] done — teams:${teamsUpserted} games:${gamesUpserted} lines:${linesWritten} history:${lineHistoryWritten} signals:${sharpSignalsWritten} pubSplits:${publicSplitsUpdated + publicSplitsInserted} predictions:${predictionsWritten} records:${predictionRecordsWritten} marketIntel:${marketIntelligenceV2.recordsUpdated} lockedSkipped:${skippedLocked}/${predictionRecordsLockedSkipped} errors:${errors.length}`);
      if (errors.length) details.errors = errors.slice(0, 20);
      return {
        records_updated: recordsUpdated,
        api_calls_made: marketIntelligenceV2.apiCallsMade,
        partial: errors.length > 0,
        error_message: errors.length > 0
          ? summarizeWnbaDailyRefreshErrors(stageErrors) ?? "[unknown] error"
          : null,
        details,
      };
    },
    {
      sport: "wnba",
      leaseGroup: "prediction_pipeline",
      requireLease: true,
      lockMinutes: 10,
    },
  );
}

export const POST = GET;
