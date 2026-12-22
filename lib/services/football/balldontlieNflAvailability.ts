import {NFL_STARTER_RECONCILIATION_RELEASES} from "./nflStarterReconciliationReleases";
import type {
  DailyEdgeAvailabilityPlayer,
  DailyEdgeGameAvailability,
  DailyEdgeTeamAvailability,
} from "@/lib/services/dailyEdge/gameAvailability";
import {isNflPracticeParticipation} from "./nflAvailabilitySemantics";

export type NflAvailabilityMatchup = {
  id: string;
  awayTeam: string;
  homeTeam: string;
  awayTeamId?: number;
  homeTeamId?: number;
};

type BdlNflInjuryRow = {
  player?: {
    first_name?: unknown;
    last_name?: unknown;
    position?: unknown;
    position_abbreviation?: unknown;
    team?: {
      abbreviation?: unknown;
      full_name?: unknown;
    };
  };
  status?: unknown;
  comment?: unknown;
  date?: unknown;
};

type BdlNflInjuryPage = {
  data?: unknown;
  meta?: { next_cursor?: unknown } | null;
};

type BdlNflPracticeReport = {
  date?: unknown;
  status?: unknown;
};

type BdlNflDesignationRow = {
  game_id?: unknown;
  player?: {
    first_name?: unknown;
    last_name?: unknown;
    position?: unknown;
    position_abbreviation?: unknown;
  };
  team?: {
    abbreviation?: unknown;
    full_name?: unknown;
  };
  practice_reports?: unknown;
  injury?: unknown;
  game_status?: unknown;
  active?: unknown;
  did_not_play?: unknown;
  updated_at?: unknown;
};

const NFL_INJURIES_ENDPOINT = "https://api.balldontlie.io/nfl/v1/player_injuries";
const NFL_DESIGNATIONS_ENDPOINT = "https://api.balldontlie.io/nfl/v1/player_designations";
const NFL_TEAMS_ENDPOINT = "https://api.balldontlie.io/nfl/v1/teams";
const NFL_INJURIES_DOCS = "https://nfl.balldontlie.io/#player-designations";
export const NFL_AVAILABILITY_CONTINUITY_RELEASE = NFL_STARTER_RECONCILIATION_RELEASES.availability;
export const NFL_VERIFIED_AVAILABILITY_FALLBACK_RELEASE =
  "nfl_availability_fallback_2026_12_02_r1_verified_report" as const;
// A full 32-team regular-season slate currently exceeds four 100-row pages
// (Week 2, 2026 returned 488 rows). Keep the request bounded, but do not turn
// a valid fifth page into a slate-wide "injuries unavailable" result.
export const NFL_INJURY_MAX_PAGES = 8;
export const NFL_DESIGNATION_TEAM_BATCH_SIZE = 8;
export const NFL_DESIGNATION_MAX_PAGES_PER_BATCH = 8;
export const NFL_AVAILABILITY_TRANSIENT_RETRIES_PER_BATCH = 2;

export function nflAvailabilityRequestBudgetMaximum(matchups: NflAvailabilityMatchup[]): number {
  const teamCount = new Set(matchups.flatMap((matchup) => [matchup.awayTeam, matchup.homeTeam])).size;
  const batches = Math.ceil(teamCount / NFL_DESIGNATION_TEAM_BATCH_SIZE);
  return batches * (
    NFL_DESIGNATION_MAX_PAGES_PER_BATCH + NFL_AVAILABILITY_TRANSIENT_RETRIES_PER_BATCH +
    NFL_INJURY_MAX_PAGES + NFL_AVAILABILITY_TRANSIENT_RETRIES_PER_BATCH
  );
}

/**
 * Read-only NFL availability collector for a stored Daily Edge snapshot.
 *
 * The endpoint is paginated league-wide, so one bounded collection can serve
 * the entire weekly slate. This function must be called by a scheduled or
 * cached server workflow, never once per card, user, or browser render.
 */
