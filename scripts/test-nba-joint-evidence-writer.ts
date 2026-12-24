import { attachMockNbaAtomicRecordRpc } from "./fixtures/nba/mockAtomicRecordRpc";
import {assessNbaLockCoherence} from "../lib/services/nba/nbaLockCoherence";
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import { jointFixture, sourceFixture } from './fixtures/nba/jointEvidenceR52';
import { buildNbaDailyEdgeGameDto } from '../lib/services/nba/buildNbaDailyEdgeDto';
import { authorNbaJointEvidence, sealNbaJointEvidenceAudit } from '../lib/services/nba/nbaJointEvidenceAuthor';
import { adaptNbaToDailyEdgeResponse } from '../lib/services/nba/adaptNbaToDailyEdgeResponse';
import { NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_MODEL_RELEASE } from '../lib/automodel/nba/nbaJointEvidence';
import { NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from '../lib/automodel/nba/nbaChampionRuntime';
const s = jointFixture.futureSources[0], { dto, a, cons, lines, snapshot, pred } = sourceFixture(s);
const authored = authorNbaJointEvidence({ prediction: pred, source: dto, lines, consequence: cons, evaluatedAt: '2026-12-22T17:21:06.621509+00:00' });
const candidate = buildNbaDailyEdgeGameDto({ snapshot, prediction: authored.prediction, provenance: dto.provenance, lines, splitsRow: null, opportunities: [] });
candidate.grounding_audit = { ...a, model_release: NBA_JOINT_EVIDENCE_MODEL_RELEASE, joint_evidence: sealNbaJointEvidenceAudit({ source: dto, final: candidate, receipt: authored.receipt }) };
const asOf = '2026-12-22T17:22:00Z', sourceAt = '2026-12-22T14:33:43.798Z', realRequire = createRequire(`${process.cwd()}/lib/services/nba/buildNbaPredictionRecords.ts`);
async function run(mode: 'unlocked' | 'locked' | 'race' | 'fallback' | 'wrong-release') {
    const game = structuredClone(mode === 'fallback' ? dto : candidate);
    if (mode === 'fallback')
        game.grounding_audit = { ...game.grounding_audit, model_release: NBA_TOTAL_RELIABILITY_MODEL_RELEASE, joint_evidence_context: { status: 'whole_original_parent', reason: 'synthetic missing pair' } };
    if (mode === 'wrong-release')
        game.grounding_audit!.model_release = NBA_TOTAL_RELIABILITY_MODEL_RELEASE;
    const originals: any[] = ['moneyline', 'spread', 'total'].map((market, i) => ({ id: i + 1, game_id: s.gameId, market, model_version: NBA_TOTAL_RELIABILITY_MODEL_RELEASE, locked_at: mode === 'locked' ? '2026-12-22T23:00:00Z' : null, snapshot_json: { original: i, actualMember: structuredClone(dto) } }));
    const before = JSON.stringify(originals), gameBefore = JSON.stringify(game);
    let calls = 0;
    if (mode === 'locked')
        (game.grounding_audit!.joint_evidence as any).receipt.headHash = 'opaque-future-head-must-not-reinterpret-lock';
    const db = { from(table: string) { assert.equal(table, 'prediction_records'); let payload: any = null, id = 0, guard = false; const q = { select() { return q; }, eq(k: string, v: unknown) { if (k === 'id')
                id = Number(v); return q; }, is(k: string, v: unknown) { assert.equal(k, 'locked_at'); assert.equal(v, null); guard = true; return q; }, update(p: unknown) { payload = p; calls++; if (mode === 'race')
                for (const r of originals)
                    r.locked_at = '2026-12-22T23:00:00Z'; return q; }, then(done: (x: unknown) => unknown) { if (!payload)
                return Promise.resolve(done({ data: structuredClone(originals), error: null })); assert(guard); const row = originals.find(r => r.id === id); if (row.locked_at)
                return Promise.resolve(done({ data: [], error: null })); Object.assign(row, payload); return Promise.resolve(done({ data: [{ id }], error: null })); } }; return q; } };
    attachMockNbaAtomicRecordRpc(db);
    const packet = { as_of: asOf, slate_date_et: '2026-12-22', utc_window: { startISO: sourceAt, endISO: s.tip }, provisional: true as const, notice: '', injury_ingest_enabled: true, market_signals_capability: 'unavailable_unvalidated_source' as const, games: [game] };
    const exports: any = {}, code = ts.transpileModule(readFileSync('lib/services/nba/buildNbaPredictionRecords.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    class TestDate extends Date {
        constructor(value?: string | number) { super(value ?? asOf); }
        static now() { return Date.parse(asOf); }
    }
    vm.runInNewContext(code, { exports, require: (name: string) => name === './buildNbaDailyEdgeAdapted' ? { buildNbaDailyEdgePipeline: async () => ({ nbaDto: packet, dbIdByExternalId: new Map([[game.game_external_id, s.gameId]]) }) } : name === '../../config/officialTrackingStart' ? { isPublicallyTracked: () => true, NBA_SPREAD_OFFICIAL_TRACKING_START: '2026-10-20' } : realRequire(name), Date: TestDate, Map, Set, console });
    const execute = () => exports.createNbaPredictionRecords({ slateDate: '2026-12-22', apply: true, launchDay: false, deferLock: true, supabase: db });
    if (mode === 'wrong-release') {
        await assert.rejects(execute, /parent model identifier/);
        assert.equal(calls, 0);
        return;
    }
    const result = await execute();
    assert.equal(result.errors.length, 0);
    if (mode === 'locked') {
        assert.equal(calls, 0);
        assert.equal(JSON.stringify(originals), before);
        assert.equal(result.skippedLocked, 3);
        return;
    }
    if (mode === 'race') {
        assert.equal(result.updatedCount, 0);
        assert.equal(result.skippedLocked, 3);
        for (const r of originals) {
            assert.equal(r.model_version, NBA_TOTAL_RELIABILITY_MODEL_RELEASE);
            assert.equal(r.snapshot_json.original, r.id - 1);
        }
        return;
    }
    assert.equal(result.updatedCount, 3);
    assert.equal(JSON.stringify(game), gameBefore);
    const member = adaptNbaToDailyEdgeResponse(packet).games[0];
    assert.deepEqual(assessNbaLockCoherence({gameIds:[s.gameId],rows:originals}).blockedGameIds,[]);
    if(mode==='fallback'){
      const wrong=structuredClone(originals);wrong[0].odds_american++;assert.deepEqual(assessNbaLockCoherence({gameIds:[s.gameId],rows:wrong}).blockedGameIds,[s.gameId]);
      const stale=structuredClone(originals);for(const row of stale){delete row.snapshot_json.nba_grounding_audit.joint_evidence_context;delete row.snapshot_json.nba_game_dto_at_capture.grounding_audit.joint_evidence_context;}assert.deepEqual(assessNbaLockCoherence({gameIds:[s.gameId],rows:stale}).blockedGameIds,[s.gameId]);
      const mixed=structuredClone(originals);mixed[0].model_version=NBA_JOINT_EVIDENCE_MODEL_RELEASE;assert.deepEqual(assessNbaLockCoherence({gameIds:[s.gameId],rows:mixed}).blockedGameIds,[s.gameId]);
    }
    for (const r of originals) {
        const slot = game.intelligence[r.market === 'moneyline' ? 'ml' : r.market as 'spread' | 'total'];
        assert.equal(r.model_version, mode === 'fallback' ? NBA_TOTAL_RELIABILITY_MODEL_RELEASE : NBA_JOINT_EVIDENCE_MODEL_RELEASE);
        assert.equal(r.snapshot_json.model_version, r.model_version);
        assert.equal(r.side, slot.pick_side);
        assert.equal(r.odds_american, slot.current_price.odds_american);
        assert.equal(r.model_probability, slot.model_prob_on_pick);
        assert.equal(r.locked_at, null);
        if (mode === 'unlocked') {
            assert.equal(r.calibration_version, NBA_JOINT_EVIDENCE_RELEASE);
            assert.deepEqual(r.snapshot_json.nba_game_dto_at_capture, game);
            assert.deepEqual(r.snapshot_json.nba_daily_edge_game_at_capture, member);
        }
    }
}
void (async () => { for (const mode of ['unlocked', 'locked', 'race', 'fallback', 'wrong-release'] as const)
    await run(mode); console.log('PASS R52 actual writer: full contracts/member capture, source-version fallback, wrong-version refusal, opaque legacy locks and atomic raced locks; zero production writes.'); })();
