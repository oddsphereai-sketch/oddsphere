"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { DailyEdgeGameDto, MarketEdgeDto, OddsTrailStopDto } from "@/app/lab/lib/labTypes";
import { dailyEdgeExactPriceSelectionLabel, dailyEdgeMarketPredictionProbability, dailyEdgeOutcomeForecastLabel } from "@/app/lab/lib/dailyEdgeOutcomeForecast";
import { publicMarketDisplayedPrice, publicMarketDisplayedSportsbook, publicMarketDisplayStops } from "@/app/lab/lib/publicMarketDisplayTrail";
import { canonicalSplitRows, displayedConsensusSection, splitSectionSignal } from "@/app/lab/lib/marketPulsePresentation";
import type { MarketSplitDisplaySection } from "@/lib/types/domain/RecommendationDecision";
import type { MarketKey } from "../experience-preview/readerState";
import { average, finite, landmarks, lineKind, nativeLineLabel, originalEvaluatedBook, pairedObservations, priceMovement, quoteStops, ratio, readerMatchupStats, resolveReviewMarket, REVIEW_SPORTS, SPORT_CONTRACTS, storedHistory, type ReviewDataset, type ReviewSample, type ReviewSport } from "./contracts";
import styles from "./review.module.css";
import { recentCategoryRows, statCategory } from "./statCategories";
import { cfbMetric, cfbStatsGames } from "./cfbStats";
import OriginalLockReview from "./OriginalLockReview";
import {originalWnbaTapes} from "./originalMarketEvidence";

type ReviewMarketKey = MarketKey | "double_chance";
const getMarket = (sample: ReviewSample, key: ReviewMarketKey) => key === "double_chance" ? sample.game.soccerDoubleChanceMarket! : sample.game.markets[key];
const nativeKey = (key: ReviewMarketKey): MarketKey => key === "double_chance" ? "moneyline" : key;
const marketTitle = (sport: ReviewSport, key: ReviewMarketKey) => key === "double_chance" ? "Double chance" : SPORT_CONTRACTS[sport].markets[key];
const marketKeys: MarketKey[] = ["moneyline", "total", "first_inning"];
const american = (n: number | null | undefined) => finite(n) ? `${n > 0 ? "+" : ""}${n}` : "—";
const numeric = (n: number | null | undefined) => finite(n) ? n.toFixed(1) : "—";
const pct = (n: number | null | undefined) => finite(n) ? `${(n * 100).toFixed(1)}%` : "—";
const bookName = (book: string | null | undefined) => book ? book.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase()) : "Book not recorded";
const timestamp = (at: string | null | undefined) => at && Number.isFinite(Date.parse(at)) ? new Date(at).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET" : "Time not recorded";
const shortDate = (at: string) => new Date(at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });
const signedLine = (n: number | null | undefined, kind: "total" | "spread") => finite(n) ? `${kind === "spread" && n > 0 ? "+" : ""}${n}` : "—";
const teamData = (g: DailyEdgeGameDto, side: "away" | "home") => ({ code: side === "away" ? g.awayTeam : g.homeTeam, name: side === "away" ? g.awayTeamDisplayName : g.homeTeamDisplayName, logo: side === "away" ? g.awayTeamLogo : g.homeTeamLogo, color: (side === "away" ? g.awayTeamPrimaryColor : g.homeTeamPrimaryColor) ?? (side === "away" ? "#70d0ef" : "#b99cf4") });

function Identity({ game, side, compact = false }: { game: DailyEdgeGameDto; side: "away" | "home"; compact?: boolean }) {
  const team = teamData(game, side);
  const [failed, setFailed] = useState(false);
  return <span className={`${styles.identity} ${compact ? styles.compactIdentity : ""}`} style={{ "--team": team.color } as CSSProperties}><span className={styles.logo}>{team.logo && !failed ? <Image src={team.logo} alt="" width={48} height={48} unoptimized onError={() => setFailed(true)} /> : team.code.slice(0, 3)}</span><span><strong>{team.code}</strong>{!compact ? <small>{team.name ?? team.code}</small> : null}</span></span>;
}
function Empty({ children }: { children: React.ReactNode }) { return <p className={styles.empty}>{children}</p>; }
function Badge({ market }: { market: MarketEdgeDto }) { return <span className={styles.badge} data-verdict={market.verdict.key}>{market.verdict.label}</span>; }
function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) { return <div className={styles.sectionTitle}><div>{eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}<h3>{title}</h3></div>{children}</div>; }

