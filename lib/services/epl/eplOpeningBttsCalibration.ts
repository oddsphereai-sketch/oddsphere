import type { BdlEplOdds } from "@/lib/providers/real_api/BallDontLieEplProvider";
import { bivariatePoissonScoreDistribution, type ScoreDistribution } from "../soccer/dixonColes";
import { deriveSoccerMarketProbabilities } from "../soccer/soccerMarketProbabilities";
import type { UclRelativeMarketAxisReceipt } from "../ucl/uclRelativeMarketRead";

export const EPL_OPENING_BTTS_CALIBRATION_RELEASE =
  "epl_opening_btts_calibration_2026_12_30_r1_preserved_result_total" as const;
export const EPL_OPENING_BTTS_WEIGHT = 0.36;
const BOOKS = new Set(["caesars", "draftkings", "fanduel", "fanatics", "betrivers", "betmgm"]);
const MR = [1, 1, 1, 0, 0, 0, 2, 2, 2];
const BT = [0, 1, 1, 0, 0, 1, 0, 0, 1];
const OVER = [0, 0, 1, 0, 1, 1, 0, 1, 1];
const sum = (values: number[]) => values.reduce((s, p) => s + p, 0);
const marginal = (q: number[], labels: number[], size: number) =>
  Array.from({ length: size }, (_, k) => sum(q.filter((_, i) => labels[i] === k)));
const median = (values: number[]) => {
  const v = [...values].sort((a, b) => a - b), i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i]! : (v[i - 1]! + v[i]!) / 2;
};
const implied = (price: number) => price < 0 ? -price / (-price + 100) : 100 / (price + 100);
const clampLog = (x: number) => Math.max(Math.log(0.03), Math.min(Math.log(6), x));

export type EplOpeningBttsPrior = {
  home: number; away: number; probabilities: number[]; residual: number;
  books: Array<{ book: string; id: number; openedAt: string; prices: number[] }>;
};

/** Rebind unchanged source facts to the final forecast side. The opening
 * covariate is never inserted into these source-support/independence flags. */
export function bindEplBttsSourceSide(axis: UclRelativeMarketAxisReceipt, side: "yes" | "no"): UclRelativeMarketAxisReceipt {
  const out = structuredClone(axis); out.pickedSide = side;
  const supports = (factor: number | Record<string, number> | null | undefined) =>
    typeof factor === "number" && Number.isFinite(factor) && factor > 0
      && (side === "yes" ? Math.log(factor) > 1e-12 : Math.log(factor) < -1e-12);
  const opposes = (factor: number | Record<string, number> | null | undefined) =>
    typeof factor === "number" && Number.isFinite(factor) && factor > 0
      && (side === "yes" ? Math.log(factor) < -1e-12 : Math.log(factor) > 1e-12);
  const selected = out.selected;
  if (!selected) return out;
  out.currentSupportsPick = supports(out.sourceOpinionPool?.factor ?? selected.factor);
  out.latestInformativeSupportsPick = supports(selected.latestInformativeFactor);
  const previous = selected.captures.length >= 2 ? selected.captures.at(-2)! : null;
  const yes = selected.current.probabilities.yes!, prior = previous?.probabilities.yes;
  out.latestLegSupportsPick = prior !== undefined && supports((yes / (1 - yes)) / (prior / (1 - prior)));
  if (selected.latestLegDirection === "flat" && out.latestInformativeSupportsPick) out.latestLegSupportsPick = true;
  out.opposingCandidates = out.candidates.filter(p => p.baseline).some(p => opposes(p.factor) || opposes(p.latestInformativeFactor));
  return out;
}

/** Original provider opening clocks, never the time of a later retrieval.
 * This is ONE correlated forecast covariate; books are not independent votes. */
