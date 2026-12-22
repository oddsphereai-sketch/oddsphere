"use client";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReviewSample, ReviewMarketKey } from "./contracts";
import { getProjection } from "./readerProjectionValues";
import styles from "./reader.module.css";

export function ReaderScoreline({game,sample,marketKey="moneyline"}:{game:DailyEdgeGameDto;sample?:ReviewSample;marketKey?:ReviewMarketKey}) {
  const projection=getProjection(game,sample,marketKey);
  if(!projection)return null;
  const decimals=sample?.archiveMlbRecords?2:1;
  return <div className={styles.readerScoreline} aria-label="Matchup projected score" data-reader-projection>
    <span>{game.sport==="soccer"||game.sport==="ucl"?"Projected goals":"Projected score"}</span>
    <div><strong>{game.awayTeam}</strong><b>{projection.away.toFixed(decimals)}</b><i aria-hidden="true">–</i><b>{projection.home.toFixed(decimals)}</b><strong>{game.homeTeam}</strong></div>
    {game.result?.finalScore?<small>Final · {game.result.finalScore.away}–{game.result.finalScore.home}</small>:null}
  </div>;
}
