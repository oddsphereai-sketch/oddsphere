"use client";

import { useCallback, useId, useState } from "react";
import ActualDailyEdgePreview, { type DevelopmentReaderBody } from "../../experience-preview/ActualDailyEdgePreview";
import { MarketPanel, ModelPanel, SelectedRead, StatsPanel } from "../ReaderDesignReview";
import type { ReviewSample, ReviewSport } from "../contracts";
import type { SiteReaderData } from "./siteData";
import { siteReviewSample } from "./siteSample";
import styles from "../review.module.css";

function ReaderBody({ sample, sport, marketKey }: { sample: ReviewSample; sport: ReviewSport; marketKey: Parameters<DevelopmentReaderBody>[0]["marketKey"] }) {
  const [tab, setTab] = useState<"Market" | "Stats" | "Model">("Market");
  const id = useId();
  return <div className={`${styles.review} ${styles.siteReaderBody}`} data-private-reader-body>
    <SelectedRead sample={sample} marketKey={marketKey} onOpenModel={() => setTab("Model")} />
    <nav className={styles.tabs} aria-label="Reader sections" role="tablist" onKeyDown={event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const tabs = ["Market", "Stats", "Model"] as const;
      const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (tabs.indexOf(tab) + (event.key === "ArrowLeft" ? -1 : 1) + 3) % 3;
      setTab(tabs[next]);
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }}>{(["Market", "Stats", "Model"] as const).map(value => <button type="button" role="tab" id={`${id}-${value}`} aria-controls={`${id}-panel`} aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} key={value} onClick={() => setTab(value)}>{value}</button>)}</nav>
    <div className={styles.body} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} key={tab}>{tab === "Market" ? <MarketPanel sample={sample} sport={sport} marketKey={marketKey} /> : tab === "Stats" ? <StatsPanel sample={sample} sport={sport} marketKey={marketKey} /> : <ModelPanel sample={sample} sport={sport} marketKey={marketKey} />}</div>
  </div>;
}

export default function SiteReaderPreview({ data }: { data: SiteReaderData }) {
  const renderBody = useCallback<DevelopmentReaderBody>(({ game, marketKey }) => {
    // Use the captured original DTO, including locked values, before the board's
    // existing presentation normalization. Supplements never replace that DTO.
    const sample = siteReviewSample(data, game.id);
    return <ReaderBody key={`${game.id}-${marketKey}`} sample={sample} sport={data.reviewSport} marketKey={marketKey} />;
  }, [data]);
  return <>
    <p className="mb-5 rounded-lg border border-violet-400/25 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-200">Private reader preview · stored examples · no live changes</p>
    <ActualDailyEdgePreview snapshot={data.snapshot} history={data.history} pitcherFirstInningHistory={{}} sport={data.sport} freshContractRead reviewMode={false} developmentReaderBody={renderBody}
      developmentSportActivity={data.sportActivity} activePreviewSports={data.activeSports}
      sportSwitchDestinations={data.destinations} soccerCompetition={data.soccerCompetition} />
  </>;
}
