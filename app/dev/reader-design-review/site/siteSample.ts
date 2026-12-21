import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReviewSample } from "../contracts";
import { nativeStoredAvailability } from "./storedAvailability";
import type { SiteReaderData } from "./siteData";

/** Attach display evidence while retaining the exact original board DTO. */
export function siteReviewSample(data: SiteReaderData, gameId: DailyEdgeGameDto["id"]): ReviewSample {
  const original = data.snapshot.games.find(row => row.id === gameId);
  if (!original) throw new Error("Reader game is not in the captured slate");
  const captured = data.samples.find(row => row.game.id === gameId);
  const supplement = data.statsByGame?.[gameId];
  const originalHistory = data.originalHistory && Object.keys(data.originalHistory).length ? data.originalHistory : null;
  const supplementalHistory = supplement && Object.values(supplement.history).some(rows => rows.length) ? supplement.history : null;
  return {
    id: original.id, label: "Stored board example", ...captured,
    ...(data.chartsByGame ? { charts: data.chartsByGame[original.id] ?? {} } : {}),
    game: original, asOf: data.snapshot.as_of, sourceKey: data.sourceKey,
    sourceGeneratedAt: data.sourceGeneratedAt, payloadSha256: data.payloadSha256,
    history: originalHistory ?? supplementalHistory ?? captured?.history ?? data.history,
    ...(supplementalHistory && !originalHistory ? { historyNotice: original.lockState === "locked" ? `Recent results retrieved ${supplement!.retrievedAt.slice(0,10)}; not frozen at lock. Original locked forecast is unchanged.` : `Completed results before this matchup · retrieved ${supplement!.retrievedAt.slice(0,10)}.` } : {}),
    ...(original.cbbTeamHistory ? {historyNotice:`Division I completed results · source updated ${original.cbbTeamHistory.sourceUpdatedAt.slice(0,10)}.`} : {}),
    availability: data.originalAvailability?.[original.id] ?? captured?.availability ?? data.availabilityByGame?.[original.id]?.report ?? nativeStoredAvailability(original),
    ...(!data.originalAvailability?.[original.id] && !captured?.availability && data.availabilityByGame?.[original.id] ? {availabilityRetrievedAt:data.availabilityByGame[original.id].retrievedAt} : {}),
    ...(data.nhlStatsByGame?.[original.id] ? {nhlReaderContext:data.nhlStatsByGame[original.id]} : {}),
    ...(data.seasonStatsByGame?.[original.id] ? {seasonTeamStats:data.seasonStatsByGame[original.id]} : {}),
    ...(data.nflContext ? { nflContext: data.nflContext } : {}),
    ...(data.cfbContext ? { cfbContext: data.cfbContext } : {}),
    ...(data.cfbPassingByGame?.[original.id] ? {cfbPassingContext:data.cfbPassingByGame[original.id]} : {}),
  };
}
