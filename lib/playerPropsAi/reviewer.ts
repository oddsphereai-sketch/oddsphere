import {createHash} from "node:crypto";
import {finalizeAcceptedPropsReview} from "./finalization";
import {OriginalPartActorAdmission,type ActorAdmissionProposal} from "./actorAdmission";
import {reviewCorrectionFeedback} from './reviewCorrectionFeedback';
import {correctionActorIds,withPendingActorScope,correctionScopeFittingReceipt} from './correctionActorScope';
import {acceptedResponseEvidence} from "./responseEvidence";
import {physicalLawFindings} from "./physicalDiagnostics";
import {failureEvidence} from "./failureEvidence";
import {isMissedPropsEarlyWindow} from "./schedule";
import {propsAiCompletionWindowMs,propsAiTwoPhaseCompletionWindowMs,propsAiGenerationPool} from "./completionWindow";
import type {PropsAiGameAdmission} from "./gameAdmission";
import { gzipSync } from "node:zlib";
import type { GamePacket } from "./evidenceContract";
import { digest, invariant, instant, etDate } from "./evidence";
import { verifiedUsageMicroUsd, type PropsAiJob, type PropsAiReviewStore } from "./budget";
import { jointReviewRequest, parseJointReview } from "./request";
import { countAiInput, generateAiReview,serializeAiRequest, structuredAiText, AiGenerationError, AiRequestNotStartedError, responseModelIdentity, responseTierIdentity, responseReferenceIdentity } from "./openai";
import { prepareReviewParts,countedPropsPrimaryRequest } from "./partitions";
import {criticalContextHashes} from "./criticalContext";
import {PROPS_AI_WIRE_RELEASE} from "./scenarioCoordinates";
import { PROPS_AI_MAX_OUTPUT_PER_REQUEST, PROPS_AI_PART_CONCURRENCY, PROPS_AI_PRIMARY_MODEL, PROPS_AI_STRONG_MODEL, PROPS_AI_RELEASE, PROPS_AI_ACCEPTED_RELEASES, type PropsAiModel } from "./releases";

type PreparedPart = Awaited<ReturnType<typeof prepareReviewParts>>[number];
type PartProvenance = { part:number; phase:number; model:PropsAiModel; requestedTier:string; actualTier:string; responseId:string; playerIds:string[]; correctionReason?:string;correctionText?:string;wireHash?:string;requestHash?:string;partInputHash?:string;wireRelease?:string;actorAdmissionRelease?:string;actorHashes?:Record<string,{rawActorHash:string;canonicalHash:string}> };
export type AcceptedGameReview = { release: (typeof PROPS_AI_ACCEPTED_RELEASES)[number]; gameId: string; start: string; lock: string; cutoff: string;
  criticalContextHashes:Record<string,string>;
  marketScopes:Record<string,string[]>;
  sourceGameId?:string;
  model: string; partProvenance:PartProvenance[]; stage: "early" | "final"; issuedAt?: string; inputHash?: string;
  players:Array<Omit<ReturnType<typeof parseJointReview>["players"][number],"sourceDeclinedMarkets">&{sourceDeclinedMarkets?:string[]}>;
  inputEvidence: { encoding: "gzip-base64"; digest: string; bytes: number; data: string } };
