import assert from 'node:assert/strict';
import { jointFixture } from './fixtures/nba/jointEvidenceR52';
import { forecastNbaJointEvidence, nbaJointRank, type JointLaw } from '../lib/automodel/nba/nbaJointEvidenceNumerics';
import { createNbaNativeLocationLaw } from '../lib/automodel/nba/nbaNativeMarginLocation';
import { createNbaNativeMarginEnsembleLaw } from '../lib/automodel/nba/nbaNativeMarginEnsemble';
import { createNbaTotalReliabilityLaw } from '../lib/automodel/nba/nbaTotalReliability';
import { nbaNormalCdf } from '../lib/automodel/nba/nbaNormalProbability';
import { gradeNbaMarket, classifyMlConflict, classifySpreadConflict, classifyTotalConflict } from '../lib/services/nba/nbaMarketReview';
import { resolveNbaFairReference } from '../lib/services/nba/nbaMarketIntelligence';
import { V1_CONFIDENCE_CEILING } from '../lib/automodel/nba/nbaFeatureWeights';
import { selectNbaSourceLeadingTie } from '../lib/services/nba/nbaLeadingSelection';
import { headlinePrimaryMarket } from '../app/lab/lib/perPickHeadline';
const before = JSON.stringify(jointFixture), zero = { mean: [0, 0, 0], covariance: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
let priorChecks = 0;
for (const p of [0, 1e-12, 1e-7, .01, .1, .5, .9, 1 - 1e-12, 1])
    for (const x of [[0, 0, 0], [1, .2, -.1], [1, -2, 1]]) {
        assert(Math.abs(nbaJointRank(p, x, zero) - p) < 1e-10);
        priorChecks++;
    }
const shifted = { mean: [.2, -.1, .05], covariance: [[.5, 0, 0], [0, .5, 0], [0, 0, .5]] };
let old = 0;
for (let i = 0; i <= 100; i++) {
    const p = i / 100, value = nbaJointRank(p, [1, .2, -.1], shifted);
    assert(value >= old);
    assert(Math.abs(value + nbaJointRank(1 - p, [1, .2, -.1], { ...shifted, mean: shifted.mean.map(v => -v) }) - 1) < 1e-9);
    old = value;
}
function originalMargin(r: any): JointLaw {
    try {
        return createNbaNativeLocationLaw(r.marginReceipt);
    }
    catch (error) {
        // Exact legacy stored-value oracle, never a production receipt migration.
        assert.match(String(error), /NBA location source binding differs/);
        const p = r.marginReceipt, b = createNbaNativeMarginEnsembleLaw(p.base);
        assert(Math.abs(p.shift - (p.independent.margin - b.mean)) <= 2e-14);
        assert.equal(p.eventId, p.base.eventId);
        assert.equal(p.evaluatedAt, p.base.evaluatedAt);
        return { mean: r.marginMean, variance: r.marginVariance, survival: y => Math.max(0, Math.min(1, (1 - p.weight) * b.survival(y) + p.weight * b.survival(y - p.shift))) };
    }
}
const tier = V1_CONFIDENCE_CEILING as Record<string, number>;
const totals: Record<string, {
    directions: number[];
    recommendations: number[];
    leaders: number[];
    n: number;
}> = {};
let maxError = 0, checked = 0;
const toGrade: any = { best_angle: 'best_signal', lean: 'model_only', watch: 'market_watch', caution: 'sharp_conflict', no_play: null, no_market: 'model_only', held: 'market_watch' };
const toVerdict: any = { best_angle: 'best_angle', lean: 'lean', watch: 'watchlist', caution: 'caution', no_play: 'no_play', no_market: 'no_play', held: 'no_play' };
for (const r of jointFixture.chronological) {
    const margin = originalMargin(r), geometry = r.totalGeometry, total: JointLaw = r.totalReceipt ? createNbaTotalReliabilityLaw(r.totalReceipt) : { mean: r.totalMean, variance: r.totalVariance, survival: y => geometry.means.reduce((s: number, m: number, i: number) => s + geometry.weights[i] * (1 - nbaNormalCdf((y - m) / geometry.sigmas[i])), 0) };
    const actual = forecastNbaJointEvidence({ ...r.coordinates, margin, total, nativeBase: createNbaNativeMarginEnsembleLaw(r.marginReceipt.base) }, r.head), expected = r.expected;
    for (const [got, want, tol] of [[actual.margin.mean, expected.margin.mean, 2e-6], [actual.total.mean, expected.total.mean, 2e-6], [actual.margin.variance, expected.margin.variance, 2e-4], [actual.total.variance, expected.total.variance, 2e-4]]) {
        assert(Math.abs(got - want) < tol, `${r.id} moment ${got} ${want}`);
        maxError = Math.max(maxError, Math.abs(got - want));
    }
    assert(Math.abs(actual.margin.survival(0) - expected.margin.homeWin) < 2e-8);
    for (const q of expected.margin.homeCoverByLine)
        assert(Math.abs(actual.margin.survival(-q.homeLine) - q.probability) < 2e-8);
    for (const q of expected.total.overByLine)
        assert(Math.abs(actual.total.survival(q.line) - q.probability) < 2e-8);
    const cohort = r.release.includes('_r51_') ? 'r51' : 'r50';
    const counts = totals[cohort] ??= { directions: [0, 0, 0], recommendations: [0, 0, 0, 0], leaders: [0, 0, 0, 0], n: 0 };
    counts.n++;
    const evaluated: any[] = [];
    for (const row of r.gradeRows) {
        const market = row.market, above = market === 'moneyline' ? actual.margin.survival(0) : market === 'spread' ? actual.margin.survival(row.side === 'home' ? -row.line : row.line) : actual.total.survival(row.line), p = row.side === 'home' || row.side === 'over' ? above : 1 - above;
        assert(p >= .5 - 1e-12);
        const fair = resolveNbaFairReference({ lines: r.lines, market, pickSide: row.side, pickLine: row.line, selectedSportsbook: row.book }), band = market === 'moneyline' ? (fair.probability === null ? { band: 'market_unavailable', edge: 0 } : classifyMlConflict({ modelProb: p, marketNoVigProb: fair.probability })) : market === 'spread' ? classifySpreadConflict({ modelSpreadHome: -actual.margin.mean, marketSpreadHome: r.coordinates.homeLine, pickSide: row.side }) : classifyTotalConflict({ modelTotal: actual.total.mean, marketTotal: row.line, pickSide: row.side });
        const cap = Math.min(tier[r.confidenceTier], ...r.confidenceCaps.map((q: any) => q.cap)), confidence = Math.round(Math.max(50, Math.min(cap, p * 100)) * 10) / 10;
        const grade = gradeNbaMarket({ ...row.gradingInput, modelProbabilityOnPick: p, confidence, band: fair.probability === null ? 'market_unavailable' : band.band, edge: band.edge / (market === 'spread' ? 10 : market === 'total' ? 15 : 1) });
        assert.equal(grade.grade, row.grade, `${r.id} ${market} grade`);
        const i = ['moneyline', 'spread', 'total'].indexOf(market);
        if (row.result === 'win')
            counts.directions[i]++;
        if (['lean', 'best_angle'].includes(grade.grade)) {
            counts.recommendations[0]++;
            counts.recommendations[row.result === 'win' ? 1 : 2]++;
        }
        evaluated.push({ ...row, grade: grade.grade });
    }
    const get = (m: string) => evaluated.find(r => r.market === m), m = get('moneyline'), s = get('spread'), t = get('total');
    const member: any = { sport: 'nba', predictions: { ml: { grade: toGrade[m.grade] }, nrfi: { grade: toGrade[s.grade] }, total: { grade: toGrade[t.grade] } }, markets: { moneyline: { verdict: { key: toVerdict[m.grade] } }, first_inning: { verdict: { key: toVerdict[s.grade] } }, total: { verdict: { key: toVerdict[t.grade] } } } };
    const preferred = selectNbaSourceLeadingTie(member, r.sourceLeadingMarket);
    if (preferred)
        member.nbaHeadlineMarket = preferred;
    const primary = headlinePrimaryMarket(member), picked = get(primary === 'first_inning_total' ? 'spread' : primary!);
    counts.leaders[0]++;
    if (picked.result === 'win')
        counts.leaders[1]++;
    if (['lean', 'best_angle'].includes(picked.grade)) {
        counts.leaders[2]++;
        if (picked.result === 'win')
            counts.leaders[3]++;
    }
    checked++;
}
assert.equal(checked, 54);
assert.deepEqual(totals.r51.directions, [25, 22, 20]);
assert.deepEqual(totals.r51.recommendations.slice(0, 3), [38, 20, 18]);
assert.deepEqual(totals.r51.leaders, [36, 19, 30, 16]);
assert.deepEqual(totals.r50.directions, [14, 8, 10]);
assert.equal(JSON.stringify(jointFixture), before);
console.log(JSON.stringify({ sources: 54, currentR51: totals.r51, olderR50: totals.r50, priorChecks, monotoneMirrorChecks: 101, maxMomentError: maxError, allSourcesUnchanged: true, providerCalls: 0, dbCalls: 0, meaning: 'Opened historical chronological algorithm parity; not achieved tracking or untouched confirmation' }));
