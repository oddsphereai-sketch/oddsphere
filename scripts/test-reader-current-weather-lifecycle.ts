import assert from "node:assert/strict";
import Module from "node:module";
import type { DailyEdgeGameDto } from "../app/lab/lib/labTypes";
import { READER_WEATHER_RELEASE, READER_WEATHER_REFRESH_MS } from "../lib/services/dailyEdge/reader/weather/contract";

async function main() {
  const loader = Module as unknown as { _load: (id: string, ...args: unknown[]) => unknown; _extensions: Record<string, (m: { exports: unknown }) => void> }, load = loader._load;
  const realReact = await import("react"), saved = { fetch: globalThis.fetch, interval: globalThis.setInterval, clearInterval: globalThis.clearInterval, timeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, dateNow: Date.now };
  let clock = Date.parse("2026-12-24T13:00:00Z"), calls = 0, index = 0, effect: (() => void | (() => void)) | undefined;
  const states: unknown[] = [], intervals = new Map<number, () => void>(), timeouts = new Map<number, () => void>(), events = new Map<string, () => void>();
  let hidden = false, providerUnavailable = false;
  const start = "2026-12-25T01:15:00Z";
  const game = Object.freeze({ id: "nfl-123", gameStartAt: start, lockedAt: "2026-12-25T00:15:00Z", lockState: "locked" }) as DailyEdgeGameDto;
  const before = JSON.stringify(game);
  const windowStub = { addEventListener(name: string, callback: () => void) { events.set(name, callback); }, removeEventListener(name: string) { events.delete(name); } };
  const doc = { get hidden() { return hidden; }, ...windowStub };
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true }); Object.defineProperty(globalThis, "window", { value: windowStub, configurable: true });
  Date.now = () => clock;
  globalThis.setInterval = ((callback: () => void, delay: number) => { assert.equal(delay, READER_WEATHER_REFRESH_MS); intervals.set(1, callback); return 1; }) as unknown as typeof setInterval;
  globalThis.clearInterval = ((id: number) => { intervals.delete(id); }) as unknown as typeof clearInterval;
  globalThis.setTimeout = ((callback: () => void, delay: number) => { assert(delay > 0); timeouts.set(1, callback); return 1; }) as unknown as typeof setTimeout;
  globalThis.clearTimeout = ((id: number) => { timeouts.delete(id); }) as unknown as typeof clearTimeout;
  loader._extensions[".css"] = m => { m.exports = { __esModule: true, default: {} }; };
  loader._load = (id, ...args) => id === "react" ? { ...realReact,
    useState(initial: unknown) { const at = index++; if (!(at in states)) states[at] = typeof initial === "function" ? initial() : initial; return [states[at], (value: unknown) => { states[at] = typeof value === "function" ? value(states[at]) : value; }]; },
    useEffect(callback: () => void | (() => void)) { effect = callback; },
  } : load(id, ...args);
  globalThis.fetch = async (input, init) => {
    assert.equal(init?.method ?? "GET", "GET"); calls++;
    assert(String(input).startsWith("/api/lab/reader-weather?"));
    return Response.json({ release: READER_WEATHER_RELEASE, id: game.id, start, lock: game.lockedAt, venue: "Verified field", roof: "outdoor", status: providerUnavailable ? "temporarily_unavailable" : "forecast_available", checkedAt: new Date(clock).toISOString(), forecast: providerUnavailable ? null : { fetched_at: new Date(clock).toISOString(), forecast_for: start, temperature_f: calls, wind_speed_mph: 0, precipitation_probability: 0, conditions: "Clear" } });
  };
  try {
    const { CurrentWeather } = await import("../app/lab/components/daily-edge/reader/CurrentWeather");
    const render = () => { index = 0; return CurrentWeather({ game, sport: "nfl" }); };
    const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    assert.equal(render(), null); const cleanup = effect!(); await settle();
    assert.equal(calls, 1); assert.equal(render()?.props.weather.forecast.temperature_f, 1);
    clock += READER_WEATHER_REFRESH_MS; intervals.get(1)!(); await settle();
    assert.equal(calls, 2, "An open Stats reader fetches fresh weather again without reopening or changing games");
    assert.equal(render()?.props.weather.forecast.temperature_f, 2);
    hidden = true; clock += READER_WEATHER_REFRESH_MS; intervals.get(1)!(); await settle(); assert.equal(calls, 2, "Hidden readers do not poll providers");
    hidden = false; events.get("visibilitychange")!(); await settle(); assert.equal(calls, 3, "Returning to the tab refreshes current weather");
    providerUnavailable = true; clock += READER_WEATHER_REFRESH_MS; intervals.get(1)!(); await settle();
    assert.equal(calls, 4); assert.equal(render()?.props.weather.forecast.temperature_f, 3, "A failed refresh retains the still-valid last forecast"); assert.equal(render()?.props.refreshFailed, true);
    providerUnavailable = false; clock += READER_WEATHER_REFRESH_MS; intervals.get(1)!(); await settle();
    assert.equal(calls, 5); assert.equal(render()?.props.weather.forecast.temperature_f, 5); assert.equal(render()?.props.refreshFailed, false, "Normal refresh recovers automatically");
    clock = Date.parse(start); timeouts.get(1)!(); assert.equal(render(), null, "Current weather closes at kickoff while stored evidence stays unchanged");
    intervals.get(1)!(); await settle(); assert.equal(calls, 5, "No weather request after kickoff");
    cleanup?.(); assert.equal(intervals.size, 0); assert.equal(timeouts.size, 0); assert.equal(events.size, 0, "Closing Stats cleans up timers/listeners");
    assert.equal(JSON.stringify(game), before);
    console.log("PASS reader weather lifecycle: real component effect refreshes while open, pauses hidden, refreshes on return, stops at kickoff, cleans up and never mutates the locked game.");
  } finally {
    loader._load = load; globalThis.fetch = saved.fetch; globalThis.setInterval = saved.interval; globalThis.clearInterval = saved.clearInterval; globalThis.setTimeout = saved.timeout; globalThis.clearTimeout = saved.clearTimeout; Date.now = saved.dateNow;
    Reflect.deleteProperty(globalThis, "document"); Reflect.deleteProperty(globalThis, "window");
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