export async function fetchBalldontlieNflSlateAvailability(
  matchups: NflAvailabilityMatchup[],
  options: {
    apiKey?: string;
    fetchImpl?: typeof fetch;
    season?: number;
    week?: number;
    seasonType?: 1 | 2 | 3;
    /** Adopted only by a separately versioned writer; legacy consumers stay exact. */
    reportPolicy?: typeof NFL_VERIFIED_AVAILABILITY_FALLBACK_RELEASE;
  } = {},
): Promise<DailyEdgeGameAvailability[] | null> {
  const apiKey = options.apiKey ?? process.env.BALLDONTLIE_API_KEY;
  const fetchImpl = options.fetchImpl ?? fetch;
  const requireVerifiedReport = options.reportPolicy === NFL_VERIFIED_AVAILABILITY_FALLBACK_RELEASE;
  if (!apiKey || matchups.length === 0) return null;

  const requestedTeams = new Set(
    matchups.flatMap((matchup) => [matchup.awayTeam, matchup.homeTeam]),
  );

  try {
    const suppliedTeamIds = matchups.flatMap((matchup) => [matchup.awayTeamId, matchup.homeTeamId]);
    const teamIdByAbbreviation = suppliedTeamIds.every((value): value is number => Number.isInteger(value))
      ? new Map(matchups.flatMap((matchup) => [
          [matchup.awayTeam, matchup.awayTeamId!] as const,
          [matchup.homeTeam, matchup.homeTeamId!] as const,
        ]))
      : await fetchNflTeamIds(requestedTeams, apiKey, fetchImpl);
    if (teamIdByAbbreviation === null || teamIdByAbbreviation.size !== requestedTeams.size) return null;
    const teamIds = [...teamIdByAbbreviation.values()];
    const coveredMatchups = (coveredTeamIds: ReadonlySet<number>) => matchups.filter((matchup) => {
      const awayId = teamIdByAbbreviation.get(matchup.awayTeam);
      const homeId = teamIdByAbbreviation.get(matchup.homeTeam);
      return awayId !== undefined && homeId !== undefined && coveredTeamIds.has(awayId) && coveredTeamIds.has(homeId);
    });
    const output = new Map<string, DailyEdgeGameAvailability>();

    if (validDesignationScope(options)) {
      const designationRead = await fetchDesignationRows({
        apiKey,
        fetchImpl,
        teamIds,
        season: options.season,
        week: options.week,
        seasonType: options.seasonType,
      });
      if (designationRead !== null) {
        for (const availability of normalizeNflDesignationGames(
          designationRead.rows,
          coveredMatchups(designationRead.coveredTeamIds),
        )) {
          // An exhausted HTTP response is not a verified player report. Use
          // the writer's existing first-capture rules before calling a game
          // resolved, so an empty designation cannot bypass the fallback and
          // then become an injury_report_unavailable hold downstream.
          if (!requireVerifiedReport || mergeNflAvailabilityWithPrior(availability, null) !== null) {
            output.set(availability.eventId, availability);
          }
        }
        if (output.size === matchups.length) return [...output.values()];
      }
    }

    const unresolved = matchups.filter((matchup) => !output.has(matchup.id));
    const unresolvedTeamIds = [...new Set(unresolved.flatMap((matchup) => [
      teamIdByAbbreviation.get(matchup.awayTeam),
      teamIdByAbbreviation.get(matchup.homeTeam),
    ]).filter((value): value is number => value !== undefined))];
    const legacyRead = await fetchLegacyInjuryRows({ apiKey, fetchImpl, teamIds: unresolvedTeamIds });
    if (legacyRead === null) return output.size ? [...output.values()] : null;
    const legacyMatchups = coveredMatchups(legacyRead.coveredTeamIds)
      .filter((matchup) => !output.has(matchup.id));
    const legacyTeams = new Set(legacyMatchups.flatMap((matchup) => [matchup.awayTeam, matchup.homeTeam]));
    const teams = normalizeNflInjuryTeams(legacyRead.rows, legacyTeams);
    const teamByAbbreviation = new Map(teams.map((team) => [team.abbreviation, team]));
    const reportUpdatedAt = latestPlayerReportTime(teams);
    for (const matchup of legacyMatchups) {
      output.set(matchup.id, {
        eventId: matchup.id,
        awayTeam: matchup.awayTeam,
        homeTeam: matchup.homeTeam,
        source: "BALLDONTLIE",
        sourceLabel: "BALLDONTLIE NFL injury report",
        sourceUrl: NFL_INJURIES_DOCS,
        reportUpdatedAt,
        teams: [
          teamByAbbreviation.get(matchup.awayTeam) ?? emptyTeam(matchup.awayTeam),
          teamByAbbreviation.get(matchup.homeTeam) ?? emptyTeam(matchup.homeTeam),
        ],
      });
    }
    return output.size ? [...output.values()] : null;
  } catch {
    return null;
  }
}

