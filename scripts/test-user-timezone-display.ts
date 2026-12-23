import { readFileSync } from "node:fs";
import Module from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {
  formatZonedDateTime,
  zonedWallTimeToIso,
} from "../app/lab/components/UserTimeZone";

let passed = 0;
let failed = 0;

function check(label: string, condition: boolean) {
  if (condition) {
    passed++;
    console.log(`PASS ${label}`);
    return;
  }
  failed++;
  console.error(`FAIL ${label}`);
}

const summerGame = "2026-08-02T17:35:00.000Z";
check(
  "Chicago summer time uses CDT",
  formatZonedDateTime(summerGame, "America/Chicago") === "12:35 PM CDT",
);
check(
  "New York summer time uses EDT",
  formatZonedDateTime(summerGame, "America/New_York") === "1:35 PM EDT",
);
check(
  "Los Angeles summer time uses PDT",
  formatZonedDateTime(summerGame, "America/Los_Angeles") === "10:35 AM PDT",
);
check(
  "date-time mode handles a local calendar-day change",
  formatZonedDateTime("2026-08-02T01:15:00.000Z", "America/Los_Angeles", "date-time") === "Aug 1, 6:15 PM PDT",
);
check("invalid timestamps fail safely", formatZonedDateTime("not-a-date", "America/Chicago") === null);
check("invalid timezones fail safely", formatZonedDateTime(summerGame, "Not/AZone") === null);
check("missing timestamps fail safely", formatZonedDateTime(null, "America/Chicago") === null);
const legacyMlbStart = zonedWallTimeToIso("2026-08-02", "1:35 PM", "America/New_York");
check("legacy ET game time resolves to canonical UTC", legacyMlbStart === "2026-08-02T17:35:00.000Z");
check(
  "legacy ET game time displays correctly in Chicago",
  formatZonedDateTime(legacyMlbStart, "America/Chicago") === "12:35 PM CDT",
);
check("invalid legacy game time fails safely", zonedWallTimeToIso("2026-08-02", "bad", "America/New_York") === null);

const dailyEdgeRoute = readFileSync("app/api/lab/daily-edge/route.ts", "utf8");
const dailyEdgeUi = readFileSync("app/lab/components/daily-edge/DailyEdgeShell.tsx", "utf8");
const candidateDailyEdgeUi = readFileSync("app/dev/experience-preview/ActualDailyEdgePreview.tsx", "utf8");
const propsUi = readFileSync("app/mlb/props/components/PlayerPropsDashboard.tsx", "utf8");
const provider = readFileSync("app/lab/components/UserTimeZone.tsx", "utf8");

check("Daily Edge publishes the canonical game timestamp", dailyEdgeRoute.includes("gameStartAt: row.game_date"));
check(
  "Daily Edge localizes legacy cached snapshots from their official slate time",
  dailyEdgeUi.includes("game.gameStartAt ?? legacyGameStartAt"),
);
check(
  "the redesigned Daily Edge localizes every rendered game-time surface",
  candidateDailyEdgeUi.includes('import { LocalTime, useUserTimeZone } from "@/app/lab/components/UserTimeZone"') &&
    (candidateDailyEdgeUi.match(/<LocalTime value=\{/g) ?? []).length >= 2 &&
    (candidateDailyEdgeUi.match(/<DailyEdgeGameStartTime game=\{/g) ?? []).length >= 4 &&
    !candidateDailyEdgeUi.includes("{game.gameTime}</span>") &&
    !candidateDailyEdgeUi.includes("{reader.game.gameTime}</span>"),
);
check("Player Props uses shared local-time rendering", propsUi.includes("<LocalTime") && propsUi.includes("hourInZone(row.gameStartTime, userTimeZone)"));
check("timezone detection runs after hydration", provider.includes("useSyncExternalStore(") && provider.includes("resolvedOptions().timeZone"));
check("server fallback is deterministic", provider.includes("serverTimeZone") && provider.includes("return DEFAULT_DISPLAY_TIME_ZONE"));

// Extra localized surfaces (including the compact mobile header) are valid.
// Exercise the exported timestamp component rather than requiring an exact
// historical source-call count that rejects new correctly localized surfaces.
async function checkRenderedStarts(){
  const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
  extensions['.css']=m=>{m.exports={__esModule:true,default:{}}};
  const {DailyEdgeGameStartTime}=await import('../app/dev/experience-preview/ActualDailyEdgePreview');
  const originalFetch=globalThis.fetch;let requests=0;
  globalThis.fetch=async()=>{requests++;throw Error('Timestamp rendering must be offline')};
  try{
    for(const [sport,id,style]of [['nba','nba-clock','time'],['cbb','cbb-clock','date-time'],['soccer','soccer-ucl-clock','date-time']]as const){
      const game={sport,id,gameStartAt:summerGame,gameTime:'Wrong legacy time'}as Parameters<typeof DailyEdgeGameStartTime>[0]['game'];
      const html=renderToStaticMarkup(React.createElement(DailyEdgeGameStartTime,{game}));
      const expected=formatZonedDateTime(summerGame,'America/New_York',style);
      check(`${id} renders its canonical localized time`,!!expected&&html.includes(expected)&&html.includes(`dateTime="${summerGame}"`)&&!html.includes('Wrong legacy time'));
    }
    check('timestamp surfaces make no provider requests',requests===0);
  }finally{globalThis.fetch=originalFetch}
}
void checkRenderedStarts().then(()=>{
  console.log(`\n${passed} passed, ${failed} failed`);
  if(failed>0)process.exitCode=1;
}).catch(error=>{console.error(error);process.exitCode=1});
