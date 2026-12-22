"use client";

import {useCallback,useEffect,useMemo,useState,type ComponentProps} from "react";
import {useRouter} from "next/navigation";
import ActualDailyEdgePreview,{type DevelopmentReaderBody,type DevelopmentCardBody} from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import type {ReviewSample,ReviewSport} from "./contracts";
import {applyReaderStats,type ReaderStatsSupplement} from "./statsSupplement";
import {ReaderBody} from "./ReaderBody";
import {ReaderScoreline} from "./readerProjection";
import CompactCardBody from "./CompactCardBody";
import {nativeStoredAvailability} from "./storedAvailability";

type StatsReceipt={id:string;start:string;lock:string;supplement:ReaderStatsSupplement;retrievedAt:string};
const pending=new Map<string,{expires:number;promise:Promise<StatsReceipt>}>();
function statsRead(query:URLSearchParams):Promise<StatsReceipt>{
 const key=query.toString(),existing=pending.get(key);
 if(existing&&existing.expires>Date.now())return existing.promise;
 if(pending.size>=100)pending.delete(pending.keys().next().value!);
 const promise=fetch(`/api/lab/reader-stats?${key}`,{signal:AbortSignal.timeout(30_000)}).then(async response=>{
  if(response.status===409)throw Error("published_game_changed");
  if(!response.ok)throw Error("stats_unavailable");
  const body=await response.json() as StatsReceipt;
  if(body.id!==query.get("game")||body.start!==query.get("start")||body.lock!==query.get("lock"))throw Error("stats_identity_mismatch");
  return body;
 }).catch(error=>{pending.delete(key);throw error});
 pending.set(key,{expires:Date.now()+60_000,promise});return promise;
}
function MemberBody({sample,sport,marketKey,variant,competition}:{sample:ReviewSample;sport:ReviewSport;marketKey:Parameters<DevelopmentReaderBody>[0]["marketKey"];variant:"desktop"|"mobile";competition?:string}){
 const router=useRouter(),[receipt,setReceipt]=useState<StatsReceipt|null>(null),[error,setError]=useState<string>(),[attempt,setAttempt]=useState(0);
 const game=sample.game,start=game.gameStartAt??"",lock=game.lockedAt??"none";
 useEffect(()=>{
  if(!start)return;
  let active=true;
  const query=new URLSearchParams({sport,game:game.id,start,lock});if(competition)query.set("competition",competition);
  void statsRead(query).then(body=>{if(active){setReceipt(body);setError(undefined)}}).catch(reason=>{
   if(!active)return;
   if(reason instanceof Error&&reason.message==="published_game_changed"){router.refresh();return}
   setError("Matchup stats could not be refreshed. Stored matchup information remains available.");
  });return()=>{active=false};
 },[sport,game.id,start,lock,competition,attempt,router]);
 const match=receipt?.id===game.id&&receipt.start===start&&receipt.lock===lock?receipt:null;
 // Only descriptive fields are supplemented. No response can replace game/model evidence.
 const enriched:ReviewSample=match?applyReaderStats(sample,match.supplement):sample;
 return <ReaderBody sample={enriched} sport={sport} marketKey={marketKey} variant={variant} live statsLoading={!!start&&!match&&!error} statsError={!match?error:undefined} onRetryStats={()=>{setError(undefined);setAttempt(n=>n+1)}}/>;
}
/** The existing member shell and board; only reader/card presentation is composed here. */
export default function MemberReader(props:ComponentProps<typeof ActualDailyEdgePreview>){
 const sport:ReviewSport=props.soccerCompetition?.active==="champions_league"?"ucl":props.sport as ReviewSport;
 const body=useCallback<DevelopmentReaderBody>(({game,marketKey,variant})=>{
  const sample:ReviewSample={id:game.id,label:"Published game",game,asOf:props.snapshot.as_of,sourceGeneratedAt:props.snapshot.as_of,sourceKey:"Published member snapshot",payloadSha256:"",history:props.history,availability:props.initialAvailability?.[game.id]??nativeStoredAvailability(game)};
  return <MemberBody key={game.id} sample={sample} sport={sport} marketKey={marketKey} variant={variant} competition={props.soccerCompetition?.active}/>;
 },[props.snapshot.as_of,props.history,props.initialAvailability,props.soccerCompetition?.active,sport]);
 const card=useCallback<DevelopmentCardBody>(request=>{
  const game=props.snapshot.games.find(row=>row.id===request.game.id)??request.game;
  return <CompactCardBody {...request} game={game} market={game.markets[request.marketKey]}/>;
 },[props.snapshot.games]);
 const presentation=useMemo(()=>({body,card,header:(({game})=><ReaderScoreline game={game}/>) as DevelopmentReaderBody,autoOpen:true,autoOpenMobile:false}),[body,card]);
 return <ActualDailyEdgePreview {...props} readerPresentation={presentation}/>;
}