function validDesignationScope(options: {
  season?: number;
  week?: number;
  seasonType?: 1 | 2 | 3;
}): options is { season: number; week: number; seasonType: 1 | 2 | 3 } {
  return typeof options.season === "number" && Number.isInteger(options.season) &&
    typeof options.week === "number" && Number.isInteger(options.week) && options.week > 0 &&
    (options.seasonType === 1 || options.seasonType === 2 || options.seasonType === 3);
}

async function fetchDesignationRows(args: {
  apiKey: string;
  fetchImpl: typeof fetch;
  teamIds: number[];
  season: number;
  week: number;
  seasonType: 1 | 2 | 3;
}): Promise<{ rows: BdlNflDesignationRow[]; coveredTeamIds: Set<number> } | null> {
  const batches = chunk(args.teamIds, NFL_DESIGNATION_TEAM_BATCH_SIZE);
  const results: Array<{ rows: BdlNflDesignationRow[]; coveredTeamIds: Set<number> } | null> = [];
  // Keep provider batches sequential. Bursting four cursor chains in parallel
  // intermittently rate-limited one batch and used to poison the entire slate.
  for (const teamIds of batches) {
    const rows: BdlNflDesignationRow[] = [];
    const retryBudget = { remaining: NFL_AVAILABILITY_TRANSIENT_RETRIES_PER_BATCH };
    let cursor: string | null = null;
    let result: { rows: BdlNflDesignationRow[]; coveredTeamIds: Set<number> } | null = null;
    for (let page = 0; page < NFL_DESIGNATION_MAX_PAGES_PER_BATCH; page += 1) {
      const params = new URLSearchParams({
        season: String(args.season),
        week: String(args.week),
        per_page: "100",
      });
      params.append("season_types[]", String(args.seasonType));
      for (const teamId of teamIds) params.append("team_ids[]", String(teamId));
      if (cursor) params.set("cursor", cursor);
      const body = await fetchJsonPage(
        `${NFL_DESIGNATIONS_ENDPOINT}?${params.toString()}`,
        args.apiKey,
        args.fetchImpl,
        retryBudget,
      );
      if (body === null) break;
      rows.push(...body.data.filter((row): row is BdlNflDesignationRow => row !== null && typeof row === "object"));
      cursor = pageCursor(body.meta);
      if (!cursor) {
        result = { rows, coveredTeamIds: new Set(teamIds) };
        break;
      }
    }
    results.push(result);
  }
  const successful = results.filter((value): value is NonNullable<typeof value> => value !== null);
  if (successful.length === 0) return null;
  return {
    rows: successful.flatMap((value) => value.rows),
    coveredTeamIds: new Set(successful.flatMap((value) => [...value.coveredTeamIds])),
  };
}

async function fetchLegacyInjuryRows(args: {
  apiKey: string;
  fetchImpl: typeof fetch;
  teamIds: number[];
}): Promise<{ rows: BdlNflInjuryRow[]; coveredTeamIds: Set<number> } | null> {
  const batches = chunk(args.teamIds, NFL_DESIGNATION_TEAM_BATCH_SIZE);
  const results: Array<{ rows: BdlNflInjuryRow[]; coveredTeamIds: Set<number> } | null> = [];
  for (const teamIds of batches) {
    const rows: BdlNflInjuryRow[] = [];
    const retryBudget = { remaining: NFL_AVAILABILITY_TRANSIENT_RETRIES_PER_BATCH };
    let cursor: string | null = null;
    let result: { rows: BdlNflInjuryRow[]; coveredTeamIds: Set<number> } | null = null;
    for (let page = 0; page < NFL_INJURY_MAX_PAGES; page += 1) {
      const params = new URLSearchParams({ per_page: "100" });
      for (const teamId of teamIds) params.append("team_ids[]", String(teamId));
      if (cursor) params.set("cursor", cursor);
      const body = await fetchJsonPage(
        `${NFL_INJURIES_ENDPOINT}?${params.toString()}`,
        args.apiKey,
        args.fetchImpl,
        retryBudget,
      );
      if (body === null) break;
      rows.push(...body.data.filter((row): row is BdlNflInjuryRow => row !== null && typeof row === "object"));
      cursor = pageCursor(body.meta);
      if (!cursor) {
        result = { rows, coveredTeamIds: new Set(teamIds) };
        break;
      }
    }
    results.push(result);
  }
  const successful = results.filter((value): value is NonNullable<typeof value> => value !== null);
  if (successful.length === 0) return null;
  return {
    rows: successful.flatMap((value) => value.rows),
    coveredTeamIds: new Set(successful.flatMap((value) => [...value.coveredTeamIds])),
  };
}

