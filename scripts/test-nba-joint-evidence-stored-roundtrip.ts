import { getProjection, categoryProjection } from "../app/lab/components/daily-edge/reader/readerProjectionValues";
import { adaptNbaToDailyEdgeResponse } from "../lib/services/nba/adaptNbaToDailyEdgeResponse";
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import artifact from './fixtures/nba/jointEvidenceR52StoredRoundtrip.json';
import { sourceFixture } from './fixtures/nba/jointEvidenceR52';
import { authorNbaJointEvidence, sealNbaJointEvidenceAudit } from '../lib/services/nba/nbaJointEvidenceAuthor';
import { buildNbaDailyEdgeGameDto } from '../lib/services/nba/buildNbaDailyEdgeDto';
import { assertNbaNativeMarginMember } from '../lib/services/nba/nbaNativeMarginMember';
import { assertNbaNativeTotalMember } from '../lib/services/nba/nbaNativeTotalMember';
import { createNbaNativeLocationLaw } from '../lib/automodel/nba/nbaNativeMarginLocation';
import { nbaNativeMarginFeedback } from '../lib/automodel/nba/nbaNativeMarginEnsemble';
import { nbaNativeGateMatchesRecomputedLaw, nbaNativeGateFeedbackChecksum } from '../lib/automodel/nba/nbaNativeMarginState';
const raw = gunzipSync(Buffer.from(artifact.data, 'base64'));
assert.equal(createHash('sha256').update(raw).digest('hex'), artifact.sha256);
const stored = JSON.parse(raw.toString()), before = JSON.stringify(stored);
let nonidenticalDerivations = 0, controlledRoundoffCases = 0;
for (const entry of stored.sources) {
    const dto = entry.source, { a, cons, lines, snapshot, pred } = sourceFixture({ dto }), r = a.native_margin_ensemble.receipt, law = createNbaNativeLocationLaw(r), feedback = a.native_margin_ensemble.baseFeedback, expected = nbaNativeMarginFeedback(r.base, feedback.homeLine);
    if (r.shift !== r.independent.margin - law.base.mean || feedback.sha256 !== expected.sha256)
        nonidenticalDerivations++;
    assert(nbaNativeGateMatchesRecomputedLaw(feedback, expected));
    // Some hosted runtimes exactly match the original producer. Exercise the
    // same bounded comparison deterministically without modifying that source.
    const roundedRecomputation = structuredClone(expected);
    roundedRecomputation.positiveHomeWin += Number.EPSILON;
    assert.notEqual(roundedRecomputation.positiveHomeWin, expected.positiveHomeWin);
    assert(nbaNativeGateMatchesRecomputedLaw(feedback, roundedRecomputation));
    controlledRoundoffCases++;

    const bad = structuredClone(feedback);
    bad.positiveHomeWin += 1e-7;
    assert.throws(() => nbaNativeGateMatchesRecomputedLaw(bad, expected), /original receipt/);
    bad.sha256 = nbaNativeGateFeedbackChecksum(bad);
    assert.equal(nbaNativeGateMatchesRecomputedLaw(bad, expected), false);
    const wrongEvent = structuredClone(feedback);
    wrongEvent.eventId++;
    wrongEvent.sha256 = nbaNativeGateFeedbackChecksum(wrongEvent);
    assert.equal(nbaNativeGateMatchesRecomputedLaw(wrongEvent, expected), false);
    const badShift = structuredClone(r);
    badShift.shift += 1e-7;
    assert.throws(() => createNbaNativeLocationLaw(badShift), /source binding/);
    const authored = authorNbaJointEvidence({ prediction: pred, source: dto, lines, consequence: cons, evaluatedAt: stored.capturedAt }), game = buildNbaDailyEdgeGameDto({ snapshot, prediction: authored.prediction, provenance: dto.provenance, lines, splitsRow: null, opportunities: [] });
    game.grounding_audit = { ...a, joint_evidence: sealNbaJointEvidenceAudit({ source: dto, final: game, receipt: authored.receipt }) };
    assert(assertNbaNativeMarginMember(game));
    assert(assertNbaNativeTotalMember(game));
    for (const k of ['home_score', 'away_score', 'spread_home', 'total'] as const)
        assert(Math.abs(game.projection[k] - entry.expected.projection[k]) < 1e-8);
    for (const k of ['ml', 'spread', 'total'] as const) {
        const actual = game.intelligence[k], want = entry.expected.intelligence[k];
        assert.equal(actual.grade, want.grade);
        assert.equal(actual.pick_side, want.pick_side);
        assert.deepEqual(actual.current_price, want.current_price);
        assert(Math.abs(actual.model_prob_on_pick! - want.model_prob_on_pick) < 1e-9);
    }
    assert.deepEqual(game.grounding_audit!.native_margin_ensemble, a.native_margin_ensemble);
    const packet={as_of:stored.capturedAt,slate_date_et:'2026-12-22',utc_window:{startISO:stored.capturedAt,endISO:dto.tip_iso_utc},provisional:true as const,notice:'',injury_ingest_enabled:true,market_signals_capability:'unavailable_unvalidated_source' as const,games:[game]};
    const member=adaptNbaToDailyEdgeResponse(packet).games[0],sample={game:member} as Parameters<typeof categoryProjection>[0],memberBytes=JSON.stringify(member);
    assert.deepEqual(getProjection(member),{away:game.projection.away_score,home:game.projection.home_score});
    assert.equal(categoryProjection(sample,'total').value,`${game.projection.total.toFixed(1)} points`);
    assert.equal(categoryProjection(sample,'moneyline').value,`${(game.intelligence.ml.model_prob_on_pick!*100).toFixed(1)}%`);
    const old=adaptNbaToDailyEdgeResponse({...packet,games:[dto]}).games[0],locked={...old,lockState:'locked' as const,lockedAt:'2026-12-22T23:00:00Z'};
    assert.deepEqual(getProjection(locked),{away:dto.projection.away_score,home:dto.projection.home_score});
    assert.equal(JSON.stringify(member),memberBytes,'new reader cannot modify R52 evidence');

}
assert.equal(controlledRoundoffCases, 3, 'roundoff control executes on every platform');
assert.equal(JSON.stringify(stored), before);
console.log(JSON.stringify({ sameGamesAtLaterSourceTime: 3, nonidenticalDerivations, controlledRoundoffCases, sourceFieldsAndChecksumsUnchanged: true, wrongShiftProbabilityChecksumEventRefused: true, fullCurrentDtoContractsPass: true, newReaderProjectionAndProbabilityExact:true, legacyReaderProjectionExact:true, additionalOutcomeEvidence: 0, productionWrites: 0 }));