export default function ReaderDesignReview({ dataset }: { dataset: ReviewDataset }) {
  const [sport, setSport] = useState<ReviewSport>("nfl");
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [requestedMarket, setMarket] = useState<ReviewMarketKey>("first_inning");
  const [tab, setTab] = useState<"Market" | "Stats" | "Model">("Market");
  const source = dataset.sports.find(s => s.sport === sport)!;
  const sample = source.samples.find(s => s.id === sampleId) ?? source.samples[0];
  const contract = SPORT_CONTRACTS[sport];
  const market = resolveReviewMarket(requestedMarket, sample?.game);
  const readerId = useId();
  const choices: ReviewMarketKey[] = [...marketKeys, ...(sample?.game.soccerDoubleChanceMarket ? ["double_chance" as const] : [])];
  return <div className={styles.review}>
    <div className={styles.reviewNotice}><strong>Private reader design review</strong><span>Stored examples · no live reader changes</span><details><summary>Coverage &amp; review status</summary><div className={styles.coverage}><p>Base {dataset.baseSha.slice(0, 9)} · captured {timestamp(dataset.capturedAt)}. This view reads local captures only.</p><table><thead><tr><th>Sport</th><th>Captured board</th><th>Still to verify</th></tr></thead><tbody>{dataset.sports.map(row => <tr key={row.sport}><td>{SPORT_CONTRACTS[row.sport].label}</td><td>{row.gameCount} games · {row.samples.length} examples</td><td>{row.gaps.length ? row.gaps.join(" · ") : "Review the selected markets and responsive states"}</td></tr>)}</tbody></table><p>Model, writer and settlement behavior are outside this presentation review. Empty offseason boards do not validate populated model views.</p></div></details></div>
    <header className={styles.boardHeader}><div><p className={styles.eyebrow}>OddSphere AI · Daily Edge</p><h1>Your daily edge.</h1><p>Find the read. Explore the evidence.</p></div><span className={styles.captureLabel}>{sample ? timestamp(sample.asOf) : timestamp(source.sourceGeneratedAt)}<small>Captured board</small></span></header>
    <nav className={styles.sports} aria-label="Review sport">{REVIEW_SPORTS.map(key => <button type="button" key={key} aria-pressed={sport === key} onClick={() => { setSport(key); setSampleId(null); setTab("Market"); }}>{key === "ucl" ? "UCL" : SPORT_CONTRACTS[key].label}</button>)}</nav>
    {source.samples.length ? <><div className={styles.board} aria-label="Captured games">{source.samples.map(row => <button type="button" key={row.id} aria-pressed={sample.id === row.id} onClick={() => setSampleId(row.id)}><span>{row.label}</span><strong>{row.game.awayTeam} <i>@</i> {row.game.homeTeam}</strong><small>{row.game.lockState === "locked" ? "Locked record" : "Pregame capture"} · {timestamp(row.game.gameStartAt)}</small></button>)}</div><article className={styles.reader} key={sample.id}>
      <header className={styles.readerHeader}><div className={styles.matchup}><Identity game={sample.game} side="away"/><span className={styles.at}>@</span><Identity game={sample.game} side="home"/></div><div className={styles.readerContext}><span>{contract.label} · {timestamp(sample.game.gameStartAt)}</span><strong>{sample.game.lockState === "locked" ? `Locked · ${timestamp(sample.game.lockedAt)}` : "Pregame snapshot"}</strong></div></header>
      {sample.game.soccerCompetitionContext ? <p className={styles.competition}>Regulation time · {sample.game.soccerCompetitionContext.stage?.replaceAll("_", " ") ?? "Stage not recorded"}{sample.game.soccerCompetitionContext.leg ? ` · Leg ${sample.game.soccerCompetitionContext.leg}` : ""}{sample.game.soccerCompetitionContext.aggregateBefore ? ` · Aggregate ${sample.game.soccerCompetitionContext.aggregateBefore.away}–${sample.game.soccerCompetitionContext.aggregateBefore.home}` : ""}{sample.game.soccerCompetitionContext.neutralVenue ? " · Neutral venue" : ""}</p> : null}
      <div className={styles.marketStrip} data-markets={sample.game.soccerDoubleChanceMarket ? 4 : 3} role="tablist" aria-label="Market" onKeyDown={event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const index = choices.indexOf(market);
        const next = event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1 : (index + (event.key === "ArrowLeft" ? -1 : 1) + choices.length) % choices.length;
        setMarket(choices[next]);
        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
      }}>{choices.map(key => { const m = getMarket(sample, key); return <button type="button" role="tab" id={`${readerId}-${key}`} tabIndex={market === key ? 0 : -1} aria-controls={`${readerId}-content`} aria-selected={market === key} key={key} onClick={() => setMarket(key)}><span>{marketTitle(sport, key)}</span><strong>{dailyEdgeOutcomeForecastLabel({ game: sample.game, market: m, marketKey: nativeKey(key), sport: sample.game.sport })}</strong><small>{pct(dailyEdgeMarketPredictionProbability(m))} model forecast</small><Badge market={m}/></button>; })}</div>
      <section role="tabpanel" id={`${readerId}-content`} aria-labelledby={`${readerId}-${market}`}>
      <SelectedRead sample={sample} marketKey={market} onOpenModel={() => setTab("Model")}/>
      <nav className={styles.tabs} aria-label="Reader sections">{(["Market", "Stats", "Model"] as const).map(value => <button type="button" key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{value}</button>)}</nav>
      <div className={styles.body} key={`${sample.id}-${market}-${tab}`}>{tab === "Market" ? <MarketPanel sample={sample} sport={sport} marketKey={market}/> : tab === "Stats" ? <StatsPanel sample={sample} sport={sport} marketKey={market}/> : <ModelPanel sample={sample} sport={sport} marketKey={market}/>}</div>
      </section>
      <footer className={styles.sourceFooter}>Captured {timestamp(sample.asOf)} · {sample.game.lockState === "locked" ? "Original stored locked record" : "Historical pregame example"}<details><summary>Source &amp; integrity</summary><p>{sample.sourceKey}</p><p>Stored payload SHA-256: {sample.payloadSha256}</p><p>Source generated {timestamp(sample.sourceGeneratedAt)}. Reader formatting does not change a stored pick, grade, probability, projection or price.</p></details></footer>
    </article></> : <section className={styles.reader}><div className={styles.body}><SectionTitle eyebrow={contract.label} title="No games in this captured board"/><Empty>This offseason capture has no analyzed games. A populated {contract.label} reader still needs a real stored example before it can pass design review.</Empty><h4>The sport-specific design contract</h4><p>{Object.values(contract.markets).join(" · ")}</p><p>{contract.stats}</p><p>{contract.specialist}</p></div></section>}
    {!source.samples.length ? dataset.archiveQuarantine?.filter(row=>row.sport===sport).map(row=><OriginalLockReview key={row.sport} archive={row}/>) : null}
  </div>;
}

export function SelectedRead({ sample, marketKey, onOpenModel }: { sample: ReviewSample; marketKey: ReviewMarketKey; onOpenModel?: () => void }) {
  const g = sample.game, m = getMarket(sample, marketKey);
  const selection = dailyEdgeExactPriceSelectionLabel({ market: m, marketKey: nativeKey(marketKey) });
  return <section className={styles.selectedRead}>
    <div className={styles.readSummary}>
      <div className={styles.readHeading}><p className={styles.eyebrow}>Selected read</p><div className={styles.pick}><h2>{selection ?? "No evaluated selection"}</h2><Badge market={m}/></div></div>
      <p className={styles.readReason}>{m.recommendationDecision?.renderedQuickReadCopy || m.recommendationDecision?.quickRead || m.whyLine || m.guidedGuide || m.displayReason || "No explanation stored for this market."}</p>
      <p className={styles.risk}>Watch-out: {m.recommendationDecision?.renderedRiskCopy || m.recommendationDecision?.riskNote || m.riskLine || m.guidedWatchOut || "Risk note not recorded."}</p>
      {onOpenModel ? <button type="button" className={styles.explanationLink} onClick={onOpenModel}>Full explanation in Model →</button> : null}
    </div>
    <div className={styles.quote}>
      <div className={styles.quoteMain}><div className={styles.priceValue}><span>Evaluated price</span><strong>{american(m.gradePriceAmerican ?? m.priceAmerican)}</strong></div><div className={styles.projection}><span>Stored projected score</span><b>{g.awayTeam} {numeric(g.projected.away)} <i>–</i> {numeric(g.projected.home)} {g.homeTeam}</b></div></div>
      <p className={styles.quoteCaption}>{pct(m.modelProb)} exact-price model probability</p>
      <p className={styles.quoteCaption}>Captured quote: {american(m.currentPriceAmerican)} · {bookName(m.currentPriceSportsbook)}</p>
    </div>
  </section>;
}