async function fetchJsonPage(
  url: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  retryBudget: { remaining: number },
): Promise<{ data: unknown[]; meta?: { next_cursor?: unknown } | null } | null> {
  for (;;) {
    try {
      const response = await fetchImpl(url, {
        headers: { Authorization: apiKey, accept: "application/json" },
      });
      const retryable = response.status === 408 || response.status === 425 || response.status === 429 || response.status >= 500;
      if (retryable && retryBudget.remaining > 0) {
        retryBudget.remaining -= 1;
        await boundedRetryDelay(response, retryBudget.remaining);
        continue;
      }
      if (!response.ok || !(response.headers.get("content-type") ?? "").toLowerCase().includes("json")) return null;
      const body = await response.json() as BdlNflInjuryPage;
      return Array.isArray(body.data) ? { data: body.data, meta: body.meta } : null;
    } catch {
      if (retryBudget.remaining <= 0) return null;
      retryBudget.remaining -= 1;
      await boundedRetryDelay(null, retryBudget.remaining);
    }
  }
}

async function boundedRetryDelay(response: Response | null, retriesRemaining: number): Promise<void> {
  const retryAfterHeader = response?.headers.get("retry-after") ?? null;
  const retryAfter = retryAfterHeader === null ? Number.NaN : Number(retryAfterHeader);
  const delayMs = Number.isFinite(retryAfter) && retryAfter >= 0
    ? Math.min(2_000, retryAfter * 1_000)
    : retriesRemaining > 0 ? 250 : 1_000;
  await new Promise((resolve) => setTimeout(resolve, delayMs));
}

function pageCursor(meta: { next_cursor?: unknown } | null | undefined): string | null {
  const nextCursor = meta?.next_cursor;
  return typeof nextCursor === "string" || typeof nextCursor === "number" ? String(nextCursor) : null;
}

function chunk<T>(values: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < values.length; index += size) chunks.push(values.slice(index, index + size));
  return chunks;
}

