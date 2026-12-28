import type {PropsAiJob,PropsAiReviewStore} from "./budget";
import type {AcceptedGameReview} from "./reviewer";
import {instant} from "./evidence";

/** Existing SQL returns an already closed original row unchanged for the same
 * claim token. This retries only that finalization, never a claim, generation,
 * receipt, unknown charge, or a new review of a closed logical slot. */
export async function finalizeAcceptedPropsReview(args:{store:Pick<PropsAiReviewStore,"finish">;key:string;token:string;
  review:AcceptedGameReview;clock:()=>string;deadline:number;lock:string}):Promise<PropsAiJob>{
  try{return await args.store.finish(args.key,args.token,args.review,null);}
  catch(error){
    const transient=error instanceof Error&&(/^Props AI player_props_ai_finish: (?:database_error)?$/.test(error.message)
      ||error instanceof TypeError&&error.message==="fetch failed");
    if(!transient||Date.now()>=args.deadline||instant(args.clock())>=instant(args.lock))throw error;
    // Identical original object and token, at most one retry. SQL still owns
    // original issuedAt, inputHash, first closed result and all lease/lock guards.
    return args.store.finish(args.key,args.token,args.review,null);
  }
}