export function eplOpeningBttsPrior(input: {
  matchId?: number; openingOdds?: BdlEplOdds[]; decisionAt: string; kickoff: string;
}): EplOpeningBttsPrior | null {
  const decision = Date.parse(input.decisionAt), kickoff = Date.parse(input.kickoff);
  if (!Number.isSafeInteger(input.matchId) || !Number.isFinite(decision) || !Number.isFinite(kickoff)
    || decision >= kickoff) return null;
  const groups = new Map<string, Array<{ row: BdlEplOdds; time: number; prices: number[] }>>();
  for (const row of input.openingOdds ?? []) {
    const book = row.vendor?.toLowerCase(), time = Date.parse(row.opened_at ?? "");
    const prices = [row.moneyline_home_odds, row.moneyline_draw_odds, row.moneyline_away_odds];
    if (row.match_id !== input.matchId || !BOOKS.has(book) || !Number.isSafeInteger(row.id) || row.id <= 0
      || !Number.isFinite(time) || time > Math.min(decision, kickoff - 3_600_000)
      || !prices.every((p): p is number => typeof p === "number" && Number.isFinite(p) && Math.abs(p) >= 100)) continue;
    groups.set(book, [...(groups.get(book) ?? []), { row, time, prices }]);
  }
  const books: EplOpeningBttsPrior["books"] = [], opinions: number[][] = [];
  for (const [book, rows] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const first = Math.min(...rows.map(r => r.time)), same = rows.filter(r => r.time === first);
    if (new Set(same.map(r => JSON.stringify(r.prices))).size !== 1) continue;
    const value = same.sort((a, b) => a.row.id - b.row.id)[0]!, raw = value.prices.map(implied), mass = sum(raw);
    if (mass < 0.98 || mass > 1.25) continue;
    opinions.push(raw.map(p => p / mass));
    books.push({ book, id: value.row.id, openedAt: value.row.opened_at!, prices: value.prices });
  }
  if (books.length < 2) return null;
  const raw = [0, 1, 2].map(k => Math.exp(median(opinions.map(p => Math.log(p[k]!))))), mass = sum(raw);
  const probabilities = raw.map(p => p / mass);
  const vector = (logs: number[]) => {
    const q = deriveSoccerMarketProbabilities({
      joint: bivariatePoissonScoreDistribution(Math.exp(logs[0]!), Math.exp(logs[1]!), -0.15), totalLine: 2.5,
    }).match_result;
    return [q.home, q.draw, q.away];
  };
  let logs = [Math.log(1.5), Math.log(1.2)], damping = 1e-6;
  const error = (q: number[]) => sum(q.map((p, k) => (p - probabilities[k]!) ** 2));
  for (let iteration = 0; iteration < 80; iteration++) {
    const p = vector(logs), loss = error(p), residual = p.map((v, k) => v - probabilities[k]!);
    if (Math.max(...residual.map(Math.abs)) < 1e-11) break;
    const jac = [0, 1].map(k => {
      const plus = [...logs], minus = [...logs]; plus[k]! += 1e-5; minus[k]! -= 1e-5;
      const a = vector(plus), b = vector(minus); return a.map((v, i) => (v - b[i]!) / 2e-5);
    });
    const a = sum(jac[0]!.map(v => v * v)) + damping, b = sum(jac[0]!.map((v, i) => v * jac[1]![i]!));
    const c = sum(jac[1]!.map(v => v * v)) + damping, g = jac.map(j => sum(j.map((v, i) => v * residual[i]!)));
    const determinant = a * c - b * b;
    if (!(determinant > 0)) break;
    const step = [(c * g[0]! - b * g[1]!) / determinant, (a * g[1]! - b * g[0]!) / determinant];
    const candidate = logs.map((v, k) => clampLog(v - step[k]!));
    if (error(vector(candidate)) < loss) { logs = candidate; damping = Math.max(1e-12, damping / 3); }
    else damping = Math.min(1e8, damping * 10);
  }
  const residual = Math.max(...vector(logs).map((p, k) => Math.abs(p - probabilities[k]!)));
  return residual <= 0.003 ? { home: Math.exp(logs[0]!), away: Math.exp(logs[1]!), probabilities, residual, books } : null;
}

function category(h: number, a: number): number {
  return h === a ? h === 0 ? 0 : h === 1 ? 1 : 2
    : h > a ? a === 0 ? h <= 2 ? 3 : 4 : 5 : h === 0 ? a <= 2 ? 6 : 7 : 8;
}

