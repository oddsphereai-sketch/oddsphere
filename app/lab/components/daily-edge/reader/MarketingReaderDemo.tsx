"use client";
import {Suspense,useCallback,useState} from "react";
import {marketingDemoPreview,marketingDemoSample,MARKETING_DEMO_SPORTS,type DemoSport} from "./marketingDemoData";
import ActualDailyEdgePreview,{type DevelopmentReaderBody,type DevelopmentCardBody} from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import CompactCardBody from "./CompactCardBody";
import {ReaderBody} from "./ReaderBody";
import {ReaderScoreline} from "./readerProjection";
import type {ReviewSport} from "./contracts";

const sports=MARKETING_DEMO_SPORTS;
function Demo(){
 const [sport,setSport]=useState<DemoSport>("nfl"),preview=marketingDemoPreview(sport);
 const render=useCallback<DevelopmentReaderBody>(({game,marketKey,variant})=>{
  const sample=marketingDemoSample(game,sport,preview.snapshot.as_of,marketKey);
  return <ReaderBody key={game.id} sample={sample} sport={sport as ReviewSport} marketKey={marketKey} variant={variant} illustrative/>;
 },[sport,preview]);
 const card=useCallback<DevelopmentCardBody>(props=><CompactCardBody {...props} dateLabel={preview.snapshot.date}/>,[preview.snapshot.date]);
 return <div className="rounded-xl border border-violet-400/25 bg-[#0A0A0F] p-0 text-gray-200 sm:p-3"><div className="mb-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-xs leading-relaxed text-gray-300"><strong className="mr-3 text-emerald-200">Interactive sample</strong>Fictional matchup, not a game from the member slate. All statistics, prices and predictions in this demo are illustrative. Not current recommendations or actual results.</div><ActualDailyEdgePreview key={sport} snapshot={preview.snapshot} history={{}} pitcherFirstInningHistory={{}} sport={sport} freshContractRead={false} reviewMode={false} embeddedSample activePreviewSports={sports} onEmbeddedSportChange={next=>{if(sports.includes(next as DemoSport))setSport(next as DemoSport)}} readerPresentation={{body:render,header:({game})=><ReaderScoreline game={game}/>,card,autoOpen:true}} soccerCompetition={sport==="soccer"?{active:"premier_league",label:"Premier League",eplAvailable:true,uclAvailable:false}:undefined}/></div>;
}
export default function MarketingReaderPreview(){return <Suspense fallback={<p className="p-6 text-sm text-violet-200">Loading interactive reader…</p>}><Demo/></Suspense>}
