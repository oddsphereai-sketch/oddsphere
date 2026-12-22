import type { NbaModelV1Output } from '../../automodel/nba/nbaAutoModelV2';
import type { NbaDailyEdgeGameDto, MarketIntelligence } from './buildNbaDailyEdgeDto';
import { buildNbaJointEvidenceReceipt, createNbaJointEvidenceLaw, nbaJointEvidenceHash, nbaJointMarketHomeProbability, NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_AVAILABLE_BY, NBA_JOINT_EVIDENCE_LEADING_RELEASE, type NbaJointEvidenceReceipt, type NbaJointParents } from '../../automodel/nba/nbaJointEvidence';
import { pairedNbaOpposingPrice, selectBestNbaExecutableOffer, type NbaLineRow } from './nbaMarketIntelligence';
import { resolveNbaConsequencePosture } from './nbaNamedBookPosture';
import { adaptNbaToDailyEdgeResponse } from './adaptNbaToDailyEdgeResponse';
import { headlinePrimaryMarket } from '../../../app/lab/lib/perPickHeadline';
import { nbaForecastTimestampKey as clock } from '../../automodel/nba/nbaForecastClock';
type Slot = Pick<MarketIntelligence, 'market' | 'pick_side' | 'consensus_line' | 'model_prob_on_pick' | 'model_confidence' | 'effective_confidence' | 'grade' | 'current_price'>;
export type NbaJointEvidenceAudit = {
    status: 'applied';
    release: typeof NBA_JOINT_EVIDENCE_RELEASE;
    receipt: NbaJointEvidenceReceipt;
    sourceProjection: NbaDailyEdgeGameDto['projection'];
    finalProjection: NbaDailyEdgeGameDto['projection'];
    sourceSlots: Record<'ml' | 'spread' | 'total', Slot>;
    finalSlots: Record<'ml' | 'spread' | 'total', Slot>;
    sourceLeadingMarket: 'moneyline' | 'spread' | 'total' | null;
    leadingRelease: typeof NBA_JOINT_EVIDENCE_LEADING_RELEASE;
    integrityHash: string;
};
const slot = (row: MarketIntelligence): Slot => ({ market: row.market, pick_side: row.pick_side, consensus_line: row.consensus_line, model_prob_on_pick: row.model_prob_on_pick, model_confidence: row.model_confidence, effective_confidence: row.effective_confidence, grade: row.grade, current_price: structuredClone(row.current_price) });
export function sealNbaJointEvidenceAudit(args: {
    source: NbaDailyEdgeGameDto;
    final: NbaDailyEdgeGameDto;
    receipt: NbaJointEvidenceReceipt;
}): NbaJointEvidenceAudit {
    const source = args.source;
    const member = adaptNbaToDailyEdgeResponse({ as_of: args.receipt.evaluatedAt, slate_date_et: args.receipt.tip.slice(0, 10), utc_window: { startISO: args.receipt.evaluatedAt, endISO: args.receipt.tip }, provisional: true, notice: '', injury_ingest_enabled: true, market_signals_capability: 'unavailable_unvalidated_source', games: [source] }).games[0];
    const primary = headlinePrimaryMarket(member);
    const sourceLeadingMarket: NbaJointEvidenceAudit['sourceLeadingMarket'] = primary === 'first_inning_total' ? 'spread' : primary;
    const body = { status: 'applied' as const, release: NBA_JOINT_EVIDENCE_RELEASE, receipt: args.receipt, sourceProjection: structuredClone(source.projection), finalProjection: structuredClone(args.final.projection), sourceSlots: { ml: slot(source.intelligence.ml), spread: slot(source.intelligence.spread), total: slot(source.intelligence.total) }, finalSlots: { ml: slot(args.final.intelligence.ml), spread: slot(args.final.intelligence.spread), total: slot(args.final.intelligence.total) }, sourceLeadingMarket, leadingRelease: NBA_JOINT_EVIDENCE_LEADING_RELEASE };
    return { ...body, integrityHash: nbaJointEvidenceHash(body) };
}
export class NbaJointEvidenceSourceError extends Error {
}
export function authorNbaJointEvidence(args: {
    prediction: NbaModelV1Output;
    source: NbaDailyEdgeGameDto;
    lines: readonly NbaLineRow[];
    evaluatedAt?: string;
    consequence: Parameters<typeof resolveNbaConsequencePosture>[0]['consequence'];
}): {
    prediction: NbaModelV1Output;
    receipt: NbaJointEvidenceReceipt;
} {
    const a = args.source.grounding_audit as Record<string, unknown>, pred = args.prediction;
    const native = pred.v1_probabilities.native_margin_used, reliability = pred.v1_probabilities.native_total_reliability_used;
    if (!native || native.schema !== 'nba-native-margin-location-r2' || !reliability || !args.source.tip_iso_utc)
        throw new NbaJointEvidenceSourceError('Complete R51 source family unavailable');
    if (clock(args.evaluatedAt ?? native.evaluatedAt) < clock(NBA_JOINT_EVIDENCE_AVAILABLE_BY))
        throw new NbaJointEvidenceSourceError('Joint head unavailable at source');
    const ind = a.independent_projection as {
        margin_home: number;
        total: number;
    }, reader = a.market_reader_consequence as {
        margin: number;
        total: number;
        currentContexts: {
            book: string;
            market: string;
            conflicted: boolean;
            threshold: number;
            fairAtBookContract: number;
            sourceAt: string;
            captureAt: string;
        }[];
    }, knowledge = a.market_reader_knowledge_state as {
        independentInput: {
            marginSigma: number;
        };
    }, marginCal = a.margin_calibration as {
        referenceMean: number;
    }, totalCal = a.total_calibration as {
        parent: {
            referenceMean: number;
        };
    }, consensus = a.market_consensus as {
        spread_home: number;
        total: number;
        accepted_books: Record<'moneyline' | 'spread' | 'total', string[]>;
    };
    let marketHomeProbability: number;
    try {
        marketHomeProbability = nbaJointMarketHomeProbability(reader.currentContexts, native.evaluatedAt);
    }
    catch {
        throw new NbaJointEvidenceSourceError('Source-time ML context unavailable');
    }
    const parents: NbaJointParents = { margin: native, total: reliability };
    const receipt = buildNbaJointEvidenceReceipt({ parents, tip: args.source.tip_iso_utc, evaluatedAt: args.evaluatedAt, coordinates: { independentMargin: ind.margin_home, independentTotal: ind.total, readerMargin: reader.margin, readerTotal: reader.total, referenceMargin: marginCal.referenceMean, referenceTotal: totalCal.parent.referenceMean, independentMarginSigma: knowledge.independentInput.marginSigma, marketHomeProbability, homeLine: consensus.spread_home, totalLine: consensus.total } });
    const law = createNbaJointEvidenceLaw(receipt, parents), homeWin = receipt.homeWin, cover = receipt.homeCover, over = receipt.over;
    const ml = homeWin === .5 ? pred.predicted_ml_winner : homeWin > .5 ? 'home' as const : 'away' as const, sp = cover === .5 ? pred.predicted_spread_side : cover > .5 ? 'home' as const : 'away' as const, totalSide = over === .5 ? pred.predicted_total_side : over > .5 ? 'over' as const : 'under' as const;
    const lines = args.lines.filter(q => q.fetched_at !== null && clock(q.fetched_at) <= clock(receipt.sourceEvaluatedAt));
    const mlQuote = lines.filter(q => q.market_type === 'moneyline' && q.side === ml && q.odds_american !== null && !['circa', 'pinnacle', 'bookmaker'].includes(q.sportsbook)).sort((x, y) => y.odds_american! - x.odds_american!)[0];
    if (!mlQuote || pairedNbaOpposingPrice(lines, mlQuote) === null)
        throw new NbaJointEvidenceSourceError('Exact executable ML pair unavailable');
    for (const market of ['spread', 'total'] as const) {
        const side = market === 'spread' ? sp : totalSide, line = market === 'spread' ? (sp === 'home' ? consensus.spread_home : -consensus.spread_home) : consensus.total;
        const offer = selectBestNbaExecutableOffer({ lines, market, pickSide: side, acceptedBooks: consensus.accepted_books[market], consensusPickLine: line, modelProbabilityAtPickLine: l => market === 'spread' ? (sp === 'home' ? law.margin.survival(-l) : 1 - law.margin.survival(l)) : (totalSide === 'over' ? law.total.survival(l) : 1 - law.total.survival(l)) });
        if (!offer || offer.pick.line_value !== line || pairedNbaOpposingPrice(lines, offer.pick) === null)
            throw new NbaJointEvidenceSourceError('Exact executable contract unavailable');
    }
    const confidence = (p: number) => Math.round(Math.max(p, 1 - p) * 1000) / 10, margin = law.margin.mean, total = law.total.mean, home = (total + margin) / 2, away = (total - margin) / 2, context = pred.audit.professional_grade_context;
    if (!context)
        throw new NbaJointEvidenceSourceError('Authoritative grade context absent');
    const sourceDecision = a.market_reader_decision as {
        independentPicks: {
            moneyline: string;
        };
    };
    const prediction: NbaModelV1Output = { ...pred, predicted_home_score: home, predicted_away_score: away, predicted_spread_home: margin, predicted_total: total, predicted_ml_winner: ml, predicted_spread_side: sp, predicted_total_side: totalSide, ml_confidence: confidence(homeWin), spread_confidence: confidence(cover), total_confidence: confidence(over), audit: { ...pred.audit, posterior_home_score: home, posterior_away_score: away, posterior_total: total, ml_pick: ml, spread_pick: sp, total_pick: totalSide, ml_confidence: confidence(homeWin), spread_confidence: confidence(cover), total_confidence: confidence(over), professional_grade_context: { ...context, moneyline: context.moneyline ? { ...context.moneyline, spreadSideFlipped: sourceDecision.independentPicks.moneyline !== ml } : undefined, namedBookPostures: { moneyline: resolveNbaConsequencePosture({ consequence: args.consequence, market: 'moneyline', pickedSide: ml }), spread: resolveNbaConsequencePosture({ consequence: args.consequence, market: 'spread', pickedSide: sp }), total: resolveNbaConsequencePosture({ consequence: args.consequence, market: 'total', pickedSide: totalSide }) } } }, v1_probabilities: { ...pred.v1_probabilities, joint_evidence_used: receipt, ml_home_win_prob: homeWin, ml_away_win_prob: 1 - homeWin, spread_home_cover_prob: cover, spread_away_cover_prob: 1 - cover, total_over_prob: over, total_under_prob: 1 - over, margin_sd_used: Math.sqrt(law.margin.variance), total_sd_used: Math.sqrt(law.total.variance) } };
    return { prediction, receipt };
}
