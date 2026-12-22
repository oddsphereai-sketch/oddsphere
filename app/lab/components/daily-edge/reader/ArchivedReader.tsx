"use client";
import {useMemo,type ComponentProps} from "react";
import Link from "next/link";
import ActualDailyEdgePreview,{type ReaderPresentation} from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import type {readWorldCupArchivedReader} from "@/lib/services/dailyEdge/reader/worldCupArchive";
import type {readArchivedReader} from "@/lib/services/dailyEdge/reader/archiveSource";
import {ReaderBody} from "./ReaderBody";
import CompactCardBody from "./CompactCardBody";
import {ReaderScoreline} from "./readerProjection";
export default function ArchivedReader({data}:{data:Awaited<ReturnType<typeof readArchivedReader>>|Awaited<ReturnType<typeof readWorldCupArchivedReader>>}){
 const presentation=useMemo<ReaderPresentation>(()=>({autoOpen:true,body:({game,marketKey,variant})=><ReaderBody sample={data.samples.find(s=>s.game.id===game.id)!} sport={data.sport} marketKey={marketKey} variant={variant} archive/>,header:({game,marketKey})=><ReaderScoreline game={game} sample={data.samples.find(s=>s.game.id===game.id)} marketKey={marketKey}/>,card:request=><CompactCardBody {...request} scoreDecimals={data.sport==="mlb"?2:1} finalScore={data.samples.find(s=>s.game.id===request.game.id)?.archivedFinalScore}/>}),[data]);
 return <><div className="mb-5 rounded-xl border border-violet-400/30 p-3 text-sm text-violet-100"><strong>Archived {data.sport==="soccer"?"World Cup":data.sport.toUpperCase()} reader review</strong><p className="mt-1 text-xs text-gray-400">Real stored games · original locked forecasts · no paid offseason feeds</p><nav aria-label="Archived review dates" className="mt-2 flex flex-wrap gap-3">{data.dates.map(date=><Link key={date} href={`/lab/reader-review?sport=${data.sport}&date=${date}`} aria-current={data.snapshot.date===date?"page":undefined}>{date}</Link>)}<Link href={`/lab/reader-review?sport=${data.sport==="mlb"?"wnba":"mlb"}`}>Review {data.sport==="mlb"?"WNBA":"MLB"}</Link><Link href="/lab/reader-review?sport=soccer">World Cup final</Link><Link href={`/lab/daily-edge?sport=${data.sport}`}>Current board</Link></nav></div><ActualDailyEdgePreview snapshot={data.snapshot} history={data.history as ComponentProps<typeof ActualDailyEdgePreview>["history"]} pitcherFirstInningHistory={{}} sport={data.sport} freshContractRead={false} reviewMode={false} readerPresentation={presentation}/></>;
}
