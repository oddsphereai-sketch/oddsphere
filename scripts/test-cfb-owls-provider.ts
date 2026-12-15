import assert from "node:assert/strict";
import "./test-cfb-provider-orientation";
import "./test-cfb-fresno-price-ownership";
import { cfbOwlsGradeMarketBooks, fetchCfbOwlsProvider, mapCfbOwlsProvider } from "../lib/services/football/cfbOwlsProvider";
import type { RawOwlsOddsEvent } from "../lib/providers/owls/owlsSharpBookOdds";
import { cfbModelSharpSplits } from "../lib/services/football/cfbForwardEvidenceWriter";
import {
  CFB_OWLS_SPLITS_RELEASE,
  CFB_SHARP_API_SPLITS_RELEASE,
  type CfbSharpApiSplitRecord,
} from "../lib/services/football/cfbSharpApiSplits";
import { fetchBalldontlieNcaafSlate, type NcaafGame } from "../lib/services/football/balldontlieNcaafSlate";

const game: NcaafGame = {
  providerGameId: "123",
  providerWeek: 9,
  season: 2026,
  scheduledStart: "2026-10-28T23:30:00.000Z",
  status: "Scheduled",
  awayScore: null,
  homeScore: null,
  away: { id: 1, conferenceId: 1, abbreviation: "KENN", name: "Kennesaw State Owls", fbs: true },
  home: { id: 2, conferenceId: 2, abbreviation: "MTSU", name: "Middle Tennessee Blue Raiders", fbs: true },
};

const result = mapCfbOwlsProvider({
  games: [game],
  odds: {
    success: true,
    data: {
      ncaaf: [{
        id: "owls-odds-123",
        eventId: "ncaaf:Kennesaw State Owls@Middle Tennessee Blue Raiders-20261028",
        sport: "ncaaf",
        commence_time: game.scheduledStart,
        away_team: game.away.name,
        home_team: game.home.name,
        bookmakers: ["circa", "pinnacle"].map((key) => ({
          key,
          last_update: "2026-10-27T23:40:00.000Z",
          markets: [
            { key: "h2h", outcomes: [{ name: game.away.name, price: 145 }, { name: game.home.name, price: -165 }] },
            { key: "spreads", outcomes: [{ name: game.away.name, point: 3.5, price: -110 }, { name: game.home.name, point: -3.5, price: -110 }] },
            { key: "totals", outcomes: [{ name: "Over", point: 51.5, price: -105 }, { name: "Under", point: 51.5, price: -115 }] },
          ],
        })),
      }],
    },
  },
  splits: {
    sport: "ncaaf",
    data: [{
      event_id: "ncaaf:Kennesaw State Owls@Middle Tennessee Blue Raiders-20261028",
      away_team: game.away.name,
      home_team: game.home.name,
      splits: ["circa", "betmgm"].map((book) => ({
        book,
        as_of: "2026-10-27T23:41:00.000Z",
        moneyline: {
          away_price: 145, home_price: -165,
          away_bets_pct: 44, home_bets_pct: 56,
          away_handle_pct: 61, home_handle_pct: 39,
        },
        spread: {
          away_line: 3.5, home_line: -3.5,
          away_bets_pct: 48, home_bets_pct: 52,
          away_handle_pct: 63, home_handle_pct: 37,
        },
        total: {
          line: 51.5,
          over_bets_pct: 54, under_bets_pct: 46,
          over_handle_pct: 57, under_handle_pct: 43,
        },
      })),
    }],
    meta: { status: "ok", books: ["circa", "betmgm"], total_games: 1 },
  },
});

assert.equal(result.requests, 2);
assert.equal(result.matchedOddsGames, 1);
assert.equal(result.matchedSplitGames, 1);
assert.equal(result.booksByGame[game.providerGameId]?.length, 2);
assert.deepEqual(result.booksByGame[game.providerGameId]?.map((book) => book.sportsbook), ["circa", "pinnacle"]);
assert.ok(result.booksByGame[game.providerGameId]?.every((book) =>
  book.provider === "owls" && book.targetEligible === false && book.marketReadingEligible === false));
assert.equal(result.booksByGame[game.providerGameId]?.[0]?.spread?.homeLine, -3.5);
assert.equal(result.booksByGame[game.providerGameId]?.[0]?.total?.line, 51.5);