type OutcomeTape = { label: string; side: string; stops: OddsTrailStopDto[] };
export function outcomeTapes(m: MarketEdgeDto, sample?:ReviewSample, key?:ReviewMarketKey): OutcomeTape[] {
  if(sample&&key&&!m.oddsTrail?.length&&!m.opposingOddsTrail?.stops.length){
    const original=originalWnbaTapes(sample,key,m);
    if(original?.some(t=>t.stops.length))return original;
  }
  if (m.soccerPriceBoard?.rows.length) return m.soccerPriceBoard.rows.map(row => ({ label: row.label, side: row.side, stops: quoteStops(row.odds_trail ?? []) }));
  if (!m.pick && !m.oddsTrail?.length && m.observedMarketQuote?.quotes.length) {
    const observed = m.observedMarketQuote;
    return observed.quotes.map(quote => ({ label: quote.label, side: quote.label, stops: quoteStops(quote.history?.length ? quote.history : [{ american: quote.american, line: quote.line, observedAt: observed.observedAt, sportsbook: observed.sportsbook, source: "current_line", label: "current" }]) }));
  }
  const { trail, coherent } = publicMarketDisplayStops(m, publicMarketDisplayedPrice(m), publicMarketDisplayedSportsbook(m));
  const referenceBook = coherent?.at(-1)?.sportsbook ?? [...trail].reverse().find(stop => stop.sportsbook && !["recommendation_snapshot", "locked_snapshot"].includes(stop.sportsbook))?.sportsbook ?? null;
  const selected = quoteStops(coherent ?? trail, referenceBook), book = selected.at(-1)?.sportsbook;
  const opposing = m.opposingOddsTrail;
  return [{ label: m.pick ?? "Selected outcome", side: "selected", stops: selected }, { label: opposing?.label ?? "Other outcome", side: opposing?.side ?? "opposing", stops: quoteStops(opposing?.stops ?? [], book) }];
}
function OutcomeName({ sample, tape }: { sample: ReviewSample; tape: OutcomeTape }) {
  const g = sample.game;
  const side = tape.side === "away" || tape.label.toUpperCase().startsWith(g.awayTeam.toUpperCase()) ? "away" : tape.side === "home" || tape.label.toUpperCase().startsWith(g.homeTeam.toUpperCase()) ? "home" : null;
  return side ? <Identity game={g} side={side} compact/> : <strong className={styles.outcomeName}>{tape.label}</strong>;
}
export function MarketPanel({ sample, sport, marketKey }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey }) {
  const m = getMarket(sample, marketKey), tapes = outcomeTapes(m,sample,marketKey), kind = lineKind(sport, nativeKey(marketKey));
  const selected = tapes.find(t => t.label === m.pick || t.side === "selected") ?? tapes[0];
  const book = selected?.stops.at(-1)?.sportsbook ?? null;
  const lineStops = quoteStops(m.lineTrail?.length ? m.lineTrail : selected?.stops ?? [], book).filter(s => finite(s.line));
  const line = landmarks(lineStops, "line");
  const consensus = displayedConsensusSection(m);
  const sharp = m.sportsbookSplits ?? m.recommendationDecision?.sharpBookSplits ?? null;
  return <><SectionTitle eyebrow="Market pulse" title="The market, at a glance"><span className={styles.muted}>{bookName(book)}</span></SectionTitle>
    <section className={styles.tracker} aria-label="Odds tracking"><div className={styles.trackerHeading}><h4>Odds tracking</h4><span>Both outcomes · original quotes</span></div><div className={styles.oddsHeader}><span>Outcome</span><span>Opening / first</span><span>Prior price</span><span>{sample.game.lockState === "locked" ? "Locked / last" : "Current capture"}</span></div>{tapes.map((tape, i) => { const points = landmarks(tape.stops, "american"); const changed = points.prior && points.last && points.prior.american !== points.last.american; return <div className={styles.oddsRow} key={`${tape.side}-${i}`}><div><OutcomeName sample={sample} tape={tape}/><small>{bookName(points.last?.sportsbook)}</small></div>{[points.first, points.prior, points.last].map((point, index) => <div key={index} className={index === 2 && changed ? styles.changed : ""}><strong title={point ? `${point.line === null ? "Moneyline" : `Quoted line ${point.line}`} · ${timestamp(point.observedAt)}` : "Not captured"}>{american(point?.american)}</strong><small>{point ? index === 0 ? point.source === "provider_opening" ? "Provider opening" : "First recorded" : index === 2 ? priceMovement(tape.stops) : timestamp(point.observedAt) : "Not captured"}</small>{point && kind ? <small>at {signedLine(point.line, kind)}</small> : null}</div>)}</div>; })}</section>
    {kind ? <section className={styles.lineTracker} aria-label={`${kind} line tracking`}><div><h4>{kind === "total" ? "Total line tracking" : `${marketTitle(sport, marketKey)} tracking`}</h4><p>{nativeLineLabel(m, sport, nativeKey(marketKey))} · {bookName(book)}</p></div><div className={styles.lineStops}>{[line.first, line.prior, line.last].map((point, index) => <div key={index}><small>{index === 0 ? point?.source === "provider_opening" ? "Opening" : "First recorded" : index === 1 ? "Prior line" : "Captured line"}</small><strong>{signedLine(point?.line, kind)}</strong>{index !== 2 ? <span aria-hidden="true">→</span> : null}</div>)}</div><small>{line.last && line.first ? `Recorded ${timestamp(line.first.observedAt)} → ${timestamp(line.last.observedAt)}` : "Line history not captured. Prices do not substitute for point-line observations."}</small></section> : null}
    <PriceHistory tapes={tapes} kind={kind}/>
    <div className={styles.splits}><SplitCard title="Public consensus" section={consensus}/><SplitCard title="Sharp book splits" section={sharp}/></div>
    {m.marketInterpretation?.detail?.length ? <p className={styles.marketNote}>{m.marketInterpretation.detail.join(" ")}</p> : null}
    <ComparisonChart sample={sample} marketKey={marketKey}/>
  </>;
}
function PriceHistory({ tapes, kind }: { tapes: OutcomeTape[]; kind: "spread" | "total" | null }) {
  const observations = pairedObservations(tapes, kind);
  return <details className={styles.history}><summary>Full price history <span>{observations.length} recorded observations</span></summary>{observations.length ? <div className={styles.tableScroll}><table><thead><tr><th>Observed · book</th>{tapes.map((t, i) => <th key={i}>{t.label}</th>)}</tr></thead><tbody>{observations.map(([key, row]) => { return <tr key={key}><td>{timestamp(row.at)}<small>{bookName(row.book)}</small></td>{tapes.map((tape, i) => { const s = row.quotes[i]; return <td key={i}>{american(s?.american)}{s && kind ? <small>at {signedLine(s.line, kind)}</small> : null}</td>; })}</tr>; })}</tbody></table></div> : <Empty>No original observations are attached. This control does not open an empty table.</Empty>}</details>;
}
function SplitCard({ title, section }: { title: string; section: MarketSplitDisplaySection | null }) {
  const rows = canonicalSplitRows(section), rawSignal = splitSectionSignal(section);
  const completeMeasure = (key: "moneyPct" | "betsPct") => rows.length > 1 && rows.every(r => finite(r[key])) && Math.abs(rows.reduce((n, r) => n + (r[key] ?? 0), 0) - 100) <= 1;
  const signal = { moneyLeader: completeMeasure("moneyPct") ? rawSignal.moneyLeader : null, ticketLeader: completeMeasure("betsPct") ? rawSignal.ticketLeader : null };
  return <section className={styles.splitCard}><h4>{title}</h4><p className={styles.splitSource}>{section?.label ?? "Source not captured"}</p>{rows.length ? ([['moneyPct', 'Money'], ['betsPct', 'Tickets']] as const).map(([key, label]) => { const complete = rows.every(r => finite(r[key])) && Math.abs(rows.reduce((n, r) => n + (r[key] ?? 0), 0) - 100) <= 1; return <div className={styles.splitMeasure} key={key}><span>{label}</span>{complete ? <div className={styles.splitBar} aria-hidden="true">{rows.map((row, i) => <i key={row.side} data-side={i} style={{ width: `${row[key]}%` }}/>)}</div> : <p className={styles.muted}>Incomplete published breakdown</p>}<div className={styles.splitLabels}>{rows.map((row, i) => <span data-side={i} key={row.side}>{row.label} <b>{finite(row[key]) ? `${row[key]}%` : "not reported"}</b></span>)}</div></div>; }) : <Empty>No splits reported for this market. Missing values are not 50/50.</Empty>}<p className={styles.splitSummary}>{signal.moneyLeader && signal.ticketLeader && signal.moneyLeader === signal.ticketLeader ? `Money and tickets favor ${signal.moneyLeader}` : signal.moneyLeader || signal.ticketLeader ? `Money: ${signal.moneyLeader ?? "no unique leader"} · Tickets: ${signal.ticketLeader ?? "no unique leader"}` : rows.length ? "No unique reported leader" : ""}</p><small>{section?.rows.some(r => r.isStale) ? "Retained / stale · " : ""}{section?.lastUpdated ? timestamp(section.lastUpdated) : "Observation time not attached"}</small></section>;
}

