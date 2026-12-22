export { NBA_JOINT_EVIDENCE_ENABLED, NBA_JOINT_EVIDENCE_MODEL_RELEASE } from "./nbaChampionRuntime";
import { createHash } from 'node:crypto';
import { createNbaNativeLocationLaw, type NbaNativeLocationReceipt } from './nbaNativeMarginLocation';
import { createNbaTotalReliabilityLaw, type NbaTotalReliabilityReceipt } from './nbaTotalReliability';
import { forecastNbaJointEvidence, NBA_JOINT_EVIDENCE_HEAD, NBA_JOINT_EVIDENCE_HEAD_HASH } from './nbaJointEvidenceNumerics';
import { nbaForecastTimestampKey as clock } from './nbaForecastClock';
export const NBA_JOINT_EVIDENCE_AVAILABLE_BY = NBA_JOINT_EVIDENCE_HEAD.availableBy;
export const NBA_JOINT_EVIDENCE_RELEASE = 'nba_joint_evidence_2026_12_22_r1_winner_total' as const;
export const NBA_JOINT_EVIDENCE_LEADING_RELEASE = 'nba_leading_2026_12_22_r1_source_strongest_grade_tie' as const;
export type NbaJointParents = {
    margin: NbaNativeLocationReceipt;
    total: NbaTotalReliabilityReceipt;
};
export type NbaJointCoordinates = {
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
};
export type NbaJointMoneylineContext = {
    book: string;
    market: string;
    conflicted: boolean;
    threshold: number;
    fairAtBookContract: number;
    sourceAt: string;
    captureAt: string;
};
/** One source-time interpretation shared by author and receipt validator. */
export function nbaJointMarketHomeProbability(contexts: readonly NbaJointMoneylineContext[], sourceAt: string): number {
    const fair = contexts.filter(q => q.market === 'moneyline' && ['circa', 'pinnacle', 'bookmaker'].includes(q.book) && !q.conflicted && q.threshold === 0 && clock(q.sourceAt) <= clock(q.captureAt) && clock(q.captureAt) <= clock(sourceAt) && Number.isFinite(q.fairAtBookContract) && q.fairAtBookContract > 0 && q.fairAtBookContract < 1).map(q => q.fairAtBookContract).sort((x, y) => x - y);
    if (!fair.length)
        throw Error('Source-time ML context unavailable');
    return fair.length % 2 ? fair[(fair.length - 1) / 2] : (fair[fair.length / 2 - 1] + fair[fair.length / 2]) / 2;
}
export type NbaJointEvidenceReceipt = {
    schema: 'nba-joint-evidence-receipt-r1';
    release: typeof NBA_JOINT_EVIDENCE_RELEASE;
    headHash: string;
    eventId: number;
    evaluatedAt: string;
    sourceEvaluatedAt: string;
    tip: string;
    sourceMarginHash: string;
    sourceTotalHash: string;
    coordinates: NbaJointCoordinates;
    meanMargin: number;
    varianceMargin: number;
    homeWin: number;
    homeCover: number;
    meanTotal: number;
    varianceTotal: number;
    over: number;
};
const canonical = (v: unknown): unknown => Array.isArray(v) ? v.map(canonical) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canonical(x)])) : v;
export const nbaJointEvidenceHash = (v: unknown) => createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const near = (a: number, b: number, tol = 1e-9) => Number.isFinite(a) && Math.abs(a - b) <= tol;
function source(parents: NbaJointParents, c: NbaJointCoordinates) {
    const margin = createNbaNativeLocationLaw(parents.margin), total = createNbaTotalReliabilityLaw(parents.total);
    return forecastNbaJointEvidence({ ...c, margin, total, nativeBase: margin.base, nativeShift: parents.margin.shift });
}
type Forecast = ReturnType<typeof source>;
// A process cache, never a database/history store. Sixteen entries cover a full
// NBA slate while bounding retained native-law arrays. Cache hits rebind parents.
const cache = new Map<string, Forecast>();
function parentsValid(r: NbaJointEvidenceReceipt, p: NbaJointParents): void {
    if (r.sourceMarginHash !== nbaJointEvidenceHash(p.margin) || r.sourceTotalHash !== nbaJointEvidenceHash(p.total) || r.eventId !== p.margin.eventId || r.eventId !== p.total.eventId || r.sourceEvaluatedAt !== p.margin.evaluatedAt || r.sourceEvaluatedAt !== p.total.evaluatedAt || clock(r.sourceEvaluatedAt) > clock(r.evaluatedAt) || clock(r.tip) !== clock(p.total.tip))
        throw Error('NBA joint source/clock binding differs');
}
export function buildNbaJointEvidenceReceipt(args: {
    parents: NbaJointParents;
    coordinates: NbaJointCoordinates;
    tip: string;
    evaluatedAt?: string;
}): NbaJointEvidenceReceipt {
    const p = args.parents, c = args.coordinates, evaluatedAt = args.evaluatedAt ?? p.margin.evaluatedAt;
    if (clock(evaluatedAt) < clock(NBA_JOINT_EVIDENCE_HEAD.availableBy) || clock(evaluatedAt) >= clock(args.tip) || clock(evaluatedAt) < clock(p.margin.evaluatedAt))
        throw Error('NBA joint head is not available at source time');
    const law = source(p, c);
    const r: NbaJointEvidenceReceipt = { schema: 'nba-joint-evidence-receipt-r1', release: NBA_JOINT_EVIDENCE_RELEASE, headHash: NBA_JOINT_EVIDENCE_HEAD_HASH, eventId: p.margin.eventId, evaluatedAt, sourceEvaluatedAt: p.margin.evaluatedAt, tip: args.tip, sourceMarginHash: nbaJointEvidenceHash(p.margin), sourceTotalHash: nbaJointEvidenceHash(p.total), coordinates: structuredClone(c), meanMargin: law.margin.mean, varianceMargin: law.margin.variance, homeWin: law.margin.survival(0), homeCover: law.margin.survival(-c.homeLine), meanTotal: law.total.mean, varianceTotal: law.total.variance, over: law.total.survival(c.totalLine) };
    parentsValid(r, p);
    store(nbaJointEvidenceHash(r), law);
    return r;
}
function store(key: string, value: Forecast) { if (cache.size >= 16)
    cache.delete(cache.keys().next().value!); cache.set(key, value); }
