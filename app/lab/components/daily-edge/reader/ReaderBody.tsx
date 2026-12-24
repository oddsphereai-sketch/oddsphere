"use client";
import {useId,useState} from "react";
import {MarketPanel,ModelPanel,SelectedRead,StatsPanel} from "./ReaderPanels";
import type {ReviewSample,ReviewSport,ReviewMarketKey} from "./contracts";
import {hasReaderStats} from "./statPresentation";
import PredictionMarketPanel from "../PredictionMarketPanel";
import {OriginalMlbRead,OriginalMlbModel,OriginalFiQuotes} from "./OriginalMlbPanels";
import styles from "./reader.module.css";
import {CurrentWeather} from "./CurrentWeather";
export function ReaderBody({ sample, sport, marketKey, variant,archive=false,live=false,illustrative=false,dataMode="member",statsLoading=false,statsError,onRetryStats }: {dataMode?:"member"|"live-preview"|"captured-preview";statsLoading?:boolean;statsError?:string;onRetryStats?:()=>void;illustrative?:boolean;archive?:boolean;live?:boolean;variant:"desktop"|"mobile";sample:ReviewSample;sport:ReviewSport;marketKey:ReviewMarketKey}) {
  const [tab,setTab]=useState<"Market"|"Stats"|"Model">("Market");
  const id=useId();
  const [statsPeriod,setStatsPeriod]=useState<5|10|"season">(5);
  const tabs:Array<"Market"|"Stats"|"Model">=["Market",...(statsLoading||statsError||hasReaderStats(sample,sport,marketKey)?["Stats" as const]:[]),"Model"];
  const activeTab=tabs.includes(tab)?tab:"Market";
  const currentWeather=live&&!archive&&!illustrative;
  const originalKey=marketKey==="double_chance"?"moneyline":marketKey;
  const chart=marketKey==="double_chance"?<p className={styles.muted}>Double Chance outcomes overlap. The recorded sportsbook prices are shown above; no Kalshi comparison is substituted from Match Result.</p>:illustrative?<p className={styles.muted}>Illustrative demo: inspect the sample sportsbook observations in Full price history. Live Kalshi history appears in the member reader when available.</p>:archive?<p className={styles.muted}>Pre-lock Kalshi and sportsbook comparison curves were not retained for this stored game. Original recorded book quotes are shown above.</p>:<section className={styles.nativeChart} data-native-chart aria-label="Prediction market and sportsbook"><PredictionMarketPanel game={sample.game} marketKey={marketKey} variant={variant} developmentEndpoint={dataMode==="live-preview"?"/dev/reader-design-review/live/chart":dataMode==="captured-preview"?"/dev/reader-design-review/chart":undefined} layout="reader"/></section>;
  const selectedRead=sample.archiveMlbRecords?<OriginalMlbRead sample={sample} marketKey={originalKey} onOpenModel={()=>setTab("Model")}/>:<SelectedRead sample={sample} marketKey={marketKey} onOpenModel={()=>setTab("Model")}/>;
  const navigation=<nav className={styles.tabs} aria-label="Reader sections" role="tablist" onKeyDown={event=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
      event.preventDefault();
      const next=event.key==="Home"?0:event.key==="End"?tabs.length-1:(tabs.indexOf(activeTab)+(event.key==="ArrowLeft"?-1:1)+tabs.length)%tabs.length;
      setTab(tabs[next]);event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }}>{tabs.map(value=><button type="button" role="tab" id={`${id}-${value}`} aria-controls={`${id}-panel`} aria-selected={activeTab===value} tabIndex={activeTab===value?0:-1} key={value} onClick={()=>setTab(value)}><svg className={styles.tabIcon} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">{value==="Market"?<path d="M2 15L7 10l4 2 7-8M14 4h4v4"/>:value==="Stats"?<path d="M4 16V9m6 7V4m6 12V7"/>:<><rect x="4" y="3" width="12" height="14" rx="2"/><path d="M7 7h6M7 10h6M7 13h4"/></>}</svg>{value}</button>)}</nav>;
  return <div className={`${styles.review} ${styles.siteReaderBody}${variant==="mobile"&&marketKey!=="double_chance"?` ${styles.mobileReaderBody}`:""}`} data-private-reader-body>
    {variant==="desktop"?selectedRead:null}
    {navigation}
    {variant==="mobile"?selectedRead:null}
    <div className={styles.body} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${activeTab}`} key={activeTab}>
      {activeTab==="Market"?<>
        {sample.archiveMlbRecords&&marketKey==="first_inning"?<OriginalFiQuotes sample={sample}/>:<MarketPanel compactUnavailable={archive||live||illustrative} sample={sample} sport={sport} marketKey={marketKey} history={chart}/>}
        {marketKey==="moneyline"&&sample.game.soccerDoubleChanceMarket?<details className={styles.extraCategory}><summary><span>Double chance<strong>{sample.game.soccerDoubleChanceMarket.pick??"Recorded market"}</strong></span><span>Explore market, stats &amp; model +</span></summary><section aria-label="Double chance reader"><ReaderBody sample={sample} sport={sport} marketKey="double_chance" variant={variant} archive={archive} live={live} illustrative={illustrative} dataMode={dataMode} statsLoading={statsLoading} statsError={statsError} onRetryStats={onRetryStats}/></section></details>:null}
      </>:activeTab==="Stats"?<>{currentWeather?<CurrentWeather game={sample.game} sport={sport}/>:null}{statsLoading?<p role="status" className={styles.muted}>Updating matchup stats…</p>:null}{statsError?<div role="status"><p className={styles.muted}>{statsError}</p><button type="button" className={styles.textButton} onClick={onRetryStats}>Retry stats</button></div>:null}{hasReaderStats(sample,sport,marketKey)?<StatsPanel sample={sample} sport={sport} marketKey={marketKey} selectedPeriod={statsPeriod} onPeriodChange={setStatsPeriod} currentWeather={currentWeather}/>:null}</>:sample.archiveMlbRecords?<OriginalMlbModel sample={sample} marketKey={originalKey}/>:<ModelPanel sample={sample} sport={sport} marketKey={marketKey}/>}
    </div>
  </div>;
}

