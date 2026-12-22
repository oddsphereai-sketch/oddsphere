"use client";
import {Suspense,useCallback,useState} from "react";
import {MARKETING_PREVIEW_BY_SPORT} from "@/app/lab/components/daily-edge/DailyEdgeShell";
import ActualDailyEdgePreview,{type DevelopmentReaderBody,type DevelopmentCardBody} from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import CompactCardBody from "../site/CompactCardBody";
import {ReaderBody} from "../site/SiteReaderPreview";
import {ReaderScoreline} from "../readerProjection";
import type {ReviewSample,ReviewSport} from "../contracts";

type DemoSport=keyof typeof MARKETING_PREVIEW_BY_SPORT;
const sports=Object.keys(MARKETING_PREVIEW_BY_SPORT) as DemoSport[];
/** Authored examples for the public demo only. Never current provider/model facts. */
const examples:Record<DemoSport,Array<[string,string,string]>>={
 nfl:[["Offensive yards / play","6.2","5.8"],["Third-down conversion","44.0%","40.0%"],["Points allowed / game","20.1","22.4"]],
 cfb:[["Offensive yards / play","6.4","5.6"],["Third-down conversion","46.0%","39.0%"],["Points allowed / game","21.3","25.8"]],
 nba:[["Offensive rating · per 100 possessions","118.2","114.8"],["Defensive rating · per 100 possessions","110.2","112.4"],["Pace · possessions / 48 minutes","100.3","98.7"]],
 nhl:[["Goals scored / game","3.2","2.8"],["Goals allowed / game","2.6","3.1"],["Power-play conversion","22.0%","18.0%"]],
 mlb:[["Starter ERA","3.40","4.10"],["Starter WHIP","1.18","1.32"],["Bullpen ERA","3.65","4.02"]],
 soccer:[["Expected goals / match","1.8","1.2"],["Expected goals conceded / match","1.1","1.5"],["Shots / match","14.2","11.6"]],
 wnba:[["Offensive rating · per 100 possessions","109.4","105.1"],["Defensive rating · per 100 possessions","101.2","106.7"],["Pace · possessions / 40 minutes","80.1","78.6"]],
};
function Demo(){
 const [sport,setSport]=useState<DemoSport>("nfl"),preview=MARKETING_PREVIEW_BY_SPORT[sport];
 const render=useCallback<DevelopmentReaderBody>(({game,marketKey,variant})=>{
  const sample:ReviewSample={id:game.id,label:"Illustrative product demo",game,asOf:preview.snapshot.as_of,sourceKey:"Illustrative homepage sample",sourceGeneratedAt:preview.snapshot.as_of,payloadSha256:"",history:{},availability:null,seasonTeamStats:{source:"Illustrative demo data · not actual team statistics",retrievedAt:preview.snapshot.as_of,season:2026,seasonLabel:"Example matchup metrics",rows:(sport==="mlb"&&marketKey==="first_inning"?[["Starter first-inning ERA","1.90","2.40"],["Starter first-inning WHIP","0.90","1.10"],["Scoreless first innings","70.0%","64.0%"]]:examples[sport]).map(([label,away,home])=>({label,away,home}))}};
  return <ReaderBody key={game.id} sample={sample} sport={sport as ReviewSport} marketKey={marketKey} variant={variant} illustrative/>;
 },[sport,preview]);
 const card=useCallback<DevelopmentCardBody>(props=><CompactCardBody {...props} dateLabel={preview.snapshot.date}/>,[preview.snapshot.date]);
 return <div className="rounded-xl border border-violet-400/25 bg-[#0A0A0F] p-0 text-gray-200 sm:p-3"><div className="mb-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-xs leading-relaxed text-gray-300"><strong className="mr-3 text-emerald-200">Interactive sample</strong>{preview.disclosure} All statistics, prices and predictions in this demo are illustrative. Not current recommendations or actual results.</div><ActualDailyEdgePreview key={sport} snapshot={preview.snapshot} history={{}} pitcherFirstInningHistory={{}} sport={sport} freshContractRead={false} reviewMode={false} embeddedSample activePreviewSports={sports} onEmbeddedSportChange={next=>{if(sports.includes(next as DemoSport))setSport(next as DemoSport)}} developmentReaderBody={render} developmentReaderHeader={({game})=><ReaderScoreline game={game}/>} developmentCardBody={card} developmentAutoOpen soccerCompetition={sport==="soccer"?{active:"premier_league",label:"Premier League",eplAvailable:true,uclAvailable:false}:undefined}/></div>;
}
export default function MarketingReaderPreview(){return <Suspense fallback={<p className="p-6 text-sm text-violet-200">Loading interactive reader…</p>}><Demo/></Suspense>}
