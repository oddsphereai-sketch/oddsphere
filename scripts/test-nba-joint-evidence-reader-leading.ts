import { jointFixture } from "./fixtures/nba/jointEvidenceR52";
import { selectNbaSourceLeadingTie } from "../lib/services/nba/nbaLeadingSelection";
import assert from 'node:assert/strict';
import { primaryDailyEdgeMarket, resolveInitialDailyEdgeReaderSelection } from '../app/lab/lib/dailyEdgeReaderState';
import { headlinePrimaryMarket } from '../app/lab/lib/perPickHeadline';
import type { DailyEdgeGameDto } from '../app/lab/lib/labTypes';
let cases = 0;
for (const grade of ['lean', 'best_angle'] as const)
    for (const saved of ['moneyline', 'total', 'first_inning_total'] as const) {
        const game = { id: 'new-r52', sport: 'nba', nbaHeadlineMarket: saved, markets: { moneyline: { verdict: { key: grade } }, total: { verdict: { key: grade } }, first_inning: { verdict: { key: grade } } } } as DailyEdgeGameDto, before = JSON.stringify(game), wanted = saved === 'first_inning_total' ? 'first_inning' : saved;
        assert.equal(primaryDailyEdgeMarket(game), wanted);
        assert.equal(headlinePrimaryMarket(game), saved);
        assert.equal(JSON.stringify(game), before);
        cases++;
        // An explicit user-selected market remains the selected market.
        assert.equal(resolveInitialDailyEdgeReaderSelection([game], game.id, 'moneyline').market, 'moneyline');
    }
const legacy = { id: 'literal-legacy', sport: 'nba', markets: { moneyline: { verdict: { key: 'lean' } }, total: { verdict: { key: 'lean' } }, first_inning: { verdict: { key: 'watchlist' } } } } as DailyEdgeGameDto;
assert.equal(primaryDailyEdgeMarket(legacy), 'moneyline');
const bytes = JSON.stringify(legacy);
assert.equal(primaryDailyEdgeMarket({ ...legacy, nbaHeadlineMarket: 'total' }), 'total');
assert.equal(primaryDailyEdgeMarket({ ...legacy, nbaHeadlineMarket: 'first_inning_total' }), 'moneyline');
assert.equal(primaryDailyEdgeMarket({ ...legacy, markets: { ...legacy.markets, moneyline: { ...legacy.markets.moneyline, verdict: { key: 'best_angle', label: 'Best Angle' } } }, nbaHeadlineMarket: 'total' }), 'moneyline');
assert.equal(primaryDailyEdgeMarket({ ...legacy, sport: 'nfl', nbaHeadlineMarket: 'total' }), 'moneyline');
assert.equal(JSON.stringify(legacy), bytes);
const grades: Record<string, string> = { best_angle: 'best_angle', lean: 'lean', watch: 'watchlist', caution: 'caution', no_play: 'no_play', no_market: 'no_play', held: 'watchlist' }, actual: Record<string, {
    games: number;
    wins: number;
}> = {};
for (const row of jointFixture.chronological) {
    if (!row.gradeRows.some((q: any) => ['lean', 'best_angle'].includes(q.grade)))
        continue;
    const slot = (m: string) => ({ verdict: { key: grades[row.gradeRows.find((q: any) => q.market === m).grade] } }), game = { sport: 'nba', markets: { moneyline: slot('moneyline'), total: slot('total'), first_inning: slot('spread') } } as DailyEdgeGameDto;
    game.nbaHeadlineMarket = selectNbaSourceLeadingTie(game, row.sourceLeadingMarket);
    const selected = primaryDailyEdgeMarket(game), classic = headlinePrimaryMarket(game);
    assert.equal(selected, classic === 'first_inning_total' ? 'first_inning' : classic);
    const pick = row.gradeRows.find((q: any) => q.market === (selected === 'first_inning' ? 'spread' : selected)), era = row.release.includes('_r51_') ? 'r51' : 'r50', count = actual[era] ??= { games: 0, wins: 0 };
    assert(['best_angle', 'lean'].includes(pick.grade));
    count.games++;
    count.wins += Number(pick.result === 'win');
}
assert.deepEqual(actual, { r50: { games: 9, wins: 7 }, r51: { games: 30, wins: 16 } });
console.log(JSON.stringify({ actualSavedActionableLeading: actual, actionableTieCases: cases, classicAndNewReaderAgree: true, legacyAndOtherSportsExact: true, watchCannotDisplaceAction: true, strongerGradeWins: true, explicitUserSelectionPreserved: true, storedInputsUnchanged: true, providerCalls: 0, productionWrites: 0 }));
