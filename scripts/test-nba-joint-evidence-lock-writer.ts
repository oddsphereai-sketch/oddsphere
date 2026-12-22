import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
import { NBA_PREDICTION_RECORD_RELEASE, NBA_TOTAL_RELIABILITY_MODEL_RELEASE } from '../lib/automodel/nba/nbaChampionRuntime';
const source = readFileSync('app/api/cron/pregame-sweep/route.ts', 'utf8'), ast = ts.createSourceFile('route.ts', source, ts.ScriptTarget.Latest, true), fn = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'applyLocks');
assert(fn);
const code = ts.transpileModule(fn.getText(ast) + '\nexports.applyLocks=applyLocks;', { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
async function run(verifiedRelease?: string) {
    const rows = ['moneyline', 'spread', 'total'].map((market, i) => ({ id: i + 1, market, model_version: verifiedRelease ?? NBA_PREDICTION_RECORD_RELEASE, locked_at: null as string | null })), originalLocked = { id: 44, market: 'total', model_version: 'opaque-old-lock', locked_at: '2026-12-01T23:00:00Z' }, before = JSON.stringify(originalLocked);
    const audits: any[] = [];
    let selectedVersion: string | null = null;
    const supabase = { from(table: string) { if (table === 'admin_audit_log')
            return { insert: async (row: any) => { audits.push(row); return { error: null }; } }; assert.equal(table, 'prediction_records'); let update: any, guard = false, markets: string[] = []; const q = { update(v: any) { update = v; return q; }, eq(k: string, v: any) { if (k === 'model_version')
                selectedVersion = v;
            else if (k === 'game_id')
                assert.equal(v, 123);
            else if (k === 'sport')
                assert.equal(v, 'nba'); return q; }, in(k: string, v: string[]) { assert.equal(k, 'market'); markets = v; return q; }, is(k: string, v: any) { assert.equal(k, 'locked_at'); assert.equal(v, null); guard = true; return q; }, async select() { assert(guard); assert.equal(selectedVersion, verifiedRelease ?? NBA_PREDICTION_RECORD_RELEASE); assert.deepEqual(Array.from(markets), ['moneyline', 'spread', 'total']); for (const r of rows)
                r.locked_at = update.locked_at; return { data: rows.map(({ id, market }) => ({ id, market })), error: null }; } }; return q; } };
    const exports: any = {};
    vm.runInNewContext(code, { exports, supabase, NBA_PREDICTION_RECORD_RELEASE, NBA_PREDICTION_RECORD_LOCK_MARKETS: ['moneyline', 'spread', 'total'], Date, console });
    const result = await exports.applyLocks('nba', '2026-12-22', [{ game_id: 123, external_id: 999, game_date: '2026-12-23T00:00:00Z', ...(verifiedRelease ? { nbaModelRelease: verifiedRelease } : {}) }]);
    assert.equal(result.locked, 1);
    assert.equal(result.errors.length, 0);
    assert.equal(audits.length, 1);
    assert.equal(audits[0].after_state.model_version, verifiedRelease ?? NBA_PREDICTION_RECORD_RELEASE);
    assert.equal(JSON.stringify(originalLocked), before);
}
void (async () => { await run(); await run(NBA_TOTAL_RELIABILITY_MODEL_RELEASE); console.log('PASS actual targeted NBA lock UPDATE and audit retain the assessed exact current/fallback release, three-market and atomic null-lock guards; zero live IO.'); })();
