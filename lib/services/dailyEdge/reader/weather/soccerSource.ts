import { unstable_cache } from "next/cache";
import { BALLDONTLIE_EPL_API_BASE_URL } from "@/lib/providers/real_api/BallDontLieEplProvider";
import { BALLDONTLIE_UCL_API_BASE_URL } from "@/lib/providers/real_api/BallDontLieUclProvider";
import { READER_WEATHER_CACHE_SECONDS, READER_WEATHER_RELEASE } from "./contract";
import type { SoccerWeatherCompetition, SoccerWeatherFixture } from "./soccerVenue";

/** One complete, bounded metadata cohort shared by all games/readers in a competition. */
export async function fetchSoccerWeatherMetadata(competition: SoccerWeatherCompetition, season: number, apiKey: string, fetchImpl: typeof fetch = fetch): Promise<SoccerWeatherFixture[]> {
  if (!["epl", "ucl"].includes(competition) || !Number.isSafeInteger(season) || season < 2000 || season > 2100 || !apiKey) throw Error("Venue is temporarily unavailable");
  const rows = new Map<number, SoccerWeatherFixture>(), cursors = new Set<string>(), signal = AbortSignal.timeout(4000);
  let cursor: string | null = null;
  try {
    for (let page = 0; page < 8; page++) {
      const url = new URL(`${competition === "epl" ? BALLDONTLIE_EPL_API_BASE_URL : BALLDONTLIE_UCL_API_BASE_URL}/matches`);
      url.searchParams.set("season", String(season)); url.searchParams.set("per_page", "100");
      if (cursor !== null) url.searchParams.set("cursor", cursor);
      const response = await fetchImpl(url, { headers: { Authorization: apiKey }, signal, cache: "no-store" });
      if (!response.ok) throw Error();
      const body = await response.json();
      if (!Array.isArray(body.data) || body.data.length > 100) throw Error();
      for (const value of body.data) {
        if (!Number.isSafeInteger(value.id) || value.id <= 0 || value.season !== season || !Number.isSafeInteger(value.home_team_id)
          || !Number.isSafeInteger(value.away_team_id) || value.home_team_id <= 0 || value.away_team_id <= 0
          || value.home_team_id === value.away_team_id || !Number.isFinite(Date.parse(value.date))) throw Error();
        const row: SoccerWeatherFixture = { id: value.id, season: value.season, date: value.date,
          home_team_id: value.home_team_id, away_team_id: value.away_team_id,
          venue_name: typeof value.venue_name === "string" ? value.venue_name : null,
          venue_city: typeof value.venue_city === "string" ? value.venue_city : null,
          venue_latitude: value.venue_latitude ?? null, venue_longitude: value.venue_longitude ?? null, status_state: value.status_state };
        const prior = rows.get(row.id);
        if (prior && JSON.stringify(prior) !== JSON.stringify(row)) throw Error();
        rows.set(row.id, row);
      }
      const next = body.meta?.next_cursor;
      if (next === null || next === undefined) return [...rows.values()];
      if (!["string", "number"].includes(typeof next) || cursors.has(String(next))) throw Error();
      cursor = String(next); cursors.add(cursor);
    }
  } catch { throw Error("Venue is temporarily unavailable"); }
  throw Error("Venue is temporarily unavailable"); // Never use a truncated cohort.
}

const readMetadata = unstable_cache(async (competition: SoccerWeatherCompetition, season: number, window: number) => {
  if (!Number.isSafeInteger(window)) throw Error("Venue is temporarily unavailable");
  return fetchSoccerWeatherMetadata(competition, season, process.env.BALLDONTLIE_API_KEY ?? "");
}, [READER_WEATHER_RELEASE, "soccer-venue-metadata"], { revalidate: READER_WEATHER_CACHE_SECONDS });

export function readSoccerWeatherMetadata(competition: SoccerWeatherCompetition, season: number) {
  return readMetadata(competition, season, Math.floor(Date.now() / (READER_WEATHER_CACHE_SECONDS * 1000)));
}
