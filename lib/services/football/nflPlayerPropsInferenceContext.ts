import {NFL_STARTER_RECONCILIATION_RELEASES} from "./nflStarterReconciliationReleases";
import { createHash } from "node:crypto";
import {resolveNflAvailabilityAdjustedQuarterbackDepth} from "./nflR6MoneylineShadow";
import type { SupabaseClient } from "@supabase/supabase-js";
import { visitNflForwardEvidence } from "./nflForwardEvidenceStore";
import {
  fetchBalldontlieNflSlateAvailability,
  nflAvailabilityRequestBudgetMaximum,
  type NflAvailabilityMatchup,
} from "./balldontlieNflAvailability";
import {
  fetchBalldontlieNflTeamDepthSnapshots,
} from "./balldontlieNflRoster";
import type { NflPreviewTeam } from "./balldontlieNflPreviewSlate";
import {
  fetchBalldontlieNflRegularSlate,
  type NflPreviewBookOdds,
} from "./balldontlieNflPreviewSlate";
import {
  NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE,
  hasNflStoredLockedDecision,
  type NflForwardTeamDepthSnapshot,
  type NflForwardEvidencePayload,
  type NflForwardStoredEvidence,
  type NflForwardWeatherSnapshot,
} from "./nflForwardEvidence";
import type { DailyEdgeGameAvailability } from "../dailyEdge/gameAvailability";
import type { NflPlayerPropsObservationSnapshot } from "./nflPlayerPropsContract";

export const NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE = NFL_STARTER_RECONCILIATION_RELEASES.propsContext;

export type NflPlayerPropsExcludedGame = {
  canonicalGameId: string;
  reason: "forward_evidence_missing" | "injury_evidence_missing" | "coverage_incomplete";
};

export type NflPlayerPropsInferenceGameContext = {
  canonicalGameId: string;
  scheduledStart: string;
  awayTeam: string;
  homeTeam: string;
  awayDepth: NflForwardTeamDepthSnapshot;
  homeDepth: NflForwardTeamDepthSnapshot;
  injuries: DailyEdgeGameAvailability;
  injuryEvidenceAvailable: boolean;
  mainMarket: {
    capturedAt: string;
    currentBooks: NflPreviewBookOdds[];
  };
  weather?: NflForwardWeatherSnapshot | null;
};

export type NflPlayerPropsInferenceContext = {
  release: typeof NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE;
  source: "direct_provider" | "nfl_forward_evidence";
  providerSnapshotRelease: NflPlayerPropsObservationSnapshot["snapshotRelease"];
  providerSnapshotGeneratedAt: string;
  capturedAt: string;
  season: number;
  week: number;
  phase: NflPlayerPropsObservationSnapshot["phase"];
  games: NflPlayerPropsInferenceGameContext[];
  excludedGames: NflPlayerPropsExcludedGame[];
  requestBudget: { teams: number; rosters: number; injuriesMaximum: number; mainMarket: number; totalMaximum: number };
  coverage: {
    games: number;
    teams: number;
    depthTeams: number;
    injuryGames: number;
    expectedQuarterbacks: number;
    mainMarketGames: number;
  };
  sourceSha256: string;
  healthHolds: string[];
};

