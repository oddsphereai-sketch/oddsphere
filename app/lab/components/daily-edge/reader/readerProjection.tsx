"use client";
import type { DailyEdgeGameDto } from "@/app/lab/lib/labTypes";
import type { ReviewSample, ReviewMarketKey } from "./contracts";
import { getProjection } from "./readerProjectionValues";
import styles from "./reader.module.css";
import {TeamLogo,memberTeamLogo,memberTeamColor,memberTeamName} from "@/app/dev/experience-preview/ActualDailyEdgePreview";

export function ReaderScoreline({game,sample,marketKey="moneyline"}:{game:DailyEdgeGameDto;sample?:ReviewSample;marketKey?:ReviewMarketKey}) {
  const projection=getProjection(game,sample,marketKey);
  if(!projection)return null;
  const decimals=sample?.archiveMlbRecords?2:1;
  return <div className={styles.readerScoreline} aria-label="Matchup projected score" data-reader-projection>
    <span>{game.sport==="soccer"||game.sport==="ucl"?"Projected goals":"Projected score"}</span>
    <div>{(["away","home"] as const).map((side,index)=><span className={styles.readerScoreTeam} key={side}>
      {index===1?<i aria-hidden="true">–</i>:null}<span className={styles.scoreTeamIdentity} title={memberTeamName(game,side,game.sport)}><TeamLogo key={`${game.id}:${side}:${memberTeamLogo(game,side)}`} src={memberTeamLogo(game,side)} label={game[`${side}Team`]} sport={game.sport} primaryColor={memberTeamColor(game,side,game.sport)} compact/><strong>{game[`${side}Team`]}</strong></span><b data-leading={projection[side]>projection[side==="away"?"home":"away"]||undefined}>{projection[side].toFixed(decimals)}</b>
    </span>)}</div>
    {game.result?.finalScore?<small>Final · {game.result.finalScore.away}–{game.result.finalScore.home}</small>:null}
  </div>;
}
