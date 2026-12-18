import {retainPropsSourceEvidence} from './sourceEvidenceStore';
import {propsAiWorkAdmission} from './workAdmission';
import {propsPreparationCohorts} from './preparationCohorts';
import {prepareReviewParts} from "./partitions";
import {countAiInput} from "./openai";
import {propsAiFailureCode,PROPS_AI_DIAGNOSTIC_RELEASE} from "./failureCode";
import {isMissedPropsEarlyWindow} from "./schedule";
import {propsAiGenerationPool,propsAiTwoPhaseCompletionWindowMs} from "./completionWindow";
/** Invoked only by the existing sport-scoped prediction writer. Never owns a timer or member write. */
import type {SupabaseClient} from "@supabase/supabase-js";
import type {GamePacket,Sport} from "./evidenceContract";
import type {LivePropsGame} from "./liveSources";
import type {CapturedReviewWindow} from "./liveWindow";
import {propsAiSiteConfig,PROPS_AI_CONTROL_RELEASE} from "./siteConfig";
import {PropsAiStore,type PropsAiJob,type PropsAiReviewStore} from "./budget";
import {loadPropsCalendar,calendarWalletPlan,matchPropsCalendarGame,reconcilePropsCalendarDay} from "./calendar";
import {runPropsReview,type AcceptedGameReview} from "./reviewer";
import {selectSiteReview,siteAiDecisions,siteReviewCoverage,siteReviewQualification,type SiteAiDecision} from "./publication";
import {digest,instant,etDate} from "./evidence";
import {PROPS_AI_RELEASE,PROPS_AI_ACCEPTED_RELEASES,PROPS_AI_SELECTION_RELEASE,PROPS_AI_SCHEDULE_RELEASE,PROPS_AI_MIN_REVIEW_WINDOW_MS,PROPS_AI_MAX_PARTS} from "./releases";
import {NFL_PLAYER_PROPS_EMPTY_CURRENT_RELEASE} from '../services/football/nflPlayerPropsContract';
import {buildPropsSourceContextAudit,buildPropsSourceContextAuditSlate,type PropsSourceContextAudit} from './sourceContextAudit';
/** Purpose is diagnostic context only; it never creates a review or source read. */
export type PropsAiSourceLoadContext={purpose:"scheduled_review";job:PropsAiJob}|{purpose:"lock_authority"|"member_publication"};
export type SiteReviewResult={game:LivePropsGame;packet:GamePacket;decisions:SiteAiDecision[];authorityReview:AcceptedGameReview|null;observedAt:string};
type SiteCoverage={participationBlockedScopes:number;unresolvedSourceScopes:number;unresolvedExecutionContracts:number;gameId:string;players:number;withdrawalContextPlayers:number;reviewedPlayers:number;contextChangedPlayers:number;unreviewedScopes:number;eligiblePlayers:number;pricedPlayers:number;qualifiedLawPlayers:number;sourceDeclinedScopes:number;unqualifiedTailScopes:number;currentExecutionContracts:number;pricedExecutionContracts:number;unpricedExecutionContracts:number};
export type SiteReviewOutcome={status:string;games:SiteReviewResult[];findings:string[];coverage?:SiteCoverage[];newlyCompletedReviews?:number;sourceContextAudits?:ReturnType<typeof buildPropsSourceContextAuditSlate>};
const ACCEPTED_REVIEW_READ_LIMIT=256;
const record=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
/** Storage availability is distinct from review qualification. Preserve original
 * accepted values verbatim; never reparse an old law under current semantics.
 * A full bounded page cannot prove there is no omitted row; preserve unknown
 * authority rather than add a query or silently truncate. Unknown/malformed/
 * unsupported rows likewise cannot attest an empty review inventory. */