export async function collectNflPlayerPropsInferenceContext(args: {
  snapshot: NflPlayerPropsObservationSnapshot;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  capturedAt?: string;
}): Promise<NflPlayerPropsInferenceContext> {
  const apiKey = args.apiKey ?? process.env.BALLDONTLIE_API_KEY;
  if (!apiKey) throw new Error("BALLDONTLIE_API_KEY is required for NFL props inference context.");
  const fetchImpl = args.fetchImpl ?? fetch;
  const capturedAt = args.capturedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(capturedAt))) throw new Error("NFL props context capturedAt is invalid.");
  if (args.snapshot.games.length < 1 || args.snapshot.games.length > 18) throw new Error("NFL props context slate size is invalid.");
  const teams = await fetchTeams(apiKey, fetchImpl);
  const requested = [...new Set(args.snapshot.games.flatMap((game) => [game.awayTeam, game.homeTeam]))];
  const selectedTeams = requested.map((abbreviation) => teams.get(abbreviation)).filter((team): team is NflPreviewTeam => team !== undefined);
  if (selectedTeams.length !== requested.length) throw new Error("NFL props context team identity is incomplete.");
  const depth = await fetchBalldontlieNflTeamDepthSnapshots({ teams: selectedTeams, season: args.snapshot.season, capturedAt, apiKey, fetchImpl });
  const matchupArgs: NflAvailabilityMatchup[] = args.snapshot.games.map((game) => ({
    id: game.providerGameId,
    awayTeam: game.awayTeam,
    homeTeam: game.homeTeam,
    awayTeamId: teams.get(game.awayTeam)!.id,
    homeTeamId: teams.get(game.homeTeam)!.id,
  }));
  const availabilityRequestsMaximum = nflAvailabilityRequestBudgetMaximum(matchupArgs);
  const availability = await fetchBalldontlieNflSlateAvailability(matchupArgs, {
    apiKey,
    fetchImpl,
    season: args.snapshot.season,
    week: args.snapshot.week,
    seasonType: args.snapshot.phase === "preseason" ? 1 : args.snapshot.phase === "postseason" ? 3 : 2,
  });
  if (!availability) throw new Error("NFL props context injury collection is unavailable.");
  const mainMarket = await fetchBalldontlieNflRegularSlate({ season: args.snapshot.season, week: args.snapshot.week, apiKey, fetchImpl });
  const byGame = new Map(availability.map((game) => [game.eventId, game]));
  const games = args.snapshot.games.map((game) => {
    const providerAwayDepth = depth.byTeam[game.awayTeam];
    const providerHomeDepth = depth.byTeam[game.homeTeam];
    const injuries = byGame.get(game.providerGameId);
    if (!providerAwayDepth || !providerHomeDepth || !injuries) throw new Error(`NFL props context is incomplete for ${game.providerGameId}.`);
    const beforeLock=Date.parse(capturedAt)<Date.parse(game.scheduledStart)-3_600_000;
    const awayDepth=beforeLock?resolveNflAvailabilityAdjustedQuarterbackDepth(providerAwayDepth,injuries):providerAwayDepth;
    const homeDepth=beforeLock?resolveNflAvailabilityAdjustedQuarterbackDepth(providerHomeDepth,injuries):providerHomeDepth;
    const currentBooks = mainMarket.currentOddsAllBooksByGame[game.providerGameId] ?? [];
    return { canonicalGameId: game.providerGameId, scheduledStart: game.scheduledStart, awayTeam: game.awayTeam, homeTeam: game.homeTeam, awayDepth, homeDepth, injuries, injuryEvidenceAvailable: true, mainMarket: { capturedAt: mainMarket.fetchedAt, currentBooks }, weather: null };
  });
  const healthHolds = [
    games.some((game) => !game.awayDepth.expectedStartingQuarterback || !game.homeDepth.expectedStartingQuarterback) ? "expected_quarterback_incomplete" : null,
    games.some((game) => game.injuries.reportUpdatedAt === null) ? "injury_report_timestamp_incomplete" : null,
    games.some((game) => game.mainMarket.currentBooks.length === 0) ? "main_market_incomplete" : null,
  ].filter((value): value is string => value !== null);
  const sourceSha256 = createHash("sha256").update(JSON.stringify({ snapshot: args.snapshot.snapshotRelease, generatedAt: args.snapshot.generatedAt, capturedAt, games })).digest("hex");
  return {
    release: NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE,
    source: "direct_provider",
    providerSnapshotRelease: args.snapshot.snapshotRelease,
    providerSnapshotGeneratedAt: args.snapshot.generatedAt,
    capturedAt,
    season: args.snapshot.season,
    week: args.snapshot.week,
    phase: args.snapshot.phase,
    games,
    excludedGames: [],
    requestBudget: { teams: 1, rosters: depth.requests, injuriesMaximum: availabilityRequestsMaximum, mainMarket: mainMarket.providerRequests, totalMaximum: 1 + depth.requests + availabilityRequestsMaximum + mainMarket.providerRequests },
    coverage: {
      games: games.length,
      teams: selectedTeams.length,
      depthTeams: Object.keys(depth.byTeam).length,
      injuryGames: availability.length,
      expectedQuarterbacks: games.reduce((count, game) => count + Number(Boolean(game.awayDepth.expectedStartingQuarterback)) + Number(Boolean(game.homeDepth.expectedStartingQuarterback)), 0),
      mainMarketGames: games.filter((game) => game.mainMarket.currentBooks.length > 0).length,
    },
    sourceSha256,
    healthHolds,
  };
}

type ForwardContextArgs = {
  snapshot: NflPlayerPropsObservationSnapshot;
  capturedAt: string;
};

/** One selector defines both the ordinary pure build and the streaming read.
 * Equal time/stage retains the first observation, exactly as the original scan.
 * Rows outside the current collector's game inventory cannot supply context.
 */
