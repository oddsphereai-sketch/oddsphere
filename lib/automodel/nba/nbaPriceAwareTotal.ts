/** One publication-clocked Gaussian Total law. Legacy R3 remains immutable. */
export const NBA_PRICE_AWARE_TOTAL_RELEASE = "nba_price_aware_total_2026_12_04_r4_joint_feedback" as const;
export type NbaPriceAwareTotalHead = {
  release: typeof NBA_PRICE_AWARE_TOTAL_RELEASE; family: "joint_price_gaussian";
  hash: string; candidateHeadHash: string; availableBy: string; trainingDeltaMean: number;
  trainingPriceMean: number; qGlobal: number; observationVariance: number;
};
export type NbaPriceAwareTotalState = {
  at: number; mean: number[]; covariance: number[][]; observations: number; lastId: number | null;
};
export type NbaPriceAwareTotalFeedback = {
  id: number; availableAt: string; baseTotal: number; referenceMean: number;
  priceCoordinate: number; actualTotal: number;
};

/** Standard Normal quantile. The central Newton correction uses the convergent
 * Gaussian integral series, independently of the legacy price-coordinate CDF. */
export function nbaTotalPriceQuantile(p: number): number {
  if (!(p > 0 && p < 1)) throw new Error("NBA Total requires an interior fair price");
  if (p === .5) return 0;
  const a = [-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239];
  const b = [-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572];
  const c = [-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783];
  const d = [.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
  const polynomial = (v: number[], x: number) => v.reduce((s, n) => s * x + n, 0);
  let x: number;
  if (p < .02425 || p > .97575) {
    const q = Math.sqrt(-2 * Math.log(p < .5 ? p : 1 - p));
    x = polynomial(c, q) / polynomial([...d,1], q) * (p < .5 ? 1 : -1);
  } else {
    const q = p - .5, t = q * q;
    x = q * polynomial(a, t) / polynomial([...b,1], t);
  }
  if (Math.abs(x) <= 3) {
    let term = x, sum = x;
    for (let n = 1; n < 80; n++) {
      term *= -x * x / (2 * n);
      const increment = term / (2 * n + 1); sum += increment;
      if (Math.abs(increment) < 1e-18) break;
    }
    x -= (.5 + sum / Math.sqrt(2 * Math.PI) - p) / (Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI));
  }
  return x;
}

export function assertNbaPriceAwareTotalHead(h: NbaPriceAwareTotalHead): void {
  if (h.release !== NBA_PRICE_AWARE_TOTAL_RELEASE || h.family !== "joint_price_gaussian" ||
      !/^[a-f0-9]{64}$/.test(h.hash) || !/^[a-f0-9]{64}$/.test(h.candidateHeadHash) || !Number.isFinite(Date.parse(h.availableBy)) ||
      ![h.trainingDeltaMean,h.trainingPriceMean,h.qGlobal,h.observationVariance].every(Number.isFinite) ||
      h.qGlobal <= 0 || h.observationVariance <= 0) throw new Error("Invalid NBA joint Total head");
}

export function assertNbaPriceAwareTotalState(s: NbaPriceAwareTotalState): void {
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
function coordinates(h: NbaPriceAwareTotalHead, base: number, ref: number, price: number) {
  if (![base,ref,price].every(Number.isFinite) || base <= 0 || ref <= 0) throw new Error("Invalid NBA Total source coordinates");
  return [1,base-ref-h.trainingDeltaMean,price-h.trainingPriceMean];
}
function prior(h: NbaPriceAwareTotalHead, s: NbaPriceAwareTotalState, at: number) {
  assertNbaPriceAwareTotalHead(h); assertNbaPriceAwareTotalState(s);
  if (!Number.isFinite(at) || at < s.at) throw new Error("Nonchronological NBA joint Total clock");
  const V = s.covariance.map(r => [...r]); V[0][0] += h.qGlobal*(at-s.at)/86400; return V;
}

export function advanceNbaPriceAwareTotalState(args: {
  head: NbaPriceAwareTotalHead; state: NbaPriceAwareTotalState; observation: NbaPriceAwareTotalFeedback;
}): NbaPriceAwareTotalState {
  const {head:h,state:s,observation:o} = args, at = Date.parse(o.availableAt)/1000;
  if (!Number.isSafeInteger(o.id) || o.id <= 0 || !Number.isFinite(o.actualTotal) || o.actualTotal <= 0) throw new Error("Invalid NBA joint Total final");
  const V = prior(h,s,at), x = coordinates(h,o.baseTotal,o.referenceMean,o.priceCoordinate);
  const vx = V.map(r => dot(r,x)), variance = h.observationVariance+dot(x,vx);
  const error = o.actualTotal-o.referenceMean-dot(x,s.mean), gain = vx.map(v => v/variance);
  const A = gain.map((v,i) => x.map((q,j) => Number(i===j)-v*q));
  const covariance = A.map((row,i) => A.map((other,j) => row.reduce((n,a,k) => n+a*V[k].reduce((m,v,l) => m+v*other[l],0),0)+h.observationVariance*gain[i]*gain[j]));
  for (let i=0;i<3;i++) for(let j=0;j<i;j++) covariance[i][j]=covariance[j][i]=(covariance[i][j]+covariance[j][i])/2;
  const next = {at,mean:s.mean.map((v,i)=>v+gain[i]*error),covariance,observations:s.observations+1,lastId:o.id};
  assertNbaPriceAwareTotalState(next); return next;
}

export function predictNbaPriceAwareTotal(args: {
  head: NbaPriceAwareTotalHead; state: NbaPriceAwareTotalState; baseTotal: number;
  referenceMean: number; referenceFairOver: number; evaluatedAt: string; mode?: "future" | "shadow_past";
}) {
  const {head:h,state:s} = args, priceCoordinate = nbaTotalPriceQuantile(args.referenceFairOver);
  if (args.mode !== "shadow_past" && Date.parse(args.evaluatedAt) < Date.parse(h.availableBy)) throw new Error("NBA joint Total head not yet available");
  const V = prior(h,s,Date.parse(args.evaluatedAt)/1000), x = coordinates(h,args.baseTotal,args.referenceMean,priceCoordinate);
  const mean = args.referenceMean+dot(x,s.mean), variance = h.observationVariance+dot(x,V.map(r=>dot(r,x)));
  if (!(mean >= 120 && mean <= 350 && Number.isFinite(variance) && variance > 0)) throw new Error("Unsupported NBA joint Total distribution");
  return {status:"applied" as const,release:NBA_PRICE_AWARE_TOTAL_RELEASE,headHash:h.hash,
    evaluatedAt:args.evaluatedAt,baseTotal:args.baseTotal,referenceMean:args.referenceMean,
    residualState:s.mean[0],stateAvailableAt:new Date(s.at*1000).toISOString(),processedOutcomes:s.observations,
    mean,variance,sigma:Math.sqrt(variance),priceCoordinate,independentDeviationSlope:s.mean[1],
    priceEvidenceContribution:s.mean[2]*x[2]};
}
