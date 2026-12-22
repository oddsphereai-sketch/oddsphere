import type { DailyEdgeGameDto } from '../../../app/lab/lib/labTypes';
import { headlinePrimaryMarket, type HeadlineMarket } from '../../../app/lab/lib/perPickHeadline';
/** Future R52 authoring only. Preserve the same-source market in an exact
 * strongest actionable-grade tie. Never retains old sides, grades or prices. */
export function selectNbaSourceLeadingTie(game: DailyEdgeGameDto, sourceMarket: 'moneyline' | 'spread' | 'total' | null): Exclude<HeadlineMarket, null> | undefined {
    if (!sourceMarket)
        return undefined;
    const wanted = sourceMarket === 'spread' ? 'first_inning_total' : sourceMarket;
    const market = (key: Exclude<HeadlineMarket, null>) => key === 'first_inning_total' ? game.markets.first_inning : game.markets[key];
    const best = headlinePrimaryMarket(game), grade = market(wanted).verdict.key;
    return best && (grade === 'best_angle' || grade === 'lean') && grade === market(best).verdict.key ? wanted : undefined;
}