function createForwardContextSelection(args: ForwardContextArgs) {
  const capturedAtMs = Date.parse(args.capturedAt);
  if (!Number.isFinite(capturedAtMs)) throw new Error("NFL props shared context capturedAt is invalid.");
  const gameIds = new Set(args.snapshot.games.map(game => game.providerGameId));
  const latest = new Map<string, NflForwardStoredEvidence & { payload: NflForwardEvidencePayload }>();
  const latestWithInjuries = new Map<string, NflForwardStoredEvidence & { payload: NflForwardEvidencePayload }>();
  const accept = (row: NflForwardStoredEvidence) => {
    if (!gameIds.has(row.providerGameId)) return;
    if (row.payload.schemaRelease !== NFL_FORWARD_EVIDENCE_SCHEMA_RELEASE) return;
    if (row.payload.season !== args.snapshot.season || row.payload.week !== args.snapshot.week) return;
    if (Date.parse(row.capturedAt) > capturedAtMs) return;
    const current = latest.get(row.providerGameId);
    if (!current || compareEvidence(row, current) > 0) {
      latest.set(row.providerGameId, row as NflForwardStoredEvidence & { payload: NflForwardEvidencePayload });
    }
    const injuryCurrent = latestWithInjuries.get(row.providerGameId);
    if (row.payload.injuries && (!injuryCurrent || compareEvidence(row, injuryCurrent) > 0)) {
      latestWithInjuries.set(row.providerGameId, row as NflForwardStoredEvidence & { payload: NflForwardEvidencePayload });
    }
  };
  return { latest, latestWithInjuries, accept };
}

export async function readNflPlayerPropsInferenceContextFromForwardEvidence(args: ForwardContextArgs & {
  client: SupabaseClient;
}): Promise<NflPlayerPropsInferenceContext & { source: "nfl_forward_evidence" }> {
  const selection = createForwardContextSelection(args);
  await visitNflForwardEvidence({ client: args.client, season: args.snapshot.season,
    week: args.snapshot.week, onRow: selection.accept });
  // All pages, original hashes, and original resource limits have passed before
  // this result can reach any forecast, source handoff or paid review claim.
  return buildNflPlayerPropsInferenceContextFromForwardEvidence({ ...args,
    evidence: [...new Set([...selection.latest.values(), ...selection.latestWithInjuries.values()])] });
}

export function buildNflPlayerPropsInferenceContextFromForwardEvidence(args: ForwardContextArgs & {
  evidence: NflForwardStoredEvidence[];
}): NflPlayerPropsInferenceContext & { source: "nfl_forward_evidence" } {
  const { latest, latestWithInjuries, accept } = createForwardContextSelection(args);
  const capturedAtMs = Date.parse(args.capturedAt);
  for (const row of args.evidence) accept(row);
  const sourceRows: Array<NflForwardStoredEvidence & { payload: NflForwardEvidencePayload }> = [];
  const games: NflPlayerPropsInferenceGameContext[] = [];
  const excludedGames: NflPlayerPropsExcludedGame[] = [];
  for (const game of args.snapshot.games) {
    const row = latest.get(game.providerGameId);
    if (!row) {
      excludedGames.push({ canonicalGameId: game.providerGameId, reason: "forward_evidence_missing" });
      continue;
    }
    const payload = row.payload;
    const injuryRow = payload.injuries ? row : latestWithInjuries.get(game.providerGameId);
    if (Date.parse(payload.game.scheduledStart) !== Date.parse(game.scheduledStart)
      || payload.game.away.abbreviation !== game.awayTeam
      || payload.game.home.abbreviation !== game.homeTeam) {
      throw new Error(`NFL props shared context game identity mismatch for ${game.providerGameId}.`);
    }
    if (!payload.coverage.rosterAndDepth || payload.market.currentBooks.length === 0) {
      excludedGames.push({ canonicalGameId: game.providerGameId, reason: "coverage_incomplete" });
      continue;
    }
    const injuryEvidenceAvailable = Boolean(injuryRow?.payload.injuries);
    const injuries = injuryRow?.payload.injuries ?? unavailableInjuryContext(payload);
    const reconcileStarter=!hasNflStoredLockedDecision(row)&&payload.stage!=="t60"&&
      capturedAtMs<Date.parse(game.scheduledStart)-3_600_000;
    sourceRows.push(row);
    if (injuryRow && injuryRow.id !== row.id) sourceRows.push(injuryRow);
    games.push({
      canonicalGameId: game.providerGameId,
      scheduledStart: game.scheduledStart,
      awayTeam: game.awayTeam,
      homeTeam: game.homeTeam,
      awayDepth: reconcileStarter
        ?resolveNflAvailabilityAdjustedQuarterbackDepth(payload.startersAndDepth.away,injuries):payload.startersAndDepth.away,
      homeDepth: reconcileStarter
        ?resolveNflAvailabilityAdjustedQuarterbackDepth(payload.startersAndDepth.home,injuries):payload.startersAndDepth.home,
      injuries,
      injuryEvidenceAvailable,
      mainMarket: { capturedAt: payload.capturedAt, currentBooks: payload.market.currentBooks },
      weather: payload.weather,
    });
  }
  if (games.length === 0) {
    throw new Error("NFL props shared context has no games with complete forward evidence.");
  }
  const healthHolds = [
    ...excludedGames.map((game) => `game_${game.canonicalGameId}_${game.reason}`),
    ...games.filter((game) => !game.injuryEvidenceAvailable)
      .map((game) => `game_${game.canonicalGameId}_injury_evidence_missing`),
    games.some((game) => !game.awayDepth.expectedStartingQuarterback || !game.homeDepth.expectedStartingQuarterback) ? "expected_quarterback_incomplete" : null,
    games.some((game) => game.injuries.reportUpdatedAt === null) ? "injury_report_timestamp_incomplete" : null,
    games.some((game) => game.mainMarket.currentBooks.length === 0) ? "main_market_incomplete" : null,
  ].filter((value): value is string => value !== null);
  const sourceSha256 = createHash("sha256").update(JSON.stringify({
    snapshot: args.snapshot.snapshotRelease,
    generatedAt: args.snapshot.generatedAt,
    capturedAt: args.capturedAt,
    evidence: [...new Map(sourceRows.map((row) => [row.id, row])).values()]
      .map((row) => ({ id: row.id, capturedAt: row.capturedAt, sha256: row.payloadSha256 })),
  })).digest("hex");
  return {
    release: NFL_PLAYER_PROPS_INFERENCE_CONTEXT_RELEASE,
    source: "nfl_forward_evidence",
    providerSnapshotRelease: args.snapshot.snapshotRelease,
    providerSnapshotGeneratedAt: args.snapshot.generatedAt,
    capturedAt: new Date(capturedAtMs).toISOString(),
    season: args.snapshot.season,
    week: args.snapshot.week,
    phase: args.snapshot.phase,
    games,
    excludedGames,
    requestBudget: { teams: 0, rosters: 0, injuriesMaximum: 0, mainMarket: 0, totalMaximum: 0 },
    coverage: {
      games: games.length,
      teams: new Set(games.flatMap((game) => [game.awayTeam, game.homeTeam])).size,
      depthTeams: games.length * 2,
      injuryGames: games.filter((game) => game.injuryEvidenceAvailable).length,
      expectedQuarterbacks: games.reduce((count, game) => count + Number(Boolean(game.awayDepth.expectedStartingQuarterback)) + Number(Boolean(game.homeDepth.expectedStartingQuarterback)), 0),
      mainMarketGames: games.filter((game) => game.mainMarket.currentBooks.length > 0).length,
    },
    sourceSha256,
    healthHolds,
  };
}

