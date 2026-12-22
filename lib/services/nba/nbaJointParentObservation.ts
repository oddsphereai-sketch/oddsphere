import { NBA_JOINT_EVIDENCE_MODEL_RELEASE, NBA_JOINT_EVIDENCE_RELEASE, NBA_JOINT_EVIDENCE_LEADING_RELEASE, nbaJointEvidenceHash } from '../../automodel/nba/nbaJointEvidence';
import { NBA_JOINT_EVIDENCE_HEAD_HASH } from '../../automodel/nba/nbaJointEvidenceNumerics';
import type { NbaJointEvidenceAudit } from './nbaJointEvidenceAuthor';
import { nbaForecastTimestampKey as clock } from '../../automodel/nba/nbaForecastClock';
/** Original-source learning target carried by a NEW R52 lock. Never rewrites or
 * substitutes a public record, result, probability or grade. Older rows return
 * null and retain their exact existing learning/reader semantics. */
export function readNbaJointParentObservation(record: {
    model_version?: string;
    market: string;
    external_id?: number;
    game_date: string;
    locked_at: string | null;
    side?: string;
    line_value?: number | null;
    odds_american?: number | null;
    model_probability?: number | null;
    root?: string;
    calibration_version?: string;
    joint?: NbaJointEvidenceAudit | null;
    nativeAudit?: {
        receipt?: unknown;
    } | null;
    reliability?: {
        receipt?: unknown;
    } | null;
}, grade: {
    result: string;
    grade_source: string;
    graded_at: string;
    actual_home_score: number | null;
    actual_away_score: number | null;
}): NbaJointEvidenceAudit | null {
    const a = record.joint;
    if (!a) {
        if ((record.root ?? record.calibration_version) === NBA_JOINT_EVIDENCE_RELEASE)
            throw Error('NBA joint original audit missing');
        return null;
    }
    const { integrityHash, ...body } = a, r = a.receipt;
    if (record.model_version !== NBA_JOINT_EVIDENCE_MODEL_RELEASE || (record.root ?? record.calibration_version) !== NBA_JOINT_EVIDENCE_RELEASE || a.status !== 'applied' || a.release !== NBA_JOINT_EVIDENCE_RELEASE || a.leadingRelease !== NBA_JOINT_EVIDENCE_LEADING_RELEASE || integrityHash !== nbaJointEvidenceHash(body) || r.release !== NBA_JOINT_EVIDENCE_RELEASE || r.headHash !== NBA_JOINT_EVIDENCE_HEAD_HASH || r.eventId !== record.external_id || Date.parse(r.tip) !== Date.parse(record.game_date))
        throw Error('NBA joint finalized original binding differs');
    const key = record.market === 'moneyline' ? 'ml' : record.market;
    if (key !== 'ml' && key !== 'spread' && key !== 'total')
        throw Error('NBA joint feedback market differs');
    const slot = a.finalSlots[key];
    if (record.side !== slot.pick_side || record.line_value !== (key === 'ml' ? null : slot.consensus_line) || record.odds_american !== slot.current_price.odds_american || typeof record.model_probability !== 'number' || slot.model_prob_on_pick === null || Math.abs(record.model_probability - slot.model_prob_on_pick) > 1.1e-6)
        throw Error('NBA joint official final tuple differs');
    const above = key === 'ml' ? r.homeWin : key === 'spread' ? r.homeCover : r.over, probability = slot.pick_side === 'home' || slot.pick_side === 'over' ? above : 1 - above;
    if (Math.abs(probability - slot.model_prob_on_pick) > 1e-9 || key === 'spread' && slot.consensus_line !== (slot.pick_side === 'home' ? r.coordinates.homeLine : -r.coordinates.homeLine) || key === 'total' && slot.consensus_line !== r.coordinates.totalLine)
        throw Error('NBA joint final probability/contract differs');
    const parent = key === 'total' ? record.reliability?.receipt : record.nativeAudit?.receipt;
    if (!parent || nbaJointEvidenceHash(parent) !== (key === 'total' ? r.sourceTotalHash : r.sourceMarginHash))
        throw Error('NBA joint original parent hash differs');
    if (record.locked_at && (['win', 'loss', 'push'].includes(grade.result))) {
        if (grade.grade_source !== 'auto_score_ingest' || !Number.isInteger(grade.actual_home_score) || !Number.isInteger(grade.actual_away_score) || grade.actual_home_score! < 0 || grade.actual_away_score! < 0 || clock(r.evaluatedAt) > clock(record.locked_at) || clock(record.locked_at) >= clock(record.game_date) || clock(grade.graded_at) < clock(record.game_date))
            throw Error('NBA joint genuine final clock differs');
        const margin = grade.actual_home_score! - grade.actual_away_score!, total = grade.actual_home_score! + grade.actual_away_score!, signed = key === 'total' ? (slot.pick_side === 'over' ? total - slot.consensus_line! : slot.consensus_line! - total) : (slot.pick_side === 'home' ? margin : -margin) + (slot.consensus_line ?? 0), expected = signed > 0 ? 'win' : signed < 0 ? 'loss' : 'push';
        if (grade.result !== expected)
            throw Error('NBA joint official result disagrees with actual score');
    }
    return a;
}