function normalizeNflDesignationGames(
  rows: BdlNflDesignationRow[],
  matchups: NflAvailabilityMatchup[],
): DailyEdgeGameAvailability[] {
  const matchupsByGame = new Map(matchups.map((matchup) => [providerGameId(matchup.id), matchup]));
  const rowsByGame = new Map<string, BdlNflDesignationRow[]>();
  for (const row of rows) {
    const gameId = integerString(row.game_id);
    const abbreviation = stringValue(row.team?.abbreviation)?.toUpperCase() ?? null;
    const matchup = gameId ? matchupsByGame.get(gameId) : null;
    if (!gameId || !matchup || !abbreviation ||
      (abbreviation !== matchup.awayTeam && abbreviation !== matchup.homeTeam)) continue;
    const gameRows = rowsByGame.get(gameId) ?? [];
    gameRows.push(row);
    rowsByGame.set(gameId, gameRows);
  }

  const output: DailyEdgeGameAvailability[] = [];
  for (const matchup of matchups) {
    const gameRows = latestUnambiguousDesignationRows(rowsByGame.get(providerGameId(matchup.id)) ?? []);
    // An ambiguous newest source row is unavailable, not a page-order choice.
    // The existing bounded legacy fallback / exact-game prior remains eligible.
    if (gameRows === null) continue;
    const coveredTeams = new Set(gameRows
      .map((row) => stringValue(row.team?.abbreviation)?.toUpperCase() ?? null)
      .filter((abbreviation): abbreviation is string => abbreviation !== null));
    const teams = [matchup.awayTeam, matchup.homeTeam].map((abbreviation) => {
      const teamRows = gameRows.filter((row) => stringValue(row.team?.abbreviation)?.toUpperCase() === abbreviation);
      const players = teamRows.map(normalizeNflDesignationPlayer)
        .filter((player): player is DailyEdgeAvailabilityPlayer => player !== null)
        .sort((first, second) => reportTime(second) - reportTime(first));
      return {
        abbreviation,
        teamName: teamRows.map((row) => stringValue(row.team?.full_name)).find(Boolean) ?? abbreviation,
        players,
      };
    });
    const playerClearances = gameRows.flatMap((row) => {
      const name = [stringValue(row.player?.first_name), stringValue(row.player?.last_name)].filter(Boolean).join(" ");
      const reportedAt = isoTimestamp(row.updated_at);
      // Keep the positive exact-player receipt before filtering healthy rows
      // out of the injury panel. A missing/malformed player is not cleared.
      const status = normalizeNflDesignationPlayer(row)?.status.toLowerCase();
      const explicitClear = designationIsClear(row, status);
      return name && reportedAt && explicitClear
        ? [{ teamAbbreviation: stringValue(row.team?.abbreviation)!.toUpperCase(), name, reportedAt }] : [];
    });
    output.push({
      eventId: matchup.id,
      awayTeam: matchup.awayTeam,
      homeTeam: matchup.homeTeam,
      source: "BALLDONTLIE",
      sourceLabel: "BALLDONTLIE NFL injury report",
      sourceUrl: NFL_INJURIES_DOCS,
      reportUpdatedAt: latestTimestamp(gameRows.map((row) => isoTimestamp(row.updated_at))),
      playerClearances,
      verifiedClear: coveredTeams.has(matchup.awayTeam) && coveredTeams.has(matchup.homeTeam) &&
        [matchup.awayTeam, matchup.homeTeam].every(team => playerClearances.some(row => row.teamAbbreviation === team)) &&
        teams.every((team) => team.players.length === 0),
      teams,
    });
  }
  return output;
}

function designationIsClear(row: BdlNflDesignationRow, status: string | undefined): boolean {
  return status === "available" || status === "active" ||
    status === undefined && row.active === true;
}

function latestUnambiguousDesignationRows(rows: BdlNflDesignationRow[]): BdlNflDesignationRow[] | null {
  const groups = new Map<string, BdlNflDesignationRow[]>();
  for (const row of rows) {
    const name = [stringValue(row.player?.first_name), stringValue(row.player?.last_name)].filter(Boolean).join(" ");
    if (!name) continue;
    const key = `${stringValue(row.team?.abbreviation)?.toUpperCase()}|${availabilityPlayerKey(name)}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const result: BdlNflDesignationRow[] = [];
  for (const group of groups.values()) {
    const observations = group.map(row => {
      const status = normalizeNflDesignationPlayer(row)?.status.toLowerCase();
      return { row, at: reportClock(isoTimestamp(row.updated_at)),
        status: designationIsClear(row, status) ? "available" : status ?? "unreported" };
    });
    const selected = newestUnambiguousPlayerObservation(observations);
    if (selected === null) return null;
    result.push(selected.row);
  }
  return result;
}

function providerGameId(eventId: string): string {
  return eventId.startsWith("nfl-") ? eventId.slice(4) : eventId;
}

function normalizeNflDesignationPlayer(row: BdlNflDesignationRow): DailyEdgeAvailabilityPlayer | null {
  const firstName = stringValue(row.player?.first_name);
  const lastName = stringValue(row.player?.last_name);
  if (!firstName && !lastName) return null;
  const practiceReports = Array.isArray(row.practice_reports)
    ? row.practice_reports.filter((report): report is BdlNflPracticeReport => report !== null && typeof report === "object")
    : [];
  const latestPractice = [...practiceReports]
    .filter((report) => isoDate(report.date) !== null && stringValue(report.status) !== null)
    .sort((first, second) => String(second.date).localeCompare(String(first.date)))[0] ?? null;
  const gameStatus = stringValue(row.game_status);
  const injury = stringValue(row.injury);
  const practiceStatus = stringValue(latestPractice?.status);
  const status = gameStatus
    ? titleCaseStatus(gameStatus)
    : practiceStatus && practiceStatus.toLowerCase() !== "full"
      ? titleCaseStatus(practiceStatus)
      : row.did_not_play === true
        ? "Did Not Play"
        : row.active === false
          ? "Inactive"
          : injury
            ? "Status unavailable"
            : null;
  if (status === null) return null;
  return {
    name: [firstName, lastName].filter(Boolean).join(" "),
    status,
    detail: injury,
    position: stringValue(row.player?.position_abbreviation) ?? stringValue(row.player?.position),
    reportedAt: isoTimestamp(row.updated_at),
    ...(practiceStatus ? {practiceParticipation:titleCaseStatus(practiceStatus),practiceReportedAt:isoTimestamp(row.updated_at)} : {}),
  };
}

function titleCaseStatus(value: string): string {
  return value.split(/[_\s]+/).filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`)
    .join(" ");
}