export function createNbaJointEvidenceLaw(r: NbaJointEvidenceReceipt, parents: NbaJointParents): Forecast {
    if (r.schema !== 'nba-joint-evidence-receipt-r1' || r.release !== NBA_JOINT_EVIDENCE_RELEASE || r.headHash !== NBA_JOINT_EVIDENCE_HEAD_HASH || !Number.isSafeInteger(r.eventId) || r.eventId <= 0 || clock(r.evaluatedAt) < clock(NBA_JOINT_EVIDENCE_HEAD.availableBy) || clock(r.evaluatedAt) >= clock(r.tip) || ![r.meanMargin, r.varianceMargin, r.homeWin, r.homeCover, r.meanTotal, r.varianceTotal, r.over].every(Number.isFinite) || r.varianceMargin <= 0 || r.varianceTotal <= 0 || r.meanTotal <= Math.abs(r.meanMargin))
        throw Error('Invalid NBA joint evidence receipt');
    parentsValid(r, parents);
    const key = nbaJointEvidenceHash(r);
    let law = cache.get(key);
    if (!law) {
        law = source(parents, r.coordinates);
        store(key, law);
    }
    if (!near(r.meanMargin, law.margin.mean) || !near(r.varianceMargin, law.margin.variance, 1e-8) || !near(r.homeWin, law.margin.survival(0)) || !near(r.homeCover, law.margin.survival(-r.coordinates.homeLine)) || !near(r.meanTotal, law.total.mean) || !near(r.varianceTotal, law.total.variance, 1e-8) || !near(r.over, law.total.survival(r.coordinates.totalLine)))
        throw Error('NBA joint stored law differs');
    return law;
}
