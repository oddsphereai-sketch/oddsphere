import { nbaTotalPriceQuantile } from "./nbaPriceAwareTotal";
import { assertNbaPaceOvertimeSourceReceipt, NBA_TOTAL_SOURCE_CORE_HASH, type NbaPaceOvertimeSourceReceipt } from "./nbaPaceOvertimeSource";
/** One new source-continuation law. R4 receipts and locked sources stay literal. */
export const NBA_PACE_OVERTIME_TOTAL_RELEASE = "nba_pace_overtime_total_2026_12_10_r5_source_continuation" as const;
export type NbaPaceOvertimeTotalHead = {
  release: typeof NBA_PACE_OVERTIME_TOTAL_RELEASE; family: "pace_overtime_price_gaussian";
  sourceHeadHash: string; hash: string; candidateHeadHash: string; availableBy: string; trainingDeltaMean: number;
  trainingPriceMean: number; qGlobal: number; observationVariance: number;
};
export type NbaPaceOvertimeTotalState = {
  at: number; mean: number[]; covariance: number[][]; observations: number; lastId: number | null;
};
export type NbaPaceOvertimeTotalFeedback = {
  id: number; availableAt: string; baseTotal: number; referenceMean: number;
  priceCoordinate: number; actualTotal: number; source: NbaPaceOvertimeSourceReceipt; evaluatedAt: string;
};

export function assertNbaPaceOvertimeTotalHead(h: NbaPaceOvertimeTotalHead): void {
  if (h.release !== NBA_PACE_OVERTIME_TOTAL_RELEASE || h.family !== "pace_overtime_price_gaussian" ||
      h.sourceHeadHash !== NBA_TOTAL_SOURCE_CORE_HASH || !/^[a-f0-9]{64}$/.test(h.hash) || !/^[a-f0-9]{64}$/.test(h.candidateHeadHash) || !Number.isFinite(Date.parse(h.availableBy)) ||
      ![h.trainingDeltaMean,h.trainingPriceMean,h.qGlobal,h.observationVariance].every(Number.isFinite) ||
      h.qGlobal <= 0 || h.observationVariance <= 0) throw new Error("Invalid NBA joint Total head");
}

export function assertNbaPaceOvertimeTotalState(s: NbaPaceOvertimeTotalState): void {
  if (!Number.isFinite(s.at) || !Array.isArray(s.mean) || s.mean.length !== 3 || !s.mean.every(Number.isFinite) ||
      !Array.isArray(s.covariance) || s.covariance.length !== 3 ||
      s.covariance.some(r => !Array.isArray(r) || r.length !== 3 || !r.every(Number.isFinite)) ||
      !Number.isSafeInteger(s.observations) || s.observations < 0 ||
      s.lastId !== null && (!Number.isSafeInteger(s.lastId) || s.lastId <= 0)) throw new Error("Invalid NBA joint Total state");
  const V = s.covariance;
  for (let i = 0; i < 3; i++) {
    if (V[i][i] < 0) throw new Error("Negative NBA joint Total variance");
    for (let j = 0; j < i; j++) if (Math.abs(V[i][j]-V[j][i]) > 1e-9 ||
        V[i][i]*V[j][j]-V[i][j]*V[j][i] < -1e-9) throw new Error("Invalid NBA joint Total covariance");
  }
  const det = V[0][0]*(V[1][1]*V[2][2]-V[1][2]*V[2][1])-V[0][1]*(V[1][0]*V[2][2]-V[1][2]*V[2][0])+V[0][2]*(V[1][0]*V[2][1]-V[1][1]*V[2][0]);
  if (det < -1e-9) throw new Error("Indefinite NBA joint Total covariance");
}

