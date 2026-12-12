import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { __BALLDONTLIE_NCAAF_SLATE_TEST__ as bdl } from "../lib/services/football/balldontlieNcaafSlate";
import { fetchCfbEspnCurrentOdds, normalizeCfbEspnCurrentOdds } from "../lib/services/football/cfbEspnCurrentOdds";
import { cfbPrimaryPriceIntegrityReceipt, cfbPublicationUsesPrimaryPriceIntegrity, trustedCfbSourceBook, trustedCfbSourceBooks, trustedCfbSourceHistory, trustedCfbOperationalOpening } from "../lib/services/football/cfbPrimaryPriceIntegrity";
import { buildCfbNamedBookPriceHierarchy, cfbBooksNeedSharpFallback, retainLatestCfbNamedBookMarkets } from "../lib/services/football/cfbSharpApiOdds";
import { hashCfbForwardEvidencePayload, planCfbForwardEvidenceCaptures, type CfbForwardMarketHistoryEvidence, type CfbForwardStoredEvidence, type CfbForwardEvidencePayload } from "../lib/services/football/cfbForwardEvidence";
import { buildCfbMemberFixture } from "../lib/services/football/cfbMemberFixture";
import { cfbForwardReleaseRefreshNeed } from "../lib/services/football/cfbForwardEvidenceWriter";
import type { NcaafBookOdds } from "../lib/services/football/balldontlieNcaafSlate";

