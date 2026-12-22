import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { DailyEdgeResponse } from "@/app/lab/lib/labTypes";
import { readerHistoryContractSelection, resolveReaderContract, PREDICTION_MARKET_CONTRACT_RELEASE, type ContractFeed, type ReaderMarketMatch } from "@/lib/providers/owls/predictionMarketContracts";
import { matchPredictionMarketGame, PREDICTION_MARKET_RELEASE, type PredictionMarketFeed } from "@/lib/providers/owls/owlsPredictionMarkets";
import { readFrozenPredictionMarketContract, PREDICTION_MARKET_PRELOCK_RELEASE, type PrelockFeed } from "@/lib/providers/owls/predictionMarketPrelock";
import { marketDisplayGameIdentity } from "@/lib/cbb/marketDisplayIdentity";
import type { BookDisplayFeed } from "@/lib/providers/owls/owlsBookDisplayHistory";
import { predictionMarketLockBoundary } from "@/app/lab/lib/predictionMarketDisplay";
import { outcomeTapes } from "../marketTracking";
import type { CapturedChart, ReviewSample, ReviewSport } from "../contracts";
import type { MarketKey } from "../../experience-preview/readerState";

type Sources = { retrievedAt: string; rows: Array<{snapshot_key: string; generated_at: string; payload: Record<string, unknown>}> };
type ChartSet = NonNullable<ReviewSample["charts"]>;
export type SiteChartIndex = Record<string, ChartSet>;
function decode(payload: Record<string, unknown>) {
  return payload.encoding === "gzip-base64" && typeof payload.payload === "string"
    ? JSON.parse(gunzipSync(Buffer.from(payload.payload, "base64"), { maxOutputLength: 64_000_000 }).toString()) as Record<string, unknown> : payload;
}
/** Read the same stored display feeds as the native chart. No live API,
 * refresh, model, grade or original lock is invoked or replaced. */
export function chartsFromStoredSources(snapshot: DailyEdgeResponse, sport: ReviewSport, sources: Sources): SiteChartIndex {
  const rows = sources.rows.map(row => ({ ...row, payload: decode(row.payload) }));
  const value = (prefix: string) => rows.find(row => row.snapshot_key.startsWith(`daily-edge::${prefix}::${sport}::`))?.payload;
  const prelockValue = value("prediction-market-prelock");
  const prelock = prelockValue?.release === PREDICTION_MARKET_PRELOCK_RELEASE ? prelockValue as PrelockFeed : null;
  const winnerValue = value("prediction-market-display");
  const winners = winnerValue?.release === PREDICTION_MARKET_RELEASE ? winnerValue as PredictionMarketFeed : null;
  const books = value("prediction-market-books") as BookDisplayFeed | undefined;
  const contracts = rows.filter(row => row.snapshot_key.startsWith(`daily-edge::prediction-market-contracts::${sport}::`) && row.payload.contractRelease === PREDICTION_MARKET_CONTRACT_RELEASE).map(row => row.payload as ContractFeed);
  const index: SiteChartIndex = {};
  for (const game of snapshot.games) {
    const snapshotAt = Date.parse(snapshot.as_of), boundary = predictionMarketLockBoundary(game, snapshotAt);
    const cutoff = Math.min(snapshotAt, boundary ?? snapshotAt);
    if (!Number.isFinite(cutoff)) continue;
    const captured: ChartSet = {};
    for (const key of ["moneyline", "total", "first_inning"] as MarketKey[]) {
      const market = game.markets[key], selection = readerHistoryContractSelection(game, key);
      const kind = key === "moneyline" ? "moneyline" : selection?.kind;
      const pick = market.pick?.replace(/\s+ML$/i, "").trim().toUpperCase();
      const side = selection?.side ?? (pick === game.awayTeam.toUpperCase() ? "away" : pick === game.homeTeam.toUpperCase() ? "home" : pick === "DRAW" ? "draw" : null);
      if (!kind || !side) continue;
      let match: ReaderMarketMatch | null = null, notice: string | undefined;
      if (boundary !== undefined) {
        const frozen = readFrozenPredictionMarketContract(prelock, game, kind, side, selection?.line ?? null, cutoff);
        match = frozen?.receipt.market ?? null;
        if (frozen?.recordedContract && match && kind !== "moneyline") notice = `Recorded pre-lock Kalshi contract; selected sportsbook wager: ${selection?.label ?? market.pick}. Thresholds may differ.`;
      } else {
        const sourceAt = Math.max(cutoff, Date.parse(sources.retrievedAt));
        const winner = matchPredictionMarketGame(winners, marketDisplayGameIdentity(game, sport, books?.events, sourceAt), sourceAt);
        match = selection ? resolveReaderContract(contracts.find(feed => feed.kind === selection.kind) ?? null, winner, selection, sourceAt) : winner;
      }
      const outcome = kind === "moneyline" ? match?.outcomes.find(row => "side" in row && row.side === side) : match?.outcomes[0];
      if (!outcome) continue;
      const history = outcome.history.filter(point => Number.isFinite(point[0]) && point[0] <= cutoff && Number.isFinite(point[1])).map(point => [point[0], point[1]] as [number, number]);
      if (!history.length) continue;
      const tapes = outcomeTapes(market), tape = tapes.find(row => row.label === market.pick || row.side === "selected") ?? tapes[0];
      const last = tape?.stops.at(-1), bookLine = last?.line ?? null;
      const bookPoints = (tape?.stops ?? []).filter(point => point.line === bookLine && point.observedAt && Date.parse(point.observedAt) <= cutoff).map(point => [Date.parse(point.observedAt!), point.american > 0 ? 100 / (100 + point.american) : -point.american / (100 - point.american), point.american] as [number, number, number]);
      captured[key] = { label: outcome.label, ticker: outcome.ticker, context: match?.context ? { ...match.context, note: match.context.note ?? "" } : null, history, book: last?.sportsbook ?? "", bookLine, bookPoints, cutoff, sourceRetrievedAt: sources.retrievedAt, ...(notice ? { notice } : {}) } satisfies CapturedChart;
    }
    index[game.id] = captured;
  }
  return index;
}
export async function loadSiteChartSources(snapshot: DailyEdgeResponse, sport: ReviewSport): Promise<SiteChartIndex | undefined> {
  if (process.env.NODE_ENV !== "development") throw new Error("Chart review is development-only");
  try {
    const sources = JSON.parse(await readFile(join(process.cwd(), "ops-local/learning-lab/reader-design-review-20261220", `site-${sport}-chart-sources.json`), "utf8")) as Sources;
    return chartsFromStoredSources(snapshot, sport, sources);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}
