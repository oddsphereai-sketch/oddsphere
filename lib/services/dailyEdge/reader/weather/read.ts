import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { WeatherForecastRecord } from "@/lib/providers/interfaces/IWeatherProvider";
import type { readPublishedReaderGame } from "../publishedGame";
import { supabase } from "@/lib/db/supabase";
import { readCurrentVenueForecast } from "./forecast";
import { readReaderWeatherVenue } from "./venue";
import { READER_WEATHER_HORIZON_MS, READER_WEATHER_RELEASE, validReaderVenue, validReaderWeather, type ReaderWeather, type ReaderWeatherSport, type ReaderWeatherVenue } from "./contract";

type Dependencies = {
  published: typeof readPublishedReaderGame;
  venue: (sport: ReaderWeatherSport, game: DailyEdgeGameDto) => Promise<ReaderWeatherVenue | null>;
  forecast: (lat: number, lon: number, start: string) => Promise<WeatherForecastRecord | null>;
  now: () => number;
};
const defaults: Dependencies = { published: async (...args) => (await import("../publishedGame")).readPublishedReaderGame(...args), venue: (sport, game) => readReaderWeatherVenue(supabase, sport, game), forecast: readCurrentVenueForecast, now: Date.now };

/** Purely descriptive sidecar. The published game is read once and is never modified/written. */
export async function readReaderWeather(sport: ReaderWeatherSport, id: string, start: string, lock: string, dependencies: Dependencies = defaults) {
  const source = await dependencies.published(sport, id);
  if (!source) return { status: 404 as const };
  const matchesSport = source.game.sport === sport || sport === "ucl" && source.game.sport === "soccer"
    && source.game.soccerCompetitionContext?.competition === "uefa_champions_league" && source.game.id.startsWith("soccer-ucl-");
  if (source.game.id !== id || !matchesSport || source.game.gameStartAt !== start || (source.game.lockedAt ?? "none") !== lock) return { status: 409 as const };
  const now = dependencies.now();
  const body: ReaderWeather = { release: READER_WEATHER_RELEASE, id, start, lock, venue: null, roof: "unknown", status: "venue_unavailable", checkedAt: new Date(now).toISOString(), forecast: null };
  if (Date.parse(start) <= now) return { status: 200 as const, body: { ...body, status: "started" as const } };
  const venue = await dependencies.venue(sport, source.game);
  if (!validReaderVenue(venue)) return { status: 200 as const, body };
  body.venue = venue.name; body.roof = venue.roof;
  if (venue.roof === "fixed") body.status = "controlled_indoor";
  else if (Date.parse(start) - now > READER_WEATHER_HORIZON_MS) body.status = "outside_forecast_window";
  else {
    body.status = "temporarily_unavailable";
    try {
      const forecast = await dependencies.forecast(venue.latitude, venue.longitude, start);
      if (validReaderWeather(forecast, start, dependencies.now())) { body.status = "forecast_available"; body.forecast = forecast; }
    } catch { /* The stored forecast/prediction remains untouched on any provider failure. */ }
  }
  if (Date.parse(start) <= dependencies.now()) { body.status = "started"; body.forecast = null; }
  return { status: 200 as const, body };
}
