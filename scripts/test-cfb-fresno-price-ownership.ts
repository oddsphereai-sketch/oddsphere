import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {cfbPrimaryPriceIntegrityReceipt, trustedCfbSourceBooks, trustedCfbSourceHistory, CFB_PRIMARY_PRICE_INTEGRITY_RELEASE} from "../lib/services/football/cfbPrimaryPriceIntegrity";
import {__BALLDONTLIE_NCAAF_SLATE_TEST__ as bdl, type NcaafGame, type NcaafBookOdds} from "../lib/services/football/balldontlieNcaafSlate";
import {fetchCfbEspnCurrentOdds} from "../lib/services/football/cfbEspnCurrentOdds";
import {buildCfbMemberFixture} from "../lib/services/football/cfbMemberFixture";
import {hashCfbForwardEvidencePayload,planCfbForwardEvidenceCaptures,type CfbForwardStoredEvidence} from "../lib/services/football/cfbForwardEvidence";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
type Raw=Record<string, unknown>;
function contract(value:unknown):string|null {
 if(typeof value!=="string")return null;
 const url=new URL(value), pre=url.searchParams.get("preurl");
 return pre?contract(pre):url.searchParams.get("outcomes");
}
async function main(){
 const fixture=JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/cfb-fresno-price-ownership-20261215.json.gz",import.meta.url))).toString()) as {game:NcaafGame;capturedAt:string;primary:Raw[];events:Raw[];original:{id:string;provider_game_id:string;stage:CfbForwardStoredEvidence['stage'];captured_at:string;payload_sha256:string;payload:CfbForwardStoredEvidence['payload']};expectedGame:DailyEdgeGameDto};
 const bytes=JSON.stringify(fixture);
 const raw=fixture.primary.find(r=>r.vendor==="draftkings")!;
 const event=fixture.events[0]!;
 // The external native JSON is deliberately inspected as its nested source shape.
 const competitions=event.competitions as Array<{competitors:Array<{homeAway:string;team:{id:string}}> ;odds:Array<{provider:{name:string};moneyline:Record<string,{close:{link:{href:string}}}>;pointSpread:Record<string,{close:{link:{href:string}}}>}>}>;
 const competition=competitions[0]!;
 assert.equal(event.id,"401932016");
 assert.equal(competition.competitors.find(r=>r.homeAway==="home")!.team.id,"278");
 assert.equal(competition.competitors.find(r=>r.homeAway==="away")!.team.id,"6");
 const odds=competition.odds.find(r=>r.provider.name.replaceAll(" ","").toLowerCase()==="draftkings")!;
 const links=(raw.deeplinks as {selections:Record<string,{url:string}>}).selections;
 for(const [key,market] of [["moneyline",odds.moneyline],["spread",odds.pointSpread]] as const){
  assert.equal(contract(links[key+"_home"]!.url),contract(market.away!.close.link.href));
  assert.equal(contract(links[key+"_away"]!.url),contract(market.home!.close.link.href));
  assert.notEqual(contract(links[key+"_home"]!.url),contract(market.home!.close.link.href));
 }
 const primary=fixture.primary.map(bdl.normalizeOdds).filter((r):r is NcaafBookOdds=>r!==null);
 assert.equal(cfbPrimaryPriceIntegrityReceipt(fixture.game)?.release,CFB_PRIMARY_PRICE_INTEGRITY_RELEASE);
 assert.deepEqual(trustedCfbSourceBooks(fixture.game,primary),[]);
 let calls=0;
 const fallback=await fetchCfbEspnCurrentOdds({games:[fixture.game],capturedAt:fixture.capturedAt,fetchImpl:async()=>{calls++;return new Response(JSON.stringify({events:fixture.events}),{status:200});}});
 assert.ok(calls<=2,"existing UTC/Eastern date scope stays bounded");
 assert.equal(fallback.matchedGames,1);
 const book=fallback.booksByGame[fixture.game.providerGameId]![0]!;
 assert.equal(book.providerEventId,"401932016");
 assert.deepEqual(book.moneyline,{homePrice:-192,awayPrice:160});
 assert.deepEqual(book.spread,{homeLine:-4.5,homePrice:-110,awayLine:4.5,awayPrice:-110});
 for(const invalid of [{...fixture.game,providerGameId:"981133"},{...fixture.game,season:2027},{...fixture.game,home:fixture.game.away,away:fixture.game.home},{...fixture.game,scheduledStart:"2026-12-18T00:30:00Z"}]) assert.equal(cfbPrimaryPriceIntegrityReceipt(invalid),null);
 const r=fixture.original;
 const original:CfbForwardStoredEvidence={id:r.id,providerGameId:r.provider_game_id,stage:r.stage,capturedAt:new Date(r.captured_at).toISOString(),gameStartAt:r.payload.game.scheduledStart,payloadSha256:r.payload_sha256,payload:r.payload};
 // Isolate the actual source row's board-count metadata for this fixture-only
 // test; its stored decisions, source quotes and original receipt stay exact.
 const isolated=structuredClone(original);
 isolated.payload.slateGameCount=1;
 isolated.payloadSha256=hashCfbForwardEvidencePayload(isolated.payload);
 const originalCard=buildCfbMemberFixture([isolated],fixture.capturedAt).snapshot.games[0]!;
 for(const key of ["moneyline","total","first_inning"] as const){
  assert.equal(originalCard.markets[key]!.pick,fixture.expectedGame.markets[key]!.pick);
  assert.equal(originalCard.markets[key]!.line,fixture.expectedGame.markets[key]!.line);
  assert.equal(originalCard.markets[key]!.currentPriceAmerican,fixture.expectedGame.markets[key]!.currentPriceAmerican);
  assert.deepEqual(originalCard.markets[key]!.verdict,fixture.expectedGame.markets[key]!.verdict);
 }
 const locked=structuredClone(original),at="2026-12-16T23:30:00.000Z";
 Object.assign(locked,{id:"synthetic-original-fresno-lock",stage:"t60",capturedAt:at});
 Object.assign(locked.payload,{stage:"t60",capturedAt:at,cutoffAt:at,t60LagMinutes:0,captureTiming:"on_time",slateGameCount:1});
 Object.assign(locked.payload.decisions,{trackingEnabled:true,publicationEnabled:true});
 if(locked.payload.authoritativeForecast?.conditionalTotalReceipt?.applied)locked.payload.authoritativeForecast.conditionalTotalReceipt.asOf=at;
 for(const d of locked.payload.decisions.evaluatedBets)Object.assign(d,{stage:"t60_locked",lockedAt:at,evaluatedAt:at});
 locked.payloadSha256=hashCfbForwardEvidencePayload(locked.payload);
 const lockedBytes=JSON.stringify(locked);
 const legacyCard=buildCfbMemberFixture([locked],at).snapshot.games[0]!;
 assert.equal(legacyCard.lockState,"locked");
 assert.equal(legacyCard.markets.first_inning!.line,fixture.expectedGame.markets.first_inning!.line,"legacy original +4 remains exact, never rewritten to current -4.5");
 assert.ok(planCfbForwardEvidenceCaptures({games:[fixture.game],existing:[original,locked],capturedAt:"2026-12-16T23:31:00Z"}).every(plan=>plan.stage!=="t60"),"the collector cannot schedule a replacement for the existing lock");
 trustedCfbSourceHistory(fixture.game,[original]);
 assert.equal(JSON.stringify(locked),lockedBytes);
 assert.equal(JSON.stringify(fixture),bytes);
 console.log("PASS Fresno exact native selection-ID reversal, approved same-event fallback, wrong-fixture refusal, literal original reader and synthetic locked writer/reader precedence; mocked IO only.");
}
main().catch(error=>{console.error(error);process.exitCode=1});
