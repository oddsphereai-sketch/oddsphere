import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DailyEdgeResponse } from "@/app/lab/lib/labTypes";
import type { DailyEdgeSportActivityMap } from "@/app/lab/lib/dailyEdgeSports";
import type { NflPlayerPropsCurrentSeasonState } from "@/lib/services/football/nflPlayerPropsCurrentSeasonState";
import type { Sport } from "@/lib/types/domain/Sport";
import type { PreviewHistoryByTeam, SoccerCompetitionPreview } from "../../experience-preview/ActualDailyEdgePreview";
import { loadSiteChartSources, type SiteChartIndex } from "./siteChartSources";
import { nhlReaderStats, type NhlReaderStats } from "./nhlReaderStats";
import { nbaSeasonStats } from "./nbaSeasonStats";
import { collegeSeasonStats } from "./collegeSeasonStats";
import { collegeEspnAvailability, collegeOfficialAvailability } from "./collegeAvailability";
import { collegePassingStats, type CollegePassingContext } from "./collegePassingStats";
import { loadOffseasonSiteData } from "./offseasonData";
import type { StatsCapture } from "./statSupplements";
import { REVIEW_SPORTS, type ReviewDataset, type ReviewSample, type ReviewSport } from "../contracts";

export type SiteReaderData = {
  snapshot: DailyEdgeResponse; history: PreviewHistoryByTeam; samples: ReviewSample[];
  sport: Sport; reviewSport: ReviewSport; sourceKey: string; sourceGeneratedAt: string; payloadSha256: string;
  sportActivity: DailyEdgeSportActivityMap; activeSports: Sport[]; destinations: Partial<Record<Sport, string>>; soccerCompetition?: SoccerCompetitionPreview;
  chartsByGame?: SiteChartIndex;
  statsByGame?: StatsCapture["byGame"]; originalHistory?: PreviewHistoryByTeam;
  originalAvailability?: Record<string, NonNullable<ReviewSample["availability"]>>;
  availabilityByGame?: Record<string, {report:NonNullable<ReviewSample["availability"]>;retrievedAt:string}>;
  nhlStatsByGame?: Record<string,NhlReaderStats>;
  seasonStatsByGame?: Record<string,NonNullable<ReviewSample["seasonTeamStats"]>>;
  cfbPassingByGame?: Record<string,CollegePassingContext>;
  archive?:{label:string;sourceSha256:string;providerRequests:0;dates:string[];date:string};
  nflContext?: ReviewSample["nflContext"]; cfbContext?: ReviewSample["cfbContext"];
};
const captureDirectory = "ops-local/learning-lab/reader-design-review-20261220";
export async function loadSiteReaderData(requested?: string, league?: string, archive=false,archiveDate?:string): Promise<SiteReaderData> {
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
  if(archive&&(reviewSport==="mlb"||reviewSport==="wnba"))return loadOffseasonSiteData(reviewSport,data,dataset,archiveDate);
  data.chartsByGame = await loadSiteChartSources(snapshot, reviewSport);
  data.originalHistory = raw.payload.fixture?.history;
  data.originalAvailability = raw.payload.fixture?.availability;
  if (["nba", "nhl", "soccer", "ucl", "cfb"].includes(reviewSport)) {
    const stats = await load(`site-${reviewSport}-stats.json`) as StatsCapture;
    data.statsByGame = Object.fromEntries(snapshot.games.flatMap(game => {
      const item = stats.byGame[game.id];
      return item?.originalGameSha256 === createHash("sha256").update(JSON.stringify(game)).digest("hex") ? [[game.id, item]] : [];
    }));
  }
  if (reviewSport === "nhl") {
    data.availabilityByGame = {};
    const [goalies,injuries,teamMetrics,moneyPuck] = await Promise.all([load("nhl-paid-goalie-profiles.json"),load("nhl-paid-injuries.json"),load("nhl-paid-team-metrics.json"),load("nhl-stored-goalie-stats.json")]);
    data.nhlStatsByGame = Object.fromEntries(snapshot.games.flatMap(game=>{const context=nhlReaderStats(game,goalies,injuries,teamMetrics,moneyPuck);return context?[[game.id,context]]:[]}));
    for (const date of new Set(snapshot.games.map(game => new Date(game.gameStartAt!).toLocaleDateString("en-CA", {timeZone:"America/New_York"})))) {
      let capture: {retrievedAt:string;reports:Array<NonNullable<ReviewSample["availability"]>>};
      try { capture = await load(`nhl-availability-${date}.json`); }
      catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") continue; throw error; }
      for (const game of snapshot.games) {
        const sameDate = new Date(game.gameStartAt!).toLocaleDateString("en-CA", {timeZone:"America/New_York"}) === date;
        if (!sameDate || game.lockState === "locked" || Date.parse(capture.retrievedAt) >= Date.parse(game.gameStartAt!)) continue;
        const reports = capture.reports.filter(report => report.awayTeam === game.awayTeam && report.homeTeam === game.homeTeam);
        if (reports.length === 1) data.availabilityByGame[game.id] = {report:reports[0],retrievedAt:capture.retrievedAt};
      }
    }
  }
  if (reviewSport === "nba") {
    const source = await load("nba-season-advanced-display.json");
    data.seasonStatsByGame = Object.fromEntries(snapshot.games.flatMap(game=>{const rows=nbaSeasonStats(game,source);return rows?[[game.id,rows]]:[]}));
  }
  if (reviewSport === "cfb" || reviewSport === "cbb") {
    const source = await load(`college-${reviewSport}-season-stats.json`);
    data.seasonStatsByGame = Object.fromEntries(snapshot.games.flatMap(game=>{const rows=collegeSeasonStats(game,source);return rows?[[game.id,rows]]:[]}));
    data.availabilityByGame = {};
    const publicFeeds = await load("college-public-injury-review.json");
    const feed = publicFeeds.captures.find((row:{source:string;sport:string;status:number})=>row.source==="ESPN"&&row.sport===reviewSport&&row.status===200);
    const official = reviewSport === "cfb" ? await load("college-cfb-official-conference.json") : null;
    const officialMatchesOriginal = official?.originalGamesSha256 === createHash("sha256").update(JSON.stringify(snapshot.games)).digest("hex");
    for(const game of snapshot.games){
      const report = officialMatchesOriginal ? collegeOfficialAvailability(game,official) : null;
      const supplemental = report ?? (feed ? collegeEspnAvailability(game,{retrievedAt:publicFeeds.retrievedAt,body:feed.body}) : null);
      if(supplemental)data.availabilityByGame[game.id]={report:supplemental,retrievedAt:report?official.retrievedAt:publicFeeds.retrievedAt};
    }
  }
  if (reviewSport === "nfl") {
    const state = await load("nfl-current-season.json") as NflPlayerPropsCurrentSeasonState;
    data.nflContext = { release: state.release, updatedAt: state.updatedAt, completeThroughWeek: state.completeThroughWeek, games: state.games, teamStats: state.teamStats, quarterbacks: state.stats.filter(row => row.passing_attempts > 0) };
  }
  if (reviewSport === "nfl") {
    try { const supplement = await load("nfl-current-reader-stats.json"); const original = await load("nfl-current-season.json"); if (supplement.originalSourceSha256 === createHash("sha256").update(JSON.stringify(original)).digest("hex")) data.nflContext = supplement.context; }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  }
  if (reviewSport === "cfb") {
    data.cfbContext = row.samples.find(sample => sample.cfbContext)?.cfbContext;
    const source=await load("college-cfb-player-season-stats.json");
    data.cfbPassingByGame=Object.fromEntries(snapshot.games.flatMap(game=>{const context=collegePassingStats(game,source);return context?[[game.id,context]]:[]}));
  }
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
