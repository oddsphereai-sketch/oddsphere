# CBB native quote orientation correction

Starting base: `7934c6398547ccffb254e8aa19a7b7bf6dd28d65`.
The owner reported reversed Kentucky/Bryant moneylines and explicitly requested
a check of every CBB game. Scope: current CBB source qualification before the
sole prediction_pipeline:cbb member writer; Moneyline/Spread raw source integrity.

The original unlocked Kentucky source/DTO is preserved privately. BDL BetMGM
reports Kentucky +3300, Bryant -10000 while the same native row prices Kentucky
-24.5. BetRivers similarly reports Kentucky +1000 while its same row prices
Kentucky -24.5. Owls independently names the correct BetMGM Spread participants.
The published projection favors Kentucky, but the reversed +3300 is selected
as better execution and creates an invalid Best Angle. This is source corruption,
not evidence that forecast confidence or grade thresholds should be retuned.

A bounded read-only capture covers 304 provider fixtures and 220 current BDL
rows plus the complete current Owls board. Only Kentucky has native same-row
Moneyline/Spread containment conflicts, at those two books. No stored row is
modified during this audit. Exact named-pair reversal checks also run for every
game and team market; symmetric even-price pairs cannot prove reversal.

R13 binds R12's exact runtime/hash to source guard R1. The R12 model/hash and
family remain immutable and readable. R10 calibration/native scientific heads,
decision R18, grade R17, provider budgets, cadence, numerical method, sole
writer/lease, original locks, fixtures and settled results stay unchanged.

For a negative favorite handicap, favorite-wins OR opponent-covers spans every
final score, including integer-line refunds. Two prices from the same complete
native row cannot have a combined purchase cost below the existing .98 quote
coherence tolerance. Quarantine both suspect team markets rather than assume
which column is right or flip prices. A school-attested same-book exact reversed
pair independently rejects unverified native orientation. Only already-current,
arrived, fresh rows participate; another clock, game, book or receipt cannot
supply the same-row proof. Correct full named offers remain eligible through
the existing resolver/recovery; these are paired eligible promotions, not a
new grade veto. Report actual board impact without manufacturing promotions.

Required gates: full-slate replay and exact unaffected source/decision parity;
actual corrected-price outcome/grade counts; both favorite directions and clock/
identity/isolation tests; recovery of healthy alternative offers; original R12
and all legacy reader precedence/writer immutability; full model gate, focused
CBB tests, TypeScript, lint, build, protected fresh-main/tree/check proof and
production source/coverage/model/lease/reader/lock verification. No locked
correction is proposed or authorized by this change.
