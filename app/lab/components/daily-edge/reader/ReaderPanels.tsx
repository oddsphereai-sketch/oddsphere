"use client";

import Image from "next/image";
import { useId, useState, type CSSProperties } from "react";
import type { DailyEdgeGameDto, MarketEdgeDto } from "@/app/lab/lib/labTypes";
import { dailyEdgeExactPriceSelectionLabel, dailyEdgeMarketPredictionProbability, dailyEdgeOutcomeForecastLabel } from "@/app/lab/lib/dailyEdgeOutcomeForecast";
import { canonicalSplitRows, displayedConsensusSection, splitSectionSignal } from "@/app/lab/lib/marketPulsePresentation";
import type { MarketSplitDisplaySection } from "@/lib/types/domain/RecommendationDecision";
import type { MarketKey } from "@/app/dev/experience-preview/readerState";
import { average, finite, landmarks, lineKind, nativeLineLabel, originalEvaluatedBook, pairedObservations, priceMovement, quoteStops, ratio, readerMatchupStats, resolveReviewMarket, REVIEW_SPORTS, SPORT_CONTRACTS, storedHistory, type ReviewDataset, type ReviewSample, type ReviewSport } from "./contracts";
import styles from "./reader.module.css";
import { availableComparisons, hasStatValue, hasReaderStats, matchupDisplayValue, splitPercent, type StatComparison } from "./statPresentation";
import { recentCategoryRows, statCategory } from "./statCategories";
import { cfbMetric, cfbStatsGames } from "./cfbStats";
import { nflPlayerPropsSettlementTeamKey as nflTeamKey } from "@/lib/services/football/nflPlayerPropsSettlementIdentity";
import { categoryProjection } from "./readerProjectionValues";
import ComparisonHistory from "./ComparisonHistory";
import OriginalLockReview from "./OriginalLockReview";
import { outcomeTapes, type OutcomeTape } from "./marketTracking";
export { outcomeTapes } from "./marketTracking";
import { readerSplitColor } from "./readerTeamColors";
import { compareStatValues, statBarPair } from "./statComparison";
import { projectedQuarterbackHistory } from "./projectedQuarterbackHistory";
import { customerStatText } from "./customerStatText";

type ReviewMarketKey = MarketKey | "double_chance";
const getMarket = (sample: ReviewSample, key: ReviewMarketKey) => key === "double_chance" ? sample.game.soccerDoubleChanceMarket! : sample.game.markets[key];
const nativeKey = (key: ReviewMarketKey): MarketKey => key === "double_chance" ? "moneyline" : key;
const marketTitle = (sport: ReviewSport, key: ReviewMarketKey) => key === "double_chance" ? "Double chance" : SPORT_CONTRACTS[sport].markets[key];
const marketKeys: MarketKey[] = ["moneyline", "total", "first_inning"];
const american = (n: number | null | undefined) => finite(n) ? `${n > 0 ? "+" : ""}${n}` : "—";
const numeric = (n: number | null | undefined) => finite(n) ? n.toFixed(1) : "—";
const pct = (n: number | null | undefined) => finite(n) ? `${(n * 100).toFixed(1)}%` : "—";
const bookName = (book: string | null | undefined) => book ? ({ fanduel: "FanDuel", draftkings: "DraftKings", betmgm: "BetMGM", betrivers: "BetRivers" }[book.toLowerCase()] ?? book.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase())) : "Book not recorded";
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
      <div className={styles.body} key={`${sample.id}-${market}-${tab}`}>{tab === "Market" ? <MarketPanel sample={sample} sport={sport} marketKey={market}/> : tab === "Stats" ? <StatsPanel sample={sample} sport={sport} marketKey={market}/> : <ModelPanel sample={sample} sport={sport} marketKey={market} diagnostics/>}</div>
      </section>
      <footer className={styles.sourceFooter}>Captured {timestamp(sample.asOf)} · {sample.game.lockState === "locked" ? "Original stored locked record" : "Historical pregame example"}<details><summary>Source &amp; integrity</summary><p>{sample.sourceKey}</p><p>Stored payload SHA-256: {sample.payloadSha256}</p><p>Source generated {timestamp(sample.sourceGeneratedAt)}. Reader formatting does not change a stored pick, grade, probability, projection or price.</p></details></footer>
    </article></> : <section className={styles.reader}><div className={styles.body}><SectionTitle eyebrow={contract.label} title="No games in this captured board"/><Empty>This offseason capture has no analyzed games. A populated {contract.label} reader still needs a real stored example before it can pass design review.</Empty><h4>The sport-specific design contract</h4><p>{Object.values(contract.markets).join(" · ")}</p><p>{contract.stats}</p><p>{contract.specialist}</p></div></section>}
    {!source.samples.length ? dataset.archiveQuarantine?.filter(row=>row.sport===sport).map(row=><OriginalLockReview key={row.sport} archive={row}/>) : null}
  </div>;
}

export function SelectedRead({ sample, marketKey, onOpenModel }: { sample: ReviewSample; marketKey: ReviewMarketKey; onOpenModel?: () => void }) {
  const m = getMarket(sample, marketKey), projection = categoryProjection(sample, marketKey);
  const selection = dailyEdgeExactPriceSelectionLabel({ market: m, marketKey: nativeKey(marketKey) });
  return <section className={styles.selectedRead}>
    <div className={styles.readSummary}>
      <div className={styles.readHeading}><p className={styles.eyebrow}>Selected read</p><div className={styles.pick}><h2>{selection ?? "No evaluated selection"}</h2><Badge market={m}/></div>{onOpenModel ? <button type="button" className={styles.explanationLink} aria-label="Full explanation in Model" onClick={onOpenModel}><span className={styles.fullExplanation}>Full explanation in Model →</span><span className={styles.shortExplanation}>Why? →</span></button> : null}</div>
      <p className={styles.readReason}>{m.recommendationDecision?.renderedQuickReadCopy || m.recommendationDecision?.quickRead || m.whyLine || m.guidedGuide || m.displayReason || "No explanation stored for this market."}</p>
      <p className={styles.risk}>Watch-out: {m.recommendationDecision?.renderedRiskCopy || m.recommendationDecision?.riskNote || m.riskLine || m.guidedWatchOut || "Risk note not recorded."}</p>
    </div>
    <div className={styles.quote}>
      <div className={styles.categoryProjection}><span>{projection.label}</span><strong>{projection.value}</strong>{projection.label.startsWith("Score-implied")?<small>{projection.note}</small>:null}</div>
      <p className={styles.quoteCaption}>Evaluated price <b>{american(m.gradePriceAmerican ?? m.priceAmerican)}</b> · {pct(m.modelProb)} model</p>
      {finite(m.currentPriceAmerican)?<p className={styles.quoteCaption}>Captured {american(m.currentPriceAmerican)}{m.currentPriceSportsbook?` · ${bookName(m.currentPriceSportsbook)}`:""}</p>:null}
    </div>
  </section>;
}