const dot = (a: number[], b: number[]) => a.reduce((n,v,i) => n+v*b[i],0);
function coordinates(h: NbaPaceOvertimeTotalHead, base: number, ref: number, price: number) {
  if (![base,ref,price].every(Number.isFinite) || base <= 0 || ref <= 0) throw new Error("Invalid NBA Total source coordinates");
  return [1,base-ref-h.trainingDeltaMean,price-h.trainingPriceMean];
}
function prior(h: NbaPaceOvertimeTotalHead, s: NbaPaceOvertimeTotalState, at: number) {
  assertNbaPaceOvertimeTotalHead(h); assertNbaPaceOvertimeTotalState(s);
  if (!Number.isFinite(at) || at < s.at) throw new Error("Nonchronological NBA joint Total clock");
  const V = s.covariance.map(r => [...r]); V[0][0] += h.qGlobal*(at-s.at)/86400; return V;
}

export function advanceNbaPaceOvertimeTotalState(args: {
  head: NbaPaceOvertimeTotalHead; state: NbaPaceOvertimeTotalState; observation: NbaPaceOvertimeTotalFeedback;
}): NbaPaceOvertimeTotalState {
  const {head:h,state:s,observation:o} = args, at = Date.parse(o.availableAt)/1000;
  if (!Number.isSafeInteger(o.id) || o.id <= 0 || !Number.isFinite(o.actualTotal) || o.actualTotal <= 0) throw new Error("Invalid NBA joint Total final");
  assertNbaPaceOvertimeSourceReceipt(o.source,o.evaluatedAt);
  const V = prior(h,s,at), x = coordinates(h,o.baseTotal+o.source.sourceDelta,o.referenceMean,o.priceCoordinate);
  const vx = V.map(r => dot(r,x)), variance = h.observationVariance+dot(x,vx);
  const error = o.actualTotal-o.referenceMean-dot(x,s.mean), gain = vx.map(v => v/variance);
  const A = gain.map((v,i) => x.map((q,j) => Number(i===j)-v*q));
  const covariance = A.map((row,i) => A.map((other,j) => row.reduce((n,a,k) => n+a*V[k].reduce((m,v,l) => m+v*other[l],0),0)+h.observationVariance*gain[i]*gain[j]));
  for (let i=0;i<3;i++) for(let j=0;j<i;j++) covariance[i][j]=covariance[j][i]=(covariance[i][j]+covariance[j][i])/2;
  const next = {at,mean:s.mean.map((v,i)=>v+gain[i]*error),covariance,observations:s.observations+1,lastId:o.id};
  assertNbaPaceOvertimeTotalState(next); return next;
}

export function predictNbaPaceOvertimeTotal(args: {
  head: NbaPaceOvertimeTotalHead; state: NbaPaceOvertimeTotalState; baseTotal: number;
  referenceMean: number; referenceFairOver: number; evaluatedAt: string; source: NbaPaceOvertimeSourceReceipt; mode?: "future" | "shadow_past";
}) {
  const {head:h,state:s} = args, priceCoordinate = nbaTotalPriceQuantile(args.referenceFairOver);
  if (args.mode !== "shadow_past" && Date.parse(args.evaluatedAt) < Date.parse(h.availableBy)) throw new Error("NBA joint Total head not yet available");
  assertNbaPaceOvertimeSourceReceipt(args.source,args.evaluatedAt);
  const effectiveTotalInput = args.baseTotal+args.source.sourceDelta;
  const V = prior(h,s,Date.parse(args.evaluatedAt)/1000), x = coordinates(h,effectiveTotalInput,args.referenceMean,priceCoordinate);
  const mean = args.referenceMean+dot(x,s.mean), variance = h.observationVariance+dot(x,V.map(r=>dot(r,x)));
  if (!(mean >= 120 && mean <= 350 && Number.isFinite(variance) && variance > 0)) throw new Error("Unsupported NBA joint Total distribution");
  return {status:"applied" as const,release:NBA_PACE_OVERTIME_TOTAL_RELEASE,headHash:h.hash,
    evaluatedAt:args.evaluatedAt,baseTotal:args.baseTotal,effectiveTotalInput,source:args.source,referenceMean:args.referenceMean,
    residualState:s.mean[0],stateAvailableAt:new Date(s.at*1000).toISOString(),processedOutcomes:s.observations,
    mean,variance,sigma:Math.sqrt(variance),priceCoordinate,independentDeviationSlope:s.mean[1],
    priceEvidenceContribution:s.mean[2]*x[2]};
}
