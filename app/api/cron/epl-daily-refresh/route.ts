import { cronHandler } from "@/lib/cron/runCron";
import { buildEplDailyEdgePreview, hydrateEplPriceHistory, hydrateEplStoredPriceHistory } from "@/lib/services/epl/buildEplDailyEdgePreview";
import { buildEplShadowSlate } from "@/lib/services/epl/buildEplShadowSlate";
import { persistEplNativePriceHistory as persistEplLineHistory, readEplNativePriceHistory as readEplStoredPriceHistory, eplCanonicalDisplayHistory } from "@/lib/services/epl/eplNativeLineHistory";
import { seedEplSlate, writeEplPredictionRecords } from "@/lib/services/epl/eplProductionPipeline";
import { eplProviderIdsDueForLock, reconstructVerifiedEplLockedGames } from "@/lib/services/epl/eplLockedMemberSnapshot";
import { readCurrentEplMemberSnapshot, writeCurrentEplMemberSnapshot } from "@/lib/services/epl/eplMemberSnapshotStore";
import { evaluateEplPublicationCoverage } from "@/lib/services/epl/eplPublicationReadiness";
import type { EplForwardEvidenceCapture } from "@/lib/services/epl/eplForwardEvidenceCapture";
import type { CurrentSoccerProviderTelemetry } from "@/lib/providers/real_api/CurrentSoccerMarketProvider";

export const maxDuration = 300;

export async function GET(request: Request): Promise<Response> {
  const providerProbe = new URL(request.url).searchParams.get("provider_probe") === "1";
  return cronHandler(request, "epl_daily_refresh", async () => {
    if (process.env.EPL_CRON_ENABLED !== "true") {
      return { records_updated: 0, details: { disabled: true, reason: "EPL_CRON_ENABLED!=true" } };
    }
    const apply = !providerProbe && process.env.EPL_DB_WRITES_ENABLED === "true";
    const slate = await buildEplShadowSlate();
    // Both sources are merged by economic observation. The member snapshot
    // restores the latest published trail; durable history then fills any
    // observations that were captured between publications.
    hydrateEplPriceHistory(await readCurrentEplMemberSnapshot());
    const storedPriceHistory = await readEplStoredPriceHistory(slate.matches.map((match) => match.id));
    hydrateEplStoredPriceHistory(eplCanonicalDisplayHistory(storedPriceHistory));
    let allBookPrices: Parameters<typeof persistEplLineHistory>[0]["allBookPrices"] = [];
    let forwardEvidence: EplForwardEvidenceCapture[] = [];
    let providerTelemetry: CurrentSoccerProviderTelemetry | null = null;
    const response = await buildEplDailyEdgePreview(slate, {
      storedPriceHistory,
      captureAllBookPrices: (rows) => { allBookPrices = rows; },
      captureForwardEvidence: (captures) => { forwardEvidence = captures; },
      captureProviderTelemetry: (telemetry) => { providerTelemetry = telemetry; },
      forceCurrentProviderRefresh: providerProbe,
    });
    const seeded = await seedEplSlate({ slate, apply });
    const lineHistory = seeded.errors.length === 0
      ? await persistEplLineHistory({ response, allBookPrices, apply })
      : { proposed: 0, written: 0, errors: ["line history skipped because slate seeding failed"] };
    const predictions = await writeEplPredictionRecords({ slate, response, forwardEvidence, apply });
    const dueProviderIds = eplProviderIdsDueForLock(response);
    const lockVerification = apply
      ? await reconstructVerifiedEplLockedGames({
          providerIds: dueProviderIds,
          modelRelease: slate.modelRelease,
          calibrationRelease: slate.calibrationRelease,
          response,
        })
      : {
          completeProviderIds: [] as number[],
          incompleteProviderIds: [] as number[],
          lockedResponse: response,
        };
    const coverage = evaluateEplPublicationCoverage(slate, lockVerification.lockedResponse);
    const errors = [
      ...coverage.errors,
      ...seeded.errors,
      ...lineHistory.errors,
      ...predictions.errors,
      ...(lockVerification.incompleteProviderIds.length > 0
        ? [`incomplete verified locked EPL games: ${lockVerification.incompleteProviderIds.join(",")}`]
        : []),
    ];
    const publicationEnabled = process.env.EPL_PUBLICATION_ENABLED === "true";
    const publication = apply && publicationEnabled && errors.length === 0
      ? await writeCurrentEplMemberSnapshot({
          response: lockVerification.lockedResponse,
          round: slate.round,
          modelRelease: slate.modelRelease,
          calibrationRelease: slate.calibrationRelease,
          authoritativeLockedProviderIds: lockVerification.completeProviderIds,
        })
      : { ok: false as const, skipped: true, reason: !apply ? "EPL_DB_WRITES_ENABLED!=true" : !publicationEnabled ? "EPL_PUBLICATION_ENABLED!=true" : "pipeline_errors" };
    return {
      records_updated: seeded.teamsWritten + seeded.gamesWritten + lineHistory.written + predictions.written + (publication.ok ? 1 : 0),
      partial: errors.length > 0 || (publicationEnabled && !publication.ok),
      error_message: errors.length ? errors.slice(0, 3).join("; ") : null,
      details: {
        competition: "english_premier_league",
        apply,
        provider_probe: providerProbe,
        round: slate.round,
        fixtures: slate.matches.length,
        price_coverage: coverage,
        model_release: slate.modelRelease,
        calibration_release: slate.calibrationRelease,
        seed: seeded,
        line_history: lineHistory,
        predictions: { mode: predictions.mode, proposed: predictions.proposed.length, written: predictions.written, lockedPreserved: predictions.lockedPreserved, errors: predictions.errors },
        lock_verification: {
          complete_provider_ids: lockVerification.completeProviderIds,
          incomplete_provider_ids: lockVerification.incompleteProviderIds,
        },
        forward_evidence: { proposed: forwardEvidence.length, warnings: predictions.captureWarnings },
        current_market_provider: providerTelemetry,
        publication,
      },
    };
  }, {
    sport: "soccer",
    leaseGroup: "prediction_pipeline",
    requireLease: true,
    lockMinutes: 8,
    minIntervalMinutes: 15,
    leaseRetryMaxWaitMs: 45_000,
    leaseRetryIntervalMs: 2_000,
  });
}

export const POST = GET;
