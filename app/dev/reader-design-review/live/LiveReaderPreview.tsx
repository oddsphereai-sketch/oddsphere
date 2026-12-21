"use client";
import { useCallback, useEffect, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import ActualDailyEdgePreview, {type DevelopmentReaderBody} from "../../experience-preview/ActualDailyEdgePreview";
import {ReaderScoreline} from "../readerProjection";
import CompactCardBody from "../site/CompactCardBody";
import { ReaderBody } from "../site/SiteReaderPreview";
import { SelectedRead } from "../ReaderDesignReview";
import type { ReviewSample, ReviewSport } from "../contracts";
import styles from "../review.module.css";
const root="/dev/reader-design-review/live";
function LiveBody({game,marketKey,variant,sport,asOf,originalLockedAt}:{originalLockedAt:string|null;game:Parameters<DevelopmentReaderBody>[0]["game"];marketKey:Parameters<DevelopmentReaderBody>[0]["marketKey"];variant:"mobile"|"desktop";sport:ReviewSport;asOf:string}) {
 const router=useRouter();
 const [receipt,setReceipt]=useState<{sample?:ReviewSample;error?:string;checkedAsOf?:string;updating?:boolean}|null>(null),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  const update=()=>{
   if(document.visibilityState!=="visible")return;
   const params=new URLSearchParams({sport,game:game.id,asOf,lock:originalLockedAt??"none"});
   fetch(`${root}/context?${params}`,{signal:controller.signal,cache:"no-store"})
    .then(async response=>{if(response.status===409){if(!controller.signal.aborted)setReceipt(previous=>({...previous,updating:true,error:undefined}));router.refresh();return null}if(!response.ok)throw Error("Reader evidence unavailable");return response.json()})
    .then(body=>{if(!body)return;if(body.sample?.game.id!==game.id)throw Error("Reader identity mismatch");if(!controller.signal.aborted)setReceipt({...body,checkedAsOf:asOf})})
    .catch(error=>{if(error.name!=="AbortError")setReceipt(previous=>({...previous,error:"Reader refresh unavailable; showing the last loaded data."}))});
  };
  update();
  const interval=window.setInterval(update,60_000);
  document.addEventListener("visibilitychange",update);
  window.addEventListener("oddsphere:reader-preview-refresh",update);
  return()=>{controller.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",update);window.removeEventListener("oddsphere:reader-preview-refresh",update)};
 },[asOf,originalLockedAt,game.id,sport,attempt,router]);
 if(receipt?.sample)return <>{receipt.error?<p role="status" className="px-4 py-2 text-xs text-violet-200">{receipt.error}</p>:null}{receipt.updating||receipt.checkedAsOf!==asOf?<p role="status" className="px-4 py-2 text-xs text-violet-200">Refreshing reader…</p>:null}<ReaderBody sample={receipt.sample} sport={sport} marketKey={marketKey} variant={variant} live/></>;
 const fallback:ReviewSample={id:game.id,label:"Published game",game,asOf,sourceKey:"Current published board",sourceGeneratedAt:asOf,payloadSha256:"",history:{},availability:null};
 return <div className={`${styles.review} ${styles.siteReaderBody}`}><SelectedRead sample={fallback} marketKey={marketKey}/><div className={styles.body} role="status">{receipt?.error?<><p>{receipt.error}</p><button className={styles.textButton} onClick={()=>setAttempt(n=>n+1)}>Retry reader</button></>:receipt?.updating?"Updating reader to the current published slate…":"Loading current stats and market evidence…"}</div></div>;
}
export default function LiveReaderPreview(props:ComponentProps<typeof ActualDailyEdgePreview>){
 const router=useRouter(),sport:ReviewSport=props.soccerCompetition?.active==="champions_league"?"ucl":props.sport as ReviewSport;
 const body=useCallback<DevelopmentReaderBody>(request=><LiveBody key={request.game.id} {...request} sport={sport} asOf={props.snapshot.as_of} originalLockedAt={props.snapshot.games.find(game=>game.id===request.game.id)?.lockedAt??null}/>,[props.snapshot.as_of,props.snapshot.games,sport]);
 const destinations=Object.fromEntries(["nfl","cfb","nba","cbb","nhl","mlb","wnba","soccer"].map(s=>[s,`${root}?sport=${s}${s==="soccer"?"&league=epl":""}`]));
 const competition=props.soccerCompetition?{...props.soccerCompetition,developmentDestinations:{premier_league:`${root}?sport=soccer&league=epl`,champions_league:`${root}?sport=soccer&league=ucl`,world_cup:`${root}?sport=soccer&league=world-cup`}}:undefined;
 return <><div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-400/25 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-200"><p>Private live reader preview · current published slate · production unchanged</p><button className="min-h-11 rounded-md border border-violet-400/25 px-3" onClick={()=>{router.refresh();window.dispatchEvent(new Event("oddsphere:reader-preview-refresh"))}}>Refresh now</button></div><ActualDailyEdgePreview {...props} sportSwitchDestinations={destinations} soccerCompetition={competition} developmentReaderBody={body} developmentCardBody={CompactCardBody} developmentAutoOpen developmentReaderHeader={({game})=><ReaderScoreline game={props.snapshot.games.find(original=>original.id===game.id)??game}/>} developmentDetailEndpoint={`${root}/detail`}/></>;
}