function ComparisonChart({ sample, marketKey }: { sample: ReviewSample; marketKey: ReviewMarketKey }) {
  const [range, setRange] = useState<"all" | "24h">("all");
  const id = useId();
  const chartRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(780);
  useEffect(() => {
    if (!chartRef.current) return;
    const observer = new ResizeObserver(entries => setWidth(Math.max(220, entries[0].contentRect.width)));
    observer.observe(chartRef.current);
    return () => observer.disconnect();
  }, []);
  const right = width - 28;
  const captured = (marketKey === "double_chance" ? undefined : sample.charts?.[marketKey]), m = getMarket(sample, marketKey);
  const tape = outcomeTapes(m,sample,marketKey)[0]?.stops ?? [];
  const end = captured?.cutoff ?? Math.min(Date.parse(sample.asOf), Date.parse(sample.game.lockedAt ?? sample.asOf));
  const lastLine = tape.at(-1)?.line;
  const rawBook: Array<[number, number, number]> = captured?.bookPoints ?? tape.filter(s => s.line === lastLine && s.observedAt && Date.parse(s.observedAt) <= end).map(s => [Date.parse(s.observedAt!), s.american > 0 ? 100 / (100 + s.american) : -s.american / (100 - s.american), s.american]);
  const rawKalshi = captured?.history.map(p => [p[0], p[1]] as [number, number]) ?? [];
  const first = Math.min(...[...rawKalshi, ...rawBook].map(p => p[0]));
  const start = range === "24h" ? Math.max(first, end - 86400000) : first;
  // Only actual points are plotted; no carry-forward, joining different
  // thresholds, or reconstruction of an absent exchange contract.
  const kalshi = rawKalshi.filter(p => p[0] >= start && p[0] <= end), book = rawBook.filter(p => p[0] >= start && p[0] <= end);
  const all = [...kalshi, ...book], min = Math.max(0, Math.floor(Math.min(...all.map(p => p[1] * 100)) / 5) * 5 - 5), max = Math.min(100, Math.ceil(Math.max(...all.map(p => p[1] * 100)) / 5) * 5 + 5);
  const x = (at: number) => 46 + (at - start) / Math.max(1, end - start) * (right - 46);
  const y = (value: number) => 176 - (value * 100 - min) / Math.max(1, max - min) * 144;
  const line = (points: Array<[number, number] | [number, number, number]>) => points.map((p, i) => `${i ? "L" : "M"}${x(p[0])},${y(p[1])}`).join(" ");
  return <section ref={chartRef} className={styles.chart} data-review-chart><SectionTitle eyebrow="Prediction market & sportsbook" title="Kalshi & sportsbook history"><div className={styles.segment} aria-label="Chart range">{(["all", "24h"] as const).map(value => <button type="button" key={value} aria-pressed={range === value} onClick={() => setRange(value)}>{value === "all" ? "Full history" : "24 hours"}</button>)}</div></SectionTitle><div className={styles.legend}><span><i/>{captured ? `Kalshi · ${captured.label}` : "Kalshi · no resolved capture attached"}</span><span><i/>{bookName(captured?.book ?? tape.at(-1)?.sportsbook)} · {m.pick ?? "No selection"}</span></div>{captured?.context ? <p className={styles.chartContext}>{captured.context.method === "nearby" ? "Different thresholds · not identical wagers. " : ""}{captured.context.note}</p> : null}{all.length ? <svg className={styles.plot} viewBox={`0 0 ${width} 215`} role="img" aria-labelledby={id}><title id={id}>{`One price comparison chart. ${kalshi.length} original Kalshi observations and ${book.length} sportsbook observations at the selected line. A single quote is a point.`}</title>{[min, (min + max) / 2, max].map(value => <g key={value}><line x1="46" x2={right} y1={y(value / 100)} y2={y(value / 100)} stroke="#ffffff10"/><text x="8" y={y(value / 100) + 4}>{value.toFixed(1)}%</text></g>)}{[[kalshi, "#70ddbf"], [book, "#b99cf4"]].map(([points, color], i) => { const rows = points as typeof book; return <g key={i}>{rows.length > 1 ? <path d={line(rows)} fill="none" stroke={color as string} strokeWidth="2.5"/> : null}{rows.map((p, index) => <circle key={index} cx={x(p[0])} cy={y(p[1])} r={rows.length === 1 ? 4 : 2} fill={color as string}><title>{`${timestamp(new Date(p[0]).toISOString())} · ${pct(p[1])}${i === 1 && p[2] !== undefined ? ` · ${american(p[2])}` : ""}`}</title></circle>)}</g>; })}<text x="46" y="204">{width < 600 ? shortDate(new Date(start).toISOString()) : timestamp(new Date(start).toISOString())}</text><text x={right} y="204" textAnchor="end">{width < 600 ? shortDate(new Date(end).toISOString()) : timestamp(new Date(end).toISOString())}</text></svg> : <Empty>No matching recorded observations in this range. A comparison is not fabricated.</Empty>}<p className={styles.muted}>{captured ? "Exact stored resolved contract. " : "A source-matched Kalshi receipt is required before this sport’s comparison can pass review. "}Sportsbook prices show implied probability including margin. Point-line history stays in the tracker above.</p></section>;
}

