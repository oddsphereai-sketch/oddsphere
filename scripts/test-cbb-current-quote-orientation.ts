import assert from 'node:assert/strict';
import { mergeCbbCurrentSourceQuotes } from '../lib/cbb/currentSourceQuotes';
import type { CbbQuote } from '../lib/cbb/types';

const at = '2026-12-08T17:52:00Z';
const q = (market: CbbQuote['market'], firstPrice: number, secondPrice: number, line: number | null = null): CbbQuote => ({
  gameId: 7, sportsbook: 'betmgm', market, line, firstPrice, secondPrice,
  provider: 'balldontlie', providerEventId: '7', phase: 'current',
  providerObservedAt: '2026-12-08T17:48:02.920Z', fetchedAt: '2026-12-08T17:51:25.066Z',
});
const bad = q('moneyline', 3300, -10000), spread = q('spread', -105, -115, -24.5), total = q('total', -105, -115, 144.5);
const named = { ...bad, provider: 'owls' as const, orientationVerified: true, firstPrice: -10000, secondPrice: 3300 };
for (const away of [false, true]) {
  const rows = [bad, spread, total].map(r => away && r.market !== 'total' ?
    { ...r, line: r.line === null ? null : -r.line, firstPrice: r.secondPrice, secondPrice: r.firstPrice } : r);
  const before = JSON.stringify(rows), result = mergeCbbCurrentSourceQuotes(rows, 7, at);
  assert.deepEqual(result.quotes, [total]);
  assert.deepEqual(result.quarantined.map(r => r.market), ['moneyline', 'spread']);
  assert(result.quarantined.every(r => r.reason === 'native_moneyline_spread_orientation_conflict'));
  assert.equal(JSON.stringify(rows), before, 'raw source rows are retained exactly');
}
const recover = mergeCbbCurrentSourceQuotes([bad, spread, total, named], 7, at);
assert.equal(recover.quotes.find(r => r.market === 'moneyline'), named, 'a genuine named offer is promoted through the same resolver');
assert.equal(recover.quotes.find(r => r.market === 'moneyline')!.firstPrice, -10000);
assert.equal(bad.firstPrice, 3300, 'never invent a corrected price on the original receipt');
const namedSpread = { ...spread, provider: 'owls' as const, orientationVerified: true, providerObservedAt: '2026-12-08T17:50:33.211Z' };
assert.equal(mergeCbbCurrentSourceQuotes([bad, spread, total, namedSpread], 7, at).quotes.find(r => r.market === 'spread'), namedSpread);
assert.equal(mergeCbbCurrentSourceQuotes([bad, named], 7, at).quotes[0], named, 'an exact reversed named pair rejects wrong native columns without a spread');
const good = { ...bad, firstPrice: -10000, secondPrice: 3300 };
assert.deepEqual(mergeCbbCurrentSourceQuotes([good, spread, total], 7, at).quotes, [good, spread, total]);
for (const sibling of [{ ...spread, providerObservedAt: '2026-12-08T17:47:02.920Z' },
  { ...spread, fetchedAt: '2026-12-08T17:51:24Z' }, { ...spread, providerEventId: 'another-event' },
  { ...spread, sportsbook: 'fanduel' }, { ...spread, line: 0 }, { ...spread, provider: 'owls' as const }]) {
  assert(mergeCbbCurrentSourceQuotes([bad, sibling], 7, at).quotes.includes(bad), 'another receipt/book/clock cannot prove an internal row conflict');
}
// Slightly shaded near-even prices inside the existing .98 tolerance survive.
const nearEven = q('moneyline', 105, -125), nearSpread = q('spread', -110, -110, -.5);
assert.equal(mergeCbbCurrentSourceQuotes([nearEven, nearSpread], 7, at).quarantined.length, 0);
const symmetric = q('moneyline', -110, -110), symmetricNamed = { ...symmetric, provider: 'owls' as const, orientationVerified: true };
assert.equal(mergeCbbCurrentSourceQuotes([symmetric, symmetricNamed], 7, at).quarantined.length, 0);
const future = { ...named, providerObservedAt: '2026-12-08T18:00:00Z', fetchedAt: '2026-12-08T18:00:01Z' };
assert(mergeCbbCurrentSourceQuotes([bad, future], 7, at).quotes.includes(bad), 'future named evidence cannot reject a current row');
console.log('PASS source orientation: both favorite directions, exact native row/clock boundaries, named whole-offer recovery, healthy promotions, shaded even prices, immutable receipts and no fabricated swaps');
