"use client";

import { useCallback, useId, useState } from "react";
import ActualDailyEdgePreview, { type DevelopmentReaderBody,type DevelopmentCardBody } from "../../experience-preview/ActualDailyEdgePreview";
import { MarketPanel, ModelPanel, SelectedRead, StatsPanel } from "../ReaderDesignReview";
import type { ReviewSample, ReviewSport, ReviewMarketKey } from "../contracts";
import type { SiteReaderData } from "./siteData";
import PredictionMarketPanel from "@/app/lab/components/daily-edge/PredictionMarketPanel";
import CompactCardBody from "./CompactCardBody";
import { hasReaderStats } from "../statPresentation";
import { siteReviewSample } from "./siteSample";
import styles from "../review.module.css";
import {ReaderScoreline} from "../readerProjection";
import {OriginalMlbRead,OriginalMlbModel,OriginalFiQuotes} from "./OriginalMlbPanels";

export function ReaderBody({ sample, sport, marketKey, variant,archive=false,live=false,illustrative=false,statsLoading=false,statsError,onRetryStats }: {statsLoading?:boolean;statsError?:string;onRetryStats?:()=>void;illustrative?:boolean;archive?:boolean;live?:boolean;variant:"desktop"|"mobile";sample:ReviewSample;sport:ReviewSport;marketKey:ReviewMarketKey}) {
  const [tab,setTab]=useState<"Market"|"Stats"|"Model">("Market");
  const id=useId();
  const [statsPeriod,setStatsPeriod]=useState<5|10|"season">(5);
  const tabs:Array<"Market"|"Stats"|"Model">=["Market",...(statsLoading||statsError||hasReaderStats(sample,sport,marketKey)?["Stats" as const]:[]),"Model"];
  const activeTab=tabs.includes(tab)?tab:"Market";
  const originalKey=marketKey==="double_chance"?"moneyline":marketKey;
  const chart=marketKey==="double_chance"?<p className={styles.muted}>Double Chance outcomes overlap. The recorded sportsbook prices are shown above; no Kalshi comparison is substituted from Match Result.</p>:illustrative?<p className={styles.muted}>Illustrative demo: inspect the sample sportsbook observations in Full price history. Live Kalshi history appears in the member reader when available.</p>:archive?<p className={styles.muted}>Pre-lock Kalshi and sportsbook comparison curves were not retained for this stored game. Original recorded book quotes are shown above.</p>:<section className={styles.nativeChart} data-native-chart aria-label="Prediction market and sportsbook"><PredictionMarketPanel game={sample.game} marketKey={marketKey} variant={variant} developmentEndpoint={live?"/dev/reader-design-review/live/chart":"/dev/reader-design-review/chart"} developmentLayout="reader"/></section>;
  return <div className={`${styles.review} ${styles.siteReaderBody}`} data-private-reader-body>
    {sample.archiveMlbRecords?<OriginalMlbRead sample={sample} marketKey={originalKey} onOpenModel={()=>setTab("Model")}/>:<SelectedRead sample={sample} marketKey={marketKey} onOpenModel={()=>setTab("Model")}/>}
    <nav className={styles.tabs} aria-label="Reader sections" role="tablist" onKeyDown={event=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
      event.preventDefault();
      const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:(tabs.indexOf(activeTab)+(event.key==="ArrowLeft"?-1:1)+tabs.length)%tabs.length;
      setTab(tabs[next]);event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }}>{tabs.map(value=><button type="button" role="tab" id={`${id}-${value}`} aria-controls={`${id}-panel`} aria-selected={activeTab===value} tabIndex={activeTab===value?0:-1} key={value} onClick={()=>setTab(value)}><svg className={styles.tabIcon} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{value==="Market"?<path d="M2 15L7 10l4 2 7-8M14 4h4v4"/>:value==="Stats"?<path d="M4 16V9m6 7V4m6 12V7"/>:<><rect x="4" y="3" width="12" height="14" rx="2"/><path d="M7 7h6M7 10h6M7 13h4"/></>}</svg>{value}</button>)}</nav>
    <div className={styles.body} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${activeTab}`} key={activeTab}>
      {activeTab==="Market"?<>
        {sample.archiveMlbRecords&&marketKey==="first_inning"?<OriginalFiQuotes sample={sample}/>:<MarketPanel compactUnavailable={archive||live} sample={sample} sport={sport} marketKey={marketKey} history={chart}/>}
        {marketKey==="moneyline"&&sample.game.soccerDoubleChanceMarket?<details className={styles.extraCategory}><summary><span>Double chance<strong>{sample.game.soccerDoubleChanceMarket.pick??"Recorded market"}</strong></span><span>Explore market, stats &amp; model +</span></summary><section aria-label="Double chance reader"><ReaderBody sample={sample} sport={sport} marketKey="double_chance" variant={variant} archive={archive} live={live} illustrative={illustrative} statsLoading={statsLoading} statsError={statsError} onRetryStats={onRetryStats}/></section></details>:null}
      </>:activeTab==="Stats"?statsLoading?<p role="status" className={styles.muted}>Loading matchup stats… Market and Model are available while this updates.</p>:statsError?<div role="status"><p className={styles.muted}>{statsError}</p><button type="button" className={styles.textButton} onClick={onRetryStats}>Retry stats</button></div>:<StatsPanel sample={sample} sport={sport} marketKey={marketKey} selectedPeriod={statsPeriod} onPeriodChange={setStatsPeriod}/>:sample.archiveMlbRecords?<OriginalMlbModel sample={sample} marketKey={originalKey}/>:<ModelPanel sample={sample} sport={sport} marketKey={marketKey}/>}
    </div>
  </div>;
}

export default function SiteReaderPreview({ data }: { data: SiteReaderData }) {
  const renderBody = useCallback<DevelopmentReaderBody>(({ game, marketKey, variant }) => {
    // Use the captured original DTO, including locked values, before the board's
    // existing presentation normalization. Supplements never replace that DTO.
    const sample = siteReviewSample(data, game.id);
    return <ReaderBody key={`${game.id}-${marketKey}`} sample={sample} sport={data.reviewSport} marketKey={marketKey} variant={variant} archive={!!data.archive} />;
  }, [data]);
  const renderCard=useCallback<DevelopmentCardBody>(props=><CompactCardBody {...props} scoreDecimals={data.archive&&data.sport==="mlb"?2:1} finalScore={data.archive?data.samples.find(s=>s.game.id===props.game.id)?.archivedFinalScore:undefined}/>,[data]);
  return <>
    <div className="mb-5 rounded-lg border border-violet-400/25 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-200"><p>{data.archive?`Offseason reader review · ${data.archive.label} · original locked forecasts`:'Private reader preview · stored examples · no live changes'}</p>{["mlb","wnba"].includes(data.reviewSport)?<nav className={styles.archiveLinks} aria-label="Offseason reader review"><a href={`/dev/reader-design-review/site?sport=${data.reviewSport}${data.archive?"":"&archive=1"}`}>{data.archive?"Current offseason board":"Review real stored games"}</a><a href={`/dev/reader-design-review/site?sport=${data.reviewSport==="mlb"?"wnba":"mlb"}&archive=1`}>Review {data.reviewSport==="mlb"?"WNBA":"MLB"} games</a><span>No paid-provider requests</span></nav>:null}</div>
    {data.archive&&data.archive.dates.length>1?<nav className={styles.archiveLinks} aria-label="Stored game date">{data.archive.dates.map(date=><a key={date} aria-current={date===data.archive!.date?"page":undefined} href={`/dev/reader-design-review/site?sport=${data.sport}&archive=1&date=${date}`}>{new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"})}</a>)}</nav>:null}
    <ActualDailyEdgePreview snapshot={data.snapshot} history={data.history} pitcherFirstInningHistory={{}} sport={data.sport} freshContractRead reviewMode={false} developmentReaderBody={renderBody} developmentCardBody={renderCard} developmentAutoOpen developmentReaderHeader={({game,marketKey})=><ReaderScoreline game={siteReviewSample(data,game.id).game} sample={siteReviewSample(data,game.id)} marketKey={marketKey}/>}
      developmentSportActivity={data.sportActivity} activePreviewSports={data.activeSports}
      sportSwitchDestinations={data.destinations} soccerCompetition={data.soccerCompetition} />
  </>;
}
