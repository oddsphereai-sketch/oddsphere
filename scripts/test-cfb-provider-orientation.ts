import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { mapCfbOwlsProvider, __TEST__ } from "../lib/services/football/cfbOwlsProvider";
import type { NcaafGame } from "../lib/services/football/balldontlieNcaafSlate";
import type { RawOwlsOddsEvent, RawOwlsOddsResponse } from "../lib/providers/owls/owlsSharpBookOdds";
import type { RawOwlsSplitsResponse } from "../lib/providers/owls/owlsSharpBookSplits";

const fixture = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/cfb-provider-orientation-20261215.json.gz", import.meta.url))).toString()) as {
  games: NcaafGame[]; odds: RawOwlsOddsResponse; splits: RawOwlsSplitsResponse;
};
const original = JSON.stringify(fixture);
const recovered = mapCfbOwlsProvider(fixture);
const directGames = fixture.games.filter(game => !["977617", "981132"].includes(game.providerGameId));
const direct = mapCfbOwlsProvider({ ...fixture, games: directGames });
assert.equal(recovered.matchedSplitGames, 11, "all11 FBS fixtures recover exact source splits");
for (const game of directGames) {
  const id = game.providerGameId;
  assert.deepEqual(recovered.booksByGame[id], direct.booksByGame[id]);
  assert.deepEqual(recovered.gradeBooksByGame[id], direct.gradeBooksByGame[id]);
  assert.deepEqual(recovered.splitRecordsByGame[id], direct.splitRecordsByGame[id]);
}
for (const id of ["977617", "981132"]) {
  const game = fixture.games.find(game => game.providerGameId === id)!;
  assert.ok(game, `canonical fixture ${id}`);
  const source = fixture.splits.data!.find(row => row.away_team === game.home.name && row.home_team === game.away.name)!;
  assert.ok(source, "real reversed provider labels");
  const records = recovered.splitRecordsByGame[id]!;
  assert.equal(records.length, 2);
  for (const record of records) {
    const raw = source.splits!.find(row => row.book === record.sportsbook || row.book === "dk" && record.sportsbook === "draftkings")!;
    assert.equal(record.providerEventId, source.event_id);
    assert.equal(record.capturedAt, raw.as_of);
    assert.equal(record.spread?.homeLine, raw.spread!.away_line);
    assert.equal(record.spread?.awayLine, raw.spread!.home_line);
    assert.ok(Math.abs(record.spread!.home.moneyPct - Number(raw.spread!.away_handle_pct)) < 1e-10);
    assert.ok(Math.abs(record.moneyline!.away.ticketsPct - Number(raw.moneyline!.home_bets_pct)) < 1e-10);
    assert.equal(record.total?.line, raw.total!.line);
    assert.ok(Math.abs(record.total!.over.moneyPct - Number(raw.total!.over_handle_pct)) < 1e-10);
  }
  const prices = recovered.gradeBooksByGame[id]!;
  assert.ok(prices.length > 0, "named source prices no longer dropped");
  assert.ok(prices.every(row => row.marketReadingEligible === false), "unchanged grade-only price authority");
  assert.ok(prices.every(row => !row.moneyline || row.moneyline.homePrice < 0 && row.moneyline.awayPrice > 0), "named favorite contracts retain ownership");
  assert.ok(prices.every(row => !row.spread || row.spread.homeLine < 0 && row.spread.awayLine > 0));
  for (const price of prices) {
    const events = fixture.odds.data as RawOwlsOddsEvent[];
    const sourceBooks = events.filter(row => row.eventId === price.providerEventId)
      .flatMap(row => row.bookmakers ?? []).filter(row => row.key?.toLowerCase().replace(/[^a-z0-9]/g, "") === price.sportsbook);
    const contract = (key: string, name: string, line: number | null, american: number) =>
      sourceBooks.some(book => book.markets?.some(market => market.key === key &&
        market.outcomes?.some(outcome => outcome.name === name && outcome.price === american &&
          (line === null || outcome.point === line))));
    if (price.moneyline) {
      assert.ok(contract("h2h", game.home.name, null, price.moneyline.homePrice), JSON.stringify({id,book:price.sportsbook,event:price.providerEventId,home:game.home.name,sourceBooks}));
      assert.ok(contract("h2h", game.away.name, null, price.moneyline.awayPrice));
    }
    if (price.spread) {
      assert.ok(contract("spreads", game.home.name, price.spread.homeLine, price.spread.homePrice));
      assert.ok(contract("spreads", game.away.name, price.spread.awayLine, price.spread.awayPrice));
    }
    if (price.total) {
      assert.ok(contract("totals", "Over", price.total.line, price.total.overPrice));
      assert.ok(contract("totals", "Under", price.total.line, price.total.underPrice));
    }
  }
  const event = { providerEventId: String(source.event_id), homeTeam: String(source.home_team), awayTeam: String(source.away_team), scheduledStart: game.scheduledStart };
  assert.equal(__TEST__.matchGame([game], event), game);
  assert.equal(__TEST__.matchGame([game, { ...game, providerGameId: "duplicate" }], event), null);
  assert.equal(__TEST__.matchGame([game, { ...game, providerGameId: "opposite", away: game.home, home: game.away }], event), null);
  for (const invalid of [
    { ...event, providerEventId: "numeric-only-123" },
    { ...event, providerEventId: event.providerEventId.replace(/\d{8}$/, "20261231") },
    { ...event, providerEventId: `ncaaf:${source.home_team}@${source.away_team}-${game.scheduledStart.slice(0,10).replaceAll("-", "")}` },
    { ...event, scheduledStart: "2026-12-31T02:00:00Z" },
    { ...event, homeTeam: "Colorado Buffaloes" },
  ]) assert.equal(__TEST__.matchGame([game], invalid), null);
}
const buffalo = recovered.splitRecordsByGame["977617"]!.find(row => row.sportsbook === "circa")!;
assert.equal(buffalo.spread?.homeLine, -12);
assert.equal(buffalo.spread?.awayLine, 12);
assert.equal(buffalo.spread?.away.moneyPct, 70, "Circa Buffalo70% belongs to canonical away");
assert.equal(buffalo.moneyline?.home.moneyPct, 23, "UNT23% stays with UNT");
assert.equal(JSON.stringify(fixture), original, "source payloads are immutable");
console.log("PASS frozen13-game source: splits9→11, exact named contract ownership, unchanged direct fixtures/authority, wrong date/team/key/kickoff and ambiguous reverse refusal; zero HTTP/writes.");
