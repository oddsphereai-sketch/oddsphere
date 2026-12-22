import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { loadSiteReaderData } from "../app/dev/reader-design-review/site/siteData";
import { siteReviewSample } from "../app/dev/reader-design-review/site/siteSample";
import { usesProductShell } from "../lib/navigation/productShellRoutes";

async function main() {
  const oldEnv = process.env.NODE_ENV;
  Object.assign(process.env, { NODE_ENV: "development" });
  let count = 0, locked = 0;
  for (const sport of ["nfl", "cfb", "nba", "cbb", "nhl", "soccer", "ucl", "mlb", "wnba"]) {
    const data = await loadSiteReaderData(sport);
    const before = JSON.stringify(data);
    const raw = JSON.parse(readFileSync(`ops-local/learning-lab/reader-design-review-20261220/${sport}-stored.json`, "utf8"));
    assert.deepEqual(data.snapshot, raw.payload.fixture?.snapshot ?? raw.payload, `${sport}: preserve original board`);
    for (const game of data.snapshot.games) {
      const sample = siteReviewSample(data, game.id);
      assert.equal(sample.game, game, "Original board DTO wins over older review examples and normalization");
      assert.equal(sample.asOf, data.snapshot.as_of);
      assert.equal(sample.sourceKey, raw.source.snapshot_key);
      if (game.lockState === "locked") locked++;
      count++;
    }
    assert.equal(JSON.stringify(data), before, `${sport}: display adapter cannot mutate captures`);
    assert(Object.values(data.destinations).every(url => url.startsWith("/dev/reader-design-review/site?")));
    if (sport === "mlb" || sport === "wnba") {
      assert.equal(data.snapshot.games.length, 0, "Do not substitute archived outputs for offseason boards");
      assert(!data.activeSports.includes(sport));
    }
  }
  const worldCup = await loadSiteReaderData("soccer", "world-cup");
  assert.equal(worldCup.snapshot.games.length, 0);
  assert.equal(worldCup.soccerCompetition?.active, "world_cup");
  assert(usesProductShell("/dev/reader-design-review"));
  assert(usesProductShell("/dev/reader-design-review/site"));
  assert(usesProductShell("/lab/daily-edge"));
  assert(!usesProductShell("/"));
  Object.assign(process.env, { NODE_ENV: "production" });
  await assert.rejects(loadSiteReaderData("nfl"), /development-only/);
  Object.assign(process.env, { NODE_ENV: oldEnv });

  // Protect the user's explicit requirement: reuse the actual board, cards,
  // scores and reader controls. Compare unchanged functions against the exact production base; the three
  // approved header identity hooks also need rendered default parity below.
  const path = "app/dev/experience-preview/ActualDailyEdgePreview.tsx";
  const base = execFileSync("git", ["show", `3862309f85c5574bd955d7b59c39a40292dd5302:${path}`], { encoding: "utf8" });
  const current = readFileSync(path, "utf8");
  const functions = (source: string) => {
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    return new Map(file.statements.filter(ts.isFunctionDeclaration).map(node => [node.name?.text, node.getText(file)]));
  };
  const allowed = new Set(["ActualDailyEdgePreview", "ReaderSurface", "MobileReaderSheet", "SlateHeader", "SoccerCompetitionBar", "EdgeBoard", "BoardGameCard", "MarketStrip", "ReaderHeader", "CompactMatchupIdentity", "MobileReaderMatchup", "previewSportAvailability"]);
  const after = functions(current);
  let unchanged = 0;
  for (const [name, text] of functions(base)) {
    if (allowed.has(name!)) continue;
    assert.equal(after.get(name), text, `${name}: preserve existing production component`);
    unchanged++;
  }
  console.log(execFileSync(process.execPath, ["--import", "tsx", "scripts/test-reader-native-identity-parity.tsx"], {encoding:"utf8"}).trim());
  assert(current.includes('process.env.NODE_ENV === "development" ? developmentReaderBody : undefined'));
  const page = readFileSync("app/dev/reader-design-review/site/page.tsx", "utf8");
  assert(page.includes('process.env.NODE_ENV !== "development") notFound()'));
  console.log(`PASS site reader preview: ${count} exact original games (${locked} locked); ${unchanged} production functions unchanged; private sport navigation, native offseason boards, single-shell routes and production guard.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
