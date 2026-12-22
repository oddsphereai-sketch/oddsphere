import { loadNbaMarginCalibrationContext, NBA_MARGIN_FEEDBACK_KEY } from "../lib/services/nba/nbaMarginResidualFeedback";
import { loadNbaNativeTotalContext, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY } from "../lib/services/nba/nbaNativeTotalFeedback";
import { NBA_TOTAL_RELIABILITY_FEEDBACK_KEY } from "../lib/services/nba/nbaTotalReliabilityFeedback";
import assert from 'node:assert/strict';
import { jointFixture, sourceFixture } from './fixtures/nba/jointEvidenceR52';
import { buildNbaDailyEdgeGameDto } from '../lib/services/nba/buildNbaDailyEdgeDto';
import { authorNbaJointEvidence, sealNbaJointEvidenceAudit } from '../lib/services/nba/nbaJointEvidenceAuthor';
import { assertNbaNativeMarginMember } from '../lib/services/nba/nbaNativeMarginMember';
import { assertNbaNativeTotalMember } from '../lib/services/nba/nbaNativeTotalMember';
import { adaptNbaToDailyEdgeResponse } from '../lib/services/nba/adaptNbaToDailyEdgeResponse';
import { headlinePrimaryMarket } from '../app/lab/lib/perPickHeadline';
import { selectNbaSourceLeadingTie } from '../lib/services/nba/nbaLeadingSelection';
import { assessNbaLockCoherence } from '../lib/services/nba/nbaLockCoherence';
import { NBA_PREDICTION_RECORD_RELEASE } from '../lib/automodel/nba/nbaChampionRuntime';
import { NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_MODEL_RELEASE } from '../lib/automodel/nba/nbaJointEvidence';
import { applyNbaLockedMemberSnapshotPrecedence, buildNbaLockedMemberCapture } from '../lib/services/nba/nbaLockedMemberSnapshot';
import { readNbaTotalReliabilityContext, observeNbaTotalReliabilityGrade, finalizeNbaTotalReliabilityContext } from '../lib/services/nba/nbaTotalReliabilityFeedback';
import { readNbaJointParentObservation } from '../lib/services/nba/nbaJointParentObservation';
class SharedFeedbackDb {
    payloads = new Map<string, any>();
    histories = 0;
    constructor(readonly rows: any[]) { }
    from(table: string) {
        let fields = '', key = '', market = '', ids: number[] | null = null, roots: string[] | null = null, lower = -Infinity, upper = Infinity;
        const run = () => {
            if (table === 'lab_response_snapshots')
                return { data: this.payloads.has(key) ? { payload: structuredClone(this.payloads.get(key)) } : null, error: null };
            assert.equal(table, 'prediction_grades');
            if (fields === 'id')
                return { data: { id: 999999999 }, error: null };
            if (ids)
                return { data: ids.map(id => ({ id, prediction_record_id: 1, prediction_records: { id: 1, sport: 'nba', market, root: 'synthetic-unrelated', calibration_version: 'synthetic-unrelated', calibration: null } })), error: null };
            this.histories++;
            assert(fields.includes('joint:snapshot_json->nba_grounding_audit->joint_evidence'));
            return { data: structuredClone(this.rows.filter(r => r.prediction_records.market === market && (!roots || roots.includes(r.prediction_records.root ?? r.prediction_records.calibration_version)) && Date.parse(r.graded_at) >= lower && Date.parse(r.graded_at) <= upper).sort((a, b) => Date.parse(a.graded_at) - Date.parse(b.graded_at) || a.id - b.id)), error: null };
        };
        const q = { select(v: string) { fields = v; return q; }, eq(k: string, v: string) { if (k === 'snapshot_key')
                key = v; if (k === 'prediction_records.market')
                market = v; return q; }, in(k: string, v: unknown[]) { if (k === 'id')
                ids = v as number[];
            else if (k === 'prediction_records.calibration_version')
                roots = v as string[]; return q; }, gte(k: string, v: string) { if (k === 'graded_at')
                lower = Date.parse(v); return q; }, lte(k: string, v: string) { if (k === 'graded_at')
                upper = Date.parse(v); return q; }, or() { return q; }, order() { return q; }, limit() { return q; }, abortSignal() { return q; }, maybeSingle: async () => run(), then(done: (r: unknown) => unknown) { return Promise.resolve(run()).then(done); } };
        return q;
    }
}
async function main() {
    const sharedRows: any[] = [];
    const bytes = JSON.stringify(jointFixture), client: any = { from: () => { const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: null, error: null }) }; return q; } };
    const context = await readNbaTotalReliabilityContext({ client, evaluatedAt: '2026-12-23T12:00:00Z' }), initial = context.checkpoint.state.point.updates;
    let checked = 0, oppositeSourceResults = 0;
    for (const s of jointFixture.futureSources) {
        const { dto, a, cons, lines, snapshot, pred } = sourceFixture(s);
        assert.equal(s.actualMargin, null);
        assert.equal(s.actualTotal, null);
        const base = buildNbaDailyEdgeGameDto({ snapshot, prediction: pred, provenance: dto.provenance, lines, splitsRow: null, opportunities: [] });
        for (const k of ['ml', 'spread', 'total'] as const) {
            assert.equal(base.intelligence[k].grade, dto.intelligence[k].grade);
            assert.equal(base.intelligence[k].model_confidence, dto.intelligence[k].model_confidence);
            assert(Math.abs(base.intelligence[k].model_prob_on_pick! - dto.intelligence[k].model_prob_on_pick) < 1e-9);
            assert.equal(base.intelligence[k].current_price.odds_american, dto.intelligence[k].current_price.odds_american);
        }
        const authored = authorNbaJointEvidence({ prediction: pred, source: dto, lines, consequence: cons, evaluatedAt: '2026-12-22T17:21:06.621509+00:00' }), game = buildNbaDailyEdgeGameDto({ snapshot, prediction: authored.prediction, provenance: dto.provenance, lines, splitsRow: null, opportunities: [] });
        const audit = sealNbaJointEvidenceAudit({ source: dto, final: game, receipt: authored.receipt });
        game.grounding_audit = { ...a, joint_evidence: audit };
        assert(assertNbaNativeMarginMember(game));
        assert(assertNbaNativeTotalMember(game));
        for (const k of ['ml', 'spread', 'total'] as const) {
            const row = game.intelligence[k], expected = jointFixture.futureRows.find((r: any) => r.arm === 'spread_conditioned_winner_pool' && r.sourceSpreadId === s.id && r.market === (k === 'ml' ? 'moneyline' : k));
            assert.equal(row.pick_side, expected.side);
            assert.equal(row.consensus_line, expected.line);
            assert.equal(row.grade, expected.grade);
            assert.equal(row.current_price.sportsbook, expected.book);
            assert.equal(row.current_price.odds_american, expected.price);
            assert(Math.abs(row.model_prob_on_pick! - expected.probability) < 2e-8);
        }
        const payload = { predicted_home_score: game.projection.home_score, predicted_away_score: game.projection.away_score, predicted_total: game.projection.total, predicted_spread_home: game.projection.spread_home, nba_grounding_audit: game.grounding_audit, nba_game_dto_at_capture: game };
        const rows = ['moneyline', 'spread', 'total'].map(m => { const row = game.intelligence[m === 'moneyline' ? 'ml' : m as 'spread' | 'total']; return { game_id: s.gameId, market: m, pick: row.pick_side!, line_value: m === 'moneyline' ? null : row.consensus_line, odds_american: row.current_price.odds_american, model_probability: row.model_prob_on_pick, model_version: NBA_PREDICTION_RECORD_RELEASE, locked_at: null, snapshot_json: payload }; });
        const valid = assessNbaLockCoherence({ gameIds: [s.gameId], rows });
        assert.deepEqual(valid.blockedGameIds, [], JSON.stringify(valid));
        const wrongPrice = structuredClone(rows);
        wrongPrice[0].odds_american! += 1;
        assert.deepEqual(assessNbaLockCoherence({ gameIds: [s.gameId], rows: wrongPrice }).blockedGameIds, [s.gameId]);
        const wrongProbability = structuredClone(rows);
        wrongProbability[0].model_probability! += .01;
        assert.deepEqual(assessNbaLockCoherence({ gameIds: [s.gameId], rows: wrongProbability }).blockedGameIds, [s.gameId]);
        for (const mutate of [(g: any) => g.projection.total++, (g: any) => g.intelligence.ml.model_prob_on_pick += .01, (g: any) => g.intelligence.total.current_price.odds_american++, (g: any) => g.grounding_audit.joint_evidence.receipt.coordinates.independentMargin++]) {
            const corrupt = structuredClone(game);
            mutate(corrupt);
            assert.throws(() => assertNbaNativeMarginMember(corrupt));
        }
        const sourceMember = adaptNbaToDailyEdgeResponse({ as_of: s.asOf, slate_date_et: '2026-12-22', utc_window: { startISO: s.asOf, endISO: s.tip }, provisional: true, notice: '', injury_ingest_enabled: true, market_signals_capability: 'unavailable_unvalidated_source', games: [dto] }).games[0];
        const capture = buildNbaLockedMemberCapture({ gameDto: dto, memberGame: sourceMember }), lockedAt = new Date(Date.parse(s.tip) - 3600000).toISOString(), locked = ['moneyline', 'spread', 'total'].map(m => ({ game_id: s.gameId, market: m, locked_at: lockedAt, snapshot_json: structuredClone(capture) })), lockedBytes = JSON.stringify(locked), restored = applyNbaLockedMemberSnapshotPrecedence({ games: [game], dbIdByExternalId: new Map([[dto.game_external_id, s.gameId]]), rows: locked });
        assert.deepEqual(restored.games[0], { ...dto, locked_at: lockedAt });
        assert.deepEqual(restored.memberGamesByExternalId.get(dto.game_external_id), { ...sourceMember, lockState: "locked", lockedAt });
        assert.equal(JSON.stringify(locked), lockedBytes);
        // Artificial finals solely for source-learning/official-tuple invariants; not target outcomes.
        const total = game.intelligence.total, actualTotal = 240, official = total.pick_side === 'over' ? (actualTotal - total.consensus_line!) : (total.consensus_line! - actualTotal), result = official > 0 ? 'win' : official < 0 ? 'loss' : 'push', record: any = { id: 990000 + checked, external_id: dto.game_external_id, sport: 'nba', market: 'total', root: NBA_JOINT_EVIDENCE_RELEASE, model_version: NBA_JOINT_EVIDENCE_MODEL_RELEASE, game_date: s.tip, locked_at: lockedAt, correction: null, side: total.pick_side, line_value: total.consensus_line, odds_american: total.current_price.odds_american, model_probability: total.model_prob_on_pick, calibration: a.total_calibration, reliability: a.total_reliability, joint: audit };
        const grade: any = { id: 880000 + checked, prediction_record_id: record.id, result, grade_source: 'auto_score_ingest', graded_at: new Date(Date.parse(s.tip) + 5 * 3600000 + 1).toISOString(), actual_home_score: 130, actual_away_score: 110, prediction_records: record }, immutable = JSON.stringify(grade);
        assert(readNbaJointParentObservation(record, grade));
        observeNbaTotalReliabilityGrade(context, grade);
        observeNbaTotalReliabilityGrade(context, grade);
        assert.equal(JSON.stringify(grade), immutable);
        if (audit.sourceSlots.total.pick_side !== total.pick_side)
            oppositeSourceResults++;
        sharedRows.push({ ...structuredClone(grade), prediction_records: { ...structuredClone(record), independent: a.independent_projection, knowledge: a.market_reader_knowledge_state.independentInput } });
        const spread = game.intelligence.spread, signed = (spread.pick_side === 'home' ? 20 : -20) + spread.consensus_line!;
        sharedRows.push({ ...structuredClone(grade), id: grade.id + 100, prediction_record_id: record.id + 100, result: signed > 0 ? 'win' : signed < 0 ? 'loss' : 'push', prediction_records: { ...structuredClone(record), id: record.id + 100, market: 'spread', calibration_version: NBA_JOINT_EVIDENCE_RELEASE, side: spread.pick_side, line_value: spread.consensus_line, odds_american: spread.current_price.odds_american, model_probability: spread.model_prob_on_pick, calibration: a.margin_calibration, nativeAudit: a.native_margin_ensemble, independent: a.independent_projection, knowledge: a.market_reader_knowledge_state.independentInput } });
        const corrupt = structuredClone(grade);
        corrupt.prediction_records.odds_american++;
        assert.throws(() => observeNbaTotalReliabilityGrade(context, corrupt));
        checked++;
    }
    finalizeNbaTotalReliabilityContext(context, context.evaluatedAt);
    assert.equal(context.checkpoint.state.point.updates, initial + 3);
    assert.equal(context.checkpoint.consumedOriginalIds.length, 3);
    assert(oppositeSourceResults > 0);
    assert.equal(JSON.stringify(jointFixture), bytes);
    const sharedDb = new SharedFeedbackDb(sharedRows), sharedBefore = JSON.stringify(sharedRows), evaluatedAt = '2026-12-23T12:00:00Z';
    const margin = await loadNbaMarginCalibrationContext({ client: sharedDb as never, evaluatedAt }), totalContext = await loadNbaNativeTotalContext({ client: sharedDb as never, evaluatedAt, enableReliability: true });
    assert.equal(margin.diagnostics.applied, 3);
    assert.equal(totalContext.diagnostics.applied, 3);
    assert.equal(totalContext.diagnostics.nativeApplied, 3);
    assert.equal(totalContext.reliability!.diagnostics.applied, 3);
    assert.equal(sharedDb.histories, 2, 'one existing history stream per parent market');
    assert.equal(JSON.stringify(sharedRows), sharedBefore);
    sharedDb.payloads.set(NBA_MARGIN_FEEDBACK_KEY, margin.checkpoint);
    sharedDb.payloads.set(NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY, totalContext.checkpoint);
    sharedDb.payloads.set(NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, totalContext.reliability!.checkpoint);
    assert.equal((await loadNbaMarginCalibrationContext({ client: sharedDb as never, evaluatedAt })).diagnostics.applied, 0);
    const again = await loadNbaNativeTotalContext({ client: sharedDb as never, evaluatedAt, enableReliability: true });
    assert.equal(again.diagnostics.applied, 0);
    assert.equal(again.reliability!.diagnostics.applied, 0);
    assert.equal(JSON.stringify(sharedRows), sharedBefore);
    const tie: any = { sport: 'nba', predictions: { ml: { grade: 'model_only' }, nrfi: { grade: 'market_watch' }, total: { grade: 'model_only' } }, markets: { moneyline: { verdict: { key: 'lean' } }, first_inning: { verdict: { key: 'watchlist' } }, total: { verdict: { key: 'lean' } } } };
    assert.equal(headlinePrimaryMarket(tie), 'moneyline');
    tie.nbaHeadlineMarket = selectNbaSourceLeadingTie(tie, 'total');
    assert.equal(headlinePrimaryMarket(tie), 'total');
    tie.markets.moneyline.verdict.key = 'best_angle';
    assert.equal(headlinePrimaryMarket(tie), 'moneyline');
    tie.markets.moneyline.verdict.key = 'lean';
    tie.markets.total.verdict.key = 'watchlist';
    assert.equal(selectNbaSourceLeadingTie(tie, 'total'), undefined);
    assert.equal(headlinePrimaryMarket(tie), 'moneyline');
    console.log(JSON.stringify({ frozenSourceGames: checked, originalFullBuilderControls: 9, candidateFullBuilderContracts: 9, newLocksValidated: 3, wrongPriceProbabilityAndCorruptionRefused: true, legacyLocksAndReadersExact: true, syntheticFinalsOnly: true, originalSourceLearningOnceOnly: true, oppositeOfficialAndParentOutcomes: oppositeSourceResults, allPublicRecordsUnchanged: true, leadingGradePrecedenceProved: true, providerCalls: 0, productionWrites: 0 }));
}
void main();
