"use client";
import {useCallback} from "react";

import ActualDailyEdgePreview, { type DevelopmentReaderBody,type DevelopmentCardBody } from "../../experience-preview/ActualDailyEdgePreview";
import type { SiteReaderData } from "./siteData";
import CompactCardBody from "./CompactCardBody";
import { siteReviewSample } from "./siteSample";
import styles from "@/app/lab/components/daily-edge/reader/reader.module.css";
import {ReaderScoreline} from "../readerProjection";

export {ReaderBody} from "@/app/lab/components/daily-edge/reader/ReaderBody";
import {ReaderBody} from "@/app/lab/components/daily-edge/reader/ReaderBody";

export default function SiteReaderPreview({ data }: { data: SiteReaderData }) {
  const renderBody = useCallback<DevelopmentReaderBody>(({ game, marketKey, variant }) => {
    // Use the captured original DTO, including locked values, before the board's
    // existing presentation normalization. Supplements never replace that DTO.
    const sample = siteReviewSample(data, game.id);
    return <ReaderBody key={`${game.id}-${marketKey}`} sample={sample} sport={data.reviewSport} marketKey={marketKey} variant={variant} archive={!!data.archive} dataMode="captured-preview" />;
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
