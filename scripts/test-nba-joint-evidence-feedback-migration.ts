import assert from 'node:assert/strict';
import { loadNbaMarginCalibrationContext, NBA_MARGIN_FEEDBACK_KEY, NBA_MARGIN_FEEDBACK_RELEASE } from '../lib/services/nba/nbaMarginResidualFeedback';
import { loadNbaNativeTotalContext, NBA_NATIVE_TOTAL_FEEDBACK_KEY, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE } from '../lib/services/nba/nbaNativeTotalFeedback';
import { readNbaTotalReliabilityContext, NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE } from '../lib/services/nba/nbaTotalReliabilityFeedback';
import { nbaTotalReliabilityHash } from '../lib/automodel/nba/nbaTotalReliability';
const at = '2026-12-22T18:00:00Z';
class Db {
    payloads = new Map<string, any>();
    reads: string[] = [];
    histories = 0;
    from(table: string) {
        let fields = '', key = '', market = '', ids: number[] | null = null;
        const run = () => {
            if (table === 'lab_response_snapshots') {
                this.reads.push(key);
                return { data: this.payloads.has(key) ? { payload: structuredClone(this.payloads.get(key)) } : null, error: null };
            }
            assert.equal(table, 'prediction_grades');
            if (fields === 'id')
                return { data: { id: 999999999 }, error: null };
            if (ids)
                return { data: ids.map(id => ({ id, prediction_record_id: 1, prediction_records: { id: 1, sport: 'nba', market, root: 'explicitly-unrelated-synthetic', calibration_version: 'explicitly-unrelated-synthetic', calibration: null } })), error: null };
            this.histories++;
            return { data: [], error: null };
        };
        const q = { select(v: string) { fields = v; return q; }, eq(k: string, v: string) { if (k === 'snapshot_key')
                key = v; if (k === 'prediction_records.market')
                market = v; return q; }, in(k: string, v: unknown[]) { if (k === 'id')
                ids = v as number[]; return q; }, gte() { return q; }, lte() { return q; }, or() { return q; }, order() { return q; }, limit() { return q; }, abortSignal() { return q; }, maybeSingle: async () => run(), then(done: (r: unknown) => unknown) { return Promise.resolve(run()).then(done); } };
        return q;
    }
}
async function main() {
    const seed = new Db(), m = await loadNbaMarginCalibrationContext({ client: seed as never, evaluatedAt: at }), t = await loadNbaNativeTotalContext({ client: seed as never, evaluatedAt: at, enableReliability: true });
    // Seed exact older namespaces from valid complete checkpoints; synthetic old
    // originals stay byte-identical and are never upserted by these SELECT loaders.
    const db = new Db(), oldM = { ...structuredClone(m.checkpoint), release: 'nba_margin_feedback_2026_12_15_r5_complete_game_checkpoint' }, oldT = { ...structuredClone(t.checkpoint), release: 'nba_native_total_feedback_2026_12_18_r7_reliability_source_stream' }, oldR: any = { ...structuredClone(t.reliability!.checkpoint), release: 'nba_total_reliability_feedback_2026_12_18_r1_shared_final_stream' };
    const { integrityHash: _, ...body } = oldR;
    void _;
    oldR.integrityHash = nbaTotalReliabilityHash(body);
    const mk = NBA_MARGIN_FEEDBACK_KEY.replace(/::joint_r1_parent$/, ''), tk = NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY.replace(/::joint_r1_parent$/, ''), rk = NBA_TOTAL_RELIABILITY_FEEDBACK_KEY.replace(/::joint_r1_parent$/, '');
    db.payloads.set(mk, oldM);
    db.payloads.set(tk, oldT);
    db.payloads.set(rk, oldR);
    const original = JSON.stringify([...db.payloads]);
    const migratedM = await loadNbaMarginCalibrationContext({ client: db as never, evaluatedAt: at }), before = db.histories, migratedT = await loadNbaNativeTotalContext({ client: db as never, evaluatedAt: at, enableReliability: true });
    assert.equal(db.histories - before, 1, 'one shared Total history scan for both heads');
    assert.equal(migratedM.checkpoint.release, NBA_MARGIN_FEEDBACK_RELEASE);
    assert.equal(migratedT.checkpoint.release, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_RELEASE);
    assert.equal(migratedT.reliability!.checkpoint.release, NBA_TOTAL_RELIABILITY_FEEDBACK_RELEASE);
    for (const k of ['state', 'ensembleState', 'locationState', 'consumedIdsGzipBase64', 'ensembleConsumedIdsGzipBase64', 'locationConsumedIdsGzipBase64', 'pending', 'pendingGradeIds', 'gradeCursor'] as const)
        assert.deepEqual((migratedM.checkpoint as any)[k], (oldM as any)[k], `Margin migration ${k}`);
    for (const k of ['state', 'nativeState', 'consumedIdsGzipBase64', 'nativeConsumedIdsGzipBase64', 'pending', 'pendingGradeIds', 'gradeCursor'] as const)
        assert.deepEqual(migratedT.checkpoint[k], oldT[k], `Total migration ${k}`);
    for (const k of ['state', 'consumedExternalIds', 'consumedOriginalIds', 'pending', 'updatedAt'] as const)
        assert.deepEqual(migratedT.reliability!.checkpoint[k], oldR[k], `reliability migration ${k}`);
    assert.equal(JSON.stringify([...db.payloads]), original, 'old namespace never written or changed');
    db.payloads.set(NBA_MARGIN_FEEDBACK_KEY, migratedM.checkpoint);
    db.payloads.set(NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY, migratedT.checkpoint);
    db.payloads.set(NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, migratedT.reliability!.checkpoint);
    db.reads = [];
    await loadNbaMarginCalibrationContext({ client: db as never, evaluatedAt: at });
    await loadNbaNativeTotalContext({ client: db as never, evaluatedAt: at, enableReliability: true });
    assert.deepEqual(db.reads, [NBA_MARGIN_FEEDBACK_KEY, NBA_TOTAL_RELIABILITY_FEEDBACK_KEY, NBA_NATIVE_TOTAL_RELIABILITY_PARENT_FEEDBACK_KEY]);
    const corrupted = new Db();
    corrupted.payloads.set(rk, { ...oldR, integrityHash: 'bad' });
    await assert.rejects(() => readNbaTotalReliabilityContext({ client: corrupted as never, evaluatedAt: at }), /integrity/);
    assert(!db.payloads.has(NBA_NATIVE_TOTAL_FEEDBACK_KEY));
    console.log('PASS R52 three parent migrations: exact state/IDs/pending/frontiers, read-only older namespaces, original checksum refusal, one shared Total history and three normal checkpoint reads.');
}
void main();
