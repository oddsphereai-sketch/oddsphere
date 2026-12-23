import { cronHandler } from "@/lib/cron/runCron";
import { addDaysToSlate, computeSlateDate, currentSlateDate } from "@/lib/dates/slateDate";
import { CBB_FIXTURE_SEED_RELEASE, cbbFixtureRefreshDates, seedCbbGames } from "@/lib/services/cbb/seedCbbGamesService";
import { fetchCbbTeamIdentities } from "@/lib/services/cbb/fetchCbbTeamIdentities";
import { refreshCbbCurrentTraining } from "@/lib/services/cbb/cbbCurrentSeasonTraining";
import { refreshCbbMemberBoard } from "@/lib/services/cbb/cbbMemberPipeline";
import { CBB_ACTIVATION } from "@/lib/cbb/releases";
import { gradePredictionsForSlate } from "@/lib/services/predictionGradingService";
import {PREDICTION_GRADE_PERSISTENCE_RELEASE} from '@/lib/services/predictionGradePersistence';
import { supabase } from "@/lib/db/supabase";
import { readCbbSettlementFixtureCatchupDates } from "@/lib/services/cbb/cbbSettlementFixtureCatchup";
import { sweepCbbPregameLocks } from "@/lib/services/cbb/cbbPregameLockSweep";
import { writeApprovedCbbResultCorrections, CBB_PUBLISHED_RESULT_CORRECTION_RELEASE } from "@/lib/services/cbb/cbbPublishedResultCorrection";

export const dynamic = "force-dynamic";
const CBB_DAILY_REFRESH_RUNTIME_RELEASE = "cbb_daily_refresh_runtime_2026_12_23_r10_fixture_identity_isolation";
const CBB_DAILY_REFRESH_LEASE_MINUTES = 10;
// The observed R51 publication used ~515s before the existing seven-date
// settlement postlude. Retain 30s below the unchanged ten-minute sport lease.
export const maxDuration = 570;