function acceptedReviewInventory(data:unknown,error:unknown):AcceptedGameReview[]|null{
  if(error!==null&&error!==undefined||!Array.isArray(data)||data.length>=ACCEPTED_REVIEW_READ_LIMIT)return null;
  const text=(value:unknown)=>typeof value==='string'&&value.length>0;
  const time=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const strings=(value:unknown)=>Array.isArray(value)&&value.every(item=>typeof item==='string');
  const reviews:AcceptedGameReview[]=[];
  for(const row of data){
    if(!record(row)||!record(row.result))return null;
    const review=row.result,evidence=review.inputEvidence;
    if(typeof review.release!=='string'||!(PROPS_AI_ACCEPTED_RELEASES as readonly string[]).includes(review.release)
      ||!text(review.gameId)||review.sourceGameId!==undefined&&!text(review.sourceGameId)
      ||!time(review.start)||!time(review.lock)||!time(review.cutoff)||review.issuedAt!==undefined&&!time(review.issuedAt)
      ||review.stage!=='early'&&review.stage!=='final'||!text(review.model)
      ||review.inputHash!==undefined&&!text(review.inputHash)
      ||!record(evidence)||evidence.encoding!=='gzip-base64'||!text(evidence.digest)
      ||!Number.isSafeInteger(evidence.bytes)||Number(evidence.bytes)<0||typeof evidence.data!=='string'
      ||!record(review.criticalContextHashes)||!Object.values(review.criticalContextHashes).every(value=>typeof value==='string')
      ||!record(review.marketScopes)||!Object.values(review.marketScopes).every(strings)
      ||!Array.isArray(review.partProvenance)||!review.partProvenance.every(record)
      ||!Array.isArray(review.players)||!review.players.every(player=>{
        if(!record(player)||!text(player.playerId))return false;
        const scopes=(review.marketScopes as Record<string,unknown>)[String(player.playerId)];
        return Array.isArray(scopes)&&Array.isArray(player.confidence)&&player.confidence.length===scopes.length
          &&player.confidence.every(value=>value===0||value===1||value===2)
          &&Array.isArray(player.exceptions)&&player.exceptions.length===scopes.length
          &&player.exceptions.every(value=>value===null||typeof value==='string')
          &&typeof player.assessment==='string'&&record(player.coverage)
          &&(player.law===null||record(player.law));
      }))return null;
    reviews.push(review as unknown as AcceptedGameReview);
  }
  return reviews;
}
export async function reviewPropsForSite(args:{client:SupabaseClient;sport:Sport;games:LivePropsGame[];writerRunId?:string;load:(game:LivePropsGame,window:CapturedReviewWindow,context?:PropsAiSourceLoadContext)=>Promise<GamePacket>|GamePacket;fetchImpl?:typeof fetch;clock?:()=>string;deadline?:number;onSourceAudit?:(audit:PropsSourceContextAudit)=>void|Promise<void>;onSourceReady?:(packet:GamePacket,review:AcceptedGameReview|null,observedAt:string,lookupAvailable:boolean)=>void|Promise<void>;onReviewObserved?:(packet:GamePacket,review:AcceptedGameReview|null,lookupAvailable:boolean)=>void|Promise<void>;onReviewReady?:(packet:GamePacket,review:AcceptedGameReview)=>void|Promise<void>}):Promise<SiteReviewOutcome>{
  const config=propsAiSiteConfig();
  // Counterfactual gate: zero database, calendar, provider, token-count or generation I/O.
  if(!config.integrated)return {status:"disabled",games:[],findings:[]};
  const clock=args.clock??(()=>new Date().toISOString()),now=clock(),deadline=args.deadline??Date.now()+250000,findings:string[]=[],results:SiteReviewResult[]=[];
  const coverage:SiteCoverage[]=[];
  let newlyCompletedReviews=0;
  // Private process classification only. A completed SQL job/count is not a
  // successful source handoff. Record only a callback actually awaited wholly
  // before its exact lock; this is not independent transaction-commit proof.
  const readyHandoffBeforeLock=new Map<string,number>();
  const sourceAudits=new Map<string,PropsSourceContextAudit>();
  const auditSource=async(packet:GamePacket,review:AcceptedGameReview|null,observedAt:string,lookupAvailable:boolean)=>{
    if(!args.onSourceAudit&&!review)return;
    let audit:PropsSourceContextAudit;
    try{audit=buildPropsSourceContextAudit({packet,review,observedAt,lookupAvailable});}
    catch(error){if(args.onSourceAudit)throw error;findings.push(`source_evidence_unavailable:${packet.sourceGameId??packet.gameId}:audit_unavailable`);return;}
    sourceAudits.set(audit.gameId,audit);await args.onSourceAudit?.(audit);
  };
  // Publication/lock handoff takes priority over private audit storage.
  const retainSource=async(packet:GamePacket,review:AcceptedGameReview|null,observedAt:string)=>{
    const audit=sourceAudits.get(packet.sourceGameId??packet.gameId);if(!audit||audit.currentPacketHash!==digest(packet))return;
    const evidence=await retainPropsSourceEvidence({client:args.client,writerRunId:args.writerRunId,packet,review,audit,observedAt});
    if(evidence.status==='unavailable')findings.push(`source_evidence_unavailable:${audit.gameId}:${evidence.reason}`);
  };
  const handoffWithEvidence=async(packet:GamePacket,review:AcceptedGameReview|null,observedAt:string,handoff:()=>Promise<void>)=>{
    try{await handoff();}finally{
      // Preserve the original publication exception, including unknown ACKs.
      // Valid actual evidence is still attempted after a failed handoff.
      try{await retainSource(packet,review,observedAt);}catch{findings.push(`source_evidence_unavailable:${packet.sourceGameId??packet.gameId}:retention_unavailable`);}
    }
  };
  const finish=(outcome:SiteReviewOutcome)=>{console.info(`PLAYER_PROPS_AI_SITE ${JSON.stringify({release:PROPS_AI_RELEASE,selectionRelease:PROPS_AI_SELECTION_RELEASE,scheduleRelease:PROPS_AI_SCHEDULE_RELEASE,diagnosticsRelease:PROPS_AI_DIAGNOSTIC_RELEASE,sport:args.sport,status:outcome.status,newlyCompletedReviews,reviewedGames:outcome.games.filter(g=>g.authorityReview&&g.packet.sourceOfferSetStatus!=='empty').length,sourceGames:outcome.games.length,coverage:outcome.coverage,findings:outcome.findings.slice(0,16)})}`);return args.onSourceAudit?{...outcome,newlyCompletedReviews,sourceContextAudits:buildPropsSourceContextAuditSlate([...sourceAudits.values()])}:{...outcome,newlyCompletedReviews};};
  const store=new PropsAiStore(args.client);
  try{
    const control=await args.client.from("player_props_ai_control").select("release,paid_enabled").eq("singleton",true).single();
    if(control.error)throw new Error("database_installation_required");
    const paid=config.paid&&Boolean(config.key)&&control.data?.paid_enabled===true&&control.data?.release===PROPS_AI_CONTROL_RELEASE&&Boolean(args.writerRunId);
    // Retained results can render with paid runs off. No calendar HTTP/funding is needed to do so.
    let calendar:Awaited<ReturnType<typeof loadPropsCalendar>>|null=null;
    if(paid&&deadline-Date.now()>40000){
      calendar=await loadPropsCalendar(args.client,now.slice(0,7),now,args.fetchImpl,deadline,clock);
      const currentGames=args.games.filter(g=>etDate(g.start)===etDate(clock())&&instant(g.start)-3600000>instant(clock()));
      const refreshed=await reconcilePropsCalendarDay({client:args.client,calendar,sport:args.sport,games:currentGames,writerRunId:args.writerRunId!,now:clock(),clock,fetchImpl:args.fetchImpl,deadline});
      calendar=refreshed.calendar;findings.push(...refreshed.findings);
      const plan=await store.plan(calendarWalletPlan(calendar,clock()),calendar);
      if(!plan.funded){findings.push(`ai_unavailable:${plan.reason??"month_not_funded"}`);calendar=null;}
      await store.reap();
    }else if(paid){
      const checkedAt=clock();
      if(args.games.some(g=>etDate(g.start)===etDate(checkedAt)&&instant(g.start)-3600000>instant(checkedAt))){
        // Inventory was not read. Do not infer no due slots from native/source
        // success, or invent a known failed review. This adds no request.
        findings.push("review_deferred_writer_inventory_deadline");
      }
    }
    const generationSlot=propsAiGenerationPool(16),workAdmission=propsAiWorkAdmission(16),gameAdmission=workAdmission.game;
    const active=args.games.filter(g=>etDate(g.start)===etDate(now)&&instant(g.start)-3600000>instant(clock()));
    const latestForPacket=(packet:GamePacket,reviews:AcceptedGameReview[],at:string)=>reviews.filter(r=>(r.sourceGameId??r.gameId)===packet.gameId&&instant(r.start)===instant(packet.start)&&instant(r.lock)===instant(packet.lock)&&r.issuedAt&&instant(r.issuedAt)<=instant(at)&&instant(r.issuedAt)<instant(packet.lock)).sort((a,b)=>Number(b.stage==="final")-Number(a.stage==="final")||instant(b.issuedAt!)-instant(a.issuedAt!))[0]??null;
    // The NFL writer can bind its actual fresh native construction to the exact
    // pre-generation source packet. This adds no provider/model/count request.
    const capturedPackets=new Map<string,GamePacket>();
    const localCompleted=new Map<string,{packet:GamePacket;review:AcceptedGameReview}>();
    let priorAccepted:AcceptedGameReview[]=[],initialLookupSucceeded=false;
    if(args.onSourceReady){
      const initial=await args.client.from("player_props_ai_reviews").select("result").eq("sport",args.sport).eq("state","completed").gte("scheduled_start",now.slice(0,10)).order("completed_at",{ascending:false}).limit(ACCEPTED_REVIEW_READ_LIMIT);
      const original=acceptedReviewInventory(initial.data,initial.error);
      if(original===null)findings.push("lock_prior_authority_unavailable");
      priorAccepted=original??[];initialLookupSucceeded=original!==null;
    }
    const nativeByFundedId=new Map<string,LivePropsGame>();
    if(calendar)for(const g of active){try{nativeByFundedId.set(matchPropsCalendarGame(calendar,args.sport,g).id,g);}catch{findings.push(`calendar_identity_unavailable:${g.id}`);}}
    let pendingJobs:PropsAiJob[]=[],pendingInventoryAvailable=true;
    if(paid&&calendar&&nativeByFundedId.size){
      // Read the bounded existing logical slots, including a final that can
      // become due while an earlier source cohort is running. Actual-clock
      // admission below and the claim RPC still refuse any not-yet-due job.
      const pendingBound=nativeByFundedId.size*2;
      const due=await args.client.from("player_props_ai_reviews").select("*").eq("sport",args.sport).eq("state","pending").in("game_id",[...nativeByFundedId.keys()]).order("due_at",{ascending:true}).limit(pendingBound+1);
      if(due.error||!Array.isArray(due.data)||due.data.length>pendingBound){
        pendingInventoryAvailable=false;findings.push(due.error?"due_review_read_failed":"pending_review_inventory_exceeds_two_slots_per_game","ai_operational_fallback_keep_independent");
      }else pendingJobs=due.data.sort((a,b)=>instant(a.lock_at)-instant(b.lock_at)||instant(a.due_at)-instant(b.due_at));
    }
    const lockOf=(game:LivePropsGame)=>instant(game.start)-3600000;
    const originalCohorts=[...new Set(active.map(lockOf))].sort((a,b)=>a-b).map(lock=>active.filter(game=>lockOf(game)===lock));
    const dueNow=(job:PropsAiJob)=>job.state==='pending'&&instant(job.due_at)<=instant(clock())&&instant(job.lock_at)>instant(clock())&&!isMissedPropsEarlyWindow(job.stage,job.lock_at,clock());
    const preparationReserve=propsAiTwoPhaseCompletionWindowMs(1)+10000;
    const sourceWindow=(job:PropsAiJob)=>dueNow(job)&&instant(job.lock_at)-instant(clock())>preparationReserve&&deadline-Date.now()>preparationReserve;
    // A pending slot that can become due anywhere in this bounded invocation
    // retains its earlier cohort priority. Only genuinely source-only prefixes
    // move behind the next due source's own ACK/count start; all remain inside
    // the same/protected-earlier-lock paid fence.
    const invocationEnd=instant(clock())+Math.max(0,deadline-Date.now());
    const potentiallyDue=new Set(pendingJobs.filter(job=>job.state==='pending'&&instant(job.due_at)<=invocationEnd&&instant(job.lock_at)>instant(clock())&&!isMissedPropsEarlyWindow(job.stage,job.lock_at,clock()))
      .map(job=>nativeByFundedId.get(job.game_id)?.id).filter((id):id is string=>id!==undefined));
    // A future source-only game cannot need a paid slot during this invocation,
    // and its first lock is beyond the paid deadline plus two largest existing
    // complete review windows reserved for awaited source cleanup. Its source still settles in this same sport lease.
    const protectedSourceEnd=invocationEnd+2*propsAiTwoPhaseCompletionWindowMs(PROPS_AI_MAX_PARTS)+10000;
    const cohorts=propsPreparationCohorts(originalCohorts,potentiallyDue,game=>lockOf(game)>protectedSourceEnd);
    const awaitingSourceIds=new Set<string>();
    const locallyTerminal=new Set<string>(),futureAfterFence=new Set<string>();
    const hasEarlierDue=(job:PropsAiJob)=>pendingJobs.some(other=>{
      const native=nativeByFundedId.get(other.game_id);
      return (futureAfterFence.has(other.job_key)||awaitingSourceIds.has(native?.id??''))&&!locallyTerminal.has(other.job_key)&&instant(other.lock_at)<instant(job.lock_at)&&sourceWindow(other)&&native&&!sourceFailed.has(native.id)&&capturedPackets.get(native.id)?.sourceOfferSetStatus!=='empty';
    });
    // Bind the existing authoritative store, checking priority at the actual
    // claim boundary after counts, whole-game admission and source hashing.
    // A prior source fence may finish before an earlier FINAL becomes due.
    const priorityStore=(job:PropsAiJob):PropsAiReviewStore=>({
      claim:(...args)=>hasEarlierDue(job)?Promise.resolve({claimed:false,reason:'earlier_due_review_priority'}):store.claim(...args),
      send:(...args)=>store.send(...args),receipt:(...args)=>store.receipt(...args),fallback:(...args)=>store.fallback(...args),finish:(...args)=>store.finish(...args),
    });
    const sourcePackets=new Map<string,GamePacket>(),sourceFailed=new Set<string>();
    let selectedJobs=0;
    for(const {games:cohort,deferredSourceIds,afterReview=[]} of cohorts){
      for(const game of afterReview){awaitingSourceIds.add(game.id);for(const job of pendingJobs)if(nativeByFundedId.get(job.game_id)?.id===game.id)futureAfterFence.add(job.job_key);}
      const cohortIds=new Set(cohort.map(g=>g.id)),cohortJobs=pendingJobs.filter(job=>cohortIds.has(nativeByFundedId.get(job.game_id)?.id??''));
      // Counts may overlap deferred earlier source-only and same-lock handoffs,
      // only after the game's own exact scheduled source/withdrawal has been acknowledged.
      // Every paid claim remains below the complete-cohort source fence.
      const pendingLocks=cohortJobs.filter(job=>instant(job.lock_at)>instant(clock())&&!isMissedPropsEarlyWindow(job.stage,job.lock_at,clock())).map(job=>instant(job.lock_at));
      let countDeadline=Math.min(deadline,Date.now()+(Math.min(...pendingLocks)-instant(clock())))-preparationReserve;
      const countAbort=new AbortController();
      let detachTimeout=()=>{};
      const armCountDeadline=()=>{
        detachTimeout();
        const remaining=Math.ceil(countDeadline-Date.now());
        if(remaining<=0){countAbort.abort(new Error("input_count_deadline_exhausted"));return;}
        const timeout=AbortSignal.timeout(remaining);
        const abort=()=>countAbort.abort(timeout.reason);
        timeout.addEventListener("abort",abort,{once:true});
        detachTimeout=()=>timeout.removeEventListener("abort",abort);
      };
      armCountDeadline();
      const pendingCounts=new Set<Promise<number>>();
      const preparationLimit=Math.max(0,16-selectedJobs);
      type Prepared={job:PropsAiJob;countAbort:AbortController;source:GamePacket;sourcePacket:GamePacket;fundedPacket:GamePacket;parts:ReturnType<typeof prepareReviewParts>};
      const prepared=new Map<string,Prepared>();
      const retireClosedPreparations=()=>{
        for(const entry of prepared.values())if(!dueNow(entry.job))entry.countAbort.abort(new Error('actual_review_window_closed'));
      };
      const startPreparation=(job:PropsAiJob,packet:GamePacket)=>{
        retireClosedPreparations();
        const prior=prepared.get(job.job_key);
        if(prior){if(prior.source!==packet)throw Error('scheduled_source_preparation_conflict');return true;}
        // At most two original logical slots per game, and at most16 games.
        // Retired early work cannot consume a newly due final's logical slot;
        // its real queued/in-flight work still drains through the same16 pool.
        const livePreparations=[...prepared.values()].filter(entry=>dueNow(entry.job)&&!entry.countAbort.signal.aborted).length;
        if(prepared.size>=Math.min(cohortJobs.length,32)||livePreparations>=preparationLimit||!sourceWindow(job)||countAbort.signal.aborted)return false;
        if(packet.sourceOfferSetStatus==='empty'&&(packet.sport==='nba'||packet.sport==='nfl'&&packet.sourceInputRelease===NFL_PLAYER_PROPS_EMPTY_CURRENT_RELEASE))return false;
        const native=nativeByFundedId.get(job.game_id)!;
        // Own one exact preparation snapshot. A later source/publication
        // callback cannot mutate bytes whose count is already in flight.
        const sourcePacket=structuredClone(packet);
        const fundedPacket={...sourcePacket,sourceGameId:native.id,gameId:job.game_id};
        const ownCounts=new Set<Promise<number>>(),ownAbort=new AbortController();
        const parts=(async()=>{try{return await prepareReviewParts(fundedPacket,{key:config.key,fetchImpl:args.fetchImpl,onCountStage:parts=>{
          if(!dueNow(job)||ownAbort.signal.aborted)throw new Error("actual_review_window_closed");
          const stageDeadline=Math.min(deadline,Date.now()+instant(job.lock_at)-instant(clock()))-propsAiTwoPhaseCompletionWindowMs(parts)-10000;
          // An already infeasible larger game stays pending; it must not
          // cancel a sibling whose smaller complete window still fits.
          if(stageDeadline<=Date.now())throw new Error("input_count_deadline_exhausted");
          if(stageDeadline<countDeadline){countDeadline=stageDeadline;armCountDeadline();}
          if(countAbort.signal.aborted||countDeadline<=Date.now())throw new Error("input_count_deadline_exhausted");
        },count:(_part,_model,request)=>{
          // The API checks remaining time after this callback leaves the
          // shared pool, so waiting cannot start a late count request.
          const pending=workAdmission.count(()=>{
            if(!dueNow(job)||ownAbort.signal.aborted)throw new Error('actual_review_window_closed');
            return countAiInput(request,{key:config.key,fetchImpl:args.fetchImpl,deadline:()=>countDeadline,signal:AbortSignal.any([countAbort.signal,ownAbort.signal])});
          });
          ownCounts.add(pending);void pending.then(()=>ownCounts.delete(pending),()=>ownCounts.delete(pending));
          pendingCounts.add(pending);void pending.then(()=>pendingCounts.delete(pending),()=>pendingCounts.delete(pending));return pending;
        }});}finally{
          // A rejected partition can leave counts queued/in flight. Drain
          // THIS game's exact requests before reserving its paid wave.
          while(ownCounts.size)await Promise.allSettled([...ownCounts]);
        }})();
        prepared.set(job.job_key,{job,countAbort:ownAbort,source:packet,sourcePacket,fundedPacket,parts});
        // Observe an early rejection now; the exact original rejection is still
        // awaited/reported after the paid fence, never silently retried.
        void parts.catch(()=>{});
        return true;
      };
      let captureAfterReview:((game:LivePropsGame)=>Promise<void>)|null=null;
      try{
      const capture=async(game:LivePropsGame,job?:PropsAiJob)=>{
        // Future scheduled inputs and their current authority use the same UTC
        // spelling. Keep the persisted job and all historical input bytes exact.
        const packet=await args.load(game,{gameId:game.id,stage:job?.stage??"final",cutoff:clock(),lock:new Date(job?instant(job.lock_at):lockOf(game)).toISOString()},job?{purpose:"scheduled_review",job}:{purpose:"lock_authority"});
        const observedAt=clock(),latest=latestForPacket(packet,priorAccepted,observedAt);capturedPackets.set(game.id,packet);
        await handoffWithEvidence(packet,latest,observedAt,async()=>{await auditSource(packet,latest,observedAt,initialLookupSucceeded);await args.onSourceReady?.(packet,latest,observedAt,initialLookupSucceeded);});
        if(job){sourcePackets.set(job.job_key,packet);startPreparation(job,packet);}
      };
      captureAfterReview=game=>capture(game);
      // Attempt every same/protected-earlier-lock game's actual source/withdrawal handoff
      // before this cohort can claim money. Later-lock native refreshes cannot
      // consume an urgent final's preparation window. A failed unrelated game
      // preserves its own LKG and cannot cascade into healthy game demotions.
      // Prepare still-pending due games first in this preparation cohort.
      // Previously completed siblings still receive every source/withdrawal
      // handoff before a paid claim, but cannot starve an untouched rescue slot.
      const urgentSourceIds=new Set(cohortJobs.filter(sourceWindow).map(job=>nativeByFundedId.get(job.game_id)!.id));
      const sourceOrder=[...cohort.filter(game=>urgentSourceIds.has(game.id)),...cohort.filter(game=>!urgentSourceIds.has(game.id))];
      for(const game of sourceOrder){
        const job=cohortJobs.find(j=>nativeByFundedId.get(j.game_id)?.id===game.id&&sourceWindow(j));
        if(!args.onSourceReady&&!job)continue;
        try{
          if(lockOf(game)<=instant(clock()))throw new Error("source_window_closed");
          await capture(game,job);
        }catch(error){sourceFailed.add(game.id);findings.push(`lock_source_unavailable:${game.id}:${propsAiFailureCode(error)}`);}
      }
      // Remember slots whose source fence passed before their eligibility.
      // A later count/admission wait must not purchase ahead of a newly due,
      // viable earlier slot. Already attempted failed/unpreparable sources
      // remain independent and cannot cascade a healthy later game into hold.
      for(const job of cohortJobs)if(instant(job.due_at)>instant(clock()))futureAfterFence.add(job.job_key);
      // Refuse a later paid wave if an unexpected clock advance made an earlier
      // deferred slot due. No invented clock, replay, source omission or priority
      // bypass: counts drain in finally and the untouched slots remain pending.
      if(pendingJobs.some(job=>deferredSourceIds.has(nativeByFundedId.get(job.game_id)?.id??'')&&dueNow(job))){
        findings.push('review_preparation_deferred_earlier_slot_became_due');continue;
      }
      if(!paid||!calendar||!cohortJobs.length)continue;
      if(cohortJobs.some(job=>instant(job.due_at)<=instant(clock())&&isMissedPropsEarlyWindow(job.stage,job.lock_at,clock()))&&!findings.includes("early_window_missed_final_only"))findings.push("early_window_missed_final_only");
      const runnable=cohortJobs.filter(dueNow),batch=runnable.slice(0,Math.max(0,16-selectedJobs));
      if(runnable.length>batch.length)findings.push("review_deferred_writer_game_bound");
      selectedJobs+=batch.length;
      if(!batch.length)continue;
      if(deadline-Date.now()<PROPS_AI_MIN_REVIEW_WINDOW_MS){findings.push("review_deferred_writer_deadline");continue;}
      // A final may have become due during these awaited source callbacks.
      // Capture that exact scheduled packet and complete its own source handoff
      // before its own count can start; never relabel an earlier packet's cutoff.
      for(const job of batch){
        const native=nativeByFundedId.get(job.game_id)!;
        if(sourcePackets.has(job.job_key)||sourceFailed.has(native.id)||!sourceWindow(job))continue;
        try{await capture(native,job);}catch(error){sourceFailed.add(native.id);findings.push(`source_or_review_unavailable:${native.id}:${propsAiFailureCode(error)}`);}
      }
      const preparable=batch.filter(job=>(prepared.has(job.job_key)||sourceWindow(job))&&sourcePackets.has(job.job_key)&&!sourceFailed.has(nativeByFundedId.get(job.game_id)!.id));
      for(const job of batch.filter(job=>!preparable.includes(job)))findings.push(`review_preparation_deferred_lock:${job.game_id}`);
      if(!preparable.length){findings.push("review_preparation_deferred_deadline");continue;}
        await Promise.all(preparable.map(async job=>{
          const native=nativeByFundedId.get(job.game_id)!;
          try{
            // Recheck the actual boundary after all cohort source hooks. The
            // archived scheduled input is the exact source already observed.
            if(!dueNow(job))throw new Error("actual_review_window_closed");
            const captured=sourcePackets.get(job.job_key)!;
            const source=prepared.get(job.job_key)?.sourcePacket??captured;
            if(source.sourceOfferSetStatus==='empty'&&(source.sport==='nba'||source.sport==='nfl'&&source.sourceInputRelease===NFL_PLAYER_PROPS_EMPTY_CURRENT_RELEASE)){findings.push(`review_deferred_empty_current_offers:${native.id}`);return null;}
            if(!startPreparation(job,captured))throw Error('input_count_deadline_exhausted');
            const own=prepared.get(job.job_key)!;
            const parts=await own.parts,fundedPacket=own.fundedPacket,packet=own.sourcePacket;
            const result=await runPropsReview({packet:fundedPacket,job,store:priorityStore(job),key:config.key,writerRunId:args.writerRunId!,generationSlot,gameAdmission,prepare:async()=>parts,preferStronger:job.stage==="final"&&packet.players.some(p=>p.missing.length>0),fetchImpl:args.fetchImpl,clock,deadline});
            if(result.status==='completed'||result.status==='failed')locallyTerminal.add(job.job_key);
            if(result.status==="completed"&&"review" in result&&result.review){newlyCompletedReviews++;const completed=result.review;localCompleted.set(native.id,{packet,review:completed});const observedAt=clock();await handoffWithEvidence(packet,completed,observedAt,async()=>{await auditSource(packet,completed,observedAt,true);await args.onReviewObserved?.(packet,completed,true);if(args.onReviewReady){const before=instant(clock());await args.onReviewReady(packet,completed);const acknowledged=instant(clock()),lockAt=instant(packet.lock);if(before<lockAt&&acknowledged<lockAt)readyHandoffBeforeLock.set(native.id,lockAt);}});}
            if(result.status!=="completed")findings.push(`review_unavailable:${native.id}:${"reason" in result?result.reason:result.status}`);
          }catch(error){findings.push(`source_or_review_unavailable:${native.id}:${propsAiFailureCode(error)}`);}
        }));
      }finally{
        // A skipped/closed slot must not leave queued or orphan counts crossing
        // into a later cohort or outside this existing leased writer.
        detachTimeout();countAbort.abort(new Error('input_count_preparation_closed'));
        for(const entry of prepared.values())entry.countAbort.abort(new Error('input_count_preparation_closed'));
        await Promise.allSettled([...prepared.values()].map(entry=>entry.parts));
        while(pendingCounts.size)await Promise.allSettled([...pendingCounts]);
        // No source is dropped, backgrounded or left outside the existing lease.
        // These games have no due slot in the paid invocation and no near lock.
        for(const game of afterReview){
          if(!args.onSourceReady){awaitingSourceIds.delete(game.id);continue;}
          try{if(lockOf(game)<=instant(clock()))throw new Error('source_window_closed');if(!captureAfterReview)throw new Error('source_capture_unavailable');await captureAfterReview(game);}
          catch(error){sourceFailed.add(game.id);findings.push(`lock_source_unavailable:${game.id}:${propsAiFailureCode(error)}`);}
          finally{awaitingSourceIds.delete(game.id);}
        }
      }
    }
    // Native source identity is stored in each accepted result; avoids fragile cross-provider IDs in readers.
    const rows=await args.client.from("player_props_ai_reviews").select("result").eq("sport",args.sport).eq("state","completed").gte("scheduled_start",now.slice(0,10)).order("completed_at",{ascending:false}).limit(ACCEPTED_REVIEW_READ_LIMIT);
    const original=acceptedReviewInventory(rows.data,rows.error);
    if(original===null){
      findings.push("accepted_review_read_failed_use_trusted_local");
      if(!initialLookupSucceeded&&active.some(game=>!localCompleted.has(game.id))&&!findings.includes("lock_prior_authority_unavailable"))findings.push("lock_prior_authority_unavailable");
    }
    const loaded=original??priorAccepted;
    const accepted=[...new Map([...loaded,...[...localCompleted.values()].map(v=>v.review)].map(r=>[`${r.sourceGameId??r.gameId}|${r.stage}|${r.inputHash??r.inputEvidence.digest}`,r])).values()];
    const lookupAvailable=(gameId:string)=>original!==null||initialLookupSucceeded||localCompleted.has(gameId);
    for(const game of active){
      try{
        const packet=await args.load(game,{gameId:game.id,stage:"final",cutoff:clock(),lock:new Date(instant(game.start)-3600000).toISOString()},{purpose:"member_publication"});
        const observedAt=clock();
        const latest=latestForPacket(packet,accepted,observedAt);
        await handoffWithEvidence(packet,latest,observedAt,async()=>{await auditSource(packet,latest,observedAt,lookupAvailable(game.id));await args.onReviewObserved?.(packet,latest,lookupAvailable(game.id));});
        const review=selectSiteReview(packet,accepted,observedAt);
        const players=packet.sourceOfferSetStatus==='empty'?[]:siteReviewCoverage(packet,latest,clock()),decisions=review?siteAiDecisions(packet,review,clock()):[];
        coverage.push({gameId:game.id,players:players.length,withdrawalContextPlayers:packet.sourceOfferSetStatus==='empty'?packet.players.length:0,reviewedPlayers:players.filter(p=>p.reviewed).length,
          contextChangedPlayers:players.filter(p=>p.reviewed&&!p.contextCurrent).length,
          unreviewedScopes:players.reduce((n,p)=>n+p.unreviewedMarkets.length,0),
          eligiblePlayers:packet.sourceOfferSetStatus==='empty'?0:players.filter(p=>p.markets.length>0).length,pricedPlayers:new Set(decisions.map(c=>c.playerId)).size,
          ...siteReviewQualification(packet,latest,clock(),15*60000,decisions)});
        results.push({game,packet,decisions,authorityReview:latest,observedAt});
      }catch(error){const lockAt=instant(game.start)-3600000;
        const postlockReady=instant(clock())>=lockAt&&readyHandoffBeforeLock.get(game.id)===lockAt;
        findings.push(`${postlockReady?'current_source_reload_unavailable_after_ready_lock':'current_source_unavailable'}:${game.id}:${propsAiFailureCode(error)}`);const packet=localCompleted.get(game.id)?.packet??capturedPackets.get(game.id);if(packet){const observedAt=clock(),latest=latestForPacket(packet,accepted,observedAt);
          // A captured packet is not a successful current reload. Unknown
          // prelock source authority must reach the writer before a sibling
          // advances the common header; it may not publish native or AI fallback.
          if(postlockReady)await handoffWithEvidence(packet,latest,observedAt,async()=>{await auditSource(packet,latest,observedAt,lookupAvailable(game.id));await args.onReviewObserved?.(packet,latest,true);});
          else await args.onReviewObserved?.(packet,latest,false);
          results.push({game,packet,decisions:[],authorityReview:latest,observedAt});}}

    }
    return finish({status:paid?(pendingInventoryAvailable?"active":"unavailable"):"paid_disabled",games:results,findings,coverage});
  }catch{return finish({status:"unavailable",games:[],findings:[...findings,"ai_operational_fallback_keep_independent"]});}
}
