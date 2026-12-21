import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DailyEdgeResponse } from "@/app/lab/lib/labTypes";
import type { DailyEdgeSportActivityMap } from "@/app/lab/lib/dailyEdgeSports";
import type { Sport } from "@/lib/types/domain/Sport";
import type { PreviewHistoryByTeam, SoccerCompetitionPreview } from "../../experience-preview/ActualDailyEdgePreview";
import { REVIEW_SPORTS, type ReviewDataset, type ReviewSample, type ReviewSport } from "../contracts";

export type SiteReaderData = {
  snapshot: DailyEdgeResponse; history: PreviewHistoryByTeam; samples: ReviewSample[];
  sport: Sport; reviewSport: ReviewSport; sourceKey: string; sourceGeneratedAt: string; payloadSha256: string;
  sportActivity: DailyEdgeSportActivityMap; activeSports: Sport[]; destinations: Partial<Record<Sport, string>>; soccerCompetition?: SoccerCompetitionPreview;
  nflContext?: ReviewSample["nflContext"]; cfbContext?: ReviewSample["cfbContext"];
};
const captureDirectory = "ops-local/learning-lab/reader-design-review-20261220";
export async function loadSiteReaderData(requested?: string, league?: string): Promise<SiteReaderData> {
  if (process.env.NODE_ENV !== "development") throw new Error("Local reader captures are development-only");
  const reviewSport: ReviewSport = requested === "soccer" && league === "ucl" ? "ucl" : REVIEW_SPORTS.includes(requested as ReviewSport) ? requested as ReviewSport : "nfl";
  const load = async (name: string) => JSON.parse(await readFile(join(process.cwd(), captureDirectory, name), "utf8"));
  const [raw, dataset] = await Promise.all([load(`${reviewSport}-stored.json`), load("review.json") as Promise<ReviewDataset>]);
  const snapshot: DailyEdgeResponse = raw.payload.fixture?.snapshot ?? raw.payload;
  const row = dataset.sports.find(row => row.sport === reviewSport)!;
  const history = Object.assign({}, raw.payload.fixture?.history ?? {}, ...row.samples.map(sample => sample.history)) as PreviewHistoryByTeam;
  const destinations = Object.fromEntries(REVIEW_SPORTS.map(sport => [sport, `/dev/reader-design-review/site?sport=${sport}`]));
  const data: SiteReaderData = {
    snapshot, history, samples: row.samples.filter(sample => snapshot.games.some(game => game.id === sample.game.id)),
    sport: reviewSport === "ucl" ? "soccer" : reviewSport, reviewSport,
    sourceKey: raw.source.snapshot_key, sourceGeneratedAt: raw.source.generated_at,
    payloadSha256: createHash("sha256").update(JSON.stringify(raw.payload)).digest("hex"), destinations,
    sportActivity: Object.fromEntries(dataset.sports.filter(row => row.sport !== "ucl").map(row => [row.sport, { gameCount: row.gameCount, checkedAt: row.sourceGeneratedAt }])),
    activeSports: dataset.sports.filter(row => row.gameCount > 0).map(row => row.sport === "ucl" ? "soccer" : row.sport).filter((sport, i, all) => all.indexOf(sport) === i),
  };
  if (reviewSport === "nfl") data.nflContext = row.samples.find(sample => sample.nflContext)?.nflContext;
  if (reviewSport === "cfb") data.cfbContext = row.samples.find(sample => sample.cfbContext)?.cfbContext;
  if (reviewSport === "soccer" || reviewSport === "ucl") data.soccerCompetition = {
    active: reviewSport === "ucl" ? "champions_league" : "premier_league",
    label: reviewSport === "ucl" ? "Champions League" : "Premier League", eplAvailable: true, uclAvailable: true,
    developmentDestinations: { premier_league: destinations.soccer, champions_league: destinations.ucl, world_cup: "/dev/reader-design-review/site?sport=soccer&league=world-cup" },
  };
  // No tournament capture exists in this local review. Preserve the native empty
  // board rather than showing Premier League matches as a World Cup slate.
  if (reviewSport === "soccer" && league === "world-cup") {
    data.snapshot = { ...snapshot, games: [] };
    data.samples = [];
    data.soccerCompetition = { ...data.soccerCompetition!, active: "world_cup", label: "World Cup" };
  }
  return data;
}
