import artifact from './modelArtifacts/nbaJointEvidenceR1.json';
import quadrature from './modelArtifacts/nbaJointEvidenceQuadratureR1.json';
import { decodeNbaNativeFrozen } from './nbaNativeMarginCodec';
import { nbaNormalCdf } from './nbaNormalProbability';
export type JointMatrix = readonly (readonly number[])[];
export type JointGaussian = {
    mean: readonly number[];
    covariance: JointMatrix;
};
export type JointHead = {
    release: string;
    availableBy: string;
    winner: JointGaussian;
    /** Chronological replay only: absent means the fixed production head is active. */
    marginEnabled?: boolean;
    totalEnabled?: boolean;
    conditionalEnabled?: boolean;
    shape: JointGaussian & {
        weights: readonly number[];
    };
    totalCommon: JointGaussian;
    totalNeutral: JointGaussian;
    totalWeights: readonly number[];
    conditionalWinnerWeights: readonly number[];
};
export type JointLaw = {
    mean: number;
    variance: number;
    survival: (cut: number) => number;
};
export type JointInput = {
    margin: JointLaw;
    total: JointLaw;
    nativeBase: JointLaw;
    independentMargin: number;
    independentTotal: number;
    readerMargin: number;
    readerTotal: number;
    referenceMargin: number;
    referenceTotal: number;
    independentMarginSigma: number;
    marketHomeProbability: number;
    homeLine: number;
    totalLine: number;
    nativeShift: number;
};
export const NBA_JOINT_EVIDENCE_HEAD_HASH = artifact.sha256;
export const NBA_JOINT_EVIDENCE_HEAD = decodeNbaNativeFrozen<JointHead>(artifact);
const Q = decodeNbaNativeFrozen<{
    normal: Record<string, {
        points: number[];
        weights: number[];
    }>;
    legendre: Record<string, {
        points: number[];
        weights: number[];
    }>;
}>(quadrature);
export class NbaJointEvidenceNumericalError extends Error {
}
const fail = (s: string): never => { throw new NbaJointEvidenceNumericalError(s); };
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const sigmoid = (x: number) => x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
const logSigmoid = (x: number) => x >= 0 ? -Math.log1p(Math.exp(-x)) : x - Math.log1p(Math.exp(x));
const logit = (p: number) => { if (!(p > 0 && p < 1))
    return fail('Unresolved source rank'); return Math.log(p) - Math.log1p(-p); };
const bound = (p: number) => { if (!Number.isFinite(p) || p < -2e-12 || p > 1 + 2e-12)
    return fail('Invalid derived CDF'); return Math.max(0, Math.min(1, p)); };