type PairedLinks={home:{close:{link:{href:string}}};away:{close:{link:{href:string}}}};
type SourceFixture={capturedAt:string;primaryGame:unknown;primaryBooks:Array<{vendor:string;deeplinks:{selections:Record<string,{url:string}>}}>;espnEvent:{competitions:Array<{odds:Array<{moneyline:PairedLinks;pointSpread:PairedLinks}>}>}};
const source:SourceFixture=JSON.parse(readFileSync('scripts/fixtures/cfb-navy-army-20261212-source-identity.json','utf8'));
const game=bdl.normalizeGame(source.primaryGame)!;
assert(game);
const primary=source.primaryBooks.map(bdl.normalizeOdds).filter((book):book is NcaafBookOdds=>book!==null);
assert.equal(primary.length,6);
assert.equal(game.home.abbreviation,'ARMY');assert.equal(game.away.abbreviation,'NAVY');
const rawDk=source.primaryBooks.find(b=>b.vendor==='draftkings');
assert(rawDk);
const espnOdds=source.espnEvent.competitions[0].odds[0];
function contract(url:string):string|null {
  const parsed=new URL(url);const nested=parsed.searchParams.get('preurl');
  return (nested?new URL(nested):parsed).searchParams.get('outcomes');
}
for(const [primaryMarket,espnMarket] of [['moneyline','moneyline'],['spread','pointSpread']] as const){
  assert.equal(contract(rawDk.deeplinks.selections[primaryMarket+'_home'].url),contract(espnOdds[espnMarket].away.close.link.href),'same exact native contract is attached to Navy away by ESPN but to Army home by primary');
  assert.equal(contract(rawDk.deeplinks.selections[primaryMarket+'_away'].url),contract(espnOdds[espnMarket].home.close.link.href));
}
const receipt=cfbPrimaryPriceIntegrityReceipt(game)!;assert(receipt);
assert.equal(cfbPublicationUsesPrimaryPriceIntegrity(game,undefined),false,'legacy locks cannot opt into a new reader meaning');
assert.equal(cfbPublicationUsesPrimaryPriceIntegrity(game,receipt),true);
assert.equal(cfbPublicationUsesPrimaryPriceIntegrity(game,{...receipt,providerGameId:'other'} as never),false);
const before=JSON.stringify(primary);
assert.deepEqual(trustedCfbSourceBooks(game,primary),[],'untrusted fixture is excluded rather than heuristically swapped');
assert.equal(trustedCfbSourceBook(game,{...primary[0],provider:undefined}),null,'missing old provider stamp means primary by its original contract');
const fallback=normalizeCfbEspnCurrentOdds(source.espnEvent,game.providerGameId,source.capturedAt)!;
assert(fallback);assert.equal(fallback.provider,'espn');assert.equal(fallback.spread?.awayLine,-3);assert.equal(fallback.spread?.homeLine,3);
assert.equal(fallback.moneyline?.awayPrice,-155);assert.equal(fallback.moneyline?.homePrice,130);
assert.equal(trustedCfbSourceBook(game,fallback),fallback,'already-approved exact named-book source retains original fields');
assert(cfbBooksNeedSharpFallback(trustedCfbSourceBooks(game,primary)),'existing FBS fallback is reached after quarantine');
const hierarchy=buildCfbNamedBookPriceHierarchy(trustedCfbSourceBooks(game,primary),[fallback]);
assert.deepEqual(hierarchy,[fallback]);
assert.deepEqual(retainLatestCfbNamedBookMarkets(hierarchy,trustedCfbSourceBooks(game,primary)),hierarchy,'continuity cannot resurrect rejected primary quotes');
const opening={provenance:'provider_opening' as const,capturedAt:primary[0].observedAt,quote:primary[0]};
assert.equal(trustedCfbOperationalOpening(game,opening),null);
const old={id:'original',providerGameId:game.providerGameId,stage:'unlocked',capturedAt:source.capturedAt,gameStartAt:game.scheduledStart,payloadSha256:'original-hash',payload:{market:{current:primary[0],currentBooks:[...primary,fallback],displayBooks:primary,providerOpening:primary[0],operationalOpening:opening,playbookSplits:null,sharpApiSplits:[]},contextualEvidenceCapture:{markets:{}}}} as unknown as CfbForwardMarketHistoryEvidence;
const oldBytes=JSON.stringify(old);const projected=trustedCfbSourceHistory(game,[old])[0];
assert.deepEqual(projected.payload.market.currentBooks,[fallback]);assert.deepEqual(projected.payload.market.displayBooks,[]);
assert.equal(projected.payload.market.current,null);assert.equal(projected.payload.market.providerOpening,null);assert.equal(projected.payload.market.operationalOpening,null);
assert.equal(projected.payload.contextualEvidenceCapture,undefined);
assert.equal(projected.payload.market.sharpApiSplits,old.payload.market.sharpApiSplits);
assert.equal(JSON.stringify(old),oldBytes,'historical payload and hash remain unchanged in storage');
assert.equal(JSON.stringify(primary),before,'normalization/quarantine never edits original provider evidence');
for(const unrelated of [{...game,providerGameId:'457507'},{...game,season:2027},{...game,scheduledStart:'2026-12-13T20:00:00Z'},{...game,away:game.home,home:game.away},{...game,away:{...game.away,id:24}}]){
 assert.equal(cfbPrimaryPriceIntegrityReceipt(unrelated),null);
 assert.equal(trustedCfbSourceBooks(unrelated,primary),primary,'no other game gets a price/sign rule');
 assert.equal(trustedCfbSourceHistory(unrelated,[old])[0],old);
}
const differentDate={...old,gameStartAt:'2026-12-13T20:00:00Z'};
assert.equal(trustedCfbSourceHistory(game,[differentDate])[0],differentDate);