function unavailableInjuryContext(payload: NflForwardEvidencePayload): DailyEdgeGameAvailability {
  return {
    eventId: payload.game.providerGameId,
    awayTeam: payload.game.away.abbreviation,
    homeTeam: payload.game.home.abbreviation,
    source: "BALLDONTLIE",
    sourceLabel: "BALLDONTLIE",
    sourceUrl: null,
    reportDate: null,
    reportUpdatedAt: null,
    teams: [
      { abbreviation: payload.game.away.abbreviation, teamName: payload.game.away.name, players: [] },
      { abbreviation: payload.game.home.abbreviation, teamName: payload.game.home.name, players: [] },
    ],
  };
}

function compareEvidence(first: NflForwardStoredEvidence, second: NflForwardStoredEvidence): number {
  const timestamp = Date.parse(first.capturedAt) - Date.parse(second.capturedAt);
  if (timestamp !== 0) return timestamp;
  const stageRank = { opening: 0, unlocked: 1, t60: 2 } as const;
  return stageRank[first.stage] - stageRank[second.stage];
}

async function fetchTeams(apiKey: string, fetchImpl: typeof fetch): Promise<Map<string, NflPreviewTeam>> {
  const response = await fetchImpl("https://api.balldontlie.io/nfl/v1/teams", {
    headers: { Authorization: apiKey, accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`BALLDONTLIE NFL teams failed with HTTP ${response.status}.`);
  const body = await response.json() as { data?: unknown };
  if (!Array.isArray(body.data)) throw new Error("BALLDONTLIE NFL teams payload is malformed.");
  const teams = new Map<string, NflPreviewTeam>();
  for (const value of body.data) {
    if (value === null || typeof value !== "object") continue;
    const row = value as Record<string, unknown>;
    const id = typeof row.id === "number" && Number.isInteger(row.id) ? row.id : null;
    const abbreviation = typeof row.abbreviation === "string" ? row.abbreviation.trim().toUpperCase() : null;
    const name = typeof row.full_name === "string" ? row.full_name.trim() : abbreviation;
    if (id !== null && abbreviation && name) teams.set(abbreviation, { id, abbreviation, name });
  }
  return teams;
}
