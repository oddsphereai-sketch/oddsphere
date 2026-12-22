import type { DailyEdgeGameDto, KeyStatRow } from "@/app/lab/lib/labTypes";
import type { ReviewHistoryPoint, ReviewMarketKey, ReviewSport } from "./contracts";

const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const average = (rows: ReviewHistoryPoint[], read: (g: ReviewHistoryPoint) => number) => rows.length ? rows.reduce((sum, g) => sum + read(g), 0) / rows.length : null;

export function statCategory(sport: ReviewSport, market: ReviewMarketKey) {
  if (sport === "mlb" && market === "first_inning") return { title: "First-inning matchup", detail: "Starter opening frames, first-inning ERA/WHIP and top-of-order hitting. Full-game form does not replace NRFI/YRFI context.", priority: /first.inning|top.of.order/i };
  if (market === "double_chance") return { title: "Win-or-draw matchup", detail: "Regulation W–D–L, non-loss frequency and team strength. Overlapping Double Chance outcomes are not complementary probabilities.", priority: /goals for|goals against|recent|sample|xg/i };
  if ((sport === "soccer" || sport === "ucl") && market === "moneyline") return {title:"Match-result matchup",detail:"Regulation W–D–L, scoring margin and native team strength. Draws remain a separate outcome; qualification is not the regulation result.",priority:/goals for|goals against|recent|xg|rest/i};
  if ((sport === "soccer" || sport === "ucl") && market === "first_inning") return { title: "Both teams to score", detail: "Each team's scoring frequency, clean sheets, attacking creation and defensive resistance.", priority: /goals for|goals against|xg|big chances|sample/i };
  if (market === "total") return { title: "Scoring environment", detail: "Scoring and allowance, tempo where supplied, and offense versus defense. Past totals compared with today's line are descriptive, not historical betting results.", priority: /tempo|pace|scored|allowed|offens|defens|goals for|xg|pp |pk |weather|lineup|bullpen/i };
  if (market === "first_inning") return { title: sport === "nhl" ? "Puck-line matchup" : "Spread matchup", detail: `Scoring margin, efficiency differences and matchup context. Recent wins are not ${sport === "nhl" ? "a puck-line" : "an against-the-spread"} record.`, priority: /net rating|efficiency|efg|turnover|rebound|xg|rest|strength/i };
  return { title: "Moneyline matchup", detail: "Recent results, scoring margin and sport-specific team strength. Starter, goalie and roster status remain source-specific.", priority: /net rating|strength|starter|xg share|goals for|rest|scored|allowed/i };
}

export function isMatchupStat(sport: ReviewSport, market: ReviewMarketKey, stat: KeyStatRow) {
  if (/projected|forecast|probabilit|outcome.model input|frozen (sample|baseline)|expected goals by side|^expected goals$|^result probabilities$|^over \/ under|^btts yes \/ no/i.test(stat.label)) return false;
  if (sport === "nfl" || sport === "cfb") return false;
  if (sport === "mlb") return market === "first_inning" ? /Starter 1st-inning (ERA|WHIP)|Top-of-order OPS/.test(stat.label) : /Starter ERA|Lineup OPS|Bullpen quality|Lineup vs starter|Game-time weather|Park/.test(stat.label);
  if (sport === "nba") return /Adjusted (net rating|offensive efficiency|defensive efficiency)/i.test(stat.label);
  return sport === "cbb" || stat.source === "feature_snapshot";
}

export type RecentComparison = { label: string; away: string; home: string; note?: string };
/** Descriptive completed-game facts only; never an ATS record or grade input. */
export function recentCategoryRows(game: DailyEdgeGameDto, sport: ReviewSport, key: ReviewMarketKey, histories: readonly ReviewHistoryPoint[][]): RecentComparison[] {
  const market = key === "double_chance" ? game.soccerDoubleChanceMarket : game.markets[key];
  const fmt = (value: number | null) => value === null ? "—" : value.toFixed(1);
  const pair = (label: string, read: (rows: ReviewHistoryPoint[]) => string, note?: string) => ({ label, away: read(histories[0]), home: read(histories[1]), note });
  const frequency = (rows: ReviewHistoryPoint[], test: (g: ReviewHistoryPoint) => boolean) => rows.length ? `${rows.filter(test).length}/${rows.length}` : "—";
  if (sport === "mlb" && key === "first_inning") {
    const known = histories.map(rows => rows.filter(g => finite(g.firstInningRuns)));
    return [pair("Scoreless first innings", rows => { const valid = rows.filter(g => finite(g.firstInningRuns)); return frequency(valid, g => g.firstInningRuns === 0); }, `Verified opening frames: ${known[0].length}/${histories[0].length} ${game.awayTeam}, ${known[1].length}/${histories[1].length} ${game.homeTeam}. Whole-game first inning, not only this team's runs.`)];
  }
  if ((sport === "soccer" || sport === "ucl") && key === "first_inning") return [pair("Both teams scored", rows => frequency(rows, g => g.runsFor > 0 && g.runsAgainst > 0)), pair("Team scored", rows => frequency(rows, g => g.runsFor > 0)), pair("Clean sheets", rows => frequency(rows, g => g.runsAgainst === 0))];
  if (key === "double_chance") return [pair("Won or drew", rows => frequency(rows, g => g.runsFor >= g.runsAgainst), "Team-level non-loss history; not a forecast for either overlapping Double Chance contract.")];
  if (key === "total") {
    const line = market?.line;
    return [pair("Average completed-game total", rows => fmt(average(rows, g => g.runsFor + g.runsAgainst))), pair(`Above / below / equal ${finite(line) ? line : "unavailable line"}`, rows => !rows.length || !finite(line) ? "—" : `${rows.filter(g => g.runsFor + g.runsAgainst > line).length} / ${rows.filter(g => g.runsFor + g.runsAgainst < line).length} / ${rows.filter(g => g.runsFor + g.runsAgainst === line).length}`, "Each team's past game totals versus the current selected threshold. Historical closing lines are not used.")];
  }
  return [pair("Average scoring margin", rows => fmt(average(rows, g => g.runsFor - g.runsAgainst)), key === "first_inning" ? sport === "nhl" ? "Completed-game margin; not a puck-line record." : "Completed-game scoring margin; not an against-the-spread record." : "Completed-game margin, in this sport's scoring units.")];
}
