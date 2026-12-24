"use client";

import { useEffect, useState } from "react";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import { READER_WEATHER_CACHE_SECONDS, READER_WEATHER_REFRESH_MS, READER_WEATHER_SPORTS, validReaderWeather, type ReaderWeather } from "@/lib/services/dailyEdge/reader/weather/contract";
import type { ReviewSport } from "./contracts";
import styles from "./reader.module.css";

const pending = new Map<string, { expires: number; promise: Promise<ReaderWeather> }>();
async function readWeather(query: URLSearchParams) {
  const key = query.toString(), existing = pending.get(key);
  if (existing && existing.expires > Date.now()) return existing.promise;
  if (pending.size >= 80) pending.delete(pending.keys().next().value!);
  const promise = fetch(`/api/lab/reader-weather?${key}`, { signal: AbortSignal.timeout(12_000) }).then(async response => {
    if (!response.ok) throw Error("weather_unavailable");
    const body = await response.json() as ReaderWeather;
    if (body.id !== query.get("game") || body.start !== query.get("start") || body.lock !== query.get("lock")) throw Error("weather_identity_mismatch");
    return body;
  }).catch(error => { pending.delete(key); throw error; });
  pending.set(key, { expires: Date.now() + 60_000, promise });
  return promise;
}

export function CurrentWeather({ game, sport }: { game: DailyEdgeGameDto; sport: ReviewSport }) {
  const [receipt, setReceipt] = useState<ReaderWeather | null>(null), [now, setNow] = useState(Date.now), [error, setError] = useState(false);
  const id = game.id, start = game.gameStartAt ?? "", lock = game.lockedAt ?? "none";
  const supported = READER_WEATHER_SPORTS.some(value => value === sport)
    && (sport !== "soccer" || id.startsWith("soccer-epl-"));
  useEffect(() => {
    if (!supported || !start || Date.parse(start) <= Date.now()) return;
    let active = true, running = false;
    const query = new URLSearchParams({ sport, game: id, start, lock });
    const update = async () => {
      setNow(Date.now());
      if (running || document.hidden || Date.parse(start) <= Date.now()) return;
      running = true;
      try {
        const body = await readWeather(query);
        if (active) {
          setReceipt(previous => body.status === "temporarily_unavailable" && previous?.id === id && previous.start === start && previous.lock === lock
            && validReaderWeather(previous.forecast, start, Date.now()) ? previous : body);
          setError(body.status === "temporarily_unavailable");
        }
      }
      catch { if (active) setError(true); }
      finally { running = false; }
    };
    void update();
    const timer = setInterval(() => { void update(); }, READER_WEATHER_REFRESH_MS);
    // Expire the current-weather section exactly at kickoff, even without another poll.
    const kickoff = setTimeout(() => { if (active) setNow(Date.now()); }, Math.min(Date.parse(start) - Date.now() + 10, 2_147_483_647));
    document.addEventListener("visibilitychange", update); window.addEventListener("focus", update);
    return () => { active = false; clearInterval(timer); clearTimeout(kickoff); document.removeEventListener("visibilitychange", update); window.removeEventListener("focus", update); };
  }, [supported, sport, id, start, lock]);
  const match = receipt?.id === id && receipt.start === start && receipt.lock === lock ? receipt : null;
  if (!supported || !start || Date.parse(start) <= now || !match || match.status === "venue_unavailable" || match.status === "started") return null;
  return <WeatherCard weather={match} locked={game.lockState === "locked"} sport={sport} now={now} refreshFailed={error}/>;
}

const time = (value: string) => new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
export function WeatherCard({ weather, locked, sport, now, refreshFailed = false }: { weather: ReaderWeather; locked: boolean; sport: ReviewSport; now: number; refreshFailed?: boolean }) {
  const forecast = validReaderWeather(weather.forecast, weather.start, now) ? weather.forecast : null;
  const delayed = refreshFailed || !!forecast && now - Date.parse(forecast.fetched_at) > READER_WEATHER_CACHE_SECONDS * 1000;
  if (Date.parse(weather.start) <= now || weather.status === "started" || weather.status === "venue_unavailable") return null;
  const indoor = weather.status === "controlled_indoor", event = sport === "mlb" ? "first pitch" : "kickoff";
  const metrics = forecast ? [
    ["Temperature", forecast.temperature_f === null ? null : `${Math.round(forecast.temperature_f)}°F`],
    ["Wind", forecast.wind_speed_mph === null ? null : `${Math.round(forecast.wind_speed_mph)} mph`],
    ["Precipitation", forecast.precipitation_probability === null ? null : `${Math.round(forecast.precipitation_probability)}%`],
  ].filter(([, value]) => value !== null) : [];
  return <section className={styles.card} aria-label="Current game-time weather" data-current-weather={weather.release}>
    <div className={styles.weatherHeading}><div><p className={styles.eyebrow}>Current game-time weather</p><h4>{weather.venue}</h4></div>{forecast?.conditions ? <span className={styles.weatherCondition}>{forecast.conditions}</span> : null}</div>
    {indoor ? <p className={styles.muted}>Indoor venue · weather exposure is controlled.</p> : forecast ? <>
      <dl className={styles.weatherMetrics}>{metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <p className={styles.muted}>Forecast for {event} · updated {time(forecast.fetched_at)}{delayed ? " · refresh delayed; last available forecast" : ""}</p>
      {weather.roof === "retractable" ? <p className={styles.muted}>Outdoor forecast · roof position is unconfirmed.</p> : null}
      {weather.roof === "unknown" && (sport === "soccer" || sport === "ucl") ? <p className={styles.muted}>Outdoor forecast · stadium roof status unavailable.</p> : null}
    </> : <p className={styles.muted}>{weather.status === "outside_forecast_window" ? "The game is beyond the five-day forecast window. Weather will appear closer to game time." : "The current forecast is temporarily unavailable. We’ll retry while this reader is open."}</p>}
    {locked ? <p className={styles.weatherSeparation}>Current weather · separate from the original locked forecast.</p> : null}
  </section>;
}
