# Source-verified CBB receipt round-trip validation

Before implementation, November29. Base813df7eeb301514a2d5d1131100b0c204f3e1ee2.
The four-sport accuracy census found two genuine R8 stored-reader refusals:
10883760/Baylor–Alabama Nov24 and10883917/Bethune-Cookman–San Francisco Nov28.
Original evidence checksums and frozen score/quote/grade identity pass. Recomputed
transcendental downside differs by1.12757e−17 and2.79050e−104 respectively;
the former propagated a1.38778e−17 assessed-net difference. Qualification and
support booleans remain true, with no price-proof difference. This is an exact
equality validation defect, not evidence of corrupted forecasts or better picks.

Implement a reader-only bounded relative round-trip comparison for the three
transcendental-derived risk scalars: expectedDownside, assessedNetWinProbability,
stressedNetWinProbability. Limit64*Number.EPSILON times the larger magnitude;
no absolute floor, so zero cannot acquire a nonzero value. All other fields,
keys, booleans, nominal probabilities, prices, source identities, hashes, grades,
qualifier/support decisions and protected original-field comparisons stay exact.
Only the existing reader may request this after original envelope checksum/
identity/manifest binding. New writers keep strict equality. Never replace a
stored scalar with its recomputation or rewrite/re-encode a stored envelope.

Version the receipt-validation path and expose it in readiness metadata. The
numerical R8 model/calibration, decisionR16/gradeR15, artifact, source recipe and
all forecast/probability/price/grade/stake output remain unchanged. No model
refit, grade promotion/demotion, provider request, timer, lease or DB write.
This fixes source-reading reliability; it is not the statistical accuracy fix.

Tests must prove both original failure examples; strict future-writer rejection;
exact original output/envelope preservation; rejection of larger/nonfinite/
wrong-field/key/boolean/price/source changes; full original lock precedence and
writer immutability. Recheck all522 original current-release sources and report
440 complete member-hash checks plus82 compact original-envelope checks separately.
No historical correction or owner-approval waiver. Required model/focused/type/
lint/build/fresh-main/no-overlap/protected PR and actual live readiness/reader/
ordinary-writer proof apply before calling the repair live.
