import assert from "node:assert/strict";
import Module from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import { resolveSoccerWeatherVenue, type SoccerWeatherFixture, type SoccerWeatherGame } from "../lib/services/dailyEdge/reader/weather/soccerVenue";
import { READER_WEATHER_RELEASE } from "../lib/services/dailyEdge/reader/weather/contract";

process.env.NEXT_PUBLIC_SUPABASE_URL ||= "http://127.0.0.1";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test";
const loader = Module as unknown as { _load: (id: string, ...args: unknown[]) => unknown; _extensions: Record<string, (m: { exports: unknown }) => void> }, load = loader._load;
loader._extensions[".css"] = m => { m.exports = { __esModule: true, default: {} }; };
loader._load = (id, ...args) => id === "server-only" ? {} : id === "next/cache" ? { unstable_cache: (read: (...args: unknown[]) => unknown) => {
  const cache = new Map(); return (...args: unknown[]) => { const key = JSON.stringify(args); if (!cache.has(key)) cache.set(key, read(...args)); return cache.get(key); };
} } : load(id, ...args);
const start = "2026-12-26T12:30:00.000Z", now = Date.parse("2026-12-24T15:00:00Z");
const game = { id: "soccer-epl-123", external_id: 123, sport: "soccer", gameStartAt: start, homeTeam: "AVL", awayTeam: "LEE", lockState: "open", lockedAt: null,
  soccerProjection: { literalLegacyScore: [1.125, 2.75] },
  markets: Object.fromEntries(["moneyline", "total", "first_inning"].map(key => [key, { modelProb: .625, pick: "Original pick", grade: "Original grade", odds: -115, stake: 1.25, keyStats: [{ label: "Original venue evidence", homeValue: "Literal captured weather", awayValue: null }] }])) } as unknown as DailyEdgeGameDto;
const fixture: SoccerWeatherFixture = { id: 123, season: 2026, date: start, home_team_id: 3, away_team_id: 11, venue_name: "Villa Park", venue_city: "Birmingham", venue_latitude: null, venue_longitude: null, status_state: "scheduled" };
const history: SoccerWeatherFixture = { ...fixture, id: 122, date: "2026-12-12T15:00:00Z", venue_latitude: 52.509201, venue_longitude: -1.884969, status_state: "final" };
const canonical: SoccerWeatherGame = { external_id: 20_000_123, game_date: start, venue: "Villa Park", season: 2026, home: { external_id: 20_000_003, abbreviation: "AVL", league: "english_premier_league" }, away: { external_id: 20_000_011, abbreviation: "LEE", league: "english_premier_league" } };
const freeze = <T,>(v: T): T => { if (v && typeof v === "object") { Object.freeze(v); Object.values(v).forEach(freeze); } return v; };

