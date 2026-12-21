"use client";

import { useCallback, useId, useState } from "react";
import ActualDailyEdgePreview, { type DevelopmentReaderBody } from "../../experience-preview/ActualDailyEdgePreview";
import { MarketPanel, ModelPanel, SelectedRead, StatsPanel } from "../ReaderDesignReview";
import type { ReviewSample, ReviewSport } from "../contracts";
import type { SiteReaderData } from "./siteData";
import PredictionMarketPanel from "@/app/lab/components/daily-edge/PredictionMarketPanel";
import CompactCardBody from "./CompactCardBody";
import { hasReaderStats } from "../statPresentation";
import { siteReviewSample } from "./siteSample";
import styles from "../review.module.css";

function ReaderBody({ sample, sport, marketKey, variant }: { variant: "desktop" | "mobile"; sample: ReviewSample; sport: ReviewSport; marketKey: Parameters<DevelopmentReaderBody>[0]["marketKey"] }) {
  const [tab, setTab] = useState<"Market" | "Stats" | "Model">("Market");
  const id = useId();
  const tabs: Array<"Market"|"Stats"|"Model"> = ["Market", ...(hasReaderStats(sample,sport,marketKey) ? ["Stats" as const] : []), "Model"];
  const activeTab=tabs.includes(tab)?tab:"Market";
  return <div className={`${styles.review} ${styles.siteReaderBody}`} data-private-reader-body>
    <SelectedRead sample={sample} marketKey={marketKey} onOpenModel={() => setTab("Model")} />
    <nav className={styles.tabs} aria-label="Reader sections" role="tablist" onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length-1 : (tabs.indexOf(activeTab) + (event.key === "ArrowLeft" ? -1 : 1) + tabs.length) % tabs.length;
      setTab(tabs[next]);
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }}>{tabs.map(value => <button type="button" role="tab" id={`${id}-${value}`} aria-controls={`${id}-panel`} aria-selected={activeTab === value} tabIndex={activeTab === value ? 0 : -1} key={value} onClick={() => setTab(value)}>{value}</button>)}</nav>
    <div className={styles.body} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${activeTab}`} key={activeTab}>{activeTab === "Market" ? <MarketPanel sample={sample} sport={sport} marketKey={marketKey} history={<section className={styles.nativeChart} data-native-chart aria-label="Prediction market and sportsbook"><PredictionMarketPanel game={sample.game} marketKey={marketKey} variant={variant} developmentEndpoint="/dev/reader-design-review/chart" developmentLayout="reader" /></section>} /> : activeTab === "Stats" ? <StatsPanel sample={sample} sport={sport} marketKey={marketKey} /> : <ModelPanel sample={sample} sport={sport} marketKey={marketKey} />}</div>
  </div>;
}

export default function SiteReaderPreview({ data }: { data: SiteReaderData }) {
  const renderBody = useCallback<DevelopmentReaderBody>(({ game, marketKey, variant }) => {
    // Use the captured original DTO, including locked values, before the board's
    // existing presentation normalization. Supplements never replace that DTO.
    const sample = siteReviewSample(data, game.id);
    return <ReaderBody key={`${game.id}-${marketKey}`} sample={sample} sport={data.reviewSport} marketKey={marketKey} variant={variant} />;
  }, [data]);
  return <>
    <p className="mb-5 rounded-lg border border-violet-400/25 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-200">Private reader preview · stored examples · no live changes</p>
    <ActualDailyEdgePreview snapshot={data.snapshot} history={data.history} pitcherFirstInningHistory={{}} sport={data.sport} freshContractRead reviewMode={false} developmentReaderBody={renderBody} developmentCardBody={CompactCardBody}
      developmentSportActivity={data.sportActivity} activePreviewSports={data.activeSports}
      sportSwitchDestinations={data.destinations} soccerCompetition={data.soccerCompetition} />
  </>;
}
