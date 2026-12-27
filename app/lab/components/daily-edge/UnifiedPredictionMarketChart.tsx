"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReaderMarketMatch, ReaderOutcome } from "@/lib/providers/owls/predictionMarketContracts";
import { formatContractLine } from "@/lib/providers/owls/predictionMarketContracts";
import { formatPredictionMarketOdds, predictionMarketChartDomain, predictionMarketCurve, predictionMarketObservationAt, predictionMarketGuidePoints, predictionMarketWindowPoints, type PredictionMarketBookTrail } from "@/app/lab/lib/predictionMarketDisplay";
import { recordedMarketContractSeries, unifiedPredictionMarketHistory, UNIFIED_PREDICTION_MARKET_DISPLAY_RELEASE } from "@/app/lab/lib/unifiedPredictionMarketHistory";

const clock = (at: number) => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function UnifiedPredictionMarketChart({ row, book, context, bookLabel, kind, now, range = "all", onRangeChange, developmentHeight, height }: {
  row: ReaderOutcome | null; book: PredictionMarketBookTrail | null; context: ReaderMarketMatch["context"];
  bookLabel: string; kind: string | null; now: number; range?: "all" | "24h"; onRangeChange?: (range: "all" | "24h") => void; developmentHeight?: number; height?: number;
}) {
  // Private layout review only; default coordinates and source history stay native.
  const requestedHeight=height??(process.env.NODE_ENV==="development"?developmentHeight:undefined);
  const heightOffset = requestedHeight ? Math.max(135, Math.min(360, requestedHeight)) - 135 : 0;
  const ref = useRef<HTMLDivElement>(null), id = useId();
  const [width, setWidth] = useState(300), [at, setAt] = useState<number | null>(null), [lineAt, setLineAt] = useState<number | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(entries => setWidth(Math.max(180, entries[0].contentRect.width)));
    observer.observe(ref.current); return () => observer.disconnect();
  }, []);
  const history = unifiedPredictionMarketHistory(row, book, now);
  if (!history.kalshi.length && !history.prices.length) return null;
  const start = range === "24h" ? Math.max(history.start, history.end - 86400000) : history.start, end = history.end;
  // A preceding original observation may anchor the clipped curve, but no
  // source is extended before its first or after its last actual receipt.
  const kalshi = predictionMarketWindowPoints(history.kalshi, start), prices = predictionMarketWindowPoints(history.prices, start);
  const lineStart = range === "24h" ? Math.max(history.lineStart, history.lineEnd - 86400000) : history.lineStart;
  const lines = predictionMarketWindowPoints(history.lines, lineStart);
  const kalshiGuide = predictionMarketGuidePoints(kalshi, start, end), priceGuide = predictionMarketGuidePoints(prices, start, end);
  const hasLines = (kind === "spread" || kind === "total") && lines.length > 0;
  const [low, high] = predictionMarketChartDomain([...kalshi, ...prices]);
  const left = 38, right = width - 34, bottom = 108 + heightOffset;
  const x = (t: number) => start === end ? right : left + (t - start) / Math.max(1, end - start) * (right - left);
  const y = (p: number) => bottom - (p * 100 - low) / Math.max(.01, high - low) * (96 + heightOffset);
  const lineX = (t: number) => history.lineEnd === lineStart ? right : left + (t - lineStart) / Math.max(1, history.lineEnd - lineStart) * (right - left);
  const curve = (points: ReadonlyArray<readonly [number, number, ...unknown[]]>, valueY = y) => predictionMarketCurve(predictionMarketGuidePoints(points, start, end), x, valueY).line;
  const lineMin = hasLines ? Math.min(...lines.map(p => p[2])) : 0, lineMax = hasLines ? Math.max(...lines.map(p => p[2])) : 0;
  const lineY = (v: number) => (lineMin === lineMax ? 151 : 166 - (v - lineMin) / (lineMax - lineMin) * 24) + heightOffset;
  const labelForLine = (line: number | null) => line === null ? bookLabel : /^(Over|Under) /.test(bookLabel) ? bookLabel.replace(/\d+(?:\.\d+)?$/, String(line)) : bookLabel.replace(/(?:[+−-]?\d+(?:\.\d+)?|PK)$/i, formatContractLine(line));
  const lineText = (line: number) => kind === "total" ? String(line) : formatContractLine(line);
  const activeKalshi = at === null ? null : predictionMarketObservationAt(kalshi, at), activePrice = at === null ? null : predictionMarketObservationAt(prices, at), activeLine = (lineAt ?? at) === null ? null : predictionMarketObservationAt(lines, (lineAt ?? at)!);
  const activeQuote = at === null ? null : predictionMarketObservationAt(history.quotes, at);
  const priceSegments = recordedMarketContractSeries(prices.length ? history.quotes : []).flatMap(({line, quotes}) => {
    const current = line === (book?.line ?? null);
    const first = Math.max(start, quotes[0][0]), last = Math.min(end, current ? end : quotes.at(-1)![0]);
    if (first > last || first > end || last < start) return [];
    const points: Array<[number, number, number]> = predictionMarketWindowPoints(quotes.map(([time, price]) => [time, price > 0 ? 100 / (100 + price) : -price / (100 - price), price] as [number, number, number]), start).filter(p => p[0] <= last);
    return [{line, current, from: first, to: last, points, guide: predictionMarketGuidePoints(points, first, last)}];
  });
  const linePath = lines.map((p, i) => i === 0 ? `M${lineX(p[0])},${lineY(p[2])}` : ` H${lineX(p[0])} V${lineY(p[2])}`).join("");
  const title = `${row ? "Kalshi " + row.label + ". " : "Sportsbook history. "}${book ? book.sportsbook + " " + bookLabel + ". " : ""}${context?.method === "nearby" ? "Different labeled thresholds; not identical wagers. " : ""}Shared time axis. Curves connect recorded quotes for each labeled handicap separately, including gaps between observations. Historical handicaps are muted and stop at their last quote. Original quote times and original handicaps. Full line history uses the separate lower axis. Single quotes are points, not historical curves.`;
  const inspect = (clientX: number, clientY: number, rect: DOMRect) => {
    const fraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const lower = hasLines && (clientY - rect.top) / rect.height * (183 + heightOffset) > 126 + heightOffset;
    setAt(lower ? null : start + fraction * (end - start));
    setLineAt(lower ? lineStart + fraction * (history.lineEnd - lineStart) : null);
  };
  return <div ref={ref} className="relative min-w-0" data-unified-market-history={UNIFIED_PREDICTION_MARKET_DISPLAY_RELEASE}>
    <svg width="100%" height={(hasLines ? 209 : 135) + heightOffset} viewBox={`0 0 ${width} ${(hasLines ? 209 : 135) + heightOffset}`} role="img" aria-labelledby={id} data-comparison-start={start} data-comparison-cutoff={end} data-chart-mode={row ? "comparison" : "sportsbook-only"}>
      <title id={id}>{title}</title>
      <defs><clipPath id={`${id}-clip`}><rect x={left - 3} y="0" width={right - left + 6} height={(hasLines ? 183 : 112) + heightOffset}/></clipPath></defs>
      {[low, (low + high) / 2, high].map(tick => <g key={tick}><line x1={left} x2={right} y1={y(tick / 100)} y2={y(tick / 100)} stroke="#ffffff12"/><text x="0" y={y(tick / 100) + 3} fill="#ac9dbd" fontSize="10">{tick.toFixed(1)}%</text></g>)}
      <g clipPath={`url(#${id}-clip)`}>
        {kalshiGuide.length > 1 ? <path data-kalshi-line d={curve(kalshi)} fill="none" stroke="#7de3c1" strokeWidth="2"/> : null}
        {priceSegments.map((segment, i) => segment.guide.length > 1 ? <path key={i} data-sportsbook-line={book!.sportsbook} d={predictionMarketCurve(segment.guide, x, y).line} data-quoted-line={segment.line} data-contract-current={segment.current} data-segment-start={segment.from} data-segment-end={segment.to} fill="none" stroke={segment.current ? "#b7a0f4" : "#827c99"} strokeWidth={segment.current ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round"/> : null)}
        {kalshi.filter(p => p[0] >= start).map((p, i, all) => <circle key={p[0]} data-kalshi-observed-at={p[0]} cx={x(p[0])} cy={y(p[1])} r={i === all.length - 1 ? 3 : 0} fill="#7de3c1"/>)}
        {prices.filter(p => p[0] >= start).map(p => {
          const line = history.quotes.find(q => q[0] === p[0])?.[2], segment = priceSegments.find(s => s.line === line);
          const endpoint = segment?.points[0]?.[0] === p[0] || segment?.points.at(-1)?.[0] === p[0];
          return <circle key={p[0]} data-book-odds={p[2]} data-quoted-line={line} data-observed-at={p[0]} cx={x(p[0])} cy={y(p[1])} r={endpoint ? 2.5 : 0} fill={segment?.current ? "#b7a0f4" : "#827c99"}/>;
        })}
        {kalshiGuide.at(-1) ? <circle data-kalshi-end cx={x(kalshiGuide.at(-1)![0])} cy={y(kalshiGuide.at(-1)![1])} r="3" fill="#7de3c1"/> : null}
        {priceGuide.at(-1) ? <circle data-sportsbook-end cx={x(priceGuide.at(-1)![0])} cy={y(priceGuide.at(-1)![1])} r="3" fill="#b7a0f4"/> : null}
        {hasLines ? <><line x1={left} x2={right} y1={126 + heightOffset} y2={126 + heightOffset} stroke="#ffffff12"/><path data-point-line-history d={linePath} fill="none" stroke="#b7a0f4" strokeWidth="1.5"/>{lines.map((p, i) => <circle key={p[0]} data-handicap={p[2]} data-handicap-observed-at={p[0]} cx={lineX(p[0])} cy={lineY(p[2])} r={i === 0 || i === lines.length - 1 ? 2 : 0} fill="#d8ccec"/>)}</> : null}
      </g>
      {hasLines ? <><text x={left} y={137 + heightOffset} fill="#ac9dbd" fontSize="9">{kind === "total" ? "Total history" : "Spread history"}</text><text x={right + 4} y={146 + heightOffset} fill="#d8ccec" fontSize="9">{lineText(lineMax)}</text>{lineMin !== lineMax ? <text x={right + 4} y={168 + heightOffset} fill="#d8ccec" fontSize="9">{lineText(lineMin)}</text> : null}</> : null}
      <text x={left} y={121 + heightOffset} fill="#ac9dbd" fontSize="9">{clock(start)}</text><text x={right} y={121 + heightOffset} textAnchor="end" fill="#ac9dbd" fontSize="9">{clock(end)}</text>
      {hasLines ? <><text x={left} y={198 + heightOffset} fill="#ac9dbd" fontSize="9">{clock(lineStart)}</text><text x={right} y={198 + heightOffset} textAnchor="end" fill="#ac9dbd" fontSize="9">{clock(history.lineEnd)}</text></> : null}
      <rect x={left} y="0" width={right - left} height={(hasLines ? 183 : 112) + heightOffset} fill="transparent" tabIndex={0} role="button" aria-label="Inspect Kalshi, sportsbook price and line movement at original times"
        onPointerMove={e => inspect(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())} onPointerDown={e => inspect(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())} onPointerLeave={() => { setAt(null); setLineAt(null); }} onBlur={() => { setAt(null); setLineAt(null); }}
        onKeyDown={e => { if (e.key === "Escape") { setAt(null); setLineAt(null); return; } if (!["Home", "End", "ArrowLeft", "ArrowRight"].includes(e.key)) return; e.preventDefault(); const times = [...new Set([...kalshi, ...prices, ...lines].map(p => p[0]).filter(t => t >= start))].sort((a, b) => a - b); setAt(e.key === "Home" ? start : e.key === "End" ? end : e.key === "ArrowLeft" ? [...times].reverse().find(t => t < (at ?? end)) ?? start : times.find(t => t > (at ?? start)) ?? end); }}/>
    </svg>
    {priceSegments.length > 1 ? <div aria-label="Sportsbook handicap curves" className="flex flex-wrap gap-x-4 gap-y-1 pl-[38px] text-[10px] text-[#b9acc7]">{priceSegments.map(segment => <span key={segment.line} className="inline-flex items-center gap-1.5"><i aria-hidden="true" className="h-0.5 w-3" style={{backgroundColor:segment.current ? "#b7a0f4" : "#827c99"}}/>{labelForLine(segment.line)} · {segment.current ? "selected line" : "earlier line"}</span>)}</div> : null}
    {onRangeChange && end - history.start > 86400000 ? <div role="group" aria-label="Prediction market history range" className="flex justify-end gap-1 text-[10px]">{(["all", "24h"] as const).map(value => <button key={value} type="button" aria-pressed={range === value} onClick={() => onRangeChange(value)} className="rounded px-2 py-1 text-[#ac9dbd]">{value === "all" ? "Full window" : "24h"}</button>)}</div> : null}
    {at !== null || lineAt !== null ? <div role="status" className="absolute left-9 right-0 top-0 rounded border border-white/10 bg-[#211b2c] p-2 text-[10px] text-[#e5dced]">{activeKalshi ? <p>Kalshi {row!.label} · {(activeKalshi[1] * 100).toFixed(1)}% · {clock(activeKalshi[0])}</p> : null}{activePrice ? <p>{book!.sportsbook} {labelForLine(activeQuote?.[2] ?? book?.line ?? null)} · {formatPredictionMarketOdds(activePrice[2])} · {clock(activePrice[0])}</p> : null}{activeLine ? <p>{kind === "total" ? "Total" : "Spread"} {lineText(activeLine[2])} · {formatPredictionMarketOdds(activeLine[1])} · {clock(activeLine[0])}</p> : null}</div> : null}
  </div>;
}
