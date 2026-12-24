import type { SupabaseClient } from "@supabase/supabase-js";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import { nflWeatherVenue, nflWeatherVenues } from "@/lib/services/football/nflVenueWeather";
import type { ReaderWeatherSport, ReaderWeatherVenue } from "./contract";
import { readSoccerWeatherVenue } from "./soccerVenue";

/** Exact published fixture metadata only. No geocoding or guessed home venues for bowls. */
export async function readReaderWeatherVenue(client: SupabaseClient, sport: ReaderWeatherSport, game: DailyEdgeGameDto): Promise<ReaderWeatherVenue | null> {
  if (sport === "soccer" || sport === "ucl") return readSoccerWeatherVenue(client, sport, game);
  if (sport === "nfl") {
    const venue = nflWeatherVenue(game.homeTeam);
    if (!venue) return null;
    // The reader must agree with the venue captured in its own published game.
    const recorded = Object.values(game.markets).flatMap(market => market.keyStats)
      .filter(stat => stat.label === "Current context · Venue and weather")
      .flatMap(stat => [stat.awayValue, stat.homeValue]).filter((value): value is string => !!value);
    if (!recorded.length || recorded.some(value => value.split(" · ")[0] !== venue.name)) return null;
    const { data, error } = await client.from("nfl_forward_evidence_snapshots")
      .select("game:payload->game").eq("provider_game_id", String(game.external_id))
      .eq("game_start_at", game.gameStartAt!).order("captured_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Venue is temporarily unavailable");
    const fixture = data?.game as { scheduledStart?: string; venue?: string; away?: { abbreviation?: string }; home?: { abbreviation?: string } } | undefined;
    if (!fixture || fixture.scheduledStart !== game.gameStartAt || fixture.home?.abbreviation !== game.homeTeam || fixture.away?.abbreviation !== game.awayTeam) return null;
    // International/neutral fixtures must not silently inherit the designated home stadium.
    const venueNames = [venue.name, ...(game.homeTeam === "KC" ? ["Arrowhead Stadium"] : [])].map(name => name.toLowerCase());
    if (fixture.venue && !venueNames.includes(fixture.venue.trim().toLowerCase())) return null;
    return { ...venue, roof: venue.roofType };
  }
  if (sport === "cfb") {
    const { data, error } = await client.from("cfb_forward_evidence_snapshots")
      .select("game:payload->game,weather:payload->availability->weather")
      .eq("provider_game_id", String(game.external_id)).eq("game_start_at", game.gameStartAt!)
      .order("captured_at", { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error("Venue is temporarily unavailable");
    const source = data?.game as { neutralSite?: boolean; scheduledStart?: string; away?: { abbreviation?: string }; home?: { abbreviation?: string } } | undefined;
    const weather = data?.weather as { venueName?: string; latitude?: number; longitude?: number; roofType?: string } | undefined;
    if (!source || source.neutralSite !== false || source.scheduledStart !== game.gameStartAt
      || source.away?.abbreviation !== game.awayTeam || source.home?.abbreviation !== game.homeTeam
      || !weather?.venueName || typeof weather.latitude !== "number" || typeof weather.longitude !== "number") return null;
    const capturedRoof = weather.roofType === "fixed" ? "fixed" : weather.roofType === "retractable" ? "retractable" : weather.roofType === "open_air" ? "outdoor" : "unknown";
    // Shared NFL/college venues retain the same roof facts. Exact name plus location
    // prevents a bad college-feed roof label (e.g. Allegiant's retractable FIELD)
    // from turning a fixed-roof indoor stadium into outdoor weather in the reader.
    const sameStadium = nflWeatherVenues().filter(venue => venue.name.toLowerCase() === weather.venueName!.trim().toLowerCase()
      && Math.abs(venue.latitude - weather.latitude!) <= 0.002 && Math.abs(venue.longitude - weather.longitude!) <= 0.002);
    const roofs = [...new Set(sameStadium.map(venue => venue.roofType))];
    const roof = roofs.length === 1 ? roofs[0]! : capturedRoof;
    return { name: weather.venueName, latitude: weather.latitude, longitude: weather.longitude, roof };
  }
  const { data, error } = await client.from("games")
    .select("game_date,venue,ballpark:ballparks(name,latitude,longitude,is_dome,is_retractable)")
    .eq("sport", "mlb").eq("external_id", game.external_id).eq("game_date", game.gameStartAt!).maybeSingle();
  if (error) throw new Error("Venue is temporarily unavailable");
  const ballpark = (Array.isArray(data?.ballpark) ? data.ballpark[0] : data?.ballpark) as { name?: string; latitude?: number; longitude?: number; is_dome?: boolean; is_retractable?: boolean } | null;
  if (!ballpark?.name || typeof ballpark.latitude !== "number" || typeof ballpark.longitude !== "number") return null;
  // A different recorded venue could be a neutral-site game; never assume the home park.
  if (data?.venue && data.venue !== ballpark.name) return null;
  return { name: ballpark.name, latitude: ballpark.latitude, longitude: ballpark.longitude,
    roof: ballpark.is_retractable ? "retractable" : ballpark.is_dome ? "fixed" : "outdoor" };
}