// A synthetic prior lock made from the literal original published Navy card.
// It deliberately retains its old +3 quote. No production lock is created or
// edited here: this proves that the exact incident cannot migrate an old lock.
const sourceRow:{id:string;provider_game_id:string;stage:CfbForwardStoredEvidence['stage'];captured_at:string;payload_sha256:string;payload:CfbForwardEvidencePayload}=JSON.parse(gunzipSync(readFileSync('scripts/fixtures/cfb-navy-army-preintegrity-publication-20261212.json.gz')).toString('utf8'));
const original:CfbForwardStoredEvidence={id:sourceRow.id,providerGameId:sourceRow.provider_game_id,stage:sourceRow.stage,capturedAt:sourceRow.captured_at,gameStartAt:sourceRow.payload.game.scheduledStart,payloadSha256:sourceRow.payload_sha256,payload:sourceRow.payload};
const originalBytes=JSON.stringify(original);
const locked=structuredClone(original);
const lockAt='2026-12-12T19:00:00.000Z';
Object.assign(locked,{id:'synthetic-original-lock',stage:'t60',capturedAt:lockAt});
Object.assign(locked.payload,{stage:'t60',capturedAt:lockAt,cutoffAt:lockAt,t60LagMinutes:0,captureTiming:'on_time',slateGameCount:1});
Object.assign(locked.payload.decisions,{trackingEnabled:true,publicationEnabled:true});
if(locked.payload.authoritativeForecast?.conditionalTotalReceipt?.applied)locked.payload.authoritativeForecast.conditionalTotalReceipt.asOf=lockAt;
for(const decision of locked.payload.decisions.evaluatedBets)Object.assign(decision,{stage:'t60_locked',lockedAt:lockAt,evaluatedAt:lockAt});
locked.payloadSha256=hashCfbForwardEvidencePayload(locked.payload);
const lockedBytes=JSON.stringify(locked);
const oldReader=buildCfbMemberFixture([locked],lockAt);
assert.equal(oldReader.snapshot.games[0].lockState,'locked');
assert.equal(oldReader.snapshot.games[0].markets.first_inning.line,3,'the original legacy locked +3 remains literal');
const priorOpeningRow=structuredClone(original);priorOpeningRow.stage='opening';priorOpeningRow.payload.stage='opening';priorOpeningRow.payloadSha256=hashCfbForwardEvidencePayload(priorOpeningRow.payload);
assert.deepEqual(planCfbForwardEvidenceCaptures({games:[game],existing:[priorOpeningRow,locked],capturedAt:lockAt}),[],'new source policy cannot schedule a rewrite of an existing lock');
assert.equal(cfbForwardReleaseRefreshNeed([locked],'2026-12-12T20:01:00Z'),null);
for(const decision of locked.payload.decisions.evaluatedBets){
 const key=decision.market==='spread'?'first_inning':decision.market;
 const dto=oldReader.snapshot.games[0].markets[key];
 assert.deepEqual({pick:dto.pick,line:dto.line,probability:dto.modelProb,price:dto.priceAmerican,grade:dto.verdict.label},
   {pick:decision.side,line:decision.evaluatedQuote.line,probability:decision.modelProbability,price:decision.evaluatedQuote.price,grade:decision.grade},
   'the locked native pick, line, probability, exact price and grade own reader precedence despite the new quarantine policy');
}
assert.equal(JSON.stringify(locked),lockedBytes);assert.equal(JSON.stringify(original),originalBytes);

async function proveExistingFallback(){
 let calls=0;
 const result=await fetchCfbEspnCurrentOdds({games:[game],capturedAt:source.capturedAt,fetchImpl:async()=>{calls++;return new Response(JSON.stringify({events:[source.espnEvent]}),{status:200});}});
 assert(calls>0&&calls<=3);assert.deepEqual(result.booksByGame[game.providerGameId],[fallback]);
 const wrong=await fetchCfbEspnCurrentOdds({games:[{...game,home:game.away,away:game.home}],capturedAt:source.capturedAt,fetchImpl:async()=>new Response(JSON.stringify({events:[source.espnEvent]}),{status:200})});
 assert.equal(wrong.matchedGames,0,'fallback still rejects wrong canonical orientation');
 console.log('CFB exact selection-ID reversal, bounded approved fallback, no sign guessing, immutable history, continuity refusal and unrelated-fixture controls passed; zero live I/O.');
}
proveExistingFallback().catch(error=>{console.error(error);process.exitCode=1;});