const sameSide = (mean: number, p: number, cut = 0) => (mean >= cut) === (p >= .5);
function expectation(h: number, variance: number, n: number): number {
    if (!Number.isFinite(variance) || variance < -1e-12)
        return fail('Invalid posterior variance');
    const q = Q.normal[n];
    if (!q)
        return fail('Unqualified Gaussian order');
    return q.points.reduce((s, z, i) => s + q.weights[i] * sigmoid(h + Math.sqrt(Math.max(0, variance)) * z), 0);
}
function inverse(p: number, v: number, n: number): number {
    const target = Math.min(p, 1 - p), lp = Math.log(target), q = Q.normal[n], sd = Math.sqrt(v);
    let h = lp - v / 2;
    for (let j = 0; j < 80; j++) {
        const logs = q.points.map((z, i) => Math.log(q.weights[i]) + logSigmoid(h + sd * z));
        const max = Math.max(...logs);
        let mass = 0, derivative = 0;
        for (let i = 0; i < logs.length; i++) {
            const w = Math.exp(logs[i] - max);
            mass += w;
            derivative += w * sigmoid(-h - sd * q.points[i]);
        }
        const step = (max + Math.log(mass) - lp) / (derivative / mass);
        h -= step;
        if (Math.abs(step) < 1e-12)
            return p > .5 ? -h : h;
    }
    return fail('Source rank inverse did not converge');
}
/** Same prior-preserving rank kernel as the sealed research; no grade-only probability. */
export function nbaJointRank(p0: number, x: readonly number[], state: JointGaussian): number {
    const p = bound(p0);
    if (p === 0 || p === 1)
        return p;
    if (x.length !== state.mean.length || state.covariance.length !== x.length || x.some(v => !Number.isFinite(v)))
        return fail('Invalid rank features');
    const prior = dot(x, x), mu = dot(x, state.mean), v = dot(x, state.covariance.map(r => dot(r, x)));
    let h = inverse(p, prior, 65);
    for (const n of [129, 257, 513]) {
        if (Math.abs(expectation(h, prior, n) - p) < 1e-11) {
            const value = expectation(h + mu, v, n), hi = expectation(h + mu, v, 2 * n - 1);
            if (Math.abs(value - hi) > 1e-9)
                return fail('Rank predictive quadrature differs');
            return bound(value);
        }
        h = inverse(p, prior, n);
    }
    return fail('Rank prior quadrature differs');
}
function memoLaw(law: JointLaw): JointLaw {
    const cache = new Map<number, number>();
    return { ...law, survival: (cut: number) => { const old = cache.get(cut); if (old !== undefined)
            return old; const p = bound(law.survival(cut)); cache.set(cut, p); return p; } };
}
function grid(law: JointLaw, order: number, bends: readonly number[]) {
    const sd = Math.sqrt(law.variance), q = Q.legendre[order];
    const bounds = [...new Set([...[-64, -32, -16, -8, -4, -2, -1, 0, 1, 2, 4, 8, 16, 32, 64].map(z => law.mean + sd * z), ...bends])].sort((a, b) => a - b);
    const nodes: number[] = [], weights: number[] = [];
    for (let i = 1; i < bounds.length; i++) {
        const lo = bounds[i - 1], hi = bounds[i];
        for (let j = 0; j < q.points.length; j++) {
            nodes.push((lo + hi) / 2 + (hi - lo) / 2 * q.points[j]);
            weights.push((hi - lo) / 2 * q.weights[j]);
        }
    }
    return { nodes, weights };
}
function changedLaw(source: JointLaw, cdf: (y: number) => number, g: ReturnType<typeof grid>): JointLaw {
    let delta = 0, second = 0;
    for (let i = 0; i < g.nodes.length; i++) {
        const y = g.nodes[i], d = 1 - source.survival(y) - cdf(y);
        delta += g.weights[i] * d;
        second += g.weights[i] * 2 * y * d;
    }
    const mean = source.mean + delta, variance = source.variance + source.mean ** 2 + second - mean ** 2;
    if (!Number.isFinite(mean) || !Number.isFinite(variance) || variance <= 0)
        return fail('Invalid complete law moments');
    return { mean, variance, survival: y => 1 - bound(cdf(y)) };
}
function conditionalSource(p: number, homeWin: number, home: boolean): number {
    return bound(home ? (p - (1 - homeWin)) / homeWin : 1 - p / (1 - homeWin));
}
function interp(p: number, x: readonly number[], y: readonly number[]): number {
    for (let i = 1; i < x.length; i++)
        if (p <= x[i])
            return y[i - 1] + (p - x[i - 1]) * (y[i] - y[i - 1]) / (x[i] - x[i - 1]);
    return 1;
}
function atOrder(input: JointInput, head: JointHead, order: number) {
    const m = input.margin, t = input.total, old = m.survival(0), c = -input.homeLine;
    const gm = grid(m, order, [0, input.nativeShift, c]), gt = grid(t, order, []);
    const heavy = (mu: number, cut: number) => .85 * nbaNormalCdf((mu - cut) / (.85 * input.independentMarginSigma)) + .15 * nbaNormalCdf((mu - cut) / (2.5 * input.independentMarginSigma));
    let homeFirst = 0, awayFirst = 0;
    for (let i = 0; i < gm.nodes.length; i++) {
        const y = gm.nodes[i], sf = m.survival(y);
        if (y > 0)
            homeFirst += gm.weights[i] * sf;
        else
            awayFirst += gm.weights[i] * (1 - sf);
    }
    homeFirst /= old;
    awayFirst /= 1 - old;
    const ind = heavy(input.independentMargin, 0), reader = heavy(input.readerMargin, 0);
    const wx = [1, logit(ind) - logit(old), logit(reader) - logit(ind), logit(input.marketHomeProbability) - logit(reader)];
    let winner = nbaJointRank(old, wx, head.winner);
    const rawWinner = winner;
    if (!sameSide(winner * homeFirst - (1 - winner) * awayFirst, winner))
        winner = old;
    const shapeFeatures = (home: boolean) => {
        const cm = (mu: number) => {
            let first = 0, mass = 0;
            for (const [w, sd] of [[.85, .85 * input.independentMarginSigma], [.15, 2.5 * input.independentMarginSigma]]) {
                const z = mu / sd, p = home ? nbaNormalCdf(z) : nbaNormalCdf(-z), phi = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
                mass += w * p;
                first += w * ((home ? mu : -mu) * p + sd * phi);
            }
            return first / mass;
        };
        const means = [home ? homeFirst : awayFirst, cm(input.independentMargin), cm(input.readerMargin), cm(input.referenceMargin)];
        const ranks = means.map(mu => logit(home ? 1 - m.survival(mu) / old : 1 - (1 - m.survival(-mu)) / (1 - old)));
        return [ranks[1] - ranks[0], ranks[2] - ranks[1], ranks[3] - ranks[2]];
    };
    const hx = shapeFeatures(true), ax = shapeFeatures(false), shapeCdf = (y: number) => {
        if (y === 0)
            return 1 - winner;
        const home = y > 0, p = 1 - m.survival(y), h = conditionalSource(p, old, home), x = home ? hx : ax;
        const mix = head.shape.weights[0] * h + head.shape.weights[1] * nbaJointRank(h, x, head.shape);
        return bound(home ? 1 - winner * (1 - mix) : (1 - winner) * (1 - mix));
    };
    let margin = changedLaw(m, shapeCdf, gm);
    const shapeFallback = !sameSide(margin.mean, winner);
    if (shapeFallback || head.marginEnabled === false)
        margin = m;
    const ip = logit(1 - t.survival(input.independentTotal)), rp = logit(1 - t.survival(input.readerTotal)), bp = logit(1 - t.survival(input.referenceTotal)), mp = logit(1 - t.survival(t.mean));
    const totalComponents: JointLaw[] = [t], totalFallbacks: boolean[] = [];
    for (const [x, state] of [[[1, ip, rp - ip, bp - rp], head.totalCommon], [[ip - mp, rp - ip, bp - rp], head.totalNeutral]] as const) {
        const law = changedLaw(t, y => nbaJointRank(1 - t.survival(y), x, state), gt);
        const fallback = !sameSide(law.mean, law.survival(input.totalLine), input.totalLine);
        totalComponents.push(fallback ? t : law);
        totalFallbacks.push(fallback);
    }
    const mean = dot(head.totalWeights, totalComponents.map(l => l.mean)), variance = dot(head.totalWeights, totalComponents.map(l => l.variance + l.mean * l.mean)) - mean * mean;
    let total: JointLaw = { mean, variance, survival: y => dot(head.totalWeights, totalComponents.map(l => l.survival(y))) };
    const totalFallback = !sameSide(total.mean, total.survival(input.totalLine), input.totalLine);
    if (totalFallback)
        total = t;
    if (head.totalEnabled === false)
        total = t;
    const jointFallback = total.mean <= Math.abs(margin.mean);
    if (jointFallback) {
        margin = m;
        total = t;
    }
    const combined = margin, p = combined.survival(0), cover = combined.survival(c);
    let confidenceFallback = c === 0 || head.conditionalEnabled === false;
    if (c !== 0 && head.conditionalEnabled !== false) {
        const ps = [p, ind, reader, input.nativeBase.survival(0)], cs = [cover, heavy(input.independentMargin, c), heavy(input.readerMargin, c), input.nativeBase.survival(c)];
        const rs = ps.map((v, i) => c > 0 ? (v - cs[i]) / (1 - cs[i]) : v / cs[i]);
        if (rs.some(v => !Number.isFinite(v) || v <= 0 || v >= 1))
            return fail('Invalid conditional winner experts');
        const r = dot(head.conditionalWinnerWeights, rs), newWin = c > 0 ? cover + (1 - cover) * r : cover * r;
        const x = c > 0 ? [0, 1 - p, 1 - cover, 1] : [0, 1 - cover, 1 - p, 1], z = c > 0 ? [0, 1 - newWin, 1 - cover, 1] : [0, 1 - cover, 1 - newWin, 1];
        if (x.some((v, i) => i > 0 && v <= x[i - 1]) || z.some((v, i) => i > 0 && v <= z[i - 1]))
            return fail('Invalid winner bin mass');
        const law = changedLaw(combined, y => interp(1 - combined.survival(y), x, z), gm);
        confidenceFallback = !sameSide(law.mean, newWin) || total.mean <= Math.abs(law.mean);
        if (!confidenceFallback)
            margin = law;
    }
    return { margin, total, combinedMargin: combined, diagnostics: { order, rawWinner, shapeFallback, totalFallback, totalComponentFallbacks: totalFallbacks, jointFallback, confidenceFallback } };
}
/** Deterministic bounded refinement. Exact contract probabilities remain full-law
 * evaluations; the dense research grids are never persisted or read per card. */