export function StatsPanel({ sample, sport, marketKey }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey }) {
  const [period, setPeriod] = useState<5 | 10 | "season">(5);
  const football = sport === "nfl" && sample.nflContext;
  const category = statCategory(sport, marketKey);
  return <><SectionTitle eyebrow={`${marketTitle(sport, marketKey)} · matchup stats`} title={category.title}><div className={styles.segment} aria-label="Stats sample">{([5, 10, ...(football ? ["season"] : [])] as const).map(value => <button type="button" key={value} aria-pressed={period === value} onClick={() => setPeriod(value as typeof period)}>{value === "season" ? "Season" : `Last ${value}`}</button>)}</div></SectionTitle><p className={styles.statsScope}>{category.detail}</p>{sample.historyNotice ? <p className={styles.statsScope}>{sample.historyNotice}</p> : null}{football ? <NflStats sample={sample} period={period} marketKey={marketKey}/> : <SportStats sample={sample} sport={sport} marketKey={marketKey} count={period === "season" ? 10 : period}/>}<Injuries sample={sample}/></>;
}
function RecentCategory({ sample, sport, marketKey, rows }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey; rows: ReturnType<typeof storedHistory>[] }) {
  return <section className={styles.card} aria-label="Selected category recent context"><h4>{marketTitle(sport, marketKey)} · recent context</h4><ComparisonRows game={sample.game} rows={recentCategoryRows(sample.game, sport, marketKey, rows)}/><p className={styles.muted}>Actual completed-game sample · {rows[0].length} {sample.game.awayTeam}, {rows[1].length} {sample.game.homeTeam}. Descriptive history does not change the stored forecast or grade.</p></section>;
}
function ComparisonRows({ game, rows }: { game: DailyEdgeGameDto; rows: Array<{ label: string; away: string; home: string; note?: string }> }) {
  return <div className={styles.comparisons}><div className={styles.compareTeams}><Identity game={game} side="away" compact/><span>Matchup</span><Identity game={game} side="home" compact/></div>{rows.map((row, i) => <div className={styles.compareRow} key={i}><strong>{row.away}</strong><span>{row.label}{row.note ? <small>{row.note}</small> : null}</span><strong>{row.home}</strong>{/^[+-]?\d+(?:\.\d+)?%?$/.test(row.away) && /^[+-]?\d+(?:\.\d+)?%?$/.test(row.home) ? <div className={styles.compareMeter} aria-hidden="true">{[row.away, row.home].map((value, side) => <span key={side}><i style={{width: `${Math.abs(parseFloat(value)) / Math.max(Math.abs(parseFloat(row.away)), Math.abs(parseFloat(row.home)), 1) * 100}%`}}/></span>)}</div> : null}</div>)}</div>;
}
function RecentCards({ sample, rows }: { sample: ReviewSample; rows: ReturnType<typeof storedHistory>[] }) {
  return <div className={styles.twoColumns}>{(["away", "home"] as const).map((side, i) => { const games = rows[i], wins = games.filter(g => g.won).length, draws = games.filter(g => g.runsFor === g.runsAgainst).length, soccer = sample.game.sport === "soccer" || sample.game.sport === "ucl"; return <section className={styles.formCard} key={side}><Identity game={sample.game} side={side}/><div className={styles.formNumbers}><div><strong>{games.length ? soccer ? `${wins}–${draws}–${games.length - wins - draws}` : `${wins}–${games.length - wins - draws}` : "—"}</strong><small>Record{soccer ? " · W–D–L" : ""} · {games.length} games</small></div><div><strong>{numeric(average(games, r => r.runsFor))}</strong><small>Scored / game</small></div><div><strong>{numeric(average(games, r => r.runsAgainst))}</strong><small>Allowed / game</small></div></div><div className={styles.results}>{games.slice().reverse().map((g, index) => <span key={index} data-result={g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"} title={`${shortDate(g.date!)} · ${g.opponent} ${g.runsFor}–${g.runsAgainst}`}>{g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"}</span>)}</div></section>; })}</div>;
}
function GameLogs({ sample, rows }: { sample: ReviewSample; rows: ReturnType<typeof storedHistory>[] }) { return <div className={styles.twoColumns}>{rows.map((games, side) => <section className={styles.logs} key={side}><h4>{side === 0 ? sample.game.awayTeam : sample.game.homeTeam} recent games</h4>{games.length ? games.map((g, i) => <div key={i}><span>{g.opponent}<small>{shortDate(g.date!)}</small></span><b data-result={g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"}>{g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"}</b><strong>{g.runsFor}–{g.runsAgainst}</strong></div>) : <Empty>No verified pregame history attached.</Empty>}</section>)}</div>; }
function SportStats({ sample, sport, marketKey, count }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey; count: number }) {
  if (sport === "cfb" && sample.cfbContext) return <CfbStats sample={sample} marketKey={marketKey} count={count}/>;
  const rows = (["away", "home"] as const).map(side => storedHistory(sample, side).slice(0, count));
  const stats = readerMatchupStats(sample.game, sport, marketKey);
  const qbContext = sport === "cfb" ? getMarket(sample, marketKey).keyStats.find(s => /Expected quarterback/i.test(s.label)) : null;
  return <><RecentCards sample={sample} rows={rows}/><RecentCategory sample={sample} sport={sport} marketKey={marketKey} rows={rows}/>{sport === "nhl" ? <GoalieContext sample={sample}/> : null}<p className={styles.muted}>Completed games before this captured matchup · {rows[0].length}/{count} {sample.game.awayTeam}, {rows[1].length}/{count} {sample.game.homeTeam}. This selector changes recent form and game logs; model-input windows keep their native labels.</p>{qbContext ? <section className={styles.card}><h4>Upcoming quarterback context</h4><ComparisonRows game={sample.game} rows={[{label: qbContext.label, away: qbContext.awayValue ?? "—", home: qbContext.homeValue ?? "—"}]}/><p className={styles.muted}>Stored starter context. Recent quarterback performance and defensive box scores are not attached to this capture.</p></section> : null}{sport === "mlb" ? <div className={styles.twoColumns}>{(["away", "home"] as const).map(side => <section className={styles.card} key={side}><h4>{side === "away" ? sample.game.awayTeam : sample.game.homeTeam} starter</h4><strong>{(side === "away" ? sample.game.awayStarter : sample.game.homeStarter)?.name ?? "Not confirmed"}</strong><p>{marketKey === "first_inning" ? "First-inning starter history must be attached separately from team full-game results." : "Starter confirmation and pitcher sample remain source-specific."}</p></section>)}</div> : null}{stats.length ? <section className={styles.card}><h4>Sport-owned matchup context</h4><p className={styles.muted}>Exact stored metrics · their native sample windows do not change with the recent-form selector.</p><ComparisonRows game={sample.game} rows={stats.map(({stat, fromMarket}) => ({ label: stat.label, away: stat.awayValue ?? "—", home: stat.homeValue ?? "—", note: fromMarket !== marketKey ? `${marketTitle(sport, fromMarket)} record · native matchup metric` : undefined }))}/></section> : <Empty>Recent box-score detail is not attached for this selected market. Frozen priors and model features remain available in Model; they are not presented as recent game statistics.</Empty>}{sport === "mlb" && marketKey === "first_inning" ? <Empty>NRFI/YRFI review requires actual team first-inning results plus each confirmed starter’s first-inning sample. Full-game win/loss form does not replace it.</Empty> : null}<GameLogs sample={sample} rows={rows}/></>;
}
function GoalieContext({sample}:{sample:ReviewSample}) {
  const goalies=sample.availability?.publishedGoalies;
  return <section className={styles.card}><h4>Starting-goalie status</h4><div className={styles.twoColumns}>{[sample.game.awayTeam,sample.game.homeTeam].map(team=>{const goalie=goalies?.find(g=>g.team===team);return <div key={team}><p className={styles.eyebrow}>{team}</p><strong>{goalie?.name??"Not reported"}</strong><p className={styles.muted}>{goalie?`${goalie.status} · ${sample.availability?.sourceLabel}`:"No verified starting-goalie identity is attached. A goalie xGSAA metric does not confirm a starter."}</p></div>;})}</div></section>;
}
export function CfbStats({ sample, marketKey, count }: { sample: ReviewSample; marketKey: ReviewMarketKey; count: number }) {
  const state = sample.cfbContext!;
  const samples = (["away", "home"] as const).map(side => cfbStatsGames(sample, state, side, count));
  if (!samples[0].length || !samples[1].length) return <Empty>No comparable pre-cutoff advanced sample for both teams. A later feed cannot replace original locked evidence.</Empty>;
  const histories = samples.map(rows => rows.map(({game:g,home}) => ({ date:g.scheduledStart, opponent:home?g.awayTeam:g.homeTeam, runsFor:home?g.homeScore:g.awayScore, runsAgainst:home?g.awayScore:g.homeScore, totalRuns:g.awayScore+g.homeScore, firstInningRuns:null, won:home?g.homeScore>g.awayScore:g.awayScore>g.homeScore })));
  const metric = (label:string,key:string,defense=false,percent=false) => {
    const values=samples.map(rows=>cfbMetric(rows,key,defense));
    const display=(value:number|null)=>percent?pct(value):value!==null&&/epa/.test(key)?value.toFixed(2):numeric(value);
    return {label,away:display(values[0].value),home:display(values[1].value),note:`Mean of captured game metrics · ${values[0].count}/${samples[0].length} ${sample.game.awayTeam}, ${values[1].count}/${samples[1].length} ${sample.game.homeTeam}`};
  };
  const inputs=getMarket(sample,marketKey).keyStats;
  const starter=inputs.find(s=>/Expected quarterback/i.test(s.label));
  const pace=metric("Scrimmage plays / game","pace");
  return <><RecentCards sample={sample} rows={histories}/><RecentCategory sample={sample} sport="cfb" marketKey={marketKey} rows={histories}/><p className={styles.statsScope}>SportsDataverse stored current-season finals · updated {timestamp(state.updatedAt)}. Exact full-team identity; selected game and post-cutoff games excluded. Display context only; frozen model priors remain in Model.</p>
    <div className={styles.twoColumns}><section className={styles.card}><h4>Offensive matchup</h4><ComparisonRows game={sample.game} rows={[metric("EPA / play","epa_play"),metric("First downs created / play","success",false,true),pace,metric("Yards / drive","yards_drive")]}/></section><section className={styles.card}><h4>Defensive matchup</h4><ComparisonRows game={sample.game} rows={[metric("Opponent EPA / play","epa_play",true),metric("Opponent first downs created / play","success",true,true),metric("Opponent EPA explosive-play rate","explosive",true,true)]}/></section></div>
    <section className={styles.card}><h4>Quarterback context</h4>{starter?<ComparisonRows game={sample.game} rows={[{label:starter.label,away:starter.awayValue??"—",home:starter.homeValue??"—"}]}/>:null}<ComparisonRows game={sample.game} rows={[metric("Primary-passer success rate","qb_success",false,true)]}/><p className={styles.muted}>The source selects each game’s primary passer. This sample is not a named player’s career rate and does not confirm the upcoming starter. Passing yards, TD/INT and attempt denominators are not stored in this source, so they are not filled in.</p></section><GameLogs sample={sample} rows={histories}/></>;
}
export function NflStats({ sample, period, marketKey = "moneyline" }: { sample: ReviewSample; period: 5 | 10 | "season"; marketKey?: ReviewMarketKey }) {
  const context = sample.nflContext!, g = sample.game, teams = [g.awayTeam, g.homeTeam];
  const cutoff = Math.min(Date.parse(sample.asOf), Date.parse(g.gameStartAt ?? sample.asOf), Date.parse(g.lockedAt ?? sample.asOf));
  const games = teams.map(team => context.games.filter(row => (row.awayTeam === team || row.homeTeam === team) && row.gameId !== String(g.external_id) && Date.parse(row.scheduledStart) < cutoff).slice().sort((a, b) => Date.parse(b.scheduledStart) - Date.parse(a.scheduledStart)).slice(0, period === "season" ? undefined : period));
  const own = games.map((list, i) => context.teamStats.filter(row => row.team === teams[i] && list.some(game => game.gameId === row.gameId)));
  const opponents = games.map((list, i) => context.teamStats.filter(row => row.team !== teams[i] && list.some(game => game.gameId === row.gameId)));
  const history = games.map((list, i) => list.map(game => { const home = game.homeTeam === teams[i], pf = home ? game.homeScore : game.awayScore, pa = home ? game.awayScore : game.homeScore; return { date: game.scheduledStart, opponent: home ? game.awayTeam : game.homeTeam, runsFor: pf, runsAgainst: pa, totalRuns: pf + pa, firstInningRuns: null, won: pf > pa }; }));
  const compare = (label: string, read: (rows: typeof own[number]) => number | null, source = own, percent = false) => ({ label, away: percent ? pct(read(source[0])) : numeric(read(source[0])), home: percent ? pct(read(source[1])) : numeric(read(source[1])) });
  return <><RecentCards sample={sample} rows={history}/><RecentCategory sample={sample} sport="nfl" marketKey={marketKey} rows={history}/><p className={styles.muted}>Source: BALLDONTLIE stored NFL box scores · through Week {context.completeThroughWeek} · updated {timestamp(context.updatedAt)}. Box-score coverage {own[0].length}/{games[0].length} {teams[0]}, {own[1].length}/{games[1].length} {teams[1]}.</p><section className={styles.card}><SectionTitle eyebrow="Quarterback matchup" title="Recent lead passers"/><div className={styles.twoColumns}>{teams.map((team, i) => { const all = context.quarterbacks.filter(row => row.team === team && row.passing_attempts > 0 && games[i].some(game => game.gameId === row.gameId)); const attempts = new Map<string, number>(); all.forEach(row => attempts.set(row.playerName, (attempts.get(row.playerName) ?? 0) + row.passing_attempts)); const name = [...attempts].sort((a, b) => b[1] - a[1])[0]?.[0]; const rows = all.filter(r => r.playerName === name); const outcomes = rows.filter(r => finite(r.passing_tds) && finite(r.passing_interceptions)); return <div className={styles.qb} key={team}><Identity game={g} side={i === 0 ? "away" : "home"} compact/><h4>{name ?? "No passing sample attached"}</h4><p>{rows.length} QB appearances / {games[i].length} team games</p><dl><div><dt>Pass yards / game</dt><dd>{numeric(average(rows, r => r.passing_yards))}</dd></div><div><dt>Completion</dt><dd>{pct(ratio(rows, r => r.passing_completions, r => r.passing_attempts))}</dd></div><div><dt>Yards / attempt</dt><dd>{numeric(ratio(rows, r => r.passing_yards, r => r.passing_attempts))}</dd></div><div><dt>Rush yards / game</dt><dd>{numeric(average(rows, r => r.rushing_yards))}</dd></div><div><dt>TD / INT</dt><dd>{outcomes.length ? `${outcomes.reduce((n, r) => n + r.passing_tds!, 0)} / ${outcomes.reduce((n, r) => n + r.passing_interceptions!, 0)}` : "—"}</dd></div></dl><small>TD/INT captured in {outcomes.length}/{rows.length} appearances. Recent lead passer is not confirmation of the upcoming starter.</small></div>; })}</div></section><div className={styles.twoColumns}><section className={styles.card}><h4>Offensive matchup</h4><ComparisonRows game={g} rows={[compare("Yards / play", r => ratio(r, x => x.totalYards, x => x.totalOffensivePlays)), compare("Rush yards / game", r => average(r, x => x.rushingYards)), compare("Net pass yards / game", r => average(r, x => x.netPassingYards)), compare("Third-down rate", r => ratio(r, x => x.thirdDownConversions, x => x.thirdDownAttempts), own, true), compare("Turnovers / game", r => average(r, x => x.turnovers))]}/></section><section className={styles.card}><h4>Defensive matchup</h4><ComparisonRows game={g} rows={[compare("Yards / play allowed", r => ratio(r, x => x.totalYards, x => x.totalOffensivePlays), opponents), compare("Rush yards allowed / game", r => average(r, x => x.rushingYards), opponents), compare("Net pass yards allowed / game", r => average(r, x => x.netPassingYards), opponents), compare("Third-down rate allowed", r => ratio(r, x => x.thirdDownConversions, x => x.thirdDownAttempts), opponents, true), compare("Takeaways / game", r => average(r, x => x.turnovers), opponents)]}/><p className={styles.muted}>Defensive figures use the opponent’s box score from the same games. Rates use summed attempts, not averages of percentages.</p></section></div><GameLogs sample={sample} rows={history}/></>;
}
function Injuries({ sample }: { sample: ReviewSample }) {
  const [expanded, setExpanded] = useState(false), report = sample.availability;
  return <section className={styles.injuries}><SectionTitle eyebrow="Injuries & availability" title="Reported player status"><span className={styles.muted}>{report ? report.sourceLabel : "Report not attached"}</span></SectionTitle>{report ? <><p className={styles.muted}>{timestamp(report.reportUpdatedAt)}{sample.availabilityRetrievedAt ? ` · Separate availability lookup ${timestamp(sample.availabilityRetrievedAt)}` : ""}{report.freshnessStatus === "previous_day" ? " · Previous-day report" : ""}</p><div className={styles.twoColumns}>{report.teams.map(team => <section className={styles.injuryTeam} key={team.abbreviation}><h4>{team.teamName || team.abbreviation}<small>{team.players.length} listed</small></h4>{(expanded ? team.players : team.players.slice(0, 3)).map((player, i) => <div className={styles.injuryPlayer} key={i}><div><strong>{player.name}</strong><span>{player.position}</span><p>{player.detail ?? "Detail not reported"} · {timestamp(player.reportedAt)}</p></div><b>{player.status}</b></div>)}{!team.players.length ? <p>{report.verifiedClear ? "Explicitly verified clear in this report." : "No players listed; this is not an all-clear."}</p> : null}</section>)}</div>{report.teams.some(t => t.players.length > 3) ? <button type="button" className={styles.textButton} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show fewer players" : `View all ${report.teams.reduce((n, t) => n + t.players.length, 0)} reported players`}</button> : null}<p className={styles.muted}>Source-reported context. It does not establish the cause of a price move or update the stored prediction.</p></> : <Empty>No verified report is attached to this captured matchup. Missing reports do not mean every player is available.</Empty>}</section>;
}
export function ModelPanel({ sample, sport, marketKey }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey }) {
  const m = getMarket(sample, marketKey), provenance = sample.game.soccerModelProvenance, evaluatedBook = originalEvaluatedBook(sample, marketKey);
  return <section className={styles.modelPanel} aria-label="Model evidence">
    <SectionTitle eyebrow="Model & trust" title="The numbers behind the read"><Badge market={m}/></SectionTitle>
    <div className={styles.metrics}>{[["Forecast", pct(dailyEdgeMarketPredictionProbability(m))], ["Exact-price model", pct(m.modelProb)], ["Stored fair market", pct(m.marketFairProb)], ["Evaluated price", american(m.gradePriceAmerican ?? m.priceAmerican)]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <p className={styles.modelScope}>{SPORT_CONTRACTS[sport].specialist}</p>
    {m.soccerMatchResultContext ? <section className={styles.card}>
      <h4>Regulation match-result probabilities</h4>
      <div className={styles.tableScroll}><table><thead><tr><th>Outcome</th><th>Model</th><th>No-vig market</th></tr></thead><tbody>{(["away", "draw", "home"] as const).map(side => <tr key={side}><td>{side === "draw" ? "Draw" : side === "away" ? sample.game.awayTeam : sample.game.homeTeam}</td><td>{pct(m.soccerMatchResultContext!.model[side])}</td><td>{pct(m.soccerMatchResultContext!.market?.[side])}</td></tr>)}</tbody></table></div>
      <p>{m.soccerMatchResultContext.note}</p>
    </section> : null}
    <section className={styles.card}>
      <h4>Stored model inputs · {m.keyStats.length} rows</h4>
      <p className={styles.modelScope}>Original model features retain their native labels and sample windows. Historical baselines are separate from recent-game stats.</p>
      {m.keyStats.length ? <div className={styles.tableScroll}><table><thead><tr><th>Input</th><th>{sample.game.awayTeam}</th><th>{sample.game.homeTeam}</th><th>Source</th></tr></thead><tbody>{m.keyStats.map((stat, i) => <tr key={i}><td data-label="Input">{stat.label}</td><td data-label={sample.game.awayTeam}>{stat.awayValue ?? "—"}</td><td data-label={sample.game.homeTeam}>{stat.homeValue ?? "—"}</td><td data-label="Source">{stat.source}</td></tr>)}</tbody></table></div> : <Empty>No additional native input rows are attached to this selected market. No missing feature is filled with a made-up value.</Empty>}
    </section>
    <section className={styles.card}>
      <h4>Original explanation &amp; risk</h4>
      <p>{m.guidedGuide || m.whyLine || "No explanation was stored."}</p>
      <p>{m.guidedWatchOut || m.riskLine || "No risk note was stored."}</p>
      {m.displayReason ? <p>{m.displayReason}</p> : null}
      <p className={styles.modelScope}>Current captured quote: {american(m.currentPriceAmerican)} · {bookName(m.currentPriceSportsbook)}. {evaluatedBook ? `Original evaluated sportsbook: ${bookName(evaluatedBook)}.` : "A separate evaluated-book identity is not attached to this stored payload; the current book does not replace the evaluated price."}</p>
      {sample.originalRecords ? <details><summary>Original per-market locked records</summary><pre>{JSON.stringify(sample.originalRecords, null, 2)}</pre></details> : null}{provenance ? <details><summary>Stored model provenance</summary><pre>{JSON.stringify(provenance, null, 2)}</pre></details> : null}
      <details><summary>Complete selected-market payload</summary><pre>{JSON.stringify(m, null, 2)}</pre></details>
      <details><summary>Complete stored game &amp; model context</summary><pre>{JSON.stringify(sample.game, null, 2)}</pre></details>
    </section>
  </section>;
}
