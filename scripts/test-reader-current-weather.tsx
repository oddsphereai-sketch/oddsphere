import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import type { ReviewSample } from "../app/lab/components/daily-edge/reader/contracts";
import { READER_WEATHER_RELEASE, validReaderWeather, type ReaderWeather } from "../lib/services/dailyEdge/reader/weather/contract";

process.env.NEXT_PUBLIC_SUPABASE_URL ||= "http://127.0.0.1";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test";
const loader = Module as unknown as { _load: (id: string, ...args: unknown[]) => unknown; _extensions: Record<string, (m: { exports: unknown }) => void> }, originalLoad = loader._load;
loader._extensions[".css"] = m => { m.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) }; };
loader._load = (id, ...args) => id === "server-only" ? {} : id === "next/cache" ? { unstable_cache: (read: (...values: unknown[]) => unknown) => { const memo = new Map(); return (...values: unknown[]) => { const key = JSON.stringify(values); if (!memo.has(key)) memo.set(key, read(...values)); return memo.get(key); }; } } : originalLoad(id, ...args);
const originalFetch = globalThis.fetch;
let apiCalls = 0;
globalThis.fetch = async (input, init) => {
  assert.equal(init?.method ?? "GET", "GET", "Weather cannot write a prediction or evidence record");
  const url = new URL(input instanceof Request ? input.url : String(input));
  assert.equal(url.hostname, "api.openweathermap.org"); assert.equal(url.searchParams.get("units"), "imperial");
  assert(init?.signal, "Provider request must have a bounded timeout"); apiCalls++;
  return Response.json({ list: [{ dt: Date.parse("2026-12-25T00:00:00Z") / 1000, main: { temp: 0, humidity: 0 }, wind: { speed: 0 }, pop: 0, weather: [{ main: "Clear" }] }] });
};
const start = "2026-12-25T01:15:00Z", capturedAt = "2026-12-24T00:00:00Z", now = Date.parse(capturedAt);
const game = { id: "nfl-123", external_id: 123, sport: "nfl", gameStartAt: start, lockedAt: null, lockState: "open", awayTeam: "HOU", homeTeam: "PHI", markets: Object.fromEntries(["moneyline", "total", "first_inning"].map(key => [key, { keyStats: [{ label: "Current context · Venue and weather", awayValue: "Lincoln Financial Field · not captured for unlocked", homeValue: "Lincoln Financial Field · not captured for unlocked", source: "feature_snapshot" }], modelProb: .6, pick: "PHI", verdict: { key: "lean" }, odds: -110 }])) } as unknown as DailyEdgeGameDto;
const forecast = { forecast_for: "2026-12-25T00:00:00Z", fetched_at: capturedAt, temperature_f: 0, feels_like_f: 0, humidity_pct: 0, precipitation_mm: 0, precipitation_probability: 0, wind_speed_mph: 0, wind_direction_degrees: 0, conditions: "Clear" };
const deepFreeze = <T,>(value: T): T => { if (value && typeof value === "object") { Object.freeze(value); for (const v of Object.values(value)) deepFreeze(v); } return value; };

