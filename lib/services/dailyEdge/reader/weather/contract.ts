import type { WeatherForecastRecord } from "@/lib/providers/interfaces/IWeatherProvider";

export const READER_WEATHER_RELEASE = "reader_current_weather_2026_12_24_r2_verified_soccer_venues" as const;
export const READER_WEATHER_REFRESH_MS = 5 * 60_000;
export const READER_WEATHER_CACHE_SECONDS = 30 * 60;
export const READER_WEATHER_HORIZON_MS = 5 * 24 * 60 * 60_000;
export const READER_WEATHER_MAX_AGE_MS = 60 * 60_000;
export const READER_WEATHER_SPORTS = ["nfl", "cfb", "mlb", "soccer", "ucl"] as const;
export type ReaderWeatherSport = typeof READER_WEATHER_SPORTS[number];
export type ReaderWeatherVenue = {
  name: string;
  latitude: number;
  longitude: number;
  roof: "outdoor" | "retractable" | "fixed" | "unknown";
};
export type ReaderWeather = {
  release: typeof READER_WEATHER_RELEASE;
  id: string;
  start: string;
  lock: string;
  venue: string | null;
  roof: ReaderWeatherVenue["roof"];
  status: "forecast_available" | "controlled_indoor" | "outside_forecast_window" | "temporarily_unavailable" | "venue_unavailable" | "started";
  checkedAt: string;
  forecast: WeatherForecastRecord | null;
};

export function validReaderWeather(forecast: WeatherForecastRecord | null, start: string, now: number): forecast is WeatherForecastRecord {
  if (!forecast) return false;
  const age = now - Date.parse(forecast.fetched_at);
  const within = (value: number | null, low: number, high: number) => value === null || typeof value === "number" && Number.isFinite(value) && value >= low && value <= high;
  return Number.isFinite(age) && age >= -60_000 && age <= READER_WEATHER_MAX_AGE_MS
    && Math.abs(Date.parse(forecast.forecast_for) - Date.parse(start)) <= 6 * 60 * 60_000
    && within(forecast.temperature_f, -130, 150) && within(forecast.wind_speed_mph, 0, 300)
    && within(forecast.precipitation_probability, 0, 100)
    && [forecast.temperature_f, forecast.wind_speed_mph, forecast.precipitation_probability].some(value => typeof value === "number" && Number.isFinite(value));
}

export function validReaderVenue(venue: ReaderWeatherVenue | null): venue is ReaderWeatherVenue {
  return !!venue && !!venue.name.trim() && Number.isFinite(venue.latitude) && Math.abs(venue.latitude) <= 90
    && Number.isFinite(venue.longitude) && Math.abs(venue.longitude) <= 180;
}