async function main() {
  const rows = freeze([fixture, history]), before = JSON.stringify(rows), original = JSON.stringify(game);
  const resolved = resolveSoccerWeatherVenue("epl", game, canonical, rows, now)!;
  assert.equal(resolved.name, "Villa Park"); assert.equal(resolved.latitude, history.venue_latitude); assert.equal(resolved.roof, "unknown");
  assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [fixture], now), null);
  for (const patch of [{ venue_name: "Another stadium" }, { venue_city: "Another city" }, { home_team_id: 99 }, { status_state: "scheduled" }, { season: 2025 }, { date: start }, { venue_latitude: 91 }]) {
    assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [fixture, { ...history, ...patch }], now), null);
  }
  for (const patch of [{ venue_latitude: 91, venue_longitude: 1 }, { venue_latitude: 52, venue_longitude: null }, { venue_latitude: 0, venue_longitude: 0 }]) {
    assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [{ ...fixture, ...patch }, history], now), null);
  }
  assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [fixture, history, { ...history, id: 121, venue_longitude: 8 }], now), null);
  assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [fixture, fixture, history], now), null);
  for (const patch of [{ home_team_id: 11, away_team_id: 3 }, { date: "2026-12-27T12:30:00Z" }, { status_state: "postponed" }, { season: 2025 }, { venue_name: "Neutral venue" }]) {
    assert.equal(resolveSoccerWeatherVenue("epl", game, canonical, [{ ...fixture, ...patch }, history], now), null);
  }
  assert.equal(resolveSoccerWeatherVenue("epl", game, { ...canonical, home: { ...canonical.home, league: "uefa_champions_league" } }, rows, now), null);
  assert.equal(resolveSoccerWeatherVenue("epl", { ...game, id: "soccer-123" }, canonical, rows, now), null);
  assert.equal(resolveSoccerWeatherVenue("epl", game, { ...canonical, game_date: "2026-12-27T12:30:00Z" }, rows, now), null);
  const direct = { ...fixture, venue_name: "Neutral venue", venue_latitude: 1, venue_longitude: 2 };
  assert.equal(resolveSoccerWeatherVenue("epl", game, { ...canonical, venue: "Neutral venue" }, [direct], now)?.latitude, 1, "An actual neutral venue is allowed only through its own coordinates");
  const uclGame = { ...game, id: "soccer-ucl-123", soccerCompetitionContext: { competition: "uefa_champions_league" } } as DailyEdgeGameDto;
  const uclCanonical = { ...canonical, external_id: 30_000_123, home: { ...canonical.home, external_id: 30_000_003, league: "uefa_champions_league" }, away: { ...canonical.away, external_id: 30_000_011, league: "uefa_champions_league" } };
  assert(resolveSoccerWeatherVenue("ucl", uclGame, uclCanonical, rows, now));
  assert.equal(resolveSoccerWeatherVenue("epl", uclGame, canonical, rows, now), null);
  assert.equal(JSON.stringify(rows), before); assert.equal(JSON.stringify(game), original);

  const { fetchSoccerWeatherMetadata, readSoccerWeatherMetadata } = await import("../lib/services/dailyEdge/reader/weather/soccerSource");
  let calls = 0;
  const fakeFetch: typeof fetch = async (input, init) => { const url = new URL(String(input)); assert.equal(url.hostname, "api.balldontlie.io"); assert.equal(url.searchParams.get("season"), "2026"); assert.equal(init?.method ?? "GET", "GET"); assert(init?.signal); calls++; return Response.json({ data: calls % 2 ? [fixture] : [history], meta: { next_cursor: calls % 2 ? 2 : null } }); };
  assert.equal((await fetchSoccerWeatherMetadata("epl", 2026, "test", fakeFetch)).length, 2); assert.equal(calls, 2);
  for (const body of [{ data: [fixture], meta: { next_cursor: 1 } }, { data: [{ ...fixture, season: 2025 }] }, { data: [{ ...fixture, date: "bad" }] }, { data: [fixture, { ...fixture, venue_city: "conflicting" }] }]) {
    await assert.rejects(fetchSoccerWeatherMetadata("epl", 2026, "test", async () => Response.json(body)), /temporarily unavailable/);
  }
  let bounded = 0;
  await assert.rejects(fetchSoccerWeatherMetadata("epl", 2026, "test", async () => Response.json({ data: [], meta: { next_cursor: ++bounded } })), /temporarily unavailable/); assert.equal(bounded, 8);
  await assert.rejects(fetchSoccerWeatherMetadata("epl", 2026, "test", async () => { throw Error("PRIVATE_KEY_IN_PROVIDER_ERROR"); }), /^(?!.*PRIVATE).*temporarily unavailable/);
  const savedFetch = globalThis.fetch, savedKey = process.env.BALLDONTLIE_API_KEY, savedNow = Date.now;
  let shared = 0, clock = now;
  try {
    process.env.BALLDONTLIE_API_KEY = "test"; Date.now = () => clock;
    globalThis.fetch = async () => { shared++; return Response.json({ data: [fixture, history] }); };
    await readSoccerWeatherMetadata("epl", 2026); await readSoccerWeatherMetadata("epl", 2026); assert.equal(shared, 1);
    await readSoccerWeatherMetadata("ucl", 2026); assert.equal(shared, 2); clock += 31 * 60_000;
    await readSoccerWeatherMetadata("epl", 2026); assert.equal(shared, 3, "A new cache window awaits a fresh shared source");
  } finally { globalThis.fetch = savedFetch; Date.now = savedNow; if (savedKey === undefined) delete process.env.BALLDONTLIE_API_KEY; else process.env.BALLDONTLIE_API_KEY = savedKey; }

  const { readReaderWeather } = await import("../lib/services/dailyEdge/reader/weather/read");
  const { WeatherCard } = await import("../app/lab/components/daily-edge/reader/CurrentWeather");
  const forecast = { forecast_for: start, fetched_at: new Date(now).toISOString(), temperature_f: 40, wind_speed_mph: 0, precipitation_probability: 0 } as never;
  for (const selected of [game, uclGame]) for (const locked of [false, true]) {
    const frozen = freeze({ ...selected, lockState: locked ? "locked" : "open", lockedAt: locked ? "2026-12-26T11:30:00Z" : null }) as DailyEdgeGameDto;
    const prior = JSON.stringify(frozen), sport = selected === game ? "soccer" : "ucl";
    const deps = { published: async () => ({ game: frozen, asOf: new Date(now).toISOString(), availability: null }), venue: async () => resolved, forecast: async () => forecast, now: () => now };
    const result = await readReaderWeather(sport, selected.id, start, frozen.lockedAt ?? "none", deps);
    assert.equal(result.status, 200); assert.equal(result.body?.status, "forecast_available");
    const html = renderToStaticMarkup(<WeatherCard weather={result.body!} sport={sport} locked={locked} now={now}/>);
    assert(html.includes("0 mph") && html.includes("0%") && html.includes("roof status unavailable"));
    assert.equal(html.includes("separate from the original locked forecast"), locked); assert.equal(JSON.stringify(frozen), prior);
    assert.equal(result.body?.release, READER_WEATHER_RELEASE);
    const horizon = await readReaderWeather(sport, selected.id, start, frozen.lockedAt ?? "none", { ...deps, now: () => now - 10 * 86400000, forecast: async () => { throw Error("Beyond horizon must not fetch weather"); } });
    assert.equal(horizon.body?.status, "outside_forecast_window");
  }
  console.log("PASS soccer weather: exact EPL/UCL fixture/competition/team/venue binding; verified historical coordinates, direct neutral priority, malformed/conflicting/partial source refusal; bounded shared metadata, refresh, literal frozen locks and real-zero rendering. No live requests or writes.");
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => { loader._load = load; });