function OutcomeName({ sample, tape }: { sample: ReviewSample; tape: OutcomeTape }) {
  const g = sample.game;
  if(tape.side.includes("_or_"))return <strong className={styles.outcomeName}>{tape.label}</strong>;
  const side = tape.side === "away" || tape.label.toUpperCase().startsWith(g.awayTeam.toUpperCase()) ? "away" : tape.side === "home" || tape.label.toUpperCase().startsWith(g.homeTeam.toUpperCase()) ? "home" : null;
  return side ? <Identity game={g} side={side} compact/> : <strong className={styles.outcomeName}>{tape.label}</strong>;
}
export function MarketPanel({ sample, sport, marketKey, history,compactUnavailable=false }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey; history?: React.ReactNode;compactUnavailable?:boolean }) {
  const m = getMarket(sample, marketKey), tapes = outcomeTapes(m, sample, marketKey), kind = lineKind(sport, nativeKey(marketKey));
  const selected = tapes.find(t => t.label === m.pick || t.side === "selected") ?? tapes[0];
  const book = selected?.stops.at(-1)?.sportsbook ?? null;
  const lineStops = quoteStops(m.lineTrail?.length ? m.lineTrail : selected?.stops ?? [], book).filter(s => finite(s.line));
  const line = landmarks(lineStops, "line");
  const consensus = displayedConsensusSection(m), sharp = m.sportsbookSplits ?? m.recommendationDecision?.sharpBookSplits ?? null;
  return <div className={styles.marketPanel}>
    <section className={styles.trackingGroup} aria-label="Market pulse">
      <div className={styles.flowHeading}><div><p className={styles.eyebrow}>Market pulse</p><h3>Odds &amp; line movement</h3></div><span>{bookName(book)}</span></div>
      <section className={styles.tracker} aria-label="Odds tracking">
        {tapes.every(tape=>tape.stops.length===0)?<p className={styles.trackingMissing}>{sample.game.lockState==="locked"?"Price history was not retained for this locked game.":"Price history has not been recorded yet."} The evaluated price remains in the selected read above.</p>:tapes.map((tape, i) => {
          const points = landmarks(tape.stops, "american"), movement = priceMovement(tape.stops);
          const direction = movement === "Shorter" ? "shorter" : movement === "Longer" ? "longer" : "neutral";
          const change = movement === "Different quoted lines" ? "Line changed" : movement;
          const labels = [points.first?.source === "provider_opening" ? "Opening" : "First recorded", "Prior price", sample.game.lockState === "locked" ? "At lock / last" : "Latest price"];
          return <div className={styles.quoteRow} key={`${tape.side}-${i}`}>
            <div className={styles.quoteIdentity}><div><OutcomeName sample={sample} tape={tape}/><small>{bookName(points.last?.sportsbook)}</small></div><span className={styles.priceChange} data-movement={direction}>{change}</span></div>
            <div className={styles.quoteSequence} aria-label={`${tape.label} recorded prices`}>
              {[points.first, points.prior, points.last].map((point, index) => <div key={index} className={styles.quotePoint} data-step={index} data-movement={index === 2 ? direction : undefined}>
                <span className={styles.quoteLabel} title={index === 0 && point?.source === "provider_opening" ? "Provider opening" : undefined}>{labels[index]}</span>
                <strong title={point ? `${point.line === null ? "Moneyline" : `Quoted line ${point.line}`} · ${timestamp(point.observedAt)}` : "Not captured"}>{american(point?.american)}</strong>
                {point && kind ? <span className={styles.quotedLine}>Line <b>{signedLine(point.line, kind)}</b></span> : !point ? <span className={styles.quotedLine}>Not recorded</span> : null}
              </div>)}
            </div>
            <div className={styles.quoteTimeline}><span>First <time dateTime={points.first?.observedAt??undefined}>{timestamp(points.first?.observedAt)}</time></span><span>Latest <time dateTime={points.last?.observedAt??undefined}>{timestamp(points.last?.observedAt)}</time></span></div>
          </div>;
        })}
      </section>
      {kind && line.last ? <section className={styles.lineTracker} aria-label={`${kind} line tracking`}>
        <div className={styles.lineHeading}><h4>{kind === "total" ? "Game total" : `${sport === "nhl" ? "Game puck line" : "Game spread"} · ${nativeLineLabel(m, sport, nativeKey(marketKey))}`}</h4><span>{bookName(book)}</span></div>
        <ol className={styles.lineStops}>{[line.first, line.prior, line.last].map((point, index) => <li key={index} data-current={index === 2}>
          <small>{index === 0 ? point?.source === "provider_opening" ? "Opening" : "First recorded" : index === 1 ? "Prior line" : sample.game.lockState === "locked" ? "At lock / last" : "Latest line"}</small>
          <div><i aria-hidden="true"/><strong>{signedLine(point?.line, kind)}</strong>{index !== 2 ? <span aria-hidden="true">→</span> : null}</div>
        </li>)}</ol>
        <p className={styles.lineCaption}>{line.last && line.first ? `${timestamp(line.first.observedAt)} → ${timestamp(line.last.observedAt)}` : "Line history was not recorded. Odds do not substitute for the game line."}</p>
      </section> : null}
      <PriceHistory tapes={tapes} kind={kind}/>
    </section>
    {!compactUnavailable||consensus?.rows.length||sharp?.rows.length?<section className={styles.splitSection} aria-label="Betting splits"><div className={styles.splitHeading}><h3>Betting splits</h3><span>Money and tickets</span></div><div className={styles.splits} style={compactUnavailable&&(!consensus?.rows.length||!sharp?.rows.length)?{gridTemplateColumns:"1fr"}:undefined}>{!compactUnavailable||consensus?.rows.length?<SplitCard title="Public consensus" section={consensus} game={sample.game} sport={sport} marketKey={marketKey}/>:null}{!compactUnavailable||sharp?.rows.length?<SplitCard title="Sharp book splits" section={sharp} game={sample.game} sport={sport} marketKey={marketKey}/>:null}</div></section>:null}
    {m.marketInterpretation?.detail?.length ? <p className={styles.marketNote}>{m.marketInterpretation.detail.join(" ")}</p> : null}
    {history ?? <ComparisonHistory sample={sample} marketKey={marketKey}/>}
  </div>;
}
function PriceHistory({ tapes, kind }: { tapes: OutcomeTape[]; kind: "spread" | "total" | null }) {
  const observations = pairedObservations(tapes, kind);
  if(!observations.length)return null;
  return <details className={styles.history}><summary>Full price history <span>{observations.length} recorded observations</span></summary>{observations.length ? <div className={styles.tableScroll}><table><thead><tr><th>Observed · book</th>{tapes.map((t, i) => <th key={i}>{t.label}</th>)}</tr></thead><tbody>{observations.map(([key, row]) => { return <tr key={key}><td>{timestamp(row.at)}<small>{bookName(row.book)}</small></td>{tapes.map((tape, i) => { const s = row.quotes[i]; return <td key={i}>{american(s?.american)}{s && kind ? <small>at {signedLine(s.line, kind)}</small> : null}</td>; })}</tr>; })}</tbody></table></div> : <Empty>No original observations are attached. This control does not open an empty table.</Empty>}</details>;
}
export function SplitCard({ title, section, game, sport, marketKey }: { title: string; section: MarketSplitDisplaySection | null; game: DailyEdgeGameDto; sport: ReviewSport; marketKey: ReviewMarketKey }) {
  const rows = canonicalSplitRows(section), rawSignal = splitSectionSignal(section);
  const completeMeasure = (key: "moneyPct" | "betsPct") => rows.length > 1 && rows.every(r => finite(r[key])) && Math.abs(rows.reduce((n, r) => n + (r[key] ?? 0), 0) - 100) <= 1;
  const signal = { moneyLeader: completeMeasure("moneyPct") ? rawSignal.moneyLeader : null, ticketLeader: completeMeasure("betsPct") ? rawSignal.ticketLeader : null };
  return <section className={styles.splitCard}><h4>{title}</h4><p className={styles.splitSource}>{section?.label?customerStatText(section.label)||title:"Source not captured"}</p>{rows.length ? ([['moneyPct', 'Money'], ['betsPct', 'Tickets']] as const).map(([key, label]) => { const complete = rows.every(r => finite(r[key])) && Math.abs(rows.reduce((n, r) => n + (r[key] ?? 0), 0) - 100) <= 1; return <div className={styles.splitMeasure} key={key}><span>{label}</span>{complete ? <div className={styles.splitBar} aria-hidden="true">{rows.map((row, i) => <i key={row.side} data-side={i} style={{ width: `${row[key]}%`, backgroundColor: readerSplitColor(game, sport, marketKey, row.side) }}/>)}</div> : <p className={styles.muted}>Incomplete published breakdown</p>}<div className={styles.splitLabels}>{rows.map((row, i) => <span data-side={i} key={row.side}><i className={styles.splitSwatch} aria-hidden="true" style={{ backgroundColor: readerSplitColor(game, sport, marketKey, row.side) }}/>{row.label} <b>{finite(row[key]) ? splitPercent(row[key]) : "not reported"}</b></span>)}</div></div>; }) : <Empty>No splits reported for this market. Missing values are not 50/50.</Empty>}<p className={styles.splitSummary}>{signal.moneyLeader && signal.ticketLeader && signal.moneyLeader === signal.ticketLeader ? `Money and tickets favor ${signal.moneyLeader}` : signal.moneyLeader || signal.ticketLeader ? `Money: ${signal.moneyLeader ?? "no unique leader"} · Tickets: ${signal.ticketLeader ?? "no unique leader"}` : rows.length ? "No unique reported leader" : ""}</p><small>{section?.rows.some(r => r.isStale) ? "Retained / stale · " : ""}{section?.lastUpdated ? timestamp(section.lastUpdated) : "Observation time not attached"}</small></section>;
}

