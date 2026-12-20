import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { __BALLDONTLIE_NCAAF_SLATE_TEST__ as bdl, type NcaafBookOdds, type NcaafGame } from "../lib/services/football/balldontlieNcaafSlate";
import { fetchCfbEspnCurrentOdds } from "../lib/services/football/cfbEspnCurrentOdds";
import { espnCfbTeamId } from "../lib/services/football/cfbEspnReferenceLine";
import { CFB_PRIMARY_PRICE_INTEGRITY_BOWL_RELEASE, CFB_PRIMARY_PRICE_INTEGRITY_LEGACY_RELEASE, cfbPrimaryPriceIntegrityReceipt, cfbPublicationUsesPrimaryPriceIntegrity, trustedCfbSourceBooks, trustedCfbOperationalOpening, trustedCfbSourceHistory } from "../lib/services/football/cfbPrimaryPriceIntegrity";
import { cfbBooksNeedSharpFallback, buildCfbNamedBookPriceHierarchy, retainLatestCfbNamedBookMarkets } from "../lib/services/football/cfbSharpApiOdds";
import { buildCfbMemberFixture, CFB_MEMBER_FIXTURE_RELEASE, type CfbMemberFixture } from "../lib/services/football/cfbMemberFixture";
import { hashCfbForwardEvidencePayload, planCfbForwardEvidenceCaptures, type CfbForwardStoredEvidence } from "../lib/services/football/cfbForwardEvidence";

