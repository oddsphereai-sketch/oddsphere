import type { Sport } from "@/lib/types/domain/Sport";
import type { DailyEdgeGameDto, KeyStatRow, MarketEdgeDto, OddsTrailStopDto } from "@/app/lab/lib/labTypes";
import type { MarketKey } from "@/app/dev/experience-preview/readerState";
import type { DailyEdgeGameAvailability } from "@/lib/services/dailyEdge/gameAvailability";
import type { NflPlayerPropsCurrentSeasonGame, NflPlayerPropsCurrentSeasonStat, NflPlayerPropsCurrentSeasonTeamStat } from "@/lib/services/football/nflPlayerPropsCurrentSeasonState";
import { isMatchupStat, statCategory } from "./statCategories";
import type { CfbCurrentAdvancedState } from "@/lib/services/football/cfbCurrentAdvancedState";

export const REVIEW_SPORTS = ["nfl", "cfb", "nba", "cbb", "wnba", "nhl", "mlb", "soccer", "ucl"] as const satisfies readonly Sport[];
export type ReviewSport = typeof REVIEW_SPORTS[number];
export type ReviewMarketKey = MarketKey | "double_chance";
export function resolveReviewMarket(requested: ReviewMarketKey, game?: DailyEdgeGameDto): ReviewMarketKey {
  return requested === "double_chance" && !game?.soccerDoubleChanceMarket ? "moneyline" : requested;
}
type SportContract = { label: string; markets: Record<MarketKey, string>; line: "spread" | "none"; scoring: string; stats: string; specialist: string; };
const basketball = { markets: { moneyline: "Moneyline", total: "Total", first_inning: "Spread" }, line: "spread", scoring: "points", stats: "Recent form · scoring · efficiency · pace", specialist: "Roster availability and sport-owned matchup metrics" } as const;
export const SPORT_CONTRACTS: Record<ReviewSport, SportContract> = {
  nfl: { ...basketball, label: "NFL", stats: "Recent form · quarterback matchup · offense · defense", specialist: "Expected QB is separate from the recent passing sample; injuries and weather retain their sources" },
  cfb: { ...basketball, label: "CFB", stats: "Recent form · offense · defense · quarterback context", specialist: "FBS/FCS scope, starter status and frozen model priors remain explicit" },
  nba: { ...basketball, label: "NBA" },
  cbb: { ...basketball, label: "CBB", specialist: "Recent games join exact school IDs; duplicate abbreviations cannot join histories" },
  wnba: { ...basketball, label: "WNBA" },
  nhl: { ...basketball, label: "NHL", markets: { moneyline: "Moneyline", total: "Total", first_inning: "Puck line" }, scoring: "goals", stats: "Recent form · scoring · special teams · goalies", specialist: "Confirmed/projected goalie status and NHL market settlement scope stay distinct" },
  mlb: { label: "MLB", markets: { moneyline: "Moneyline", total: "Total", first_inning: "First inning" }, line: "none", scoring: "runs", stats: "Recent form · starters · offense · bullpen", specialist: "First inning has its own NRFI/YRFI evidence and starter histories; no invented split or spread" },
  soccer: { label: "Soccer", markets: { moneyline: "Match result", total: "Total", first_inning: "BTTS" }, line: "none", scoring: "goals", stats: "Recent form · attack · defense · availability", specialist: "Regulation-time away/draw/home prices and forecast heads stay separate from exact-price grades" },
  ucl: { label: "Champions League", markets: { moneyline: "Match result", total: "Total", first_inning: "BTTS" }, line: "none", scoring: "goals", stats: "Competition-scoped recent form · attack · defense", specialist: "Leg, aggregate and neutral-venue context remain visible; regulation result is not qualification" },
};