// Real provider shorthand must recover the existing paired source records,
// not a fuzzy cross-school or reversed-home/away event.
for (const [homeAbbreviation, homeName, providerHome, awayAbbreviation, awayName, providerAway] of [
  ["SCST", "South Carolina State Bulldogs", "SC State", "PV", "Prairie View A&M Panthers", "Prairie View"],
  ["SDST", "South Dakota State Jackrabbits", "S Dakota St", "YSU", "Youngstown State Penguins", "Youngstown St"],
  ["SFA", "Stephen F. Austin Lumberjacks", "SF Austin", "APSU", "Austin Peay Governors", "Austin Peay"],
] as const) {
  const canonicalGame: NcaafGame = { ...game,
    providerGameId: `fcs-${homeAbbreviation}`,
    away: { ...game.away, abbreviation: awayAbbreviation, name: awayName, fbs: false },
    home: { ...game.home, abbreviation: homeAbbreviation, name: homeName, fbs: false },
  };
  const oddsEvent: RawOwlsOddsEvent = {
    id: `fcs-odds-${homeAbbreviation}`, eventId: `ncaaf:${providerAway}@${providerHome}-20261028`,
    sport: "ncaaf", commence_time: game.scheduledStart, away_team: providerAway, home_team: providerHome,
    bookmakers: [{ key: "pinnacle", last_update: "2026-10-28T22:40:00Z", markets: [
      { key: "h2h", outcomes: [{ name: providerAway, price: 145 }, { name: providerHome, price: -165 }] },
      { key: "spreads", outcomes: [{ name: providerAway, point: 3.5, price: -110 }, { name: providerHome, point: -3.5, price: -110 }] },
      { key: "totals", outcomes: [{ name: "Over", point: 51.5, price: -105 }, { name: "Under", point: 51.5, price: -115 }] },
    ] }],
  };
  const splitEvent = {
    event_id: `ncaaf:${providerAway}@${providerHome}-20261028`, away_team: providerAway, home_team: providerHome,
    splits: [{ book: "circa", as_of: "2026-10-28T22:41:00Z", spread: {
      away_line: 3.5, home_line: -3.5, away_bets_pct: 40, home_bets_pct: 60, away_handle_pct: 55, home_handle_pct: 45,
    } }],
  };
  const paired = mapCfbOwlsProvider({ games: [canonicalGame], odds: { data: [oddsEvent] }, splits: { data: [splitEvent] } });
  assert.equal(paired.booksByGame[canonicalGame.providerGameId]?.[0]?.spread?.homeLine, -3.5);
  assert.ok(Math.abs((paired.splitRecordsByGame[canonicalGame.providerGameId]?.[0]?.spread?.away.moneyPct ?? 0) - 55) < 1e-10);
  assert.equal(paired.gradeBooksByGame[canonicalGame.providerGameId]?.[0]?.marketReadingEligible, false,
    "identity recovery cannot grant new model price authority");
  const reversed = mapCfbOwlsProvider({ games: [canonicalGame],
    odds: { data: [{ ...oddsEvent, home_team: providerAway, away_team: providerHome }] }, splits: { data: [] } });
  assert.equal(reversed.booksByGame[canonicalGame.providerGameId]?.length, 0);
  const wrongDate = mapCfbOwlsProvider({ games: [canonicalGame], odds: { data: [] },
    splits: { data: [{ ...splitEvent, event_id: `ncaaf:${providerAway}@${providerHome}-20261029` }] } });
  assert.equal(wrongDate.splitRecordsByGame[canonicalGame.providerGameId]?.length, 0);
}

const eventForBook = (key: string): RawOwlsOddsEvent => ({
  id: "1638273243", sport: "ncaaf", commence_time: game.scheduledStart,
  away_team: game.away.name, home_team: game.home.name,
  bookmakers: [{ key, last_update: "2026-10-28T22:40:00Z", markets: [
    { key: "spreads", outcomes: [{ name: game.away.name, point: 3.5, price: -110 }, { name: game.home.name, point: -3.5, price: -110 }] },
  ] }],
});
const twelveBooks = ["fanduel", "betr", "betmgm", "circa", "stations", "wynn", "pinnacle", "draftkings", "caesars", "southpoint", "novig", "bovada"];
const rawEvents = twelveBooks.map(eventForBook);
const gradeFixture = (events: RawOwlsOddsEvent[]) => mapCfbOwlsProvider({ games: [game], odds: { data: events }, splits: { data: [] } });
const gradeResult = gradeFixture([...rawEvents, eventForBook("circa")]);
const gradingBooks = gradeResult.gradeBooksByGame[game.providerGameId]!;
assert.equal(gradingBooks.length, 11, "event-per-book rows merge without overwrite; identical duplicates and exchange excluded");
assert.equal(gradingBooks.filter(book => book.targetEligible).length, 4, "new reference books cannot become execution targets");
assert.ok(gradingBooks.every(book => book.marketReadingEligible === false));
const distinctNamedEvents = gradeFixture([
  { ...eventForBook("pinnacle"), eventId: "provider-a" },
  { ...eventForBook("caesars"), eventId: "provider-b" },
]);
assert.deepEqual(distinctNamedEvents.gradeBooksByGame[game.providerGameId]?.map(book => [book.sportsbook, book.providerEventId]),
  [["caesars", "provider-b"], ["pinnacle", "provider-a"]],
  "strictly matched per-book event IDs stay separate rather than erase another book");
const sameBookAmbiguousEvents = gradeFixture([
  { ...eventForBook("pinnacle"), eventId: "provider-a" },
  { ...eventForBook("pinnacle"), eventId: "provider-b" },
]);
assert.equal(sameBookAmbiguousEvents.gradeBooksByGame[game.providerGameId]?.length, 0);
assert.equal(sameBookAmbiguousEvents.booksByGame[game.providerGameId]?.length, 0,
  "ambiguous sharp-book events cannot silently overwrite one another");
