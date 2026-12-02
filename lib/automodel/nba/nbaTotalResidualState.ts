/** Pure publication-clocked learning state. It never writes or regrades a pick. */
export const NBA_TOTAL_CALIBRATION_RELEASE = "nba_market_relative_total_2026_12_02_r3_finalization_discovery" as const;

export type NbaTotalResidualState = {
  at: number; mean: number; variance: number; observations: number; lastId: number | null;
};
export type NbaTotalCalibrationHead = {
  release: string; hash: string; beta: number; betaVariance: number;
  trainingDeltaMean: number; qPerDay: number; observationVariance: number;
  meanCorrection: number; varianceMultiplier: number;
  feedbackCalibration: "remove_frozen_mean_correction"; predecessorHeadHash: string;
};
export type NbaTotalFeedback = {
  id: number; availableAt: string; baseTotal: number; referenceMean: number; actualTotal: number;
};
export type NbaTotalCalibrationProjection = {
  status: "applied"; evaluatedAt: string;
  release: typeof NBA_TOTAL_CALIBRATION_RELEASE; headHash: string;
  baseTotal: number; referenceMean: number; residualState: number;
  stateAvailableAt: string; processedOutcomes: number;
  mean: number; sigma: number; variance: number;
};

export function assertNbaTotalCalibrationHead(head: NbaTotalCalibrationHead): void {
  if (head.release !== NBA_TOTAL_CALIBRATION_RELEASE || head.feedbackCalibration !== "remove_frozen_mean_correction" ||
      !/^[a-f0-9]{64}$/.test(head.predecessorHeadHash) || !/^[a-f0-9]{64}$/.test(head.hash) ||
      ![head.beta, head.betaVariance, head.trainingDeltaMean, head.qPerDay,
        head.observationVariance, head.meanCorrection, head.varianceMultiplier].every(Number.isFinite) ||
      head.betaVariance < 0 || head.qPerDay <= 0 || head.observationVariance <= 0 || head.varianceMultiplier <= 0) {
    throw new Error("Invalid NBA Total calibration head");
  }
}

export function assertNbaTotalResidualState(state: NbaTotalResidualState): void {
  if (![state.at, state.mean, state.variance].every(Number.isFinite) || state.variance < 0 ||
      !Number.isSafeInteger(state.observations) || state.observations < 0 ||
      state.lastId !== null && (!Number.isSafeInteger(state.lastId) || state.lastId <= 0)) {
    throw new Error("Invalid NBA Total residual state");
  }
}

export function advanceNbaTotalResidualState(args: {
  head: NbaTotalCalibrationHead; state: NbaTotalResidualState; observation: NbaTotalFeedback;
}): NbaTotalResidualState {
  const { head, state, observation: o } = args;
  assertNbaTotalCalibrationHead(head); assertNbaTotalResidualState(state);
  const at = Date.parse(o.availableAt) / 1000;
  if (!Number.isSafeInteger(o.id) || o.id <= 0 || ![at, o.baseTotal, o.referenceMean, o.actualTotal].every(Number.isFinite) ||
      at < state.at || o.baseTotal <= 0 || o.referenceMean <= 0 || o.actualTotal <= 0) {
    throw new Error("Invalid or nonchronological NBA Total final observation");
  }
  const priorVariance = state.variance + head.qPerDay * (at - state.at) / 86400;
  const gain = priorVariance / (priorVariance + head.observationVariance);
  // The final forecast already adds this frozen calibration offset. Future
  // observations must target that same calibrated law, allowing its initial
  // correction to decay naturally instead of remaining a permanent bias.
  const residual = o.actualTotal - o.referenceMean - head.beta * (o.baseTotal - o.referenceMean) - head.meanCorrection;
  const next = { at, mean: state.mean + gain * (residual - state.mean), variance: (1 - gain) * priorVariance,
    observations: state.observations + 1, lastId: o.id };
  assertNbaTotalResidualState(next);
  return next;
}

export function predictNbaCalibratedTotal(args: {
  head: NbaTotalCalibrationHead; state: NbaTotalResidualState;
  baseTotal: number; referenceMean: number; evaluatedAt: string;
}): NbaTotalCalibrationProjection {
  const { head, state, baseTotal, referenceMean } = args;
  assertNbaTotalCalibrationHead(head); assertNbaTotalResidualState(state);
  const at = Date.parse(args.evaluatedAt) / 1000;
  if (![at, baseTotal, referenceMean].every(Number.isFinite) || at < state.at || baseTotal <= 0 || referenceMean <= 0) {
    throw new Error("Invalid NBA Total prediction cutoff or source mean");
  }
  const delta = baseTotal - referenceMean;
  const variance = (state.variance + head.qPerDay * (at - state.at) / 86400 + head.observationVariance +
    (delta - head.trainingDeltaMean) ** 2 * head.betaVariance) * head.varianceMultiplier;
  const mean = referenceMean + head.beta * delta + state.mean + head.meanCorrection;
  if (!Number.isFinite(mean) || mean < 120 || mean > 350 || !Number.isFinite(variance) || variance <= 0) {
    throw new Error("Unsupported NBA calibrated Total distribution");
  }
  return { status: "applied", evaluatedAt: args.evaluatedAt,
    release: NBA_TOTAL_CALIBRATION_RELEASE, headHash: head.hash, baseTotal, referenceMean,
    residualState: state.mean, stateAvailableAt: new Date(state.at * 1000).toISOString(),
    processedOutcomes: state.observations, mean, sigma: Math.sqrt(variance), variance };
}