/** Minimum relative entropy on the nine legal MR/BTTS/Total score classes.
 * Preserve all three MR masses and Over2.5. An impossible target is identity. */
export function conditionEplBttsJoint(base: ScoreDistribution, target: number): {
  joint: ScoreDistribution; applied: boolean; residual: number; iterations: number; reason: string;
} {
  const q = Array<number>(9).fill(0);
  for (let h = 0; h < base.length; h++) for (let a = 0; a < base[h]!.length; a++) {
    const p = base[h]![a]!;
    if (!Number.isFinite(p) || p < 0) throw new Error("Invalid EPL score distribution");
    q[category(h, a)]! += p;
  }
  const identity = (reason: string, residual = 0, iterations = 0) => ({ joint: base, applied: false, residual, iterations, reason });
  const mass = sum(q), mr = marginal(q, MR, 3), over = marginal(q, OVER, 2)[1]!, btts = marginal(q, BT, 2)[1]!;
  if (Math.abs(mass - 1) > 1e-9 || !Number.isFinite(target) || target <= 0 || target >= 1) return identity("invalid_target_or_mass");
  if (Math.abs(target - btts) < 1e-13) return identity("identity_target");
  if (target > over + Math.min(mr[1]!, 1 - over) + 1e-12) return identity("infeasible_joint_target");
  const groups = [{ labels: MR, target: mr }, { labels: BT, target: [1 - target, target] }, { labels: OVER, target: [1 - over, over] }];
  let p = [...q], error = Infinity;
  for (let iteration = 0; iteration < 6000; iteration++) {
    for (const g of groups) {
      const current = marginal(p, g.labels, g.target.length);
      if (current.some((v, k) => v === 0 && g.target[k]! > 0)) return identity("unsupported_score_class");
      p = p.map((v, k) => current[g.labels[k]!]! > 0 ? v * g.target[g.labels[k]!]! / current[g.labels[k]!]! : 0);
    }
    if (iteration % 5 !== 0) continue;
    const m = marginal(p, MR, 3);
    error = Math.max(...m.map((v, k) => Math.abs(v - mr[k]!)), Math.abs(marginal(p, BT, 2)[1]! - target), Math.abs(marginal(p, OVER, 2)[1]! - over));
    if (error >= 1e-13) continue;
    // Finish on MR to preserve the owning R3 numerical Draw-tie contract.
    for (let k = 0; k < 3; k++) {
      const old = marginal(p, MR, 3)[k]!;
      p = p.map((v, i) => MR[i] === k ? v * mr[k]! / old : v);
    }
    const joint = base.map((row, h) => row.map((v, a) => q[category(h, a)]! > 0 ? v * p[category(h, a)]! / q[category(h, a)]! : 0));
    const before = deriveSoccerMarketProbabilities({ joint: base, totalLine: 2.5 }).match_result;
    for (const side of ["home", "draw", "away"] as const) {
      const cells = joint.flatMap((row, h) => row.flatMap((v, a) => (h > a ? "home" : h === a ? "draw" : "away") === side ? [{ h, a, v }] : []));
      const oldMass = sum(cells.map(c => c.v));
      if (!(oldMass > 0)) return identity("unsupported_result_class");
      for (const c of cells) joint[c.h]![c.a]! *= before[side] / oldMass;
      const best = cells.reduce((b, c) => c.v > b.v ? c : b);
      const actual = deriveSoccerMarketProbabilities({ joint, totalLine: 2.5 }).match_result[side];
      joint[best.h]![best.a]! += before[side] - actual;
    }
    const final = deriveSoccerMarketProbabilities({ joint, totalLine: 2.5 });
    const finalError = Math.max(...(["home", "draw", "away"] as const).map(side => Math.abs(final.match_result[side] - before[side])), Math.abs(final.total.over - over), Math.abs(final.btts.yes - target));
    if (finalError > 1e-10 || joint.some(row => row.some(v => !Number.isFinite(v) || v < 0))) return identity("joint_verification_failed", finalError, iteration + 1);
    return { joint, applied: true, residual: finalError, iterations: iteration + 1, reason: "btts_only_joint_calibration" };
  }
  return identity("joint_projection_not_converged", error, 6000);
}