export async function runPropsReview(args: { packet: GamePacket; job: PropsAiJob; store: PropsAiReviewStore; key: string;
  preferStronger: boolean; writerRunId:string; fetchImpl?: typeof fetch; clock?: () => string; deadline?: number;
  gameAdmission?:PropsAiGameAdmission;generationSlot?:<T>(run:()=>Promise<T>)=>Promise<T>; prepare?:()=>Promise<PreparedPart[]>; countStrong?:(part:PreparedPart)=>Promise<number> }) {
  const clock = args.clock ?? (() => new Date().toISOString()), deadline = args.deadline ?? Date.now() + 250000;
  const earlyWindowClosed=()=>isMissedPropsEarlyWindow(args.job.stage,args.packet.lock,clock());
  if(args.job.state!=="pending")return {status:"skipped",reason:"not_pending"};
  invariant(args.job.game_id === args.packet.gameId && args.job.sport===args.packet.sport && instant(args.job.scheduled_start) === instant(args.packet.start) && instant(args.job.lock_at)===instant(args.packet.lock) && args.job.stage === args.packet.stage && args.job.game_day===etDate(args.packet.start), "job_input_identity_mismatch");
  invariant(instant(clock()) < instant(args.packet.lock) && instant(args.packet.cutoff) <= instant(clock()), "input_outside_actual_review_window");
  if(isMissedPropsEarlyWindow(args.job.stage,args.packet.lock,clock()))return {status:"skipped",reason:"early_window_closed_final_only"};
  const globalSlot=args.generationSlot??(async <T>(run:()=>Promise<T>)=>run()),localSlot=propsAiGenerationPool(PROPS_AI_PART_CONCURRENCY);
  const slot=<T>(run:()=>Promise<T>)=>localSlot(()=>globalSlot(run));
  const parts = await (args.prepare?.() ?? prepareReviewParts(args.packet, { key: args.key, fetchImpl: args.fetchImpl, count:(_packet,_model,request)=>slot(()=>countAiInput(request,args)) }));
  invariant(digest(parts.flatMap(p=>p.packet.players.map(p=>p.id)).sort())===digest(args.packet.players.map(p=>p.id).sort()),"partition_player_coverage_mismatch");
  const releaseGame=await (args.gameAdmission?.(parts.length)??Promise.resolve(()=>{}));
  let admissionReleased=false;
  const releaseAdmission=()=>{if(!admissionReleased){admissionReleased=true;releaseGame();}};
  try{
  const preferStronger=args.preferStronger&&args.job.stage==="final";
  // Optional stronger-model counting must not consume the primary review's
  // complete generation/publication window while holding whole-game admission.
  const strongCountDeadline=Date.now()+Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))-propsAiTwoPhaseCompletionWindowMs(parts.length)-10000;
  const requests = await Promise.all(parts.map(async part=>({input_tokens:part.inputTokens,max_output_tokens:PROPS_AI_MAX_OUTPUT_PER_REQUEST,
    strong_input_tokens:preferStronger ? await slot(async()=>{invariant(Date.now()<strongCountDeadline,"optional_strong_count_window_closed");const count=await(args.countStrong?.(part)??countAiInput(jointReviewRequest(part.packet,PROPS_AI_STRONG_MODEL,PROPS_AI_MAX_OUTPUT_PER_REQUEST),{key:args.key,fetchImpl:args.fetchImpl,deadline:strongCountDeadline}));invariant(Date.now()<=strongCountDeadline,"optional_strong_count_window_closed");return count;}).catch(()=>null) : null})));
  if(Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))<propsAiTwoPhaseCompletionWindowMs(parts.length)) return {status:"skipped",reason:"insufficient_completion_window"};
  if(isMissedPropsEarlyWindow(args.job.stage,args.packet.lock,clock()))return {status:"skipped",reason:"early_window_closed_final_only"};
  // Reuse each exact counted primary wire, or compile legacy prepared parts
  // before claiming money. The original
  // R67 primary request differs between permitted models only by its model field;
  // source, instructions, schema and output allowance remain byte-identical.
  const primaryRequests=parts.map(part=>countedPropsPrimaryRequest(part,PROPS_AI_PRIMARY_MODEL)??jointReviewRequest(part.packet,PROPS_AI_PRIMARY_MODEL,PROPS_AI_MAX_OUTPUT_PER_REQUEST));
  const sourcePacketJson=JSON.stringify(args.packet);
  const inputHash = digest(args.packet);
  // Retain the exact bounded original before money is claimed. A source whose
  // mandatory immutable evidence cannot fit stays pending, never a paid failure.
  const sourcePacketBytes=Buffer.byteLength(sourcePacketJson);
  if(sourcePacketBytes>16_000_000)return {status:"skipped",reason:"immutable_input_evidence_bound_exceeded"};
  const immutableInput=gzipSync(sourcePacketJson);
  if(immutableInput.byteLength>2_000_000)return {status:"skipped",reason:"immutable_input_evidence_bound_exceeded"};
  // Large exact source serialization/hash work is part of preparation too.
  // A deferred job stays pending and may use its same ordinary slot later.
  if(Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))<propsAiTwoPhaseCompletionWindowMs(parts.length)) return {status:"skipped",reason:"insufficient_completion_window"};
  if(earlyWindowClosed())return {status:"skipped",reason:"early_window_closed_final_only"};
  const claimed = await args.store.claim(args.job.job_key, inputHash, requests, preferStronger,args.writerRunId);
  if (!claimed.claimed) return { status: "skipped", reason: claimed.reason };
  const job = claimed.job!, token = claimed.token!;
  const responseReferences=new Set<string>();
  const accepted=new Map<number,ReturnType<typeof parseJointReview>>(),provenance=new Map<number,PartProvenance>();
  let phase=1, pending=parts.map((_,i)=>i), failure="unknown_review_failure";
  const feedback=new Map<number,string>(),feedbackTexts=new Map<number,string>();
  const actorAdmissions=new Map<number,OriginalPartActorAdmission>(),actorProvenance=new Map<number,PartProvenance[]>();
  const sha=(text:string)=>createHash("sha256").update(text,"utf8").digest("hex");
  try {
    // A claim acknowledgement can arrive after the final-only boundary. Close
    // its unused escrow rather than purchasing a late early request.
    invariant(!earlyWindowClosed(),"early_window_closed_final_only");
    // The claim RPC can consume the last admission cushion. Recheck the whole
    // game before any send; a later wave cannot rescue an unsent earlier wave.
    invariant(Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))>=propsAiTwoPhaseCompletionWindowMs(parts.length),"review_completion_window_exhausted");
    while(phase<=2){
      const failures:{index:number;reason:string;known:boolean}[]=[];
      // Correction feedback is available only after primary results. Compile the
      // whole remaining phase before any send in that phase, then recheck its
      // complete window. Never spend early siblings while later parts compile.
      const phaseRequests=new Map(pending.map(index=>[index,phase===1?primaryRequests[index]:jointReviewRequest(parts[index].packet,PROPS_AI_PRIMARY_MODEL,PROPS_AI_MAX_OUTPUT_PER_REQUEST,feedback.get(index),feedbackTexts.get(index))]));
      invariant(Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))>=(phase===1?propsAiTwoPhaseCompletionWindowMs(parts.length):propsAiCompletionWindowMs(pending.length)),"review_completion_window_exhausted");
      // Whole-player parts retain every market. Successful parts are never regenerated.
      for(let offset=0;offset<pending.length;offset+=PROPS_AI_PART_CONCURRENCY){
        const results=await Promise.allSettled(pending.slice(offset,offset+PROPS_AI_PART_CONCURRENCY).map(index=>slot(async()=>{
          // Sample inside the acquired slot: another game/wave may have kept
          // this part queued until the early window closed.
          invariant(!earlyWindowClosed(),"early_window_closed_final_only");
          const part=parts[index];
          // One request may use spare time, but cannot consume another wave or
          // the already funded correction. Sample again after send/serialization
          // so delayed acknowledgements never dispatch a doomed paid primary.
          const futureWaves=Math.ceil(Math.max(0,pending.length-offset-PROPS_AI_PART_CONCURRENCY)/PROPS_AI_PART_CONCURRENCY);
          const remainingWindow=()=>{
            const correctionParts=parts.length-accepted.size;
            const reserved=30_000+futureWaves*90_000+(phase===1?propsAiCompletionWindowMs(correctionParts):0);
            return Math.min(deadline-Date.now(),instant(args.packet.lock)-instant(clock()))-reserved;
          };
          const timeoutMs=Math.floor(Math.min(180000,remainingWindow()));
          invariant(timeoutMs>=90000,"review_completion_window_exhausted");
          const attempt=await args.store.send(job.job_key,token,phase,index+1);
          const template=phaseRequests.get(index)!;
          const {reasoning,...plainTemplate}=template;
          const request={...plainTemplate,model:attempt.model,...(reasoning&&attempt.model===PROPS_AI_PRIMARY_MODEL?{reasoning}:{})},requestBody=serializeAiRequest(request,{serviceTier:attempt.requested_tier});
          let response;
          try{response=await generateAiReview(request,{key:args.key,timeoutMs,remainingWindowMs:remainingWindow,minimumTimeoutMs:90000,canStart:()=>!earlyWindowClosed(),fetchImpl:args.fetchImpl,serviceTier:attempt.requested_tier});}
          catch(error){
            const notStarted=error instanceof AiRequestNotStartedError,unbilled=notStarted||error instanceof AiGenerationError&&error.knownUnbilled;
            await args.store.receipt(attempt.id,token,unbilled?0:null,null,{kind:notStarted?"known_unbilled_before_http":unbilled?"known_unbilled":"unknown_transport_outcome",...(error instanceof AiGenerationError?{http_status:error.status,code:error.code,transport:error.diagnostics??null}:{}),requested_tier:attempt.requested_tier,failureEvidence:failureEvidence({packet:part.packet,requestBody,draftText:null,reason:(error as Error).message,physical:[]})});
            // A closed pre-HTTP window is genuinely zero-billed, but buying
            // phase two as its first paid request would again omit correction.
            // An actually dispatched known-unbilled capacity rejection retains
            // its existing bounded Standard recovery semantics.
            return {index,reason:(error as Error).message,known:unbilled&&!notStarted};
          }
          const texts=response.output?.flatMap(o=>o.content??[]).filter(c=>c.type==="output_text").map(c=>c.text??"")??[];
          const identity=responseModelIdentity(attempt.model,response.model);
          const tierIdentity=responseTierIdentity(attempt.requested_tier,response.service_tier);
          const referenceIdentity=responseReferenceIdentity(response.id);
          // Reserve the opaque identity synchronously, before any await or actor
          // parsing, across every part and both phases of this logical review.
          const repeatedReference=referenceIdentity.status==="verified"&&responseReferences.has(referenceIdentity.responseId!);
          if(referenceIdentity.status==="verified")responseReferences.add(referenceIdentity.responseId!);
          const responseIdentity={response_model_identity:identity,response_tier_identity:tierIdentity,response_reference_identity:referenceIdentity};
          const terminalReceipt=["completed","incomplete","failed","cancelled"].includes(response.status);
          const identityFailure=identity.status!=="verified"?`response_model_identity_${identity.status}`
            :referenceIdentity.status!=="verified"?"response_reference_identity_unavailable"
            :repeatedReference?"response_reference_reused"
            :tierIdentity.status!=="verified"?`response_tier_identity_${tierIdentity.status}`
            :!terminalReceipt?"response_receipt_not_terminal":null;
          if(identityFailure){
            const reason=identityFailure;
            const reportedUsage=response.usage??null;
            await args.store.receipt(attempt.id,token,null,referenceIdentity.responseId,{
              kind:reason,...responseIdentity,response_status:typeof response.status==="string"&&response.status.length<=64?response.status:null,
              reported_usage:Buffer.byteLength(JSON.stringify(reportedUsage),"utf8")<=4096?reportedUsage:{unavailable:"reported_usage_bound"},
              transport:response.transportDiagnostics??null,
              failureEvidence:failureEvidence({packet:part.packet,requestBody,draftText:texts.length===1?texts[0]:null,reason,physical:[]}),
            });
            // A contradictory receipt cannot establish a known bill, admitted
            // actor or numerical law. Keep the existing unknown-charge hold;
            // it is not a reason to purchase a correction or later paid wave.
            return {index,reason,known:false};
          }
          if(!response.usage){await args.store.receipt(attempt.id,token,null,response.id,{kind:"missing_usage",...responseIdentity,transport:response.transportDiagnostics??null,failureEvidence:failureEvidence({packet:part.packet,requestBody,draftText:texts.length===1?texts[0]:null,reason:"missing_billed_usage",physical:[]})});return {index,reason:"missing_billed_usage",known:false};}
          let actual:number;
          try{actual=verifiedUsageMicroUsd(attempt.model,response.usage,tierIdentity.responseTier);}
          catch{await args.store.receipt(attempt.id,token,null,response.id,{...response.usage,...responseIdentity,transport:response.transportDiagnostics??null,failureEvidence:failureEvidence({packet:part.packet,requestBody,draftText:texts.length===1?texts[0]:null,reason:"invalid_billed_usage",physical:[]})});return {index,reason:"invalid_billed_usage",known:false};}
          let parsed:ReturnType<typeof parseJointReview>|null=null,reason:string|null=null,draft:unknown;
          try{draft=structuredAiText(response);if(!(phase===2&&correctionActorIds(part.packet,feedbackTexts.get(index)).length<part.packet.players.length))parsed=parseJointReview(part.packet,draft);}
          catch(error){reason=(error as Error).message;}
          let correctionUnavailable=false;
          if(phase===1&&!parsed&&draft!==undefined){
            try{const next=reviewCorrectionFeedback(part.packet,draft);
              if(next.status==="ready"&&next.affectedActorIds.length)feedbackTexts.set(index,next.text);
              else if(next.status==="unavailable"&&["feedback_exceeds_cushion","diagnostic_unavailable"].includes(next.reason))correctionUnavailable=true;
            }catch{correctionUnavailable=true;}
          }
          // A failed original part can retain independently admitted actors only after
          // its exact raw request/input/draft and known charge are recorded.
          // A scoped phase two requests only actors not admitted by the known
          // first receipt. The source/aliases remain whole and retained bytes stay exact.
          let actorProposal:ActorAdmissionProposal|undefined,actorUnavailable=false;
          if(texts.length===1&&draft!==undefined&&(!parsed||actorAdmissions.has(index))){
            try{
              let admission=actorAdmissions.get(index);
              if(!admission){admission=new OriginalPartActorAdmission(part.packet);actorAdmissions.set(index,admission);}
              actorProposal=admission.propose(texts[0],{part:index+1,phase:phase as 1|2,model:attempt.model,requestedTier:attempt.requested_tier,actualTier:response.service_tier??"unknown",responseId:response.id,requestHash:sha(requestBody)},phase===2?feedbackTexts.get(index):undefined);
              parsed=null;
            }catch{actorUnavailable=true;parsed=null;reason="actor_admission_diagnostic_unavailable";}
          }
          // Settle billing once. Successful raw wire and failed diagnostics are
          // bound before the first immutable receipt, including parts of failed games.
          const wire=parsed?acceptedResponseEvidence({packet:part.packet,sourcePacket:args.packet,sourcePacketJson,requestBody,draftText:texts[0],players:parsed.players,correctionText:phase===2?feedbackTexts.get(index):undefined}):null;
          if(parsed&&wire&&"archiveUnavailable" in wire){parsed=null;reason="accepted_wire_archive_unavailable";}
          const archivedFailure=reason||actorProposal?failureEvidence({packet:part.packet,requestBody,draftText:texts.length===1?texts[0]:null,reason:reason??"actor_correction_wire_partially_consumed",physical:physicalLawFindings(part.packet,draft)}):null;
          if(actorProposal&&(!archivedFailure||!("input" in archivedFailure)||archivedFailure.input.sha256!==sha(JSON.stringify(part.packet))||archivedFailure.request.sha256!==sha(requestBody)||archivedFailure.draft?.sha256!==actorProposal.draftSha256))actorUnavailable=true;
          const actorEvidence=actorProposal?{
            release:actorProposal.release,archiveField:"failureEvidence",disposition:actorUnavailable?"unavailable":"eligible_after_known_receipt",
            lineage:actorProposal.lineage,sourceInputHash:actorProposal.sourceInputHash,aliasesHash:actorProposal.aliasesHash,factsHash:actorProposal.factsHash,marketScopes:actorProposal.marketScopes,
            draftSha256:actorProposal.draftSha256,draftBytes:actorProposal.draftBytes,globalEnvelopeValid:actorProposal.globalEnvelopeValid,
            requestedActorIds:actorProposal.requestedActorIds,consumedActorIds:actorProposal.consumedActorIds,ignoredActorIds:actorProposal.ignoredActorIds,
            eligibleActors:actorProposal.admittedActors.map(actor=>({playerId:actor.playerId,rawActorHash:actor.rawActorHash,canonicalHash:actor.canonicalHash,canonicalLawHash:actor.canonical.law?.hash??null,sourceDeclinedMarkets:actor.canonical.sourceDeclinedMarkets})),rejectedActors:actorProposal.rejectedActors,
          }:null;
          // Persist the exact next request scope in the SAME original known
          // receipt. A failed receipt/retain cannot authorize that correction.
          const originalCorrectionText=feedbackTexts.get(index);
          if(phase===1&&actorProposal&&!actorUnavailable&&actorProposal.globalEnvelopeValid&&actorProposal.admittedActors.length&&actorProposal.rejectedActors.length&&feedbackTexts.has(index)){
            feedbackTexts.set(index,withPendingActorScope(part.packet,actorProposal.rejectedActors.map(a=>a.playerId),feedbackTexts.get(index)!));
          }
          const usage:Record<string,unknown>={...response.usage,service_tier:response.service_tier??"unknown",response_status:response.status,response_model:response.model,...responseIdentity,transport:response.transportDiagnostics??null,
            ...(phase===1&&feedbackTexts.has(index)?{nextCorrectionText:feedbackTexts.get(index)}:{}),...(correctionUnavailable?{correctionFeedbackUnavailable:true}:{}),
            ...(wire?{responseEvidence:wire}:{}),
            ...(archivedFailure?{failureEvidence:archivedFailure}:{}),...(actorEvidence?{actorAdmissionEvidence:actorEvidence}:{}),...(actorUnavailable?{actorAdmissionUnavailable:true}:{})};
          if(phase===1&&originalCorrectionText!==undefined&&feedbackTexts.has(index)){
            const fitted=correctionScopeFittingReceipt(usage,originalCorrectionText,feedbackTexts.get(index)!);
            feedbackTexts.set(index,fitted);usage.nextCorrectionText=fitted;
          }
          // The combined immutable receipt, not each archive separately, must fit.
          // Keep the charge recordable; missing evidence never permits retention.
          if(actorProposal&&Buffer.byteLength(JSON.stringify(usage),"utf8")>768000){
            actorUnavailable=true;
            usage.actorAdmissionUnavailable=true;
            usage.actorAdmissionEvidence={release:actorProposal.release,disposition:"unavailable",reason:"combined_receipt_evidence_bound"};
            usage.failureEvidence={release:archivedFailure?.release,archiveUnavailable:"combined_actor_receipt_evidence_bound",reason};
          }
          await args.store.receipt(attempt.id,token,actual,response.id,usage);
          if(actorProposal&&!actorUnavailable){
            const admission=actorAdmissions.get(index)!;
            admission.retain(actorProposal,{receiptRecorded:true,receiptId:attempt.id,actualMicro:actual,archivedInputDigest:digest(part.packet),archivedRequestSha256:sha(requestBody),archivedDraftSha256:sha(texts[0])});
            const entries=actorProvenance.get(index)??[];
            if(actorProposal.admittedActors.length)entries.push({part:index+1,phase,model:attempt.model,requestedTier:attempt.requested_tier,actualTier:response.service_tier??"unknown",responseId:response.id,playerIds:actorProposal.admittedActors.map(a=>a.playerId),wireHash:actorProposal.draftSha256,requestHash:sha(requestBody),partInputHash:digest(part.packet),wireRelease:PROPS_AI_WIRE_RELEASE,actorAdmissionRelease:actorProposal.release,actorHashes:Object.fromEntries(actorProposal.admittedActors.map(a=>[a.playerId,{rawActorHash:a.rawActorHash,canonicalHash:a.canonicalHash}])),...(phase===2?{correctionReason:feedback.get(index),...(feedbackTexts.has(index)?{correctionText:feedbackTexts.get(index)}:{})}:{})});
            actorProvenance.set(index,entries);
            if(!admission.pendingActorIds().length){parsed=admission.finish().review;accepted.set(index,parsed);return null;}
          }
          // Scoped phase two deliberately bypasses the whole-part parser. Report
          // its actual immutable actor rejection instead of calling valid JSON
          // "unparsed". Transport/archive failures retain precedence.
          const scopedRejection=phase===2&&actorProposal&&!actorUnavailable
            ?actorProposal.rejectedActors[0]?.reason??"actor_admission_incomplete":null;
          if(!parsed)return {index,reason:reason??scopedRejection??"unparsed_draft",known:reason!=="accepted_wire_archive_unavailable"&&!correctionUnavailable&&!actorUnavailable};
          accepted.set(index,parsed);
          provenance.set(index,{part:index+1,phase,model:attempt.model,requestedTier:attempt.requested_tier,actualTier:response.service_tier??"unknown",responseId:response.id,playerIds:part.packet.players.map(p=>p.id),...(wire&&"draft" in wire?{wireHash:wire.draft.sha256,requestHash:wire.requestSha256,partInputHash:wire.partInputDigest,wireRelease:wire.wireRelease}:{}),...(phase===2?{correctionReason:feedback.get(index),...(feedbackTexts.has(index)?{correctionText:feedbackTexts.get(index)}:{})}:{})});
          return null;
        })));
        for(let i=0;i<results.length;i++){
          const result=results[i];
          if(result.status==="fulfilled"){if(result.value)failures.push(result.value);}
          else failures.push({index:pending[offset+i],reason:(result.reason as Error).message,known:false});
        }
        // All launched siblings have recorded their own receipts. Once this
        // game cannot recover, don't purchase later waves for a partial result
        // that can never pass whole-game coverage. Unknown charges stay held.
        if(failures.some(f=>!f.known)||phase===2&&failures.length)break;
      }
      if(!failures.length){
        const parsed=[...accepted].sort(([a],[b])=>a-b).flatMap(([,r])=>r.players);
        invariant(digest(parsed.map(p=>p.playerId).sort())===digest(args.packet.players.map(p=>p.id).sort()),"accepted_review_coverage_mismatch");
        invariant(instant(clock())<instant(args.packet.lock),"review_completed_after_lock");
        const compressed=immutableInput,partProvenance=[...provenance.values(),...[...actorProvenance.values()].flat()].sort((a,b)=>a.part-b.part||a.phase-b.phase);
        invariant(sourcePacketBytes<=16_000_000&&compressed.byteLength<=2_000_000,"oversize_immutable_input_evidence");
        const models=[...new Set(partProvenance.map(p=>p.model))];
        const review:AcceptedGameReview={release:PROPS_AI_RELEASE,gameId:args.packet.gameId,sourceGameId:args.packet.sourceGameId??args.packet.gameId,start:args.packet.start,lock:args.packet.lock,cutoff:args.packet.cutoff,criticalContextHashes:criticalContextHashes(args.packet),marketScopes:Object.fromEntries(args.packet.players.map(p=>[p.id,[...p.markets]])),model:models.length===1?models[0]:"mixed_recorded_per_part",partProvenance,stage:args.packet.stage,players:parsed,inputEvidence:{encoding:"gzip-base64",digest:inputHash,bytes:sourcePacketBytes,data:compressed.toString("base64")}};
        // All phases and immutable receipts are settled and the entire source
        // passed admission. No further model request can use this game's permit.
        // A slow SQL acknowledgement must not occupy unrelated generation slots.
        releaseAdmission();
        const completed=await finalizeAcceptedPropsReview({store:args.store,key:job.job_key,token,review,clock,deadline,lock:args.packet.lock});
        return {status:completed.state,review:completed.state==="completed"?completed.result as AcceptedGameReview:null};
      }
      failure=failures[0].reason;
      if(phase===1&&failures.every(f=>f.known)&&!earlyWindowClosed()&&deadline-Date.now()>propsAiCompletionWindowMs(failures.length)&&instant(args.packet.lock)-instant(clock())>propsAiCompletionWindowMs(failures.length)&&await args.store.fallback(job.job_key,token,failures.map(f=>f.index+1),failure)){
        for(const f of failures)feedback.set(f.index,f.reason);
        pending=failures.map(f=>f.index);phase=2;continue;
      }
      break;
    }
  }catch(error){failure=(error as Error).message;}
  const failed=await args.store.finish(job.job_key,token,null,failure.replace(/sk-[\w-]+/g,"redacted").slice(0,200));
  if(failed.state==="completed"){
    invariant(failed.result!==null&&typeof failed.result==='object',"completed_original_review_unavailable");
    return {status:failed.state,review:failed.result as AcceptedGameReview};
  }
  return {status:failed.state,reason:failed.error_code};
  }finally{releaseAdmission();}
}
