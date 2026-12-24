import { unstable_cache } from "next/cache";
import { mapItemToRecord, pickClosestForecast } from "@/lib/providers/real_api/OpenWeatherProvider";
import type { OpenWeatherForecastResponse } from "@/lib/types/api/openweather";
import { READER_WEATHER_CACHE_SECONDS, READER_WEATHER_RELEASE } from "./contract";

/** Shared stadium forecast tape: one bounded request covers different games/markets/readers.
 * No credentials, provider names or raw responses are sent to the browser. A time-window
 * key forces an awaited fresh read after idle periods instead of serving a days-old SWR entry. */
const readVenueForecast = unstable_cache(async (latitude: number, longitude: number, window: number) => {
  if (!Number.isSafeInteger(window)) throw new Error("Weather is temporarily unavailable");
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error("Weather is temporarily unavailable");
  const query = new URLSearchParams({ lat: String(latitude), lon: String(longitude), appid: key, units: "imperial" });
  let body: OpenWeatherForecastResponse;
  try {
    const response = await fetch(`https://api.openweathermap.org/data/2.5/forecast?${query}`, {
      signal: AbortSignal.timeout(6000), cache: "no-store",
    });
    if (!response.ok) throw new Error("Weather is temporarily unavailable");
    body = await response.json() as OpenWeatherForecastResponse;
  } catch { throw new Error("Weather is temporarily unavailable"); }
  const rows = Array.isArray(body.list) ? body.list.slice(0, 48).filter(row => Number.isFinite(row?.dt)) : [];
  if (!rows.length) throw new Error("Weather is temporarily unavailable");
  // Stamp the actual retrieval clock once, not every time cached data is read.
  return { rows, fetchedAt: new Date().toISOString() };
}, [READER_WEATHER_RELEASE, "venue-forecast-tape"], { revalidate: READER_WEATHER_CACHE_SECONDS });

export async function readCurrentVenueForecast(latitude: number, longitude: number, start: string) {
  const window = Math.floor(Date.now() / (READER_WEATHER_CACHE_SECONDS * 1000));
  const tape = await readVenueForecast(latitude, longitude, window);
  const closest = pickClosestForecast(tape.rows, Date.parse(start));
  return closest ? { ...mapItemToRecord(closest), fetched_at: tape.fetchedAt } : null;
}
