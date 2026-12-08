import { cbbImpliedProbability } from './marketEvidence';
import type { CbbQuote } from './types';
type Quote = CbbQuote & { orientationVerified?: boolean };

export const CBB_CURRENT_QUOTE_ORIENTATION_RELEASE = 'cbb_current_quote_orientation_2026_12_08_r1_native_contract_coherence' as const;

/** A transport's home/away columns are not independent school-name proof.
 * Preserve the raw receipt, quarantine contradictory contracts, and let the
 * existing resolver choose another whole genuine offer. Never swap prices. */
export function qualifyCbbCurrentQuoteOrientation(quotes: readonly Quote[]) {
  const rejected = new Map<Quote, string>();
  const unverified = (q: Quote) => q.provider === 'balldontlie' && q.orientationVerified !== true;
  for (const q of quotes.filter(unverified)) {
    const named = quotes.filter(r => r.orientationVerified === true && r.gameId === q.gameId &&
      r.sportsbook === q.sportsbook && r.market === q.market);
    const direct = named.some(r => r.line === q.line && r.firstPrice === q.firstPrice && r.secondPrice === q.secondPrice);
    const reversed = q.market !== 'total' && named.some(r =>
      r.line === (q.line === null ? null : -q.line) && r.firstPrice === q.secondPrice && r.secondPrice === q.firstPrice);
    if (reversed && !direct) rejected.set(q, 'named_pair_proves_native_orientation_conflict');
    if (q.market !== 'moneyline') continue;
    // Require the same complete native HTTP row, not another book, game,
    // provider update or an old spread carried forward into a new moneyline.
    const spreads = quotes.filter(s => unverified(s) && s.market === 'spread' && s.gameId === q.gameId &&
      s.sportsbook === q.sportsbook && s.providerObservedAt === q.providerObservedAt && s.fetchedAt === q.fetchedAt &&
      s.providerEventId === q.providerEventId && s.line !== null && s.line !== 0);
    if (spreads.length !== 1) continue;
    const s = spreads[0], homeFavored = s.line! < 0;
    if (![s.line, q.firstPrice, q.secondPrice, s.firstPrice, s.secondPrice].every(v =>
      typeof v === 'number' && Number.isFinite(v)) ||
      ![q.firstPrice, q.secondPrice, s.firstPrice, s.secondPrice].every(v => Math.abs(v) >= 100)) continue;
    // Favorite wins OR opponent covers the favorite's negative handicap
    // covers every final score (including integer-line refunds). A total
    // purchase cost below the existing 0.98 quote-coherence floor is an
    // internally contradictory source row, independent of any model forecast.
    const coverCost = cbbImpliedProbability(homeFavored ? q.firstPrice : q.secondPrice) +
      cbbImpliedProbability(homeFavored ? s.secondPrice : s.firstPrice);
    if (coverCost < 0.98) {
      rejected.set(q, 'native_moneyline_spread_orientation_conflict');
      rejected.set(s, 'native_moneyline_spread_orientation_conflict');
    }
  }
  return { quotes: quotes.filter(q => !rejected.has(q)), rejected: [...rejected].map(([quote, reason]) => ({ quote, reason })) };
}
