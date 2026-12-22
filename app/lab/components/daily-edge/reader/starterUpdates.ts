import type {ReviewSample,ReviewMarketKey} from "./contracts";
const getMarket=(sample:ReviewSample,key:ReviewMarketKey)=>key==="double_chance"?sample.game.soccerDoubleChanceMarket!:sample.game.markets[key];

/** Descriptive announcement only. Never an input to a forecast, writer or lock. */
export const EAGLES_STARTER_ANNOUNCEMENT = {
  gameId:"nfl-1392440", externalId:1392440, away:"HOU", home:"PHI",
  start:"2026-12-25T01:15:00.000Z", announcedAt:"2026-12-22T15:31:00.000Z",
  name:"Tanner McKee", playerId:"279805", previousName:"Joe Milton III",
  source:"NFL.com · Nick Sirianni announcement",
  url:"https://fantasy-www.nfl.com/news/nfl-news-roundup-latest-league-updates-from-tuesday-dec-22",
} as const;

export function currentStarterUpdate(sample:ReviewSample,market:ReviewMarketKey,now=Date.now()) {
  const g=sample.game,a=EAGLES_STARTER_ANNOUNCEMENT;
  // The owner approved this exact upcoming game. Archives and locked evidence
  // retain their literal original context, including after kickoff.
  if(sample.illustrative||g.sport!=="nfl"||g.id!==a.gameId||g.external_id!==a.externalId||
    g.awayTeam!==a.away||g.homeTeam!==a.home||g.gameStartAt!==a.start||
    g.lockState!=="open"||g.lockedAt||!Number.isFinite(now)||
    now<Date.parse(a.announcedAt)||now>=Date.parse(a.start))return null;
  const row=getMarket(sample,market).keyStats.find(s=>s.label==="Current context · Expected quarterback");
  // Do not let a temporary correction supersede a newer, different starter.
  const stale=row?.homeValue===`${a.previousName} · Projected`;
  if(!stale&&!row?.homeValue?.startsWith(a.name))return null;
  return {...a,pending:stale};
}

export function upcomingNflContext(sample:ReviewSample,market:ReviewMarketKey,now=Date.now()) {
  const update=currentStarterUpdate(sample,market,now);
  return getMarket(sample,market).keyStats
    .filter(s=>/^Current context · (Expected quarterback|Venue and weather)$/.test(s.label))
    .map(s=>({label:s.label.replace("Current context · ",""),away:s.awayValue??"",
      home:update&&s.label==="Current context · Expected quarterback"?`${update.name} · Announced starter`:s.homeValue??""}));
}