export function forecastNbaJointEvidence(raw: JointInput, head: JointHead = NBA_JOINT_EVIDENCE_HEAD) {
    if ([raw.independentMargin, raw.independentTotal, raw.readerMargin, raw.readerTotal, raw.referenceMargin, raw.referenceTotal, raw.independentMarginSigma, raw.homeLine, raw.totalLine, raw.nativeShift].some(v => !Number.isFinite(v)) || raw.independentMarginSigma <= 0 || raw.totalLine <= 0 || raw.margin.variance <= 0 || raw.total.variance <= 0)
        return fail('Invalid joint source input');
    const input = { ...raw, margin: memoLaw(raw.margin), total: memoLaw(raw.total), nativeBase: memoLaw(raw.nativeBase) };
    let previous = atOrder(input, head, 8), lastError = Infinity;
    for (const n of [16, 24, 48]) {
        const next = atOrder(input, head, n);
        const meanError = Math.max(Math.abs(previous.margin.mean - next.margin.mean), Math.abs(previous.total.mean - next.total.mean));
        const varianceError = Math.max(Math.abs(previous.margin.variance - next.margin.variance), Math.abs(previous.total.variance - next.total.variance));
        const probabilityError = Math.max(Math.abs(previous.margin.survival(0) - next.margin.survival(0)), Math.abs(previous.margin.survival(-raw.homeLine) - next.margin.survival(-raw.homeLine)), Math.abs(previous.total.survival(raw.totalLine) - next.total.survival(raw.totalLine)));
        lastError = meanError;
        if (meanError < 1e-7 && varianceError < 1e-5 && probabilityError < 1e-9)
            return { ...next, numerics: { meanError, varianceError, probabilityError } };
        previous = next;
    }
    return fail(`Joint integration did not converge: ${lastError}`);
}
