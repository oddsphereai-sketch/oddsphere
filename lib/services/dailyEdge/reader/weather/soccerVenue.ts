import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReaderWeatherVenue } from "./contract";

export type SoccerWeatherCompetition = "epl" | "ucl";
export type SoccerWeatherFixture = {
  id: number; season: number; date: string; home_team_id: number; away_team_id: number;
  venue_name: string | null; venue_city: string | null;
  venue_latitude: number | null; venue_longitude: number | null; status_state: string;
};
type Club = { external_id: number; abbreviation: string; league: string };
export type SoccerWeatherGame = { external_id: number; game_date: string; venue: string | null; season: number; home: Club; away: Club };
const competitions = {
  epl: { offset: 20_000_000, league: "english_premier_league", prefix: "soccer-epl-" },
  ucl: { offset: 30_000_000, league: "uefa_champions_league", prefix: "soccer-ucl-" },
} as const;
const name = (value: string | null) => value?.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase() ?? "";
const coordinates = (row: SoccerWeatherFixture) => typeof row.venue_latitude === "number" && Number.isFinite(row.venue_latitude)
  && Math.abs(row.venue_latitude) <= 90 && typeof row.venue_longitude === "number" && Number.isFinite(row.venue_longitude)
  && Math.abs(row.venue_longitude) <= 180 && !(row.venue_latitude === 0 && row.venue_longitude === 0);

function canonicalMatches(competition: SoccerWeatherCompetition, game: DailyEdgeGameDto, canonical: SoccerWeatherGame) {
  const config = competitions[competition];
  return game.sport === "soccer" && game.id === config.prefix + game.external_id && Number.isSafeInteger(game.external_id) && game.external_id > 0 && game.external_id < 10_000_000
    && canonical.external_id === config.offset + game.external_id && Number.isFinite(Date.parse(game.gameStartAt ?? ""))
    && Date.parse(canonical.game_date) === Date.parse(game.gameStartAt!) && canonical.home?.league === config.league && canonical.away?.league === config.league
    && canonical.home.abbreviation === game.homeTeam && canonical.away.abbreviation === game.awayTeam
    && Number.isSafeInteger(canonical.home.external_id) && Number.isSafeInteger(canonical.away.external_id)
    && canonical.home.external_id > config.offset && canonical.home.external_id < config.offset + 10_000_000
    && canonical.away.external_id > config.offset && canonical.away.external_id < config.offset + 10_000_000
    && Number.isSafeInteger(canonical.season) && !!name(canonical.venue)
    && (!game.soccerCompetitionContext || game.soccerCompetitionContext.competition === config.league);
}

/** Coordinates describe a stadium, never a guessed home-team location. No game/model mutation. */
export function resolveSoccerWeatherVenue(competition: SoccerWeatherCompetition, game: DailyEdgeGameDto, canonical: SoccerWeatherGame,
  rows: readonly SoccerWeatherFixture[], now = Date.now()): ReaderWeatherVenue | null {
  const config = competitions[competition];
  if (!canonicalMatches(competition, game, canonical)) return null;
  const matches = rows.filter(row => row.id === game.external_id);
  if (matches.length !== 1) return null;
  const fixture = matches[0];
  if (fixture.season !== canonical.season || Date.parse(fixture.date) !== Date.parse(game.gameStartAt ?? "")
    || fixture.home_team_id + config.offset !== canonical.home.external_id || fixture.away_team_id + config.offset !== canonical.away.external_id
    || name(fixture.venue_name) !== name(canonical.venue) || !["scheduled", "delayed"].includes(fixture.status_state)) return null;
  let location = fixture;
  if (!coordinates(fixture)) {
    // Explicitly malformed or partial coordinates are not an invitation to override the feed.
    if (fixture.venue_latitude !== null || fixture.venue_longitude !== null) return null;
    const history = rows.filter(row => row.id !== fixture.id && row.season === fixture.season && row.home_team_id === fixture.home_team_id
      && name(row.venue_name) === name(fixture.venue_name) && name(row.venue_city) === name(fixture.venue_city)
      && row.status_state === "final" && Date.parse(row.date) < Math.min(now, Date.parse(fixture.date)) && coordinates(row));
    if (!history.length || history.some(row => Math.abs(row.venue_latitude! - history[0].venue_latitude!) > 0.002
      || Math.abs(row.venue_longitude! - history[0].venue_longitude!) > 0.002)) return null;
    location = [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
  }
  return { name: fixture.venue_name!, latitude: location.venue_latitude!, longitude: location.venue_longitude!, roof: "unknown" };
}

export async function readSoccerWeatherVenue(client: SupabaseClient, sport: "soccer" | "ucl", game: DailyEdgeGameDto): Promise<ReaderWeatherVenue | null> {
  const competition = sport === "ucl" ? "ucl" : "epl", config = competitions[competition];
  if (game.id !== config.prefix + game.external_id) return null; // World Cup has a separate stadium/fixture contract.
  const { data, error } = await client.from("games")
    .select("external_id,game_date,venue,season,home:teams!games_home_team_id_fkey(external_id,abbreviation,league),away:teams!games_away_team_id_fkey(external_id,abbreviation,league)")
    .eq("sport", "soccer").eq("external_id", config.offset + game.external_id).eq("game_date", game.gameStartAt!).maybeSingle();
  if (error) throw Error("Venue is temporarily unavailable");
  if (!data) return null;
  const canonical = data as unknown as SoccerWeatherGame;
  if (!canonicalMatches(competition, game, canonical)) return null;
  const { readSoccerWeatherMetadata } = await import("./soccerSource");
  return resolveSoccerWeatherVenue(competition, game, canonical, await readSoccerWeatherMetadata(competition, canonical.season));
}
