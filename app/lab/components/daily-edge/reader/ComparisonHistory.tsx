"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CapturedChart, ReviewMarketKey, ReviewSample } from "./contracts";
import { outcomeTapes } from "./marketTracking";
import styles from "./reader.module.css";

const stamp = (at: number) => new Date(at).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
const american = (n: number) => `${n > 0 ? "+" : ""}${n}`;
const bookTitle = (book: string | null | undefined) => book ? ({fanduel:"FanDuel",draftkings:"DraftKings",betmgm:"BetMGM",betrivers:"BetRivers"}[book] ?? book.replace(/\b\w/g, c => c.toUpperCase())) : "Sportsbook";
type Point = [number, number, number?];
export function comparisonHistory(sample: ReviewSample, key: ReviewMarketKey, range: "all" | "24h") {
  const captured: CapturedChart | undefined = key === "double_chance" ? undefined : sample.charts?.[key];
  const market = key === "double_chance" ? sample.game.soccerDoubleChanceMarket! : sample.game.markets[key];
  const tapes = outcomeTapes(market, sample, key);
  const tape = (tapes.find(row => row.label === market.pick || row.side === "selected") ?? tapes[0])?.stops ?? [];
  const cutoff = Math.min(captured?.cutoff ?? Infinity, Date.parse(sample.asOf), Date.parse(sample.game.lockedAt ?? sample.asOf));
  const lastLine = tape.at(-1)?.line;
  const originalBook: Point[] = tape.filter(stop => stop.line === lastLine && stop.observedAt && Number.isFinite(Date.parse(stop.observedAt))).map(stop => [Date.parse(stop.observedAt!), stop.american > 0 ? 100 / (100 + stop.american) : -stop.american / (100 - stop.american), stop.american]);
  const valid = (points: readonly Point[]) => points.filter(point => point[0] <= cutoff && Number.isFinite(point[0]) && Number.isFinite(point[1]) && point[1] >= 0 && point[1] <= 1).slice().sort((a,b) => a[0] - b[0]);
  const fullKalshi = valid((captured?.history ?? []).map(point => [point[0], point[1]])), fullBook = valid(captured?.bookPoints.length ? captured.bookPoints : originalBook);
  const full = [...fullKalshi, ...fullBook];
  const end = full.length ? Math.max(...full.map(point => point[0])) : cutoff;
  const first = full.length ? Math.min(...full.map(point => point[0])) : cutoff;
  // The last 24 hours of actual recorded history, not an empty window ending
  // days after the last quote. No observation or carry-forward is invented.
  const start = range === "24h" ? Math.max(first, end - 86_400_000) : first;
  return { captured, market, cutoff, first, start, end, kalshi: fullKalshi.filter(point => point[0] >= start), book: fullBook.filter(point => point[0] >= start), bookName: bookTitle(captured?.book || tape.at(-1)?.sportsbook), bookLine: captured?.bookLine ?? lastLine ?? null, bookLabel: market.pick ?? tapes[0]?.label ?? "Observed quote" };
}

