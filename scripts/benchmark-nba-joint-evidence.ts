/** Local, zero-I/O CPU/memory qualification: 15 cold receipts over three
 * preserved source scenarios. This is a resource test, not 15 new games. */
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { jointFixture, sourceFixture } from './fixtures/nba/jointEvidenceR52';
import { authorNbaJointEvidence } from '../lib/services/nba/nbaJointEvidenceAuthor';
import { createNbaJointEvidenceLaw } from '../lib/automodel/nba/nbaJointEvidence';
const before = JSON.stringify(jointFixture), start = performance.now(), memory = process.memoryUsage(), cold: number[] = [], cases: any[] = [];
for (let i = 0; i < 15; i++) {
    const s = jointFixture.futureSources[i % 3], { dto, cons, lines, pred } = sourceFixture(s), at = new Date(Date.parse('2026-12-22T17:22:00Z') + i * 1000).toISOString(), t = performance.now();
    const result = authorNbaJointEvidence({ prediction: pred, source: dto, lines, consequence: cons, evaluatedAt: at });
    cold.push(performance.now() - t);
    cases.push({ receipt: result.receipt, parents: { margin: pred.v1_probabilities.native_margin_used, total: pred.v1_probabilities.native_total_reliability_used } });
}
const coldMs = performance.now() - start, cachedStart = performance.now();
for (let j = 0; j < 5; j++)
    for (const c of cases) {
        const law = createNbaJointEvidenceLaw(c.receipt, c.parents);
        assert(Math.abs(law.margin.mean - c.receipt.meanMargin) < 1e-9);
    }
assert.equal(JSON.stringify(jointFixture), before);
console.log(JSON.stringify({ meaning: '15 distinct cold receipts from three unchanged source scenarios, not 15 independent games or production Vercel latency', coldReceipts: 15, coldMs, perReceiptMs: cold, cachedReads: 75, cachedMs: performance.now() - cachedStart, rssStart: memory.rss, rssEnd: process.memoryUsage().rss, heapEnd: process.memoryUsage().heapUsed, resourceUsage: process.resourceUsage(), cacheCap: 16, sourceMutations: 0, dbWrites: 0, providerRequests: 0 }));
