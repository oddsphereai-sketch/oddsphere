import type {NextRequest} from "next/server";
import {BETA_SESSION_COOKIE_NAME,isValidBetaSession} from "@/lib/auth/betaSession";
import {WHOP_SESSION_COOKIE_NAME,verifyWhopSession} from "@/lib/auth/whopSession";
import {isReaderExperienceEnabled} from "@/lib/config/readerExperience";
import {REVIEW_SPORTS,type ReviewSport} from "@/app/lab/components/daily-edge/reader/contracts";
import {readReaderStats} from "@/lib/services/dailyEdge/reader/supplement";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 if(!isReaderExperienceEnabled())return new Response(null,{status:404});
 if(!await verifyWhopSession(request.cookies.get(WHOP_SESSION_COOKIE_NAME)?.value)&&!await isValidBetaSession(request.cookies.get(BETA_SESSION_COOKIE_NAME)?.value))return Response.json({error:"auth_required"},{status:401});
 const p=request.nextUrl.searchParams,sport=p.get("sport") as ReviewSport,id=p.get("game")??"",start=p.get("start")??"",lock=p.get("lock")??"none",competition=p.get("competition")??undefined;
 if(!REVIEW_SPORTS.includes(sport)||!id||id.length>120||!/^[a-zA-Z0-9:_-]+$/.test(id)||!Number.isFinite(Date.parse(start))||lock!=="none"&&!Number.isFinite(Date.parse(lock))||competition!==undefined&&!["premier_league","champions_league","world_cup"].includes(competition))return new Response(null,{status:400});
 const at=performance.now();
 try{const result=await readReaderStats(sport,id,start,lock,competition);return Response.json(result.status===200?result.body:{error:result.status===409?"published_game_changed":"game_not_found"},{status:result.status,headers:{"Cache-Control":"private, max-age=30","Server-Timing":`stats;dur=${(performance.now()-at).toFixed(1)}`}})}
 catch{return Response.json({error:"stats_unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