assert.equal(gradeResult.booksByGame[game.providerGameId]?.some(book => book.sportsbook === "draftkings"), false,
  "additional retail books must not leak into sharp capture/model history");
const mismatch = eventForBook("circa");
mismatch.commence_time = "2026-10-29T03:30:00Z";
assert.equal(gradeFixture([mismatch]).gradeBooksByGame[game.providerGameId]?.length, 0, "same date is insufficient when kickoff differs");
assert.equal(gradeFixture([mismatch]).booksByGame[game.providerGameId]?.length, 0, "sharp prices require the same kickoff proof");
assert.equal(gradeFixture([{ ...eventForBook("circa"), sport: "nba" }]).gradeBooksByGame[game.providerGameId]?.length, 0);
assert.equal(gradeFixture([{ ...eventForBook("circa"), home_team: "Troy Trojans" }]).gradeBooksByGame[game.providerGameId]?.length, 0);
const conflicting = eventForBook("circa");
conflicting.bookmakers![0]!.markets![0]!.outcomes![0]!.price = -115;
assert.equal(gradeFixture([eventForBook("circa"), conflicting]).gradeBooksByGame[game.providerGameId]?.length, 0,
  "conflicting same-clock observations cannot be collapsed into a synthetic pair");
for (const price of [-10, 10000]) {
  const bad = eventForBook("circa");
  bad.bookmakers![0]!.markets![0]!.outcomes![0]!.price = price;
  assert.equal(gradeFixture([bad]).gradeBooksByGame[game.providerGameId]?.length, 0);
}
const selected = cfbOwlsGradeMarketBooks({ primary: [{ ...gradingBooks[0]!, provider: "balldontlie" }],
  supplemental: gradingBooks, providerGameId: game.providerGameId, market: "spread",
  evaluatedAt: "2026-10-28T22:50:00Z", gameStartsAt: game.scheduledStart });
assert.equal(selected.filter(book => book.sportsbook === gradingBooks[0]!.sportsbook).length, 1);
assert.equal(selected.find(book => book.sportsbook === gradingBooks[0]!.sportsbook)?.provider, "balldontlie");

const owlsSplits = result.splitRecordsByGame[game.providerGameId] ?? [];
assert.deepEqual(owlsSplits.map((row) => row.sportsbook), ["betmgm", "circa"]);
assert.ok(owlsSplits.every((row) => row.provider === "owls" && row.release === CFB_OWLS_SPLITS_RELEASE));
assert.equal(owlsSplits.find((row) => row.sportsbook === "circa")?.moneyline?.away.moneyPct, 61);
assert.equal(owlsSplits.find((row) => row.sportsbook === "circa")?.spread?.homeLine, -3.5);

const legacy: CfbSharpApiSplitRecord = {
  ...owlsSplits[0]!,
  release: CFB_SHARP_API_SPLITS_RELEASE,
  provider: "sharpapi",
};
const admitted = cfbModelSharpSplits({
  rows: [...owlsSplits, legacy],
  providerGameId: game.providerGameId,
  kickoffAt: game.scheduledStart,
  evaluatedAt: "2026-10-28T00:40:00.000Z",
});
assert.deepEqual(admitted.map((row) => [row.provider, row.sportsbook]), [["owls", "circa"]],
  "only exact, fresh Owls Circa sharp-adjacent evidence may reach the model");
assert.equal(cfbModelSharpSplits({ rows: owlsSplits, providerGameId: "wrong-game",
  kickoffAt: game.scheduledStart, evaluatedAt: "2026-10-28T00:40:00.000Z" }).length, 0);
assert.equal(cfbModelSharpSplits({ rows: owlsSplits, providerGameId: game.providerGameId,
  kickoffAt: game.scheduledStart, evaluatedAt: "2026-10-28T03:42:00.000Z" }).length, 0,
"stale rows fail closed");

console.log("CFB Owls capture: exact identity, complete prices/splits, and strict Circa model admission passed.");

async function runLiveProbe(): Promise<void> {
  const startDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  const end = new Date(`${startDate}T12:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 7);
  const endDate = end.toISOString().slice(0, 10);
  const slate = await fetchBalldontlieNcaafSlate({ season: 2026, startDate, endDate });
  const live = await fetchCfbOwlsProvider({ games: slate.games });
  console.log(JSON.stringify({
    startDate,
    endDate,
    canonicalGames: slate.games.length,
    oddsEvents: live.oddsEvents,
    splitEvents: live.splitEvents,
    matchedOddsGames: live.matchedOddsGames,
    matchedSplitGames: live.matchedSplitGames,
    gamesWithCirca: Object.values(live.booksByGame).filter((books) => books.some((book) => book.sportsbook === "circa")).length,
    gamesWithPinnacle: Object.values(live.booksByGame).filter((books) => books.some((book) => book.sportsbook === "pinnacle")).length,
    gamesWithOwlsSplits: Object.values(live.splitRecordsByGame).filter((rows) => rows.length > 0).length,
    rejected: live.rejected.slice(0, 20),
  }, null, 2));
}

if (process.argv.includes("--live")) {
  runLiveProbe().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