export type CapturedChart = {
  label: string; ticker: string; context: { method: string; note: string; requestedLabel: string; displayLabel: string } | null;
  history: Array<[number, number]>; book: string; bookLine: number | null; bookPoints: Array<[number, number, number]>;
  cutoff: number; sourceRetrievedAt: string; notice?: string;
};
export type NflStatsContext = {
  release: string; updatedAt: string; completeThroughWeek: number; partialWeek?: {week:number;completedGames:number;scheduledGames:number};
  games: NflPlayerPropsCurrentSeasonGame[]; teamStats: (Pick<NflPlayerPropsCurrentSeasonTeamStat, "gameId"|"team"|"totalYards"|"totalOffensivePlays"|"rushingYards"|"netPassingYards"|"thirdDownConversions"|"thirdDownAttempts"|"turnovers"> & Partial<Pick<NflPlayerPropsCurrentSeasonTeamStat,"firstDowns"|"sacksAllowed"|"redZoneScores"|"redZoneAttempts"|"fourthDownConversions"|"fourthDownAttempts"|"possessionTimeSeconds">>)[]; quarterbacks: (Pick<NflPlayerPropsCurrentSeasonStat, "gameId"|"team"|"playerName"|"passing_attempts"|"passing_completions"|"passing_yards"|"passing_tds"|"passing_interceptions"> & {rushing_yards:number|null} & Partial<Pick<NflPlayerPropsCurrentSeasonStat,"playerId">>)[];
};
export type ReviewHistoryPoint = { date: string | null; opponent: string; runsFor: number; runsAgainst: number; totalRuns: number; firstInningRuns: number | null; won: boolean; drawn?: boolean };
export type ReviewSample = {
  illustrative?: boolean;
  id: string; label: string; game: DailyEdgeGameDto; asOf: string; sourceKey: string; sourceGeneratedAt: string;
  payloadSha256: string; history: Record<string, ReviewHistoryPoint[]>; availability: (Omit<DailyEdgeGameAvailability, "source"> & { source: string; publishedGoalies?:Array<{team:string;name:string;status:"expected"|"confirmed"}> }) | null;
  availabilityRetrievedAt?:string;
  charts?: Partial<Record<MarketKey, CapturedChart>>; nflContext?: NflStatsContext;
  historyNotice?: string;
  cfbContext?: CfbCurrentAdvancedState;
  cfbPassingContext?: import("./collegePassingStats").CollegePassingContext;
  archiveMlbRecords?: Record<MarketKey,OriginalArchiveRecord>;
  archivePitchers?:Array<{team:string;name:string;playerId:number;games:Array<{date:string;opponent:string;runsAllowed:number|null}>}>;
  archivedFinalScore?:{away:number;home:number};
  nhlReaderContext?: import("./nhlReaderStats").NhlReaderStats;
  seasonTeamStats?: {source:string;retrievedAt:string;season:number;seasonLabel?:string;rows:Array<{label:string;away:string;home:string}>;additionalGroups?:Array<{title:string;rows:Array<{label:string;away:string;home:string}>}>};
  originalRecords?: Array<{market:string;locked_at:string;snapshot_json:Record<string,unknown>}>;
};
export type ReviewDataset = {
  baseSha: string; capturedAt: string; sports: Array<{ sport: ReviewSport; sourceKey: string; sourceGeneratedAt: string; gameCount: number; samples: ReviewSample[]; gaps: string[] }>;
  archiveQuarantine?: Array<{sport:ReviewSport;reason:string;records:Array<{game_id:number;market:string;locked_at:string;snapshot_json:Record<string,unknown>}>}>;
};

export function originalEvaluatedBook(sample: ReviewSample, market: ReviewMarketKey): string | null {
  const native = market === "first_inning" && sample.game.sport === "wnba" ? "spread" : market;
  const record = sample.originalRecords?.find(row=>row.market===native && row.locked_at===sample.game.lockedAt);
  const tuple = record?.snapshot_json.decision_tuple as Record<string,unknown> | undefined;
  return typeof tuple?.evaluated_sportsbook === "string" ? tuple.evaluated_sportsbook : null;
}

export function lineKind(sport: ReviewSport, market: MarketKey): "spread" | "total" | null {
  if (market === "total") return "total";
  return market === "first_inning" && SPORT_CONTRACTS[sport].line === "spread" ? "spread" : null;
}