export function StatsPanel({ sample, sport, marketKey, selectedPeriod, onPeriodChange, currentWeather=false }: { currentWeather?:boolean; sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey;selectedPeriod?:5|10|"season";onPeriodChange?:(period:5|10|"season")=>void }) {
  const [localPeriod, setLocalPeriod] = useState<5 | 10 | "season">(5);
  const period=selectedPeriod??localPeriod,setPeriod=onPeriodChange??setLocalPeriod;
  const football = sport === "nfl" && sample.nflContext;
  const category = statCategory(sport, marketKey);
  const hasHistory = !!football || (["away", "home"] as const).some(side => storedHistory(sample, side).length) || !!(sport === "cfb" && sample.cfbContext && cfbStatsGames(sample, sample.cfbContext, "away", 5).length && cfbStatsGames(sample, sample.cfbContext, "home", 5).length);
  if (!hasReaderStats(sample, sport, marketKey)) return null;
  return <><SectionTitle eyebrow={`${marketTitle(sport, marketKey)} · matchup stats`} title={category.title}>{hasHistory ? <div className={styles.segment} aria-label="Stats sample">{([5, 10, ...(football ? ["season"] : [])] as const).map(value => <button type="button" key={value} aria-pressed={period === value} onClick={() => setPeriod(value as typeof period)}>{value === "season" ? "Season" : `Last ${value}`}</button>)}</div> : null}</SectionTitle><p className={styles.statsScope}>{category.detail}</p>{hasHistory||sample.seasonTeamStats||sample.nhlReaderContext?.teamRows.length||readerMatchupStats(sample.game,sport,marketKey).length?<p className={styles.comparisonLegend}><span>✓ Better</span><span>Less favorable</span><span>Context &amp; ties stay neutral</span></p>:null}{sample.historyNotice ? <p className={styles.statsScope}>{customerStatText(sample.historyNotice)}</p> : null}{football ? <NflStats sample={sample} period={period} marketKey={marketKey} currentWeather={currentWeather}/> : <SportStats sample={sample} sport={sport} marketKey={marketKey} count={period === "season" ? 10 : period}/>}<CollegePassingStats sample={sample}/><SeasonStats sample={sample}/><Injuries sample={sample}/></>;
}
function CollegePassingStats({sample}:{sample:ReviewSample}) {
 const context=sample.cfbPassingContext;if(!context)return null;
 const profile=(team:string,passer:typeof context.teams[number]["passers"][number],opponent?:typeof context.teams[number]["passers"][number])=><div className={styles.goalieProfile} key={passer.playerId}><p className={styles.eyebrow}>{team}</p><h4>{passer.name}</h4><dl>{passer.metrics.map(metric=><div key={metric.label}><dt>{metric.label}</dt><dd><ComparisonValue label={metric.label} value={metric.value} opponent={opponent?.metrics.find(other=>other.label===metric.label)?.value}/></dd></div>)}</dl></div>;
 const others=context.teams.flatMap(team=>team.passers.slice(1).map(passer=>({team:team.team,passer})));
 return <section className={styles.card}><SectionTitle title="Season passing leaders" eyebrow="College quarterback performance"/><p className={styles.muted}>{context.season} season · retrieved {timestamp(context.retrievedAt)}. Listed by season passing attempts; upcoming starter status remains separate.</p><div className={styles.availableStatsGrid}>{context.teams.map((team,i)=>profile(team.team,team.passers[0],context.teams.length===2?context.teams[1-i]?.passers[0]:undefined))}</div>{others.length?<details className={styles.moreStats}><summary>Other season passers<span>{others.length} players</span></summary><div className={styles.availableStatsGrid}>{others.map(({team,passer})=>profile(team,passer))}</div></details>:null}</section>;
}

