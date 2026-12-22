import type { NbaDailyEdgeGameDto } from './buildNbaDailyEdgeDto';
import type { NbaJointEvidenceAudit } from './nbaJointEvidenceAuthor';
import { createNbaJointEvidenceLaw, nbaJointEvidenceHash, nbaJointMarketHomeProbability, NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_LEADING_RELEASE, type NbaJointParents, type NbaJointMoneylineContext } from '../../automodel/nba/nbaJointEvidence';
import { isDeepStrictEqual } from 'node:util';
const near = (a: unknown, b: number, tolerance = 1e-9) => typeof a === 'number' && Number.isFinite(a) && Math.abs(a - b) <= tolerance;
/** Only the new R1 grammar enters here. Old locked member payloads retain their
 * exact reader path; this restores an explicitly stored new source, never an
 * inferred legacy projection, price, grade or pick. */
export function assertNbaJointEvidenceMember(game: NbaDailyEdgeGameDto, assertSource: (source: NbaDailyEdgeGameDto) => boolean): boolean {
    const a = game.grounding_audit?.joint_evidence as NbaJointEvidenceAudit | undefined;
    if (!a)
        return false;
    const originalAudit = game.grounding_audit;
    if (!originalAudit)
        throw Error('NBA joint source audit absent');
    const { integrityHash, ...body } = a;
    if (a.status !== 'applied' || a.release !== NBA_JOINT_EVIDENCE_RELEASE || a.leadingRelease !== NBA_JOINT_EVIDENCE_LEADING_RELEASE || integrityHash !== nbaJointEvidenceHash(body))
        throw Error('NBA joint audit integrity differs');
    const parents: NbaJointParents = { margin: (originalAudit.native_margin_ensemble as {
            receipt: NbaJointParents['margin'];
        }).receipt, total: (originalAudit.total_reliability as {
            receipt: NbaJointParents['total'];
        }).receipt };
    const r = a.receipt, law = createNbaJointEvidenceLaw(r, parents), audit = { ...game.grounding_audit };
    delete audit.joint_evidence;
    if (r.eventId !== game.game_external_id || Date.parse(r.tip) !== Date.parse(game.tip_iso_utc ?? ''))
        throw Error('NBA joint member event differs');
    const intelligence = { ...game.intelligence };
    for (const k of ['ml', 'spread', 'total'] as const)
        intelligence[k] = { ...intelligence[k], ...a.sourceSlots[k] };
    const source = { ...game, projection: a.sourceProjection, intelligence, grounding_audit: audit };
    if (!assertSource(source))
        throw Error('NBA joint original source is unavailable');
    const independent = audit.independent_projection as {
        margin_home: number;
        total: number;
    }, reader = audit.market_reader_consequence as {
        margin: number;
        total: number;
    }, knowledge = audit.market_reader_knowledge_state as {
        independentInput: {
            marginSigma: number;
        };
    }, marginCal = audit.margin_calibration as {
        referenceMean: number;
    }, totalCal = audit.total_calibration as {
        parent: {
            referenceMean: number;
        };
    }, consensus = audit.market_consensus as {
        spread_home: number;
        total: number;
    };
    const c = r.coordinates;
    if (!near(c.marketHomeProbability, nbaJointMarketHomeProbability((reader as typeof reader & {
        currentContexts: NbaJointMoneylineContext[];
    }).currentContexts, r.sourceEvaluatedAt)))
        throw Error('NBA joint source ML context differs');
    if (!near(c.independentMargin, independent.margin_home) || !near(c.independentTotal, independent.total) || !near(c.readerMargin, reader.margin) || !near(c.readerTotal, reader.total) || !near(c.referenceMargin, marginCal.referenceMean) || !near(c.referenceTotal, totalCal.parent.referenceMean) || !near(c.independentMarginSigma, knowledge.independentInput.marginSigma) || c.homeLine !== consensus.spread_home || c.totalLine !== consensus.total)
        throw Error('NBA joint source coordinates differ');
    const p = game.projection;
    if (!isDeepStrictEqual(p, a.finalProjection))
        throw Error("NBA joint stored final projection differs");
    if (!near(p.spread_home, law.margin.mean) || !near(p.total, law.total.mean) || !near(p.home_score + p.away_score, law.total.mean) || !near(p.home_score - p.away_score, law.margin.mean) || p.home_score <= 0 || p.away_score <= 0)
        throw Error('NBA joint member scores differ');
    for (const market of ['ml', 'spread', 'total'] as const) {
        const row = game.intelligence[market], saved = a.finalSlots[market];
        for (const k of ['market', 'pick_side', 'consensus_line', 'model_prob_on_pick', 'model_confidence', 'effective_confidence', 'grade', 'current_price'] as const)
            if (!isDeepStrictEqual(row[k], saved[k]))
                throw Error('NBA joint stored final contract differs');
        let probability: number;
        if (market === 'ml') {
            if (row.pick_side !== 'home' && row.pick_side !== 'away')
                throw Error('NBA joint ML side absent');
            probability = row.pick_side === 'home' ? law.margin.survival(0) : 1 - law.margin.survival(0);
        }
        else if (market === 'spread') {
            if (row.consensus_line === null || (row.pick_side !== 'home' && row.pick_side !== 'away'))
                throw Error('NBA joint Spread contract absent');
            probability = row.pick_side === 'home' ? law.margin.survival(-row.consensus_line) : 1 - law.margin.survival(row.consensus_line);
        }
        else {
            if (row.consensus_line === null || (row.pick_side !== 'over' && row.pick_side !== 'under'))
                throw Error('NBA joint Total contract absent');
            probability = row.pick_side === 'over' ? law.total.survival(row.consensus_line) : 1 - law.total.survival(row.consensus_line);
        }
        if (probability < .5 - 1e-12 || !near(row.model_prob_on_pick, probability))
            throw Error('NBA joint authoritative probability differs');
    }
    return true;
}