async function main() {
  const { readReaderWeather } = await import("../lib/services/dailyEdge/reader/weather/read");
  const { readReaderWeatherVenue } = await import("../lib/services/dailyEdge/reader/weather/venue");
  const { readCurrentVenueForecast } = await import("../lib/services/dailyEdge/reader/weather/forecast");
  const { WeatherCard } = await import("../app/lab/components/daily-edge/reader/CurrentWeather");
  const { NflStats } = await import("../app/lab/components/daily-edge/reader/ReaderPanels");
  const frozen = deepFreeze(structuredClone(game)), before = JSON.stringify(frozen);
  let forecastCalls = 0, venueCalls = 0;
  const deps = {
    published: async () => ({ game: frozen, asOf: capturedAt, availability: null }),
    venue: async () => { venueCalls++; return { name: "Lincoln Financial Field", latitude: 39.9008, longitude: -75.1675, roof: "outdoor" as const }; },
    forecast: async () => { forecastCalls++; return forecast; }, now: () => now,
  };
  const good = await readReaderWeather("nfl", game.id, start, "none", deps);
  assert.equal(good.status, 200); assert.equal(good.body?.status, "forecast_available"); assert.equal(good.body?.forecast?.temperature_f, 0);
  assert.equal(JSON.stringify(frozen), before, "Unlocked published predictions and all original evidence remain exact");
  const locked = deepFreeze({ ...structuredClone(game), lockState: "locked" as const, lockedAt: "2026-12-25T00:15:00Z" }), lockedBefore = JSON.stringify(locked);
  const lockedResult = await readReaderWeather("nfl", game.id, start, locked.lockedAt!, { ...deps, published: async () => ({ game: locked, asOf: capturedAt, availability: null }), now: () => Date.parse("2026-12-25T00:30:00Z"), forecast: async () => ({ ...forecast, fetched_at: "2026-12-25T00:30:00Z" }) });
  assert.equal(lockedResult.body?.status, "forecast_available", "The last pre-kickoff hour still has separate current weather");
  assert.equal(JSON.stringify(locked), lockedBefore, "Every locked prediction/evidence field retains exact stored precedence");
  assert.equal((await readReaderWeather("nfl", game.id, "2026-12-26T01:15:00Z", "none", deps)).status, 409);
  assert.equal((await readReaderWeather("nfl", game.id, start, capturedAt, deps)).status, 409);
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, published: async () => null })).status, 404);
  const baselineCalls = [venueCalls, forecastCalls];
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, now: () => Date.parse(start) })).body?.status, "started");
  assert.deepEqual([venueCalls, forecastCalls], baselineCalls, "No reads or API calls at/after kickoff");
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, venue: async () => ({ name: "Indoor venue", latitude: 1, longitude: 1, roof: "fixed" }) })).body?.status, "controlled_indoor");
  assert.equal(forecastCalls, baselineCalls[1], "Indoor venues consume no outdoor-weather request");
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, venue: async () => null })).body?.status, "venue_unavailable");
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, venue: async () => ({ name: "Invalid", latitude: 91, longitude: 1, roof: "outdoor" }) })).body?.status, "venue_unavailable");
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, now: () => now - 7 * 86400000 })).body?.status, "outside_forecast_window");
  assert.equal(forecastCalls, baselineCalls[1], "Unknown venues and beyond-horizon games make no forecast call");
  for (const bad of [null, { ...forecast, wind_speed_mph: -1 }, { ...forecast, precipitation_probability: 101 }, { ...forecast, temperature_f: Infinity }, { ...forecast, fetched_at: "invalid" }, { ...forecast, fetched_at: "2026-12-23T00:00:00Z" }, { ...forecast, fetched_at: "2026-12-26T00:00:00Z" }, { ...forecast, forecast_for: "2026-12-26T00:00:00Z" }]) {
    assert(!validReaderWeather(bad, start, now));
    assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, forecast: async () => bad })).body?.status, "temporarily_unavailable");
  }
  assert.equal((await readReaderWeather("nfl", game.id, start, "none", { ...deps, forecast: async () => { throw Error("provider failure"); } })).body?.status, "temporarily_unavailable");
  let clock = now;
  const startedDuringFetch = await readReaderWeather("nfl", game.id, start, "none", { ...deps, now: () => clock, forecast: async () => { clock = Date.parse(start); return forecast; } });
  assert.equal(startedDuringFetch.body?.status, "started"); assert.equal(startedDuringFetch.body?.forecast, null);
  const noDb = new Proxy({}, { get() { throw Error("Unexpected DB access"); } });
  const wrongVenue = structuredClone(game); wrongVenue.markets.moneyline.keyStats[0].homeValue = "International stadium · unavailable";
  assert.equal(await readReaderWeatherVenue(noDb as never, "nfl", wrongVenue), null, "A conflicting venue cannot inherit the home stadium's forecast");
  const queryClient = (row: unknown) => ({ from(table: string) { assert(["nfl_forward_evidence_snapshots", "cfb_forward_evidence_snapshots", "games"].includes(table)); const q = { select() { return q; }, eq() { return q; }, order() { return q; }, limit() { return q; }, async maybeSingle() { return { data: row, error: null }; } }; return q; } });
  const nflRow = { game: { scheduledStart: start, venue: "Lincoln Financial Field", away: { abbreviation: "HOU" }, home: { abbreviation: "PHI" } } };
  assert.equal((await readReaderWeatherVenue(queryClient(nflRow) as never, "nfl", frozen))?.name, "Lincoln Financial Field");
  assert.equal(await readReaderWeatherVenue(queryClient({ game: { ...nflRow.game, venue: "Wembley Stadium" } }) as never, "nfl", frozen), null, "International fixtures cannot borrow their designated home stadium's weather");
  const kc = structuredClone(game); kc.homeTeam = "KC";
  for (const market of Object.values(kc.markets)) for (const stat of market.keyStats) stat.awayValue = stat.homeValue = "GEHA Field at Arrowhead Stadium · not captured for unlocked";
  assert.equal((await readReaderWeatherVenue(queryClient({ game: { ...nflRow.game, home: { abbreviation: "KC" }, venue: "Arrowhead Stadium" } }) as never, "nfl", kc))?.name, "GEHA Field at Arrowhead Stadium", "The exact provider's established Arrowhead name is a verified alias");
  const cfb = { ...game, sport: "cfb" as const };
  const cfbRow = { game: { scheduledStart: start, neutralSite: false, away: { abbreviation: "HOU" }, home: { abbreviation: "PHI" } }, weather: { venueName: "Verified campus venue", latitude: 1, longitude: 2, roofType: "open_air" } };
  assert.equal((await readReaderWeatherVenue(queryClient(cfbRow) as never, "cfb", cfb))?.roof, "outdoor");
  assert.equal(await readReaderWeatherVenue(queryClient({ ...cfbRow, game: { ...cfbRow.game, neutralSite: true } }) as never, "cfb", cfb), null, "A bowl cannot inherit its nominal home team's stadium");
  assert.equal(await readReaderWeatherVenue(queryClient({ ...cfbRow, game: { ...cfbRow.game, home: { abbreviation: "OTHER" } } }) as never, "cfb", cfb), null);
  const allegiant = { ...cfbRow, weather: { venueName: "Allegiant Stadium", latitude: 36.090736, longitude: -115.18333, roofType: "retractable" } };
  const allegiantBefore = JSON.stringify(allegiant);
  const indoor = await readReaderWeatherVenue(queryClient(allegiant) as never, "cfb", cfb);
  assert.equal(indoor?.roof, "fixed", "The same verified Allegiant venue has a fixed roof in NFL and college football despite a bad source label");
  let indoorForecastCalls = 0;
  assert.equal((await readReaderWeather("cfb", game.id, start, "none", { ...deps, published: async () => ({game:cfb,asOf:capturedAt,availability:null}),venue:async()=>indoor,forecast:async()=>{indoorForecastCalls++;return forecast} })).body?.status,"controlled_indoor");
  assert.equal(indoorForecastCalls,0); assert.equal(JSON.stringify(allegiant),allegiantBefore,"Captured venue evidence remains exact");
  assert.equal((await readReaderWeatherVenue(queryClient({ ...allegiant,weather:{...allegiant.weather,latitude:30} }) as never,"cfb",cfb))?.roof,"retractable","A shared name at a different location cannot inherit another building's roof");
  assert.equal((await readReaderWeatherVenue(queryClient({ venue: "Verified Park", ballpark: { name: "Verified Park", latitude: 1, longitude: 2, is_dome: true, is_retractable: true } }) as never, "mlb", { ...game, sport: "mlb" }))?.roof, "retractable", "A retractable roof is not assumed closed");
  assert.equal(await readReaderWeatherVenue(queryClient({ venue: "Neutral Park", ballpark: { name: "Home Park", latitude: 1, longitude: 2 } }) as never, "mlb", { ...game, sport: "mlb" }), null);
  process.env.OPENWEATHER_API_KEY ||= "test";
  const tape1 = await readCurrentVenueForecast(39.9, -75.1, start), tape2 = await readCurrentVenueForecast(39.9, -75.1, "2026-12-25T01:45:00Z");
  assert.equal(apiCalls, 1, "Different games/markets at the same stadium share a single cached forecast tape");
  assert.equal(tape1?.fetched_at, tape2?.fetched_at, "Cached reads retain the real provider retrieval time");
  assert.equal(tape1?.temperature_f, 0); assert.equal(tape1?.precipitation_probability, 0);
  const systemNow = Date.now;
  try {
    Date.now = () => systemNow() + 7 * 86400000;
    await readCurrentVenueForecast(39.9, -75.1, start);
    assert.equal(apiCalls, 2, "A first visit after an idle week awaits a fresh provider tape instead of reusing a days-old SWR entry");
  } finally { Date.now = systemNow; }
  const body: ReaderWeather = { release: READER_WEATHER_RELEASE, id: game.id, start, lock: "none", venue: "Lincoln Financial Field", roof: "outdoor", status: "forecast_available", checkedAt: capturedAt, forecast };
  const html = renderToStaticMarkup(<WeatherCard weather={body} sport="nfl" locked now={now}/>);
  assert(html.includes("0°F") && html.includes("0 mph") && html.includes("0%") && html.includes("separate from the original locked forecast"));
  assert(!/OpenWeather|appid|not captured|unlocked/.test(html), "Do not expose provider/account/internal status text");
  assert(!renderToStaticMarkup(<WeatherCard weather={body} sport="nfl" locked={false} now={now + 86400000}/>).includes("0°F"), "Expired data is not passed off as a current forecast");
  assert.equal(renderToStaticMarkup(<WeatherCard weather={body} sport="nfl" locked now={Date.parse(start)}/>), "", "Current weather ends at kickoff; recorded evidence remains in its own panel");
  const sample = { game: locked, asOf: capturedAt, nflContext: { games: [], teamStats: [], quarterbacks: [], updatedAt: capturedAt, completeThroughWeek: 15 } } as unknown as ReviewSample;
  const storedContext = renderToStaticMarkup(<NflStats sample={sample} period={5} currentWeather/>);
  assert(storedContext.includes("not captured for unlocked") && storedContext.includes("Quarterback &amp; venue at lock"), "Original locked evidence is not replaced, suppressed or reinterpreted by the new sidecar");
  assert.equal(JSON.stringify(locked), lockedBefore);
  console.log("PASS current weather: exact published identity, pre-kickoff refresh, shared provider cache, meaningful zero values, venue/roof/neutral guards, no writes, frozen lock/unlocked payloads and separate current/captured presentation.");
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { globalThis.fetch = originalFetch; loader._load = originalLoad; });