export default function ComparisonHistory({ sample, marketKey }: { sample: ReviewSample; marketKey: ReviewMarketKey }) {
  const [range, setRange] = useState<"all" | "24h">("all");
  const [cursor, setCursor] = useState<number | null>(null);
  const [width, setWidth] = useState(720);
  const ref = useRef<HTMLElement>(null), id = useId();
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(entries => setWidth(Math.max(220, entries[0].contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const data = comparisonHistory(sample, marketKey, range), { kalshi, book, captured } = data;
  const all = [...kalshi, ...book].sort((a,b) => a[0] - b[0]);
  const left = 42, right = width - 14, top = 18, bottom = 166;
  const values = all.map(point => point[1] * 100);
  const min = all.length ? Math.max(0, Math.floor(Math.min(...values) / 5) * 5 - 5) : 0;
  const max = all.length ? Math.min(100, Math.ceil(Math.max(...values) / 5) * 5 + 5) : 100;
  const x = (at: number) => data.start === data.end ? (left + right) / 2 : left + (at - data.start) / (data.end - data.start) * (right - left);
  const y = (value: number) => bottom - (value * 100 - min) / Math.max(1, max - min) * (bottom - top);
  const path = (points: Point[]) => points.map((point, i) => `${i ? "L" : "M"}${x(point[0])},${y(point[1])}`).join(" ");
  const active = cursor === null ? null : all.reduce((best, point) => Math.abs(point[0] - cursor) < Math.abs(best[0] - cursor) ? point : best, all[0]);
  const day = (at: number) => new Date(at).toLocaleDateString("en-US", {timeZone:"America/New_York",month:"short",day:"numeric"});
  return <section ref={ref} className={styles.chart} data-review-chart aria-label="Kalshi and sportsbook history">
    <div className={styles.chartHeading}><div><p className={styles.eyebrow}>Prediction market &amp; sportsbook</p><h3>Price history</h3></div>{all.length > 1 ? <div className={styles.segment} aria-label="Chart range">{(["all", "24h"] as const).map(value => <button type="button" key={value} aria-pressed={range === value} onClick={() => { setRange(value); setCursor(null); }}>{value === "all" ? "Full history" : "Last 24h"}</button>)}</div> : null}</div>
    <div className={styles.chartSources}>
      <div><span><i/>Kalshi · {captured?.label ?? "Not recorded"}</span><strong>{kalshi.length ? `${(kalshi.at(-1)![1] * 100).toFixed(1)}%` : "—"}</strong><small>{kalshi.length ? `${kalshi.length} observations` : "No matching history recorded"}</small></div>
      <div><span><i/>{data.bookName} · {data.bookLabel}</span><strong>{book.length ? american(book.at(-1)![2]!) : "—"}</strong><small>{book.length ? `${book.length} ${book.length === 1 ? "quote" : "quotes"} · implied probability` : "No matching quotes recorded"}</small></div>
    </div>
    {captured?.notice || captured?.context && captured.context.method !== "exact" ? <p className={styles.chartContext}>{captured.notice ? `Recorded Kalshi ${captured.label} · sportsbook ${data.bookLabel}. Different thresholds.` : captured.context!.note || "The Kalshi and sportsbook thresholds differ; these are not identical wagers."}</p> : null}
    {all.length ? <><svg className={styles.plot} viewBox={`0 0 ${width} 202`} role="img" tabIndex={0} aria-labelledby={id} onPointerMove={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const pixel = (event.clientX - rect.left) / rect.width * width;
      setCursor(data.start + Math.max(0, Math.min(1, (pixel - left) / (right - left))) * (data.end - data.start));
    }} onPointerLeave={() => setCursor(null)} onBlur={() => setCursor(null)} onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const index = active ? all.indexOf(active) : -1;
      const next = event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : Math.max(0, Math.min(all.length - 1, index + (event.key === "ArrowLeft" ? -1 : 1)));
      setCursor(all[next][0]);
    }}><title id={id}>{`One price comparison chart. ${kalshi.length} original Kalshi observations and ${book.length} sportsbook observations at the selected line. A single quote is a point. Use arrow keys to inspect recorded quotes.`}</title>
      {[min, (min + max) / 2, max].map(value => <g key={value}><line x1={left} x2={right} y1={y(value / 100)} y2={y(value / 100)} stroke="#ffffff12"/><text x="2" y={y(value / 100) + 4}>{value.toFixed(0)}%</text></g>)}
      {([[kalshi,"#70ddbf"],[book,"#b99cf4"]] as const).map(([points,color], i) => <g key={color}>{points.length > 1 ? <path d={path(points)} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/> : null}{points.map((point, index) => <circle key={index} cx={x(point[0])} cy={y(point[1])} r={points.length === 1 ? 4.5 : 1.8} fill={color}><title>{`${i === 0 ? "Kalshi" : data.bookName} · ${stamp(point[0])} · ${(point[1] * 100).toFixed(1)}%${point[2] === undefined ? "" : ` · ${american(point[2])}`}`}</title></circle>)}</g>)}
      {active ? <><line x1={x(active[0])} x2={x(active[0])} y1={top} y2={bottom} stroke="#d8c6ef70" strokeDasharray="3 4"/><circle cx={x(active[0])} cy={y(active[1])} r="4.5" fill="#f5eaff" stroke="#21152f" strokeWidth="2"/></> : null}
      <text x={left} y="194">{day(data.start)}</text><text x={right} y="194" textAnchor="end">{day(data.end)}</text>
    </svg><p className={styles.chartReadout} aria-live="polite">{active ? `${stamp(active[0])} · ${(active[1] * 100).toFixed(1)}%${active[2] === undefined ? " · Kalshi" : ` · ${data.bookName} ${american(active[2])}`}` : all.length === 1 ? "One recorded quote · no movement history yet" : "Hover, tap, or use arrow keys to inspect recorded quotes"}</p></> : <p className={styles.chartMissing}>History wasn’t recorded for this selection. Current odds remain in the tracker above.</p>}
    <p className={styles.chartFootnote}>{kalshi.length && !book.length ? "Kalshi history only; a sportsbook comparison is not available." : !kalshi.length && book.length ? "Sportsbook history only; a matching Kalshi history is not available." : "Sportsbook curves show implied probability, including bookmaker margin."}{range === "24h" ? " Range: last 24 hours of recorded history." : ""}</p>
  </section>;
}