type Close = { close: { link: { href: string } } };
type Event = { id: string; competitions: Array<{ odds: Array<{ provider: { name: string }; moneyline: { home: Close; away: Close }; pointSpread: { home: Close; away: Close } }> }> };
type RawBook = { game_id: number; vendor: string; deeplinks: { selections: Record<string, { url: string }> } };
const source = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/cfb-bowl-source-ownership-20261213.json.gz")).toString()) as {
  capturedAt: string; primaryGames: unknown[]; primaryBooks: RawBook[]; espnEvents: Event[];
};
const originalBytes = JSON.stringify(source);
const games = source.primaryGames.map(bdl.normalizeGame).filter((game): game is NcaafGame => game !== null);
function contract(url: string): string | null {
  const parsed = new URL(url), nested = parsed.searchParams.get("preurl");
  return (nested ? new URL(nested) : parsed).searchParams.get("outcomes");
}
async function main() {
  assert.equal(games.length, 13);
  assert.equal(espnCfbTeamId("KENN"), "338", "verified Kennesaw identity enables the existing strict fallback");
  let calls = 0;
  const fallback = await fetchCfbEspnCurrentOdds({ games, capturedAt: source.capturedAt,
    fetchImpl: async () => { calls++; return new Response(JSON.stringify({ events: source.espnEvents }), { status: 200 }); } });
  assert.equal(fallback.matchedGames, 11, "all11 FBS-involved games match exact teams/kickoff; both unpriced FCS games stay covered separately");
  assert(calls <= 7, "unchanged existing seven-date request ceiling");
  let same = 0, reversed = 0, noPrimary = 0;
  for (const game of games) {
    const raw = source.primaryBooks.find(book => String(book.game_id) === game.providerGameId && book.vendor === "draftkings");
    const normalized = source.primaryBooks.filter(book => String(book.game_id) === game.providerGameId)
      .map(bdl.normalizeOdds).filter((book): book is NcaafBookOdds => book !== null);
    if (!raw) { noPrimary++; continue; }
    const current = fallback.booksByGame[game.providerGameId]![0]!;
    const event = source.espnEvents.find(event => event.id === current.providerEventId)!;
    const odds = event.competitions[0]!.odds.find(odds => odds.provider.name.replaceAll(" ", "").toLowerCase() === "draftkings")!;
    const isIncident = game.providerGameId === "977617";
    for (const [primaryMarket, espnMarket] of [["moneyline", "moneyline"], ["spread", "pointSpread"]] as const) {
      const home = contract(raw.deeplinks.selections[primaryMarket + "_home"]!.url);
      const away = contract(raw.deeplinks.selections[primaryMarket + "_away"]!.url);
      assert(home && away);
      assert.equal(home, contract(odds[espnMarket][isIncident ? "away" : "home"].close.link.href));
      assert.equal(away, contract(odds[espnMarket][isIncident ? "home" : "away"].close.link.href));
    }
    if (isIncident) {
      reversed++;
      const receipt = cfbPrimaryPriceIntegrityReceipt(game)!;
      assert.equal(receipt.release, CFB_PRIMARY_PRICE_INTEGRITY_BOWL_RELEASE);
      assert.equal(receipt.incident, "buffalo_north_texas_2026_12_15_primary_selection_ownership");
      assert(cfbPublicationUsesPrimaryPriceIntegrity(game, receipt));
      assert(!cfbPublicationUsesPrimaryPriceIntegrity(game, undefined), "an older publication cannot silently opt into new quote semantics");
      assert.deepEqual(trustedCfbSourceBooks(game, normalized), [], "reject the mislabeled whole fixture; never flip a guessed price");
      assert(cfbBooksNeedSharpFallback(trustedCfbSourceBooks(game, normalized)));
      assert.deepEqual(current.moneyline, { awayPrice: 340, homePrice: -440 });
      assert.deepEqual(current.spread, { awayLine: 11.5, awayPrice: -105, homeLine: -11.5, homePrice: -115 });
      const hierarchy = buildCfbNamedBookPriceHierarchy([], [current]);
      assert.deepEqual(hierarchy, [current], "existing approved complete native quote remains executable");
      assert.deepEqual(retainLatestCfbNamedBookMarkets(hierarchy, trustedCfbSourceBooks(game, normalized)), hierarchy, "continuity cannot restore rejected primary quotes");
      assert.equal(trustedCfbOperationalOpening(game, { provenance: "provider_opening", capturedAt: source.capturedAt, quote: normalized[0]! }), null);
      for (const wrong of [{ ...game, providerGameId: "977618" }, { ...game, season: 2027 },
        { ...game, scheduledStart: "2026-12-17T02:00:00Z" }, { ...game, home: game.away, away: game.home },
        { ...game, away: { ...game.away, id: 84 } }]) assert.equal(cfbPrimaryPriceIntegrityReceipt(wrong), null);
      const wrongOrientation = await fetchCfbEspnCurrentOdds({ games: [{ ...game, away: game.home, home: game.away }],
        capturedAt: source.capturedAt, fetchImpl: async () => new Response(JSON.stringify({ events: [event] }), { status: 200 }) });
      assert.equal(wrongOrientation.matchedGames, 0);
    } else {
      same++;
      if (game.providerGameId === "981132") {
        // These December13 contracts were correct. The independently frozen
        // December15 incident now quarantines new primary captures; original
        // published readers are still compared literally below.
        assert.equal(cfbPrimaryPriceIntegrityReceipt(game)?.incident, "south_alabama_fresno_2026_12_16_primary_selection_ownership");
      } else {
        assert.equal(cfbPrimaryPriceIntegrityReceipt(game), null);
        assert.equal(trustedCfbSourceBooks(game, normalized), normalized, "unaffected verified native pairing stays literal");
      }
    }
  }
  assert.equal(reversed, 1);
  assert.equal(same, 9);
  assert.equal(noPrimary, 3, "App State uses the existing fallback; two FCS games have no supplied primary odds");
  const frozen = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/cfb-bowl-original-reader-20261213.json.gz")).toString()) as {
    cohorts: Array<{ name: string; now: string; rows: CfbForwardStoredEvidence[]; expected: CfbMemberFixture }>;
  };
  const frozenBytes = JSON.stringify(frozen);
  for (const cohort of frozen.cohorts) assert.deepEqual(buildCfbMemberFixture(cohort.rows, cohort.now), { ...cohort.expected, fixtureRelease: CFB_MEMBER_FIXTURE_RELEASE },
    "six actual locked cards and all13 original published future cards keep exact reader precedence");
  const navy = frozen.cohorts[0]!.rows.find(row => row.providerGameId === "457506")!;
  assert.equal(navy.payload.market.primaryPriceIntegrity!.release, CFB_PRIMARY_PRICE_INTEGRITY_LEGACY_RELEASE);
  assert.deepEqual(cfbPrimaryPriceIntegrityReceipt(navy.payload.game), navy.payload.market.primaryPriceIntegrity,
    "the actual original R1 Navy receipt is never relabeled R2");
  assert.deepEqual(planCfbForwardEvidenceCaptures({ games: [navy.payload.game], existing: [navy], capturedAt: "2026-12-13T15:20:00Z" }), []);
  const actualBuf = frozen.cohorts[1]!.rows.find(row => row.providerGameId === "977617")!;
  // Synthetic legacy lock from the literal original published Buffalo row.
  // No production lock is created: even a corrupt original must remain exact.
  const legacyBuf = structuredClone(actualBuf);
  const lockedAt = "2026-12-16T01:00:00.000Z";
  Object.assign(legacyBuf, { id: "synthetic-original-buf-lock", stage: "t60", capturedAt: lockedAt });
  Object.assign(legacyBuf.payload, { stage: "t60", capturedAt: lockedAt, cutoffAt: lockedAt,
    t60LagMinutes: 0, captureTiming: "on_time", slateGameCount: 1 });
  Object.assign(legacyBuf.payload.decisions, { trackingEnabled: true, publicationEnabled: true });
  if (legacyBuf.payload.authoritativeForecast?.conditionalTotalReceipt?.applied)
    legacyBuf.payload.authoritativeForecast.conditionalTotalReceipt.asOf = lockedAt;
  for (const decision of legacyBuf.payload.decisions.evaluatedBets)
    Object.assign(decision, { stage: "t60_locked", lockedAt, evaluatedAt: lockedAt });
  legacyBuf.payloadSha256 = hashCfbForwardEvidencePayload(legacyBuf.payload);
  const legacyBytes = JSON.stringify(legacyBuf);
  const originalLock = buildCfbMemberFixture([legacyBuf], lockedAt).snapshot.games[0]!;
  assert.equal(originalLock.markets.first_inning!.line, 11.5, "the legacy original wrong +11.5 is not migrated or reinterpreted");
  assert.equal(originalLock.lockState, "locked");
  assert.deepEqual(planCfbForwardEvidenceCaptures({ games: [legacyBuf.payload.game], existing: [actualBuf, legacyBuf],
    capturedAt: "2026-12-16T01:01:00.000Z" }), [], "new ownership policy never rewrites an existing lock");
  assert.equal(JSON.stringify(legacyBuf), legacyBytes);
  const filtered = trustedCfbSourceHistory(actualBuf.payload.game, [actualBuf]);
  assert.equal(filtered.length, 1);
  assert.deepEqual(filtered[0]!.payload.market.currentBooks, []);
  assert.equal(JSON.stringify(frozen), frozenBytes, "no original locked or unlocked stored payload/hash is edited");
  assert.equal(JSON.stringify(source), originalBytes);
  console.log("PASS actual13-game board: ten native contract-pair checks, one exact BUF-UNT reversal, verified11-game fallback scope/Kennesaw identity, unchanged bounds, literal six-lock/NavyR1 and13-publication readers, no source mutations or price guessing. All HTTP mocked; no production writes or forecasts.");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