/** Pure presentation: never sort or edit the original stored tape in place. */
export function quoteStops(stops: readonly OddsTrailStopDto[], book?: string | null): OddsTrailStopDto[] {
  return stops.filter(s => Number.isFinite(s.american) && (!book || s.sportsbook?.toLowerCase() === book.toLowerCase()))
    .map((stop, i) => ({ stop, i })).sort((a, b) => {
      const at = Date.parse(a.stop.observedAt ?? ""), bt = Date.parse(b.stop.observedAt ?? "");
      return Number.isFinite(at) && Number.isFinite(bt) ? at - bt || a.i - b.i : a.i - b.i;
    }).map(({ stop }) => stop);
}
export function landmarks(stops: readonly OddsTrailStopDto[], field: "american" | "line") {
  const first = stops[0] ?? null, last = stops.at(-1) ?? null;
  const prior = last ? [...stops.slice(0, -1)].reverse().find(s => s[field] !== last[field]) ?? null : null;
  return { first, prior, last };
}
export function priceMovement(stops: readonly OddsTrailStopDto[]) {
  const { prior, last } = landmarks(stops, "american");
  if (!last || !prior) return "No recorded price change";
  if (prior.sportsbook?.trim().toLowerCase() !== last.sportsbook?.trim().toLowerCase()) return "Different sources";
  if (prior.line !== last.line) return "Different quoted lines";
  const implied = (n: number) => n > 0 ? 100 / (100 + n) : -n / (100 - n);
  return implied(last.american) > implied(prior.american) ? "Shorter" : "Longer";
}
export function pairedObservations(tapes: Array<{ stops: OddsTrailStopDto[] }>, kind: "spread" | "total" | null) {
  const rows = new Map<string, { at: string | null; book: string | null; quotes: Array<OddsTrailStopDto | undefined> }>();
  tapes.forEach((tape, index) => {
    const occurrences = new Map<string, number>();
    for (const stop of tape.stops) {
      // Different thresholds at the same timestamp remain separate facts.
      const threshold = kind === "spread" && stop.line !== null ? Math.abs(stop.line) : stop.line;
      const identity = JSON.stringify([stop.observedAt, stop.sportsbook, threshold]);
      const occurrence = occurrences.get(identity) ?? 0;
      occurrences.set(identity, occurrence + 1);
      const key = `${identity}:${occurrence}`;
      const row = rows.get(key) ?? { at: stop.observedAt, book: stop.sportsbook, quotes: [] };
      row.quotes[index] = stop;
      rows.set(key, row);
    }
  });
  return [...rows].sort(([, a], [, b]) => Date.parse(a.at ?? "") - Date.parse(b.at ?? ""));
}
export function storedHistory(sample: ReviewSample, side: "away" | "home") {
  const game = sample.game;
  // CBB must never fall back to an abbreviation-scoped generic history.
  const rows = game.sport === "cbb" ? game.cbbTeamHistory?.[side] ?? [] : sample.history[side === "away" ? game.awayTeam : game.homeTeam] ?? [];
  const cutoff = Math.min(Date.parse(sample.asOf), Date.parse(game.gameStartAt ?? sample.asOf), Date.parse(game.lockedAt ?? sample.asOf));
  return rows.filter(r => r.date && Number.isFinite(Date.parse(r.date)) && Date.parse(r.date) < cutoff)
    .slice().sort((a, b) => Date.parse(b.date!) - Date.parse(a.date!));
}
export const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
export function average<T>(rows: readonly T[], read: (row: T) => unknown): number | null {
  const values = rows.map(read).filter(finite);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}
export function ratio<T>(rows: readonly T[], numerator: (row: T) => unknown, denominator: (row: T) => unknown): number | null {
  const pairs = rows.map(r => [numerator(r), denominator(r)]).filter((p): p is [number, number] => finite(p[0]) && finite(p[1]) && p[1] > 0);
  const den = pairs.reduce((sum, p) => sum + p[1], 0);
  return den ? pairs.reduce((sum, p) => sum + p[0], 0) / den : null;
}
export function nativeLineLabel(market: MarketEdgeDto, sport: ReviewSport, key: MarketKey) {
  if (lineKind(sport, key) === "total") return "Game total";
  return (market.pick ?? "Reference side").replace(/\s+[+-]?\d+(?:\.\d+)?$/, "");
}

export type ReaderMatchupStat = { stat: KeyStatRow; fromMarket: ReviewMarketKey };

/** Matchup context is not a selected-market projection. Preserve exact rows
 * and native windows, including NBA ratings exposed only on the spread DTO.
 * This reads display evidence and never becomes a model input or new grade. */
export function readerMatchupStats(game: DailyEdgeGameDto, sport: ReviewSport, selected: ReviewMarketKey): ReaderMatchupStat[] {
  if (sport === "nfl" || sport === "cfb") return [];
  const keys: ReviewMarketKey[] = [selected, ...(["moneyline", "total", "first_inning"] as const).filter(key => key !== selected)];
  if (game.soccerDoubleChanceMarket && !keys.includes("double_chance")) keys.push("double_chance");
  const result: ReaderMatchupStat[] = [];
  const seen = new Set<string>();
  for (const key of keys) {
    const market = key === "double_chance" ? game.soccerDoubleChanceMarket : game.markets[key];
    for (const stat of market?.keyStats ?? []) {
      // CBB's source-captured recent-D1 metrics retain their original labels.
      // NHL/soccer computed probability/projection rows belong in Model.
      if (sport === "mlb" && (key === "first_inning") !== (selected === "first_inning")) continue;
      if (!isMatchupStat(sport, selected, stat)) continue;
      const identity = JSON.stringify([stat.label, stat.awayValue, stat.homeValue, stat.source]);
      if (seen.has(identity)) continue;
      seen.add(identity);
      result.push({ stat, fromMarket: key });
    }
  }
  const category = statCategory(sport, selected);
  return result.sort((a, b) => Number(category.priority.test(b.stat.label)) - Number(category.priority.test(a.stat.label)));
}

export type OriginalArchiveRecord={id:number;game_id:number;market:string;pick:string|null;side:string|null;line_value:number|null;odds_american:number|null;model_probability:number|null;market_probability:number|null;edge:number|null;play_grade:string|null;no_bet:boolean|null;no_bet_reason:string|null;confidence:number|null;locked_at:string;snapshot_json:Record<string,unknown>};