function SeasonStats({sample}:{sample:ReviewSample}) {
 const season=sample.seasonTeamStats;if(!season)return null;
 const groups=season.additionalGroups?.filter(group=>availableComparisons(group.rows).length)??[];
 const sampleRow=sample.game.sport==="cbb"?[...season.rows,...groups.flatMap(group=>group.rows)].find(row=>row.label==="Season games"):undefined;
 const metrics=(rows:StatComparison[])=>sampleRow?rows.filter(row=>row!==sampleRow):rows;
 return <><StatGroup game={sample.game} title="Season team stats" note={`${sample.game.sport==="cbb"?"Full season · all opponents":customerStatText(season.source)} · ${season.seasonLabel??`${season.season}–${String(season.season+1).slice(-2)}`} · retrieved ${timestamp(season.retrievedAt)}`} rows={metrics(season.rows)} sampleRow={sampleRow}/>{groups.length?<details className={styles.moreStats}><summary>More season stats<span>{groups.length} {groups.length===1?"section":"sections"}</span></summary><div className={styles.seasonGroups}>{groups.map(group=><StatGroup key={group.title} game={sample.game} title={group.title} rows={metrics(group.rows)} sampleRow={sampleRow}/>)}</div></details>:null}</>;
}
function RecentCategory({ sample, sport, marketKey, rows }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey; rows: ReturnType<typeof storedHistory>[] }) {
  if (!availableComparisons(recentCategoryRows(sample.game,sport,marketKey,rows)).length) return null;
  return <section className={styles.card} aria-label="Selected category recent context"><h4>{marketTitle(sport, marketKey)} · recent context</h4><ComparisonRows game={sample.game} rows={recentCategoryRows(sample.game, sport, marketKey, rows)}/><p className={styles.muted}>{sample.illustrative?"Illustrative completed-game sample":"Actual completed-game sample"} · {rows[0].length} {sample.game.awayTeam}, {rows[1].length} {sample.game.homeTeam}. Descriptive history does not change the stored forecast or grade.</p></section>;
}
function ComparisonValue({ label, value, opponent }: { label: string; value: string; opponent?: string | null }) {
  const result = compareStatValues(label, value, opponent);
  const explanation = result.status === "better" || result.status === "worse" ? `${value} · ${result.status === "better" ? "Better" : "Less favorable"} on this stat · ${result.direction === "higher" ? "Higher" : "Lower"} is better` : result.status === "equal" ? `${value} · Equal on this stat` : undefined;
  return <span className={styles.comparisonValue} data-stat-comparison={result.status} aria-label={explanation} title={explanation}>{result.status === "better" ? <i aria-hidden="true">✓</i> : null}<span>{value}</span></span>;
}
export function ComparisonRows({ game, rows, sampleRow }: { game: DailyEdgeGameDto; rows: StatComparison[]; sampleRow?:StatComparison }) {
  const present=availableComparisons(rows);
  if (!present.length) return null;
  return <div className={styles.statComparison} role="table" aria-label="Team statistics comparison">
    <div className={styles.statTableHeader} role="row"><span role="columnheader">Metric</span>{(["away","home"] as const).map(side=><span role="columnheader" key={side}><Identity game={game} side={side} compact/>{sampleRow&&hasStatValue(sampleRow[side])?<small className={styles.statSample} data-stat-sample={side}>{sampleRow[side]} {sampleRow[side]==="1"?"game":"games"} · {sampleRow.label==="Season games"?"full season":"recent D1"}</small>:null}</span>)}</div>
    {present.map((row,i)=>{
      if(!hasStatValue(row.away)||!hasStatValue(row.home))return <div className={styles.statSingleRow} role="row" key={i}><span role="rowheader">{row.label}<small>{hasStatValue(row.away)?game.awayTeam:game.homeTeam}{row.note?` · ${row.note}`:""}</small></span><strong role="cell" aria-colspan={2}>{hasStatValue(row.away)?row.away:row.home}</strong></div>;
      const bars=game.sport==="cbb"&&/^(?:Recent Division I sample|Season games|Provider stat sample)$/.test(row.label)?null:statBarPair(row.away,row.home);
      return <div className={styles.visualStatRow} role="row" key={i} data-stat-bars={bars?true:undefined}>
        <span className={styles.visualStatLabel} role="rowheader">{row.label}{row.note?<small>{customerStatText(row.note)}</small>:null}</span>
        {(["away","home"] as const).map(side=><div role="cell" className={styles.visualStatCell} key={side}><strong><ComparisonValue label={row.label} value={row[side]} opponent={row[side==="away"?"home":"away"]}/></strong>{bars?<span className={styles.statBarTrack} aria-hidden="true" title="Both teams use the same scale, including zero"><i style={{left:`${bars[side].left}%`,width:`${bars[side].width}%`,backgroundColor:readerSplitColor(game,game.sport,"moneyline",side)}}/><b style={{left:`${bars.zero}%`}}/></span>:null}</div>)}
      </div>;
    })}
  </div>;
}
function StatGroup({game,title,rows,note,sampleRow}:{game:DailyEdgeGameDto;title:string;rows:StatComparison[];note?:string;sampleRow?:StatComparison}) {
  if(!availableComparisons(rows).length&&!sampleRow)return null;
  return <section className={styles.card}><h4>{title}</h4>{note?<p className={styles.muted}>{customerStatText(note)}</p>:null}{availableComparisons(rows).length?<ComparisonRows game={game} rows={rows} sampleRow={sampleRow}/>:sampleRow?<ComparisonRows game={game} rows={[sampleRow]}/>:null}{sampleRow?.label==="Recent Division I sample"?<details className={styles.sampleExplanation}><summary>About this sample</summary><p>Each team’s count is shown above. These stored stats cover its most recent eligible Division I games; scoring values are per-game averages, not a combined total. Last 5 / Last 10 changes recent form above, not this stored sample. Full-season stats are labeled separately.</p></details>:null}</section>;
}
function RecentCards({ sample, rows }: { sample: ReviewSample; rows: ReturnType<typeof storedHistory>[] }) {
  return <div className={styles.availableStatsGrid}>{(["away", "home"] as const).map((side, i) => { if(!rows[i].length)return null; const games = rows[i], wins = games.filter(g => g.won).length, draws = games.filter(g => g.runsFor === g.runsAgainst).length, soccer = sample.game.sport === "soccer" || sample.game.sport === "ucl"; return <section className={styles.formCard} key={side}><Identity game={sample.game} side={side}/><div className={styles.formNumbers}><div><strong>{games.length ? soccer ? `${wins}–${draws}–${games.length - wins - draws}` : `${wins}–${games.length - wins - draws}` : "—"}</strong><small>Record{soccer ? " · W–D–L" : ""} · {games.length} games</small></div><div><strong><ComparisonValue label="Scored / game" value={numeric(average(games, r => r.runsFor))} opponent={numeric(average(rows[1-i], r => r.runsFor))}/></strong><small>Scored / game</small></div><div><strong><ComparisonValue label="Allowed / game" value={numeric(average(games, r => r.runsAgainst))} opponent={numeric(average(rows[1-i], r => r.runsAgainst))}/></strong><small>Allowed / game</small></div></div><div className={styles.results}>{games.slice().reverse().map((g, index) => <span key={index} data-result={g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"} title={`${shortDate(g.date!)} · ${g.opponent} ${g.runsFor}–${g.runsAgainst}`}>{g.won ? "W" : g.runsFor === g.runsAgainst ? "D" : "L"}</span>)}</div></section>; })}</div>;
}
function GameLogs({sample,rows}:{sample:ReviewSample;rows:ReturnType<typeof storedHistory>[]}) {
 if(!rows.some(games=>games.length))return null;
 return <div className={styles.availableStatsGrid}>{rows.map((games,side)=>games.length?<section className={styles.logs} key={side}><h4>{side===0?sample.game.awayTeam:sample.game.homeTeam} recent games</h4>{games.map((g,i)=><div key={i}><span>{g.opponent}<small>{shortDate(g.date!)}</small></span><b data-result={g.won?"W":g.runsFor===g.runsAgainst?"D":"L"}>{g.won?"W":g.runsFor===g.runsAgainst?"D":"L"}</b><strong>{g.runsFor}–{g.runsAgainst}</strong></div>)}</section>:null)}</div>;
}
function MlbOpeningHistory({sample,rows,count}:{sample:ReviewSample;rows:ReturnType<typeof storedHistory>[];count:number}){
 const known=rows.map(games=>games.filter(game=>finite(game.firstInningRuns)));
 const profiles=sample.archivePitchers?.map(profile=>({...profile,games:profile.games.slice(0,count).filter(game=>finite(game.runsAllowed))})).filter(profile=>profile.games.length)??[];
 return <><StatGroup game={sample.game} title="Team first-inning history" rows={recentCategoryRows(sample.game,"mlb","first_inning",rows)} note="Whole first inning, both teams combined. Missing opening scores are excluded from the sample."/><div className={styles.availableStatsGrid}>{known.map((games,side)=>games.length?<section className={styles.logs} key={side}><h4>{side===0?sample.game.awayTeam:sample.game.homeTeam} · first innings</h4>{games.map((game,i)=><div key={i}><span>{game.opponent}<small>{shortDate(game.date!)}</small></span><b>{game.firstInningRuns===0?"0 runs":"Runs"}</b><strong>{game.firstInningRuns} combined</strong></div>)}</section>:null)}</div>{profiles.length?<section className={styles.card}><SectionTitle title="Starting-pitcher opening frames" eyebrow="Historical game-log lookup"/><p className={styles.muted}>Actual starters joined from the completed game&apos;s record. These names were retrieved after the game; they do not replace starter information stored at lock. Previous starts for the same team only.</p><div className={styles.availableStatsGrid}>{profiles.map(profile=><div className={styles.goalieProfile} key={profile.playerId}><p className={styles.eyebrow}>{profile.team}</p><h4>{profile.name}</h4><dl><div><dt>Verified prior starts</dt><dd>{profile.games.length}</dd></div><div><dt>Scoreless team firsts</dt><dd>{profile.games.filter(game=>game.runsAllowed===0).length}/{profile.games.length}</dd></div></dl><p className={styles.muted}>Runs allowed by this pitcher&apos;s team in the opponent&apos;s first half-inning; separate from whole-game NRFI.</p></div>)}</div></section>:null}</>;
}
function SportStats({sample,sport,marketKey,count}:{sample:ReviewSample;sport:ReviewSport;marketKey:ReviewMarketKey;count:number}) {
 if(sport==="cfb"&&sample.cfbContext&&cfbStatsGames(sample,sample.cfbContext,"away",count).length&&cfbStatsGames(sample,sample.cfbContext,"home",count).length)return <CfbStats sample={sample} marketKey={marketKey} count={count}/>;
 const rows=(["away","home"] as const).map(side=>storedHistory(sample,side).slice(0,count)),hasHistory=rows.some(side=>side.length);
 const stats=readerMatchupStats(sample.game,sport,marketKey).filter(({stat})=>!(sample.nhlReaderContext?.goalies.length&&/^Goalie xGSAA/i.test(stat.label)));
 const d1Sample=sport==="cbb"?stats.find(({stat})=>stat.label==="Recent Division I sample")?.stat:undefined;
 const qb=sport==="cfb"?getMarket(sample,marketKey).keyStats.find(stat=>/Expected quarterback/i.test(stat.label)):null;
 if(sport==="mlb"&&marketKey==="first_inning"){
 const factors=sample.archiveMlbRecords?.first_inning.snapshot_json.auto_factors as Record<string,unknown>|undefined;
 const observed=stats.filter(({stat})=>!(factors?.nrfi_used_fallback_era===true&&/Starter 1st-inning (ERA|WHIP)/.test(stat.label))&&!(factors?.nrfi_used_top_of_order_data===false&&/Top-of-order OPS/.test(stat.label)));
 return <><MlbOpeningHistory sample={sample} rows={rows} count={count}/><StatGroup game={sample.game} title={sample.game.lockState==="locked"?"Locked first-inning pitching & lineup context":"First-inning pitching & lineup context"} note={sample.illustrative?"Illustrative opening-frame context.":sample.game.lockState==="locked"?"Exact inputs captured with the selected first-inning record; historical game-log lookups above remain separate.":"Published opening-frame context; completed-game history above is separate."} rows={observed.map(({stat})=>({label:stat.label,away:/^no FI sample$/i.test(stat.awayValue??"")?"":stat.awayValue??"",home:/^no FI sample$/i.test(stat.homeValue??"")?"":stat.homeValue??""}))}/></>;
 }
 return <>{hasHistory?<><RecentCards sample={sample} rows={rows}/><RecentCategory sample={sample} sport={sport} marketKey={marketKey} rows={rows}/><p className={styles.muted}>{sample.illustrative?"Fictional completed-game examples":"Completed games before this matchup"} · {rows[0].length} {sample.game.awayTeam}, {rows[1].length} {sample.game.homeTeam}. Team metrics keep their original sample windows.</p></>:null}{sport==="nhl"?<GoalieContext sample={sample}/>:null}{qb?<StatGroup game={sample.game} title="Upcoming quarterback context" rows={[{label:qb.label,away:qb.awayValue??"",home:qb.homeValue??""}]}/>:null}
 {sport==="mlb"?<div className={styles.availableStatsGrid}>{(["away","home"] as const).map(side=>{const starter=side==="away"?sample.game.awayStarter:sample.game.homeStarter;return starter?.name&&hasStatValue(starter.name)?<section className={styles.card} key={side}><h4>{sample.game[`${side}Team`]} starter</h4><strong>{starter.name}</strong></section>:null})}</div>:null}
 <StatGroup game={sample.game} title={sport==="nba"?"Team efficiency":sport==="cbb"?d1Sample?"Scoring & possession · recent D1":"Scoring & possession":sport==="nhl"?"Team & special teams":sport==="soccer"||sport==="ucl"?"Attack & defense":"Matchup context"} note={d1Sample?`Most recent completed Division I games${[d1Sample.awayValue,d1Sample.homeValue].every(value=>value!=null&&/^\d+$/.test(value)&&Number(value)<=10)?" · up to 10 per team":""}. Scoring averages are per game.`:"Stored team metrics · original sample windows."} sampleRow={d1Sample?{label:d1Sample.label,away:d1Sample.awayValue??"",home:d1Sample.homeValue??""}:undefined} rows={stats.filter(({stat})=>stat!==d1Sample).map(({stat,fromMarket})=>({label:sport==="cbb"?stat.label.replace(/ · recent D1$/,""):stat.label,away:matchupDisplayValue(stat.label,stat.awayValue),home:matchupDisplayValue(stat.label,stat.homeValue),note:[/rating|efficiency/i.test(stat.label)&&/\/ 100/.test(`${stat.awayValue} ${stat.homeValue}`)?"Per 100 possessions":null,fromMarket!==marketKey?`${marketTitle(sport,fromMarket)} · shared team context`:null].filter(Boolean).join(" · ")||undefined}))}/>
 {sample.nhlReaderContext?.teamRows.length ? <StatGroup game={sample.game} title="Season scoring & special teams" note={`${sample.nhlReaderContext.season}–${String(sample.nhlReaderContext.season+1).slice(-2)} regular season · retrieved ${timestamp(sample.nhlReaderContext.retrievedAt)}`} rows={sample.nhlReaderContext.teamRows}/> : null}
 <GameLogs sample={sample} rows={rows}/></>;
}
function GoalieContext({sample}:{sample:ReviewSample}) {
 if(sample.nhlReaderContext?.goalies.length)return <section className={styles.card}><SectionTitle title="Goalie matchup" eyebrow="Published starter status · season performance"/><div className={styles.availableStatsGrid}>{sample.nhlReaderContext.goalies.map(goalie=><div className={styles.goalieProfile} key={goalie.playerId}><p className={styles.eyebrow}>{goalie.team}</p><h4>{goalie.name}</h4><span className={styles.goalieStatus}>{goalie.status==='confirmed'?'Confirmed starter':'Expected starter'}</span>{goalie.injuryStatus?<p className={styles.muted}>Injury report: {goalie.injuryStatus}</p>:null}<dl>{goalie.metrics.map(metric=><div key={metric.label}><dt>{metric.label}</dt><dd><ComparisonValue label={metric.label} value={metric.value} opponent={sample.nhlReaderContext!.goalies.length===2?sample.nhlReaderContext!.goalies.find(other=>other.team!==goalie.team)?.metrics.find(other=>other.label===metric.label)?.value:undefined}/></dd>{metric.note?<small>{customerStatText(metric.note)}</small>:null}</div>)}</dl></div>)}</div><p className={styles.muted}>{sample.nhlReaderContext.season}–{String(sample.nhlReaderContext.season+1).slice(-2)} regular season · retrieved {timestamp(sample.nhlReaderContext.retrievedAt)}. Starter status from the published matchup report.</p></section>;
 const goalies=sample.availability?.publishedGoalies?.filter(g=>hasStatValue(g.name))??[];
 if(!goalies.length)return null;
 return <section className={styles.card}><h4>Starting goalies</h4><div className={styles.availableStatsGrid}>{goalies.map(goalie=><div key={goalie.team}><p className={styles.eyebrow}>{goalie.team}</p><strong>{goalie.name}</strong><p className={styles.muted}>{goalie.status}</p></div>)}</div></section>;
}
export function CfbStats({ sample, marketKey, count }: { sample: ReviewSample; marketKey: ReviewMarketKey; count: number }) {
  const state = sample.cfbContext!;
  const samples = (["away", "home"] as const).map(side => cfbStatsGames(sample, state, side, count));
  if (!samples[0].length || !samples[1].length) return null;
  const histories = samples.map(rows => rows.map(({game:g,home}) => ({ date:g.scheduledStart, opponent:home?g.awayTeam:g.homeTeam, runsFor:home?g.homeScore:g.awayScore, runsAgainst:home?g.awayScore:g.homeScore, totalRuns:g.awayScore+g.homeScore, firstInningRuns:null, won:home?g.homeScore>g.awayScore:g.awayScore>g.homeScore })));
  const metric = (label:string,key:string,defense=false,percent=false) => {
    const values=samples.map(rows=>cfbMetric(rows,key,defense));
    const display=(value:number|null)=>percent?pct(value):value!==null&&/epa/.test(key)?value.toFixed(2):numeric(value);
    return {label,away:display(values[0].value),home:display(values[1].value),note:`Mean of captured game metrics · ${values[0].count}/${samples[0].length} ${sample.game.awayTeam}, ${values[1].count}/${samples[1].length} ${sample.game.homeTeam}`};
  };
  const inputs=getMarket(sample,marketKey).keyStats;
  const starter=inputs.find(s=>/Expected quarterback/i.test(s.label));
  const pace=metric("Scrimmage plays / game","pace");
  const extraGroups=[
    {title:"Passing & rushing",rows:[metric("Passing EPA / play","pass_epa"),metric("Rushing EPA / play","rush_epa"),metric("Line yards / carry","line_yards"),metric("Rushing stuff rate","stuff_rate",false,true),metric("Rushing opportunity rate","opportunity_rate",false,true)]},
    {title:"Situational efficiency",rows:[metric("Early-down EPA / play","early_epa"),metric("Early-down EPA success rate","early_success",false,true),metric("Third-down EPA success rate","third_success",false,true),metric("Red-zone EPA success rate","red_zone_success",false,true)]},
    {title:"Drives, discipline & special teams",rows:[metric("Drives / game","drives"),metric("Penalty yards / scrimmage play","penalty_yards"),metric("Special-teams EPA / play","special_teams_epa")]},
    {title:"Defensive detail",rows:[metric("Opponent passing EPA / play","pass_epa",true),metric("Opponent rushing EPA / play","rush_epa",true),metric("Opponent third-down EPA success rate","third_success",true,true),metric("Opponent red-zone EPA success rate","red_zone_success",true,true)]},
  ].filter(group=>availableComparisons(group.rows).length);
  return <><RecentCards sample={sample} rows={histories}/><RecentCategory sample={sample} sport="cfb" marketKey={marketKey} rows={histories}/><p className={styles.statsScope}>Current-season completed games · updated {timestamp(state.updatedAt)}. Exact full-team identity; selected game and post-cutoff games excluded. Display context only; frozen model priors remain in Model.</p>
    <div className={styles.availableStatsGrid}><StatGroup game={sample.game} title="Offensive matchup" rows={[metric("EPA / play","epa_play"),metric("First downs created / play","success",false,true),pace,metric("Yards / drive","yards_drive")]}/><StatGroup game={sample.game} title="Defensive matchup" rows={[metric("Opponent EPA / play","epa_play",true),metric("Opponent first downs created / play","success",true,true),metric("Opponent EPA explosive-play rate","explosive",true,true)]}/></div>
    <StatGroup game={sample.game} title="Quarterback context" rows={[...(starter?[{label:starter.label,away:starter.awayValue??"",home:starter.homeValue??""}]:[]),metric("Primary-passer success rate","qb_success",false,true),metric("Primary-passer EPA / attempt","qb_epa")]} note="Per-game primary passer sample; upcoming starters are listed separately."/>{extraGroups.length?<details className={styles.moreStats}><summary>More football stats<span>{extraGroups.length} sections · same recent sample</span></summary><div className={styles.availableStatsGrid}>{extraGroups.map(group=><StatGroup key={group.title} game={sample.game} title={group.title} rows={group.rows}/>)}</div></details>:null}<GameLogs sample={sample} rows={histories}/></>;
}
export function NflStats({ sample, period, marketKey = "moneyline", currentWeather=false }: { currentWeather?:boolean; sample: ReviewSample; period: 5 | 10 | "season"; marketKey?: ReviewMarketKey }) {
  const context = sample.nflContext!, g = sample.game, teams = [g.awayTeam, g.homeTeam];
  const cutoff = Math.min(Date.parse(sample.asOf), Date.parse(g.gameStartAt ?? sample.asOf), Date.parse(g.lockedAt ?? sample.asOf));
  const games = teams.map(team => context.games.filter(row => (nflTeamKey(row.awayTeam) === nflTeamKey(team) || nflTeamKey(row.homeTeam) === nflTeamKey(team)) && row.gameId !== String(g.external_id) && Date.parse(row.scheduledStart) < cutoff).slice().sort((a, b) => Date.parse(b.scheduledStart) - Date.parse(a.scheduledStart)).slice(0, period === "season" ? undefined : period));
  const own = games.map((list, i) => context.teamStats.filter(row => nflTeamKey(row.team) === nflTeamKey(teams[i]) && list.some(game => game.gameId === row.gameId)));
  const opponents = games.map((list, i) => context.teamStats.filter(row => nflTeamKey(row.team) !== nflTeamKey(teams[i]) && list.some(game => game.gameId === row.gameId)));
  const history = games.map((list, i) => list.map(game => { const home = nflTeamKey(game.homeTeam) === nflTeamKey(teams[i]), pf = home ? game.homeScore : game.awayScore, pa = home ? game.awayScore : game.homeScore; return { date: game.scheduledStart, opponent: home ? game.awayTeam : game.homeTeam, runsFor: pf, runsAgainst: pa, totalRuns: pf + pa, firstInningRuns: null, won: pf > pa }; }));
  const compare = (label: string, read: (rows: typeof own[number]) => number | null, source = own, percent = false) => ({ label, away: percent ? pct(read(source[0])) : numeric(read(source[0])), home: percent ? pct(read(source[1])) : numeric(read(source[1])) });
  const contextRows=getMarket(sample,marketKey).keyStats.filter(stat=>/^Current context · (Expected quarterback|Venue and weather)$/.test(stat.label)&&(!currentWeather||g.lockState==="locked"||stat.label!=="Current context · Venue and weather")).map(stat=>({label:stat.label.replace("Current context · ",""),away:stat.awayValue??"",home:stat.homeValue??""}));
  const leadPassers = teams.map((team,i)=>{ const all = context.quarterbacks.filter(row => nflTeamKey(row.team) === nflTeamKey(team) && row.passing_attempts > 0 && games[i].some(game => game.gameId === row.gameId)); const attempts = new Map<string, number>(); all.forEach(row => attempts.set(row.playerName, (attempts.get(row.playerName) ?? 0) + row.passing_attempts)); const name = [...attempts].sort((a, b) => b[1] - a[1])[0]?.[0]; const rows = all.filter(r => r.playerName === name); return {name,rows}; });
  const passingProfiles=g.lockState==="locked"?leadPassers:projectedQuarterbackHistory(sample,marketKey,period);
  const extraGroups=[
    {title:"Offensive detail",rows:[compare("First downs / game",r=>average(r,x=>x.firstDowns)),compare("Offensive plays / game",r=>average(r,x=>x.totalOffensivePlays)),compare("Red-zone scoring rate",r=>ratio(r,x=>x.redZoneScores,x=>x.redZoneAttempts),own,true),compare("Fourth-down conversion rate",r=>ratio(r,x=>x.fourthDownConversions,x=>x.fourthDownAttempts),own,true),compare("Sacks allowed / game",r=>average(r,x=>x.sacksAllowed)),compare("Possession · minutes / game",r=>{const seconds=average(r,x=>x.possessionTimeSeconds);return seconds===null?null:seconds/60})]},
    {title:"Defensive detail",rows:[compare("First downs allowed / game",r=>average(r,x=>x.firstDowns),opponents),compare("Red-zone scoring rate allowed",r=>ratio(r,x=>x.redZoneScores,x=>x.redZoneAttempts),opponents,true),compare("Fourth-down conversion rate allowed",r=>ratio(r,x=>x.fourthDownConversions,x=>x.fourthDownAttempts),opponents,true),compare("Sacks / game",r=>average(r,x=>x.sacksAllowed),opponents)]},
  ].filter(group=>availableComparisons(group.rows).length);
  return <><RecentCards sample={sample} rows={history}/><RecentCategory sample={sample} sport="nfl" marketKey={marketKey} rows={history}/><p className={styles.muted}>Recent box scores · complete through Week {context.completeThroughWeek}{context.partialWeek ? ` · Week ${context.partialWeek.week}: ${context.partialWeek.completedGames}/${context.partialWeek.scheduledGames} games final` : ""} · updated {timestamp(context.updatedAt)}. Box-score coverage {own[0].length}/{games[0].length} {teams[0]}, {own[1].length}/{games[1].length} {teams[1]}.</p><StatGroup game={g} title={g.lockState==="locked"?"Quarterback & venue at lock":currentWeather?"Projected quarterbacks":"Projected quarterbacks & venue"} rows={contextRows} note={g.lockState==="locked"?"Original matchup context stored with this locked forecast. Past-game passing stats below are a separate sample.":"Projected for this matchup, from the published forecast. Past-game passing stats below are a separate sample."}/>{passingProfiles.some(profile=>profile.name)?<section className={styles.card}><SectionTitle eyebrow={g.lockState==="locked"?"Recent completed games":"Projected quarterback matchup"} title={g.lockState==="locked"?"Historical passing performance":"Quarterback passing performance"}/><p className={styles.muted}>{g.lockState==="locked"?"Actual past-game passing stats. Projected quarterbacks are shown in the matchup context above.":`Each projected quarterback’s own ${period==="season"?"available passing appearances this season":`last ${period} passing appearances this season`}. Counts may differ by player.`}</p><div className={styles.twoColumns}>{teams.map((team, i) => { const {name,rows}=passingProfiles[i]; const outcomes = rows.filter(r => finite(r.passing_tds) && finite(r.passing_interceptions)); if(g.lockState==="locked"&&(!name||!rows.length))return null; if(!rows.length)return <div className={styles.qb} key={team}><Identity game={g} side={i===0?"away":"home"} compact/><h4>{name??"Projected QB not supplied"}</h4><p className={styles.muted}>{name?"No completed-game passing appearances are available for this projected quarterback in the current season sample.":"A projected quarterback has not been supplied for this matchup."}</p></div>; return <div className={styles.qb} key={team}><Identity game={g} side={i === 0 ? "away" : "home"} compact/><h4>{name ?? "No passing sample attached"}</h4><p>{g.lockState==="locked"?`${rows.length} QB appearances / ${games[i].length} team games`:`${rows.length} ${rows.length===1?"game":"games"} with passing attempts · ${period==="season"?"season to date":`last ${period} appearances`}`}</p><dl>{g.lockState!=="locked"?<div><dt>Pass attempts</dt><dd>{rows.reduce((n,r)=>n+r.passing_attempts,0).toLocaleString("en-US")}</dd></div>:null}<div><dt>Pass yards / game</dt><dd><ComparisonValue label="Pass yards / game" value={numeric(average(rows, r => r.passing_yards))} opponent={numeric(average(passingProfiles[1-i].rows, r => r.passing_yards))}/></dd></div><div><dt>Completion</dt><dd><ComparisonValue label="Completion" value={pct(ratio(rows, r => r.passing_completions, r => r.passing_attempts))} opponent={pct(ratio(passingProfiles[1-i].rows, r => r.passing_completions, r => r.passing_attempts))}/></dd></div><div><dt>Yards / attempt</dt><dd><ComparisonValue label="Yards / attempt" value={numeric(ratio(rows, r => r.passing_yards, r => r.passing_attempts))} opponent={numeric(ratio(passingProfiles[1-i].rows, r => r.passing_yards, r => r.passing_attempts))}/></dd></div>{(g.lockState==="locked"||rows.every(r=>finite(r.rushing_yards)))?<div><dt>Rush yards / game</dt><dd><ComparisonValue label="Rush yards / game" value={numeric(average(rows, r => r.rushing_yards))} opponent={numeric(average(passingProfiles[1-i].rows, r => r.rushing_yards))}/></dd></div>:null}{(g.lockState==="locked"?outcomes.length>0:outcomes.length===rows.length) ? <div><dt>TD / INT</dt><dd>{`${outcomes.reduce((n,r)=>n+r.passing_tds!,0)} / ${outcomes.reduce((n,r)=>n+r.passing_interceptions!,0)}`}</dd></div> : null}</dl><small>{g.lockState==="locked"?(outcomes.length?`TD/INT sample: ${outcomes.length}/${rows.length} appearances. `:""):outcomes.length<rows.length?"Complete TD/INT totals are not available for this sample. ":"TD/INT totals cover the same passing games. "}{g.lockState==="locked"?"Past-game performance; not a projected-starter designation.":"Actual completed-game performance for the projected quarterback above."}</small></div>; })}</div></section>:null}<div className={styles.availableStatsGrid}><StatGroup title="Offensive matchup" game={g} rows={[compare("Yards / play", r => ratio(r, x => x.totalYards, x => x.totalOffensivePlays)), compare("Rush yards / game", r => average(r, x => x.rushingYards)), compare("Net pass yards / game", r => average(r, x => x.netPassingYards)), compare("Third-down rate", r => ratio(r, x => x.thirdDownConversions, x => x.thirdDownAttempts), own, true), compare("Turnovers / game", r => average(r, x => x.turnovers))]}/><StatGroup title="Defensive matchup" game={g} rows={[compare("Yards / play allowed", r => ratio(r, x => x.totalYards, x => x.totalOffensivePlays), opponents), compare("Rush yards allowed / game", r => average(r, x => x.rushingYards), opponents), compare("Net pass yards allowed / game", r => average(r, x => x.netPassingYards), opponents), compare("Third-down rate allowed", r => ratio(r, x => x.thirdDownConversions, x => x.thirdDownAttempts), opponents, true), compare("Takeaways / game", r => average(r, x => x.turnovers), opponents)]} note="Opponent box scores from the same games · rates use summed attempts."/></div>{extraGroups.length?<details className={styles.moreStats}><summary>More football stats<span>{extraGroups.length} sections · same sample</span></summary><div className={styles.availableStatsGrid}>{extraGroups.map(group=><StatGroup key={group.title} game={g} title={group.title} rows={group.rows}/>)}</div></details>:null}<GameLogs sample={sample} rows={history}/></>;
}
function Injuries({sample}:{sample:ReviewSample}) {
 const [expanded,setExpanded]=useState(false),report=sample.nhlReaderContext?.availability??sample.availability;
 if(!report)return null;
 const teams=report.teams.filter(team=>team.players.length||report.verifiedClear);
 if(!teams.length)return null;
 const total=teams.reduce((n,t)=>n+t.players.length,0);
 return <section className={styles.injuries}><SectionTitle eyebrow="Injuries & availability" title="Reported player status"><span className={styles.muted}>{sample.illustrative?"Illustrative availability":"Matchup availability"}</span></SectionTitle>{sample.nhlReaderContext||sample.availabilityRetrievedAt?<p className={styles.muted}>Retrieved {timestamp(sample.nhlReaderContext?.retrievedAt??sample.availabilityRetrievedAt!)}</p>:null}{report.reportUpdatedAt?<p className={styles.muted}>{timestamp(report.reportUpdatedAt)}{report.freshnessStatus==="previous_day"?" · Previous-day report":""}</p>:null}<div className={styles.availableStatsGrid}>{teams.map(team=><section className={styles.injuryTeam} key={team.abbreviation}><h4>{team.teamName||team.abbreviation}<small>{team.players.length} listed</small></h4>{(expanded?team.players:team.players.slice(0,3)).map((player,i)=><div className={styles.injuryPlayer} key={i}><div><strong>{player.name}</strong>{player.position?<span>{player.position}</span>:null}{player.detail||player.reportedAt?<p>{[player.detail,player.reportedAt?timestamp(player.reportedAt):null].filter(Boolean).join(" · ")}</p>:null}</div>{hasStatValue(player.status)?<b aria-label={player.status} title={player.status}>{/^questionable$/i.test(player.status)?"Q":/^doubtful$/i.test(player.status)?"D":player.status}</b>:null}</div>)}{!team.players.length&&report.verifiedClear?<p>No reportable injuries in this verified report.</p>:null}</section>)}</div>{teams.some(t=>t.players.length>3)?<button type="button" className={styles.textButton} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?"Show fewer players":`View all ${total} reported players`}</button>:null}</section>;
}
export function ModelPanel({ sample, sport, marketKey, diagnostics=false }: { sample: ReviewSample; sport: ReviewSport; marketKey: ReviewMarketKey; diagnostics?:boolean }) {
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
    {m.keyStats.length ? <section className={styles.card}>
      <h4>Stored model inputs · {m.keyStats.length} rows</h4>
      <p className={styles.modelScope}>Original model features retain their native labels and sample windows. Historical baselines are separate from recent-game stats.</p>
      {m.keyStats.length ? <div className={styles.tableScroll}><table><thead><tr><th>Input</th><th>{sample.game.awayTeam}</th><th>{sample.game.homeTeam}</th>{diagnostics?<th>Source</th>:null}</tr></thead><tbody>{m.keyStats.map((stat, i) => <tr key={i}><td data-label="Input">{stat.label}</td><td data-label={sample.game.awayTeam}>{stat.awayValue ?? "—"}</td><td data-label={sample.game.homeTeam}>{stat.homeValue ?? "—"}</td>{diagnostics?<td data-label="Source">{stat.source}</td>:null}</tr>)}</tbody></table></div> : <Empty>No additional native input rows are attached to this selected market. No missing feature is filled with a made-up value.</Empty>}
    </section> : null}
    <section className={styles.card}>
      <h4>Original explanation &amp; risk</h4>
      {m.guidedGuide||m.whyLine?<p>{customerStatText(m.guidedGuide||m.whyLine!)}</p>:null}
      {m.guidedWatchOut||m.riskLine?<p>{customerStatText(m.guidedWatchOut||m.riskLine!)}</p>:null}
      {m.displayReason ? <p>{customerStatText(m.displayReason)}</p> : null}
      <p className={styles.modelScope}>Current captured quote: {american(m.currentPriceAmerican)} · {bookName(m.currentPriceSportsbook)}. {evaluatedBook ? `Original evaluated sportsbook: ${bookName(evaluatedBook)}.` : "A separate evaluated-book identity is not attached to this stored payload; the current book does not replace the evaluated price."}</p>
      {diagnostics?<>{sample.originalRecords ? <details><summary>Original per-market locked records</summary><pre>{JSON.stringify(sample.originalRecords, null, 2)}</pre></details> : null}{provenance ? <details><summary>Stored model provenance</summary><pre>{JSON.stringify(provenance, null, 2)}</pre></details> : null}
      <details><summary>Complete selected-market payload</summary><pre>{JSON.stringify(m, null, 2)}</pre></details>
      <details><summary>Complete stored game &amp; model context</summary><pre>{JSON.stringify(sample.game, null, 2)}</pre></details></>:null}
    </section>
  </section>;
}