function integerString(value: unknown): string | null {
  return typeof value === "number" && Number.isInteger(value)
    ? String(value)
    : typeof value === "string" && /^\d+$/.test(value)
      ? value
      : null;
}

function isoDate(value: unknown): string | null {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function latestTimestamp(values: Array<string | null>): string | null {
  return values.filter((value): value is string => value !== null)
    .sort((first, second) => Date.parse(second) - Date.parse(first))[0] ?? null;
}

async function fetchNflTeamIds(
  requestedTeams: ReadonlySet<string>,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<Map<string, number> | null> {
  const response = await fetchImpl(NFL_TEAMS_ENDPOINT, {
    headers: { Authorization: apiKey, accept: "application/json" },
  });
  if (!response.ok || !(response.headers.get("content-type") ?? "").toLowerCase().includes("json")) return null;
  const body = await response.json() as { data?: unknown };
  if (!Array.isArray(body.data)) return null;
  const ids = new Map<string, number>();
  for (const row of body.data) {
    if (row === null || typeof row !== "object") continue;
    const team = row as { id?: unknown; abbreviation?: unknown };
    const abbreviation = stringValue(team.abbreviation)?.toUpperCase() ?? null;
    const id = typeof team.id === "number" && Number.isInteger(team.id) ? team.id : null;
    if (abbreviation && id !== null && requestedTeams.has(abbreviation)) ids.set(abbreviation, id);
  }
  return ids;
}

function normalizeNflInjuryTeams(
  rows: BdlNflInjuryRow[],
  requestedTeams: ReadonlySet<string>,
): DailyEdgeTeamAvailability[] {
  const teams = new Map<string, Omit<DailyEdgeTeamAvailability, "players"> & {
    playersByKey: Map<string, DailyEdgeAvailabilityPlayer>;
  }>();

  for (const row of rows) {
    const abbreviation = stringValue(row.player?.team?.abbreviation)?.toUpperCase() ?? null;
    const firstName = stringValue(row.player?.first_name);
    const lastName = stringValue(row.player?.last_name);
    if (!abbreviation || !requestedTeams.has(abbreviation) || (!firstName && !lastName)) continue;

    const player: DailyEdgeAvailabilityPlayer = {
      name: [firstName, lastName].filter(Boolean).join(" "),
      status: stringValue(row.status) ?? "Status unavailable",
      detail: stringValue(row.comment),
      position: stringValue(row.player?.position_abbreviation) ?? stringValue(row.player?.position),
      reportedAt: isoTimestamp(row.date),
    };
    const team = teams.get(abbreviation) ?? {
      abbreviation,
      teamName: stringValue(row.player?.team?.full_name) ?? abbreviation,
      playersByKey: new Map<string, DailyEdgeAvailabilityPlayer>(),
    };
    const dedupeKey = player.name.toLowerCase();
    const incumbent = team.playersByKey.get(dedupeKey);
    if (!incumbent || reportTime(player) > reportTime(incumbent)) {
      team.playersByKey.set(dedupeKey, player);
    }
    teams.set(abbreviation, team);
  }

  return [...teams.values()].map((team) => ({
    abbreviation: team.abbreviation,
    teamName: team.teamName,
    players: [...team.playersByKey.values()].sort((first, second) => reportTime(second) - reportTime(first)),
  }));
}

function reportTime(player: DailyEdgeAvailabilityPlayer): number {
  const parsed = Date.parse(player.reportedAt ?? "");
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

/**
 * A provider omission is not an authoritative healthy/cleared report. Preserve
 * each verified exact-game player until a newer status or exact-player
 * clearance arrives. Another injured teammate does not replace that player's
 * report. This is internal continuity only: original timestamps and
 * provider provenance are retained and no row is relabeled as fresh.
 */
export function mergeNflAvailabilityWithPrior(
  current: DailyEdgeGameAvailability | null,
  prior: DailyEdgeGameAvailability | null,
): DailyEdgeGameAvailability | null {
  if (current === null) return prior;
  if (hasConflictingPlayerReports(current)) return prior && sameAvailabilityGame(current, prior) ? prior : null;
  if (prior === null || !sameAvailabilityGame(current, prior)) {
    if (current.verifiedClear === true && current.playerClearances === undefined) return current;
    if (!current.teams.some(team => team.players.length) && !current.playerClearances?.length) return null;
    // Use the same row/clearance rules on a first capture or legacy packet;
    // a missing prior is not permission to trust duplicate provider order.
    return mergeNflAvailabilityWithPrior(current, { ...current, reportUpdatedAt: null,
      verifiedClear: false, playerClearances: [], wholeGameClearanceAt: undefined,
      teams: current.teams.map(team => ({ ...team, players: [] })) });
  }

  // Legacy reports explicitly asserting a whole-game clear remain readable,
  // but a stale/undated clear cannot erase newer player evidence. New reports
  // carry exact-player clearances, so unrelated healthy rows cannot clear an
  // omitted injured starter.
  if (current.verifiedClear === true && current.playerClearances === undefined &&
      reportClock(current.reportUpdatedAt) > Math.max(reportClock(prior.reportUpdatedAt),
        ...prior.teams.flatMap(team => team.players.map(reportTime)))) return current;

  const priorByTeam = new Map(prior.teams.map((team) => [team.abbreviation, team]));
  const wholeGameClearanceAt = latestTimestamp([prior.wholeGameClearanceAt ?? null,
    current.wholeGameClearanceAt ?? null,
    prior.verifiedClear === true && prior.playerClearances === undefined ? prior.reportUpdatedAt : null]);
  const clearances = new Map<string, NonNullable<DailyEdgeGameAvailability["playerClearances"]>[number]>();
  for (const clearance of [...(prior.playerClearances ?? []), ...(current.playerClearances ?? [])]) {
    if (![current.awayTeam, current.homeTeam].includes(clearance.teamAbbreviation) ||
        !Number.isFinite(reportClock(clearance.reportedAt))) continue;
    const key = `${clearance.teamAbbreviation}|${availabilityPlayerKey(clearance.name)}`;
    if (reportClock(clearance.reportedAt) > reportClock(clearances.get(key)?.reportedAt)) clearances.set(key, clearance);
  }
  const teams = current.teams.map((team) => {
    const players = new Map<string, DailyEdgeAvailabilityPlayer>();
    for (const player of [...(priorByTeam.get(team.abbreviation)?.players ?? []), ...team.players]) {
      const key = availabilityPlayerKey(player.name);
      const priorPlayer = players.get(key);
      if (!priorPlayer || hasKnownAvailabilityStatus(player.status) && !hasKnownAvailabilityStatus(priorPlayer.status) ||
          reportTime(player) > reportTime(priorPlayer) &&
          (hasKnownAvailabilityStatus(player.status) || !hasKnownAvailabilityStatus(priorPlayer.status))) {
        players.set(key, player);
      } else if (isNflPracticeParticipation(player.practiceParticipation??player.status) && reportTime(player) > reportTime(priorPlayer)) {
        // Retain the original game designation and its clock while recording
        // the newer workload observation; it is not an eligibility clearance.
        const practiceAt=Date.parse(priorPlayer.practiceReportedAt??"");
        if(!Number.isFinite(practiceAt)||reportTime(player)>practiceAt)players.set(key,{...priorPlayer,
          practiceParticipation:player.practiceParticipation??player.status,
          practiceReportedAt:player.practiceReportedAt??player.reportedAt});
      }
    }
    return { ...team, players: [...players.values()].filter(player => {
      const clearedAt = reportClock(clearances.get(`${team.abbreviation}|${availabilityPlayerKey(player.name)}`)?.reportedAt);
      const legacyClearAt = reportClock(wholeGameClearanceAt);
      return Math.max(clearedAt, legacyClearAt) <= reportTime(player);
    }).sort((first, second) => reportTime(second) - reportTime(first)) };
  });
  const playerClearances = [...clearances.values()];
  if (!current.teams.some(team => team.players.length) && !current.playerClearances?.length) return prior;

  return {
    ...current,
    reportUpdatedAt: latestTimestamp([latestAvailabilityReportTime(teams), wholeGameClearanceAt,
      ...playerClearances.map(row => row.reportedAt)])
      ?? prior.reportUpdatedAt,
    ...(playerClearances.length || current.playerClearances !== undefined ? { playerClearances } : {}),
    ...(wholeGameClearanceAt ? { wholeGameClearanceAt } : {}),
    verifiedClear: teams.every(team => team.players.length === 0) && (playerClearances.length > 0 || wholeGameClearanceAt !== null),
    teams,
  };
}

function availabilityPlayerKey(name: string): string {
  return name.trim().toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

function hasKnownAvailabilityStatus(status: string): boolean {
  return !isNflPracticeParticipation(status) && !["", "unknown", "status unavailable", "unavailable", "unspecified", "not reported", "unreported"]
    .includes(status.trim().toLowerCase());
}

function newestUnambiguousPlayerObservation<T extends { at: number; status: string }>(rows: T[]): T | null {
  const latest = (values: T[]) => {
    const at = Math.max(...values.map(row => row.at));
    return values.filter(row => row.at === at);
  };
  const newest = latest(rows);
  if (new Set(newest.map(row => row.status)).size > 1) return null;
  const known = rows.filter(row => hasKnownAvailabilityStatus(row.status));
  const meaningful = known.length ? latest(known) : newest;
  return new Set(meaningful.map(row => row.status)).size > 1 ? null : meaningful[0]!;
}

function hasConflictingPlayerReports(report: DailyEdgeGameAvailability): boolean {
  const groups = new Map<string, Array<{ at: number; status: string }>>();
  const add = (team: string, name: string, at: string | null, status: string) => {
    const key = `${team}|${availabilityPlayerKey(name)}`;
    const normalized = status.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), { at: reportClock(at),
      status: normalized === "active" ? "available" : normalized }]);
  };
  for (const team of report.teams) for (const player of team.players) {
    add(team.abbreviation, player.name, player.reportedAt, player.status);
  }
  for (const row of report.playerClearances ?? []) add(row.teamAbbreviation, row.name, row.reportedAt, "available");
  return [...groups.values()].some(rows => newestUnambiguousPlayerObservation(rows) === null);
}

function reportClock(value: string | null | undefined): number {
  const parsed = Date.parse(value ?? "");
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function sameAvailabilityGame(
  current: DailyEdgeGameAvailability,
  prior: DailyEdgeGameAvailability,
): boolean {
  return current.eventId === prior.eventId &&
    current.awayTeam === prior.awayTeam &&
    current.homeTeam === prior.homeTeam;
}

function latestAvailabilityReportTime(teams: DailyEdgeTeamAvailability[]): string | null {
  return teams
    .flatMap((team) => team.players)
    .map((player) => player.reportedAt)
    .filter((value): value is string => value !== null && Number.isFinite(Date.parse(value)))
    .sort((first, second) => Date.parse(second) - Date.parse(first))[0] ?? null;
}

function emptyTeam(abbreviation: string): DailyEdgeTeamAvailability {
  return { abbreviation, teamName: abbreviation, players: [] };
}

function latestPlayerReportTime(teams: DailyEdgeTeamAvailability[]): string | null {
  return teams
    .flatMap((team) => team.players)
    .map((player) => player.reportedAt)
    .filter((value): value is string => value !== null)
    .sort((first, second) => Date.parse(second) - Date.parse(first))[0] ?? null;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isoTimestamp(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

export const __BALLDONTLIE_NFL_AVAILABILITY_TEST__ = {
  normalizeNflInjuryTeams,
  normalizeNflDesignationGames,
};