export async function GET(request: Request): Promise<Response> {
  return cronHandler(request, "cbb_daily_refresh", async () => {
    const started=Date.now();
    const trace=(stage:string)=>console.info(`[cbb-daily-refresh] stage=${stage} elapsed_ms=${Date.now()-started}`);
    trace("start");
    const apiKey = process.env.BALLDONTLIE_API_KEY;
    if (!apiKey) throw new Error("BALLDONTLIE_API_KEY missing for CBB fixture seed");
    const now = new Date();
    // Freeze previously published decisions before any provider, seed, fit or
    // numerical market evaluation can fail or consume the lock window.
    const lockSweep = CBB_ACTIVATION.predictionWrites
      ? await sweepCbbPregameLocks({ db: supabase, now: now.toISOString(), clock: () => new Date().toISOString() })
      : null;
    trace("pregame_lock_sweep_complete");
    const today = currentSlateDate("cbb", now);
    const season = now.getUTCMonth() >= 8 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
    const intraday = new URL(request.url).searchParams.get("intraday") === "true";
    // The next morning's grader reads canonical games, not provider responses.
    // Refresh yesterday's fixture too: a late ET tip can finish after the
    // prior daily seed, and the rolling forward board no longer includes it.
    const catchupDates = await readCbbSettlementFixtureCatchupDates(supabase,today);
    trace("settlement_catchup_read");
    const dates = [...new Set([...catchupDates,...(intraday ? [] : cbbFixtureRefreshDates(today))])];
    const seeded = [];
    for (const slateDate of dates) {
      seeded.push(await seedCbbGames({ slateDate, season, apiKey, dryRun: false,
        identityFetcher: fetchCbbTeamIdentities }));
    }
    trace("fixture_seed_complete");
    if (!CBB_ACTIVATION.predictionWrites) {
      return { partial:seeded.some(row=>row.quarantinedFixtures.length>0),records_updated: seeded.reduce((sum, row) => sum + (row.written ? row.games + row.teams : 0), 0),
        api_calls_made: seeded.reduce((sum, row) => sum + row.providerCalls + (row.games ? 2 : 0), 0),
        details: { release: CBB_FIXTURE_SEED_RELEASE, seeded, predictionPublication: false } };
    }
    // Results for original locks must complete even if today's numerical
    // evaluation later fails or exhausts its function budget.
    const approvedResultCopies = await writeApprovedCbbResultCorrections(supabase);
    const graded = [];
    for (const slateDate of Array.from({length:7},(_,i)=>addDaysToSlate(today,i-6))) {
      const result = await gradePredictionsForSlate({sport:"cbb",slateDate,apply:true,supabase,source:"auto_score_ingest"});
      if (result.errors.length) throw new Error(`CBB tracking settlement failed: ${result.errors.map(e=>e.reason).join("; ")}`);
      graded.push({date:slateDate,settled:result.upsertedCount,checked:result.recordsLoaded,unchanged:result.unchangedCount});
    }
    trace("tracking_settlement_complete");
    const owlsKey = process.env.OWLS_INSIGHT_API_KEY;
    if (!owlsKey) throw new Error("OWLS_INSIGHT_API_KEY missing for CBB member writer");
    const training = await refreshCbbCurrentTraining({season,anchorDate:today,apiKey,now:now.toISOString()});
    trace("training_complete");
    const board = await refreshCbbMemberBoard({anchorDate:today,season,bdlKey:apiKey,owlsKey,theOddsApiKey:process.env.THE_ODDS_API_KEY?.trim(),
      trainingGames:training.receipt.games,trainingUpdatedAt:training.receipt.updatedAt,crossTrainingGames:training.receipt.crossDivisionGames,
      fixtureQuarantines:seeded.flatMap(row=>row.quarantinedFixtures),syncFixtures:async games=>{
        // Reuse this leased writer's captured fixtures: no second provider poll.
        // The canonical seeder preserves both member and tracking locks.
        const synced=[];
        for(const slateDate of [...new Set(games.map(game=>computeSlateDate("cbb",game.date)))]){
          const result=await seedCbbGames({slateDate,season,apiKey,dryRun:false,
            capturedGames:games.filter(game=>computeSlateDate("cbb",game.date)===slateDate),
            identityFetcher:fetchCbbTeamIdentities});
          seeded.push(result);synced.push(result);
        }
        return {quarantinedFixtures:synced.flatMap(row=>row.quarantinedFixtures)};
      }});
    trace("member_board_complete");
    const conflicts=[...new Set([...seeded.flatMap(row=>row.preservedLockedConflicts),
      ...board.problems.filter(p=>p.includes("locked_provider_conflict_preserved")).map(p=>Number(p.split(":")[0]))])]
      .filter(id=>!board.ownerApprovedExclusions.includes(id));
    const identityHolds=[...new Set(seeded.flatMap(row=>row.quarantinedFixtures.map(fixture=>fixture.gameId)))];
    return {
      partial:conflicts.length>0||identityHolds.length>0||board.providerWarnings.length>0||!!lockSweep?.problems.length,
      error_message:[...(identityHolds.length?[`CBB fixture identity holds (${identityHolds.join(",")}); remaining validated slate refreshed`]:[]),...(conflicts.length?[`CBB locked provider conflicts preserved (${conflicts.join(",")}); remaining board refreshed`]:[]),...board.providerWarnings,...(lockSweep?.problems??[])].join("; ")||null,
      records_updated: seeded.reduce((sum, row) => sum + (row.written ? row.games + row.teams : 0), 0)
        + board.written + board.trackingInserted + training.added + approvedResultCopies + graded.reduce((sum,row)=>sum+row.settled,0)
        + (lockSweep?.locked??0) + (lockSweep?.trackingInserted??0),
      api_calls_made: seeded.reduce((sum, row) => sum + row.providerCalls + (row.games ? 2 : 0), 0)
        + training.providerCalls + board.providerCalls + board.owlsCalls + board.currentSourceCoverage.theOddsApiRequests,
      details: { release: board.release, runtimeRelease:CBB_DAILY_REFRESH_RUNTIME_RELEASE,
        gradePersistenceRelease:PREDICTION_GRADE_PERSISTENCE_RELEASE,
        runtimeBudget:{routeSeconds:maxDuration,leaseSeconds:CBB_DAILY_REFRESH_LEASE_MINUTES*60},
        lockSweep,seeded, training:{added:training.added,pending:training.pending,rejected:training.rejected},
        board,graded,approvedResultCopies,resultCorrectionRelease:CBB_PUBLISHED_RESULT_CORRECTION_RELEASE,predictionPublication:true },
    };
  }, { sport: "cbb", leaseGroup: "prediction_pipeline", requireLease: true, lockMinutes: CBB_DAILY_REFRESH_LEASE_MINUTES });
}
