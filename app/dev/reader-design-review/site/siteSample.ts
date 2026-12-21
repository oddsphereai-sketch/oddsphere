import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReviewSample } from "../contracts";
import type { SiteReaderData } from "./siteData";

/** Attach display evidence while retaining the exact original board DTO. */
export function siteReviewSample(data: SiteReaderData, gameId: DailyEdgeGameDto["id"]): ReviewSample {
  const original = data.snapshot.games.find(row => row.id === gameId);
  if (!original) throw new Error("Reader game is not in the captured slate");
  const captured = data.samples.find(row => row.game.id === gameId);
  return {
    id: original.id, label: "Stored board example", ...captured,
    ...(data.chartsByGame ? { charts: data.chartsByGame[original.id] ?? {} } : {}),
    game: original, asOf: data.snapshot.as_of, sourceKey: data.sourceKey,
    sourceGeneratedAt: data.sourceGeneratedAt, payloadSha256: data.payloadSha256,
    history: captured?.history ?? data.history, availability: captured?.availability ?? null,
    ...(data.nflContext ? { nflContext: data.nflContext } : {}),
    ...(data.cfbContext ? { cfbContext: data.cfbContext } : {}),
  };
}
