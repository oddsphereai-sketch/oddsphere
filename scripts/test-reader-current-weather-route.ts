import assert from "node:assert/strict";
import Module from "node:module";
import { NextRequest } from "next/server";

async function main() {
  const loader = Module as unknown as { _load: (id: string, ...args: unknown[]) => unknown }, load = loader._load;
  let enabled = true, authorized = false, calls = 0, resultStatus = 200, fail = false;
  const fakeGame = { id: "nfl-123", start: "2026-12-25T01:15:00Z", lock: "none", status: "forecast_available" };
  loader._load = (id, ...args) => id.endsWith("/betaSession") ? { BETA_SESSION_COOKIE_NAME: "beta", isValidBetaSession: async () => authorized }
    : id.endsWith("/whopSession") ? { WHOP_SESSION_COOKIE_NAME: "member", verifyWhopSession: async () => false }
    : id.endsWith("/readerExperience") ? { isReaderExperienceEnabled: () => enabled }
    : id.endsWith("/weather/read") ? { readReaderWeather: async () => { calls++; if (fail) throw Error("PRIVATE_PROVIDER_URL_OR_KEY"); return { status: resultStatus, body: fakeGame }; } }
    : load(id, ...args);
  const make = (query = "sport=nfl&game=nfl-123&start=2026-12-25T01:15:00Z&lock=none") => new NextRequest(`https://www.oddsphereai.com/api/lab/reader-weather?${query}`);
  try {
    const { GET } = await import("../app/api/lab/reader-weather/route");
    enabled = false; assert.equal((await GET(make())).status, 404); enabled = true;
    assert.equal((await GET(make())).status, 401); assert.equal(calls, 0, "Unauthenticated users cannot trigger provider reads"); authorized = true;
    for (const query of ["sport=nba&game=nfl-123&start=2026-12-25T01:15:00Z", "sport=nfl&game=../../secrets&start=2026-12-25T01:15:00Z", "sport=nfl&game=nfl-123&start=bad", "sport=nfl&game=nfl-123&start=2026-12-25T01:15:00Z&lock=bad"]) assert.equal((await GET(make(query))).status, 400);
    assert.equal(calls, 0);
    const good = await GET(make()); assert.equal(good.status, 200); assert.deepEqual(await good.json(), fakeGame); assert.equal(good.headers.get("Cache-Control"), "private, max-age=60");
    resultStatus = 409; assert.equal((await GET(make())).status, 409);
    resultStatus = 404; assert.equal((await GET(make())).status, 404);
    fail = true; const bad = await GET(make()); assert.equal(bad.status, 503); assert.equal(bad.headers.get("Cache-Control"), "no-store"); assert(!JSON.stringify(await bad.json()).includes("PRIVATE"));
    console.log("PASS weather route: existing member auth/feature gate, restricted sport/identity/clock input, private caching, canonical-source conflicts and sanitized failure without provider access before auth.");
  } finally { loader._load = load; }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
