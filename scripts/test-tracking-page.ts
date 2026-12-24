/**
 * Tracking reader consolidation tests.
 *
 * Asserts the redesigned page's *structural* invariants:
 *   • No hero metric cards on top
 *   • One model-aware reader replaces stacked cross-sport sections
 *   • Yesterday remains a complete cross-sport recap above the reader
 *   • Weekly / Monthly / Lifetime share one model-aware time selector
 *   • Best Angles and Leans remain inside the selected model reader
 *   • Latest Results is the candidate's only member-facing activity feed
 *   • Method consolidates glossary + baselines +
 *     a secondary "all tracked actionable picks" footer
 *   • No standalone "Overall record" / "All picks" hero
 *   • No 14-day TrendChart or DailyBars (removed)
 *   • MLB ML / O-U / NRFI / YRFI surfaced separately
 *   • Toss-Up / Held still state-only
 *   • Canonical /lab/tracking route + redirect from /lab/track-record
 *
 * Carries the service + API expectations forward from 6B.2d
 * (bySportMarket / yesterday / thisWeek / recentPicks etc.) so we
 * still guarantee the backend hasn't regressed.
 */

import { existsSync, readFileSync } from "node:fs";

const LIFETIME = readFileSync("lib/services/tracking/lifetimeRecords.ts", "utf8");
const PAGE = readFileSync("app/lab/tracking/TrackingClient.tsx", "utf8");
const CHARTS = readFileSync("app/lab/tracking/components/TrackingCharts.tsx", "utf8");
const API = readFileSync("app/api/lab/tracking-foundation/route.ts", "utf8");
const TRACKING_SNAPSHOT = readFileSync("lib/services/trackingFoundationSnapshot.ts", "utf8");
const TRACKING_RESPONSE_PATH = `${API}\n${TRACKING_SNAPSHOT}`;
const TRACKING_PRIMER = readFileSync("scripts/operator/prime-tracking-experience-snapshot.ts", "utf8");
const TRACK_RECORD = readFileSync("app/lab/track-record/page.tsx", "utf8");
const LAB_NAV = readFileSync("app/lab/components/LabAppNav.tsx", "utf8");
const SERVICE = readFileSync("lib/services/trackingAggregateService.ts", "utf8");
const TRACKING_LOADING = readFileSync("app/lab/tracking/loading.tsx", "utf8");
const PROPS_LOADING = readFileSync("app/mlb/props/loading.tsx", "utf8");
const PUBLIC_TRACKING_SUMMARY = readFileSync("lib/services/tracking/publicTrackRecordSummary.ts", "utf8");
const PUBLIC_CATEGORY_WINDOWS = readFileSync("lib/services/tracking/publicTrackingCategoryWindows.ts", "utf8");
const HOMEPAGE = `${readFileSync("app/page.tsx", "utf8")}\n${readFileSync("app/components/HomePageContent.tsx", "utf8")}`;
const HOMEPAGE_CATEGORY_TRACKER = readFileSync("app/components/HomepageTrackingCategoryBoard.tsx", "utf8");

let pass = 0, fail = 0;
function check(name: string, cond: boolean, msg?: string) {
  if (cond) { console.log(`  ✓ ${name}`); pass++; }
  else { console.log(`  ✗ ${name}${msg ? `\n     ${msg}` : ""}`); fail++; }
}

console.log(`\n━━━ tracking reader consolidation tests ━━━\n`);

check(
  "Homepage current tracking converts the canonical 0..1 hit rate to a display percentage",
  PUBLIC_TRACKING_SUMMARY.includes("visible.current.allTimeAggregate.hitRate * 1_000) / 10"),
);
check(
  "Homepage uses the same public-safe category snapshot as member Tracking",
  PUBLIC_TRACKING_SUMMARY.includes("trackingFoundationSnapshotKey") &&
    PUBLIC_TRACKING_SUMMARY.includes("buildPublicTrackingCategoryWindows") &&
    HOMEPAGE.includes("HomepageTrackingCategoryBoard"),
);
check(
  "Homepage exposes clickable Weekly, Monthly, and Lifetime category windows",
  PUBLIC_CATEGORY_WINDOWS.includes('key: "weekly"') &&
    PUBLIC_CATEGORY_WINDOWS.includes('key: "monthly"') &&
    PUBLIC_CATEGORY_WINDOWS.includes('key: "lifetime"') &&
    /orderedWindows\.map[\s\S]{0,900}<button[\s\S]{0,500}setActiveKey/.test(HOMEPAGE_CATEGORY_TRACKER),
);
check(
  "Homepage alone defaults category tracking to Lifetime and orders it first",
  HOMEPAGE_CATEGORY_TRACKER.includes('["lifetime", "monthly", "weekly"]') &&
    HOMEPAGE_CATEGORY_TRACKER.includes('useState<PublicTrackingCategoryWindow["key"]>("lifetime")') &&
    PAGE.includes('useState<TrackingWindow>("weekly")'),
);
check(
  "Homepage category tracker shares the member CategoryBars visual",
  HOMEPAGE_CATEGORY_TRACKER.includes('from "@/app/lab/tracking/components/TrackingCharts"') &&
    HOMEPAGE_CATEGORY_TRACKER.includes("<CategoryBars"),
);
check(
  "Homepage consumes the member-safe alternate-line rows for every category window",
  PUBLIC_CATEGORY_WINDOWS.includes("alternateLinePerformance?.weekly.rows") &&
    PUBLIC_CATEGORY_WINDOWS.includes("alternateLinePerformance?.monthly.rows") &&
    PUBLIC_CATEGORY_WINDOWS.includes("alternateLinePerformance?.lifetime.rows") &&
    PUBLIC_CATEGORY_WINDOWS.includes("alternateLinePerformance?.archives"),
);
check(
  "Homepage nests alternate-line records beneath their matching original-line category",
  /matchingAlternateRows[\s\S]{0,500}<AlternateLinePerformanceRows rows=\{matchingAlternateRows\} embedded/.test(HOMEPAGE_CATEGORY_TRACKER) &&
    HOMEPAGE_CATEGORY_TRACKER.includes("Original line"),
);
check(
  "Homepage alternate-line explanation excludes prices, returns, and additional picks",
  HOMEPAGE_CATEGORY_TRACKER.includes("Same tracked picks at adjusted lines. Prices excluded; not additional independent picks or betting returns."),
);
check(
  "Homepage labels fresh, delayed, incomplete, and unavailable tracking snapshots",
  PUBLIC_TRACKING_SUMMARY.includes('freshness: "fresh" | "stale" | "unavailable"') &&
    PUBLIC_TRACKING_SUMMARY.includes('completeness: "complete" | "incomplete" | "unavailable"') &&
    HOMEPAGE.includes("Showing the latest available delayed tracking snapshot") &&
    HOMEPAGE.includes("Tracking snapshot temporarily unavailable") &&
    HOMEPAGE.includes("Alternate-line results are unavailable from this incomplete snapshot"),
);
check(
  "Homepage full public tracker does not link visitors into the member portal",
  !/function TrackingPreview[\s\S]{0,7000}href="\/lab\/tracking"/.test(HOMEPAGE) &&
    !HOMEPAGE.includes("Open the full tracker"),
);
check(
  "Homepage tracking section does not market the legacy archive",
  HOMEPAGE.includes("Explore the tracked results.") &&
    !/function TrackingPreview[\s\S]{0,7000}Legacy archive/.test(HOMEPAGE),
);

// ── Page no longer leads with hero metric cards ─────────────────────

check(
  "Page does NOT render 'Overall record' as a section",
  !/<Section[^>]*title="Overall record"/.test(PAGE),
);
check(
  "Page does NOT render an 'All picks' hero card",
  !/title="All picks"/.test(PAGE),
);
check(
  "Page does NOT render a 4-up HeroCard grid",
  !/HeroCard/.test(PAGE),
);
check(
  "Candidate uses a compact product header instead of marketing hero copy",
  /presentation === "candidate"[\s\S]{0,500}OddSphere[\s\S]{0,300}>Tracking</.test(PAGE) &&
    PAGE.includes("Results by sport, model, and prediction category."),
);
check(
  "Page does NOT render the deprecated 14-day TrendChart",
  !PAGE.includes("TrendChart"),
);
check(
  "Page does NOT render the deprecated DailyBars chart",
  !PAGE.includes("DailyBars"),
);
check(
  "Charts file removes TrendChart export",
  !CHARTS.includes("export function TrendChart"),
);
check(
  "Charts file removes DailyBars export",
  !CHARTS.includes("export function DailyBars"),
);

// ── Required sections in the brief ──────────────────────────────────

for (const required of [
  "Yesterday's results",
  "Tracking reader",
  "Model",
  "Time period",
  "Lifetime Tracking",
  "Best Angles &amp; Leans",
  "Recent Predictions",
  "Method",
]) {
  check(`Page renders required section: '${required}'`, PAGE.includes(required));
}

// Hero copy from the brief
check(
  "Header subtitle uses prediction-type language",
  PAGE.includes("Performance by sport, market, and prediction type."),
);
check(
  "Header carries the brief's small copy",
  /Records update after games are graded\.[\s\S]{0,140}Every sided prediction counts[\s\S]{0,140}Toss-Up and Held are not counted as wins or losses/.test(PAGE),
);

// ── One reader leads; activity and method remain secondary ──────────

check("Page order: Yesterday → Tracking reader → Latest Results → Recent Predictions → Method", (() => {
  const idx = {
    yesterday: PAGE.indexOf('title="Yesterday\'s results"'),
    tracking:  PAGE.indexOf('title="Tracking reader"'),
    latest:    PAGE.indexOf('Latest Results`}'),
    recent:    PAGE.indexOf('Recent Predictions`}'),
    method:    PAGE.indexOf('title="Method"'),
  };
  return (
    idx.yesterday !== -1 && idx.tracking !== -1 && idx.latest !== -1 && idx.recent !== -1 && idx.method !== -1 &&
    idx.yesterday < idx.tracking &&
    idx.tracking < idx.latest &&
    idx.latest < idx.recent &&
    idx.recent < idx.method
  );
})());

// ── The selected model still uses the established CategoryBars chart ─

check("Tracking reader uses the grouped CategoryBars chart", /title="Tracking reader"[\s\S]{0,3200}CategoryTrackingBoard/.test(PAGE) && /function CategoryTrackingBoard[\s\S]{0,4200}<CategoryBars/.test(PAGE));
check(
  "Tracking reader exposes model tabs and the three longer time periods",
  /function ModelTabs[\s\S]{0,1400}role="tablist"[\s\S]{0,500}models\.map/.test(PAGE) &&
    PAGE.includes('{ key: "weekly", label: "Weekly" }') &&
    PAGE.includes('{ key: "monthly", label: "Monthly" }') &&
    PAGE.includes('{ key: "lifetime", label: "Lifetime" }') &&
    !PAGE.includes('{ key: "yesterday", label: "Yesterday" }'),
);
check(
  "Yesterday remains unfiltered by the selected model",
  /title="Yesterday's results"[\s\S]{0,300}<YesterdayBoard[\s\S]{0,250}rows=\{yesterdayRows\}[\s\S]{0,250}overall=\{yest\?\.overall \?\? null\}/.test(PAGE),
);
check(
  "Model selection filters category, alternate-line, recommendation, and result records",
  PAGE.includes('rows.filter((row) => row.sport === activeModel)') &&
    PAGE.includes('alternateLineRows.filter((row) => row.sport === activeModel)') &&
    PAGE.includes('(data.recentlySettled ?? []).filter((row) => row.sport === activeModel)'),
);
check("CategoryBars chart component exists", CHARTS.includes("export function CategoryBars"));
check(
  "CategoryBars renders progress-bar rows",
  /CategoryBars[\s\S]{0,2400}rounded-full bg-white/.test(CHARTS),
);
check(
  "CategoryBars has honest empty state",
  /CategoryBars[\s\S]{0,800}!anyDecided[\s\S]{0,400}<EmptyState/.test(CHARTS),
);

// ── Yesterday and Best Angles are lists; Lifetime shares category bars ──

check(
  "Yesterday board renders divider-list rows inside sport panels, not a card grid",
  /YesterdayBoard[\s\S]{0,2200}divide-y/.test(PAGE),
);
check(
  "Weekly, monthly, and lifetime share the sport-grouped CategoryTrackingBoard",
  /trackWindow === "lifetime"[\s\S]{0,1800}<CategoryTrackingBoard/.test(PAGE) &&
    /LifetimeTrackingBoard[\s\S]{0,900}<CategoryTrackingBoard/.test(PAGE),
);
check(
  "Alternate line performance stays nested inside the existing sport tracking panels",
  /function CategoryTrackingBoard[\s\S]{0,4200}<AlternateLinePerformanceRows/.test(PAGE) &&
    PAGE.includes("Alternate Line Performance"),
);
check(
  "Each market renders its own alternate history directly beneath the matching main-line record",
  /mainRows\.map\(\(row, index\)[\s\S]{0,2200}data-tracking-market=\{row\.market\}[\s\S]{0,1800}matchingAlternateRows[\s\S]{0,500}<AlternateLinePerformanceRows rows=\{matchingAlternateRows\} embedded/.test(PAGE),
);
check(
  "Matched alternate lines are not repeated in a detached sport-level block",
  /unmatchedAlternateRows = sportAlternateRows\.filter\(\(row\) => !mainMarkets\.has\(row\.market\)\)/.test(PAGE) &&
    /<AlternateLinePerformanceRows rows=\{unmatchedAlternateRows\}/.test(PAGE),
);
check(
  "Alternate line help states that prices are excluded",
  PAGE.includes("Same tracked picks, graded with the line moved in the prediction&apos;s favor. Prices are not included."),
);
check(
  "Alternate adjustment labels use neutral slate styling while results retain green emphasis",
  /adjustment\.label[\s\S]{0,800}border-slate-400[\s\S]{0,1000}text-emerald-300/.test(PAGE),
);
check(
  "Alternate line levels remain single-column on desktop and mobile",
  /function AlternateLinePerformanceRows[\s\S]{0,3600}grid grid-cols-1 gap-2/.test(PAGE) &&
    !/function AlternateLinePerformanceRows[\s\S]{0,3600}sm:grid-cols-2/.test(PAGE),
);
check(
  "Each alternate line level keeps its approved full-width bordered box",
  /adjustment\.label[\s\S]{0,700}w-full rounded-lg border border-slate-400\/30/.test(PAGE),
);
check(
  "Alternate line cards and labels have stronger neutral contrast",
  /border border-slate-400\/30 bg-slate-950\/35/.test(PAGE) &&
    /min-w-\[96px\][\s\S]{0,200}border border-slate-300\/35 bg-slate-300\/\[0\.12\]/.test(PAGE),
);
check(
  "Alternate history removes the redundant nested panel while preserving adjustment cards",
  /key=\{`\$\{row\.sport\}-\$\{row\.market\}-\$\{row\.source\}`\}>/.test(PAGE) &&
    !/key=\{`\$\{row\.sport\}-\$\{row\.market\}-\$\{row\.source\}`\} className="rounded-lg border/.test(PAGE),
);
check(
  "Alternate history combines the graded-date and baseline into one metadata row",
  /row\.original\.settled\.toLocaleString\(\)\} graded · \{coverage\}/.test(PAGE) &&
    /gap-x-4 gap-y-1[\s\S]{0,900}>Baseline<\/span>/.test(PAGE),
);
check(
  "Alternate baseline is metadata rather than a third line option",
  PAGE.includes(">Baseline</span>") &&
    !PAGE.includes(">Original lines</span>") &&
    !PAGE.includes(">Main line</span>"),
);
check(
  "Lifetime Tracking preserves honest historical/live source labels",
  LIFETIME.includes('return `Lifetime · live +${record.live_decided_contribution}`') && LIFETIME.includes('return "Since launch"'),
);
check(
  "Category tracking visibly groups models by sport with labeled tinted sections",
  /function CategoryTrackingBoard/.test(PAGE) &&
    /SportGroupHeader sport=\{group\.sport\}/.test(PAGE) &&
    /style=\{\{ borderColor: theme\.border, background: theme\.surface \}\}/.test(PAGE),
);
check(
  "Yesterday groups categories into labeled sport sections instead of one continuous cross-sport list",
  /function YesterdayBoard[\s\S]{0,2200}groupBySport\(rows\)[\s\S]{0,1800}<SportGroupHeader sport=\{group\.sport\}/.test(PAGE) &&
    /CategoryListRow bucket=\{bucket\} showSport=\{false\}/.test(PAGE),
);
check(
  "Sport labels use distinct accessible palettes while remaining explicit text labels",
  /const SPORT_THEME[\s\S]{0,2500}mlb:[\s\S]{0,500}wnba:[\s\S]{0,500}nfl:[\s\S]{0,800}epl:/.test(PAGE) &&
    /function SportPill[\s\S]{0,700}\{prettySport\(sport\)\}/.test(PAGE),
);
check(
  "Latest result cards carry the matching sport accent without replacing result-state color",
  /function RecentPickCard[\s\S]{0,2600}border-l-\[3px\][\s\S]{0,400}borderLeftColor: theme\.accent/.test(PAGE) &&
    /function RecentlySettledCard[\s\S]{0,3000}border-l-\[3px\][\s\S]{0,400}borderLeftColor: theme\.accent/.test(PAGE),
);
check(
  "Lifetime records expose numeric metrics without replacing merged history",
  /type LifetimeRecord[\s\S]{0,1200}metrics:\s*Metrics/.test(LIFETIME) &&
    /source_type:\s*"lifetime_merged"[\s\S]{0,1000}metrics:\s*\{[\s\S]{0,300}wins:\s*mergedWins/.test(LIFETIME),
);
check(
  "Lifetime Tracking uses merged buildLifetimeRecords helper",
  /lifetimeRecords\s*=\s*useMemo[\s\S]{0,500}buildLifetimeRecords/.test(PAGE),
);
check(
  "UCL Lifetime includes immutable locked Match Result, Total, BTTS, and Double Chance history",
  /buildLifetimeRecords\([\s\S]{0,220}data\?\.actionableHistory\?\.bySportMarket \?\? \[\]/.test(PAGE) &&
    /lockedHistory[\s\S]{0,1000}b\.sport === "ucl"[\s\S]{0,2200}source_type:\s*"locked_lifetime"/.test(LIFETIME) &&
    /Locked lifetime · all released locks/.test(LIFETIME),
);
check(
  "UCL legacy Moneyline archive joins the released Match Result category",
  /sport === "ucl" && market === "moneyline" \? "match_result" : market/.test(LIFETIME),
);
check(
  "Signed-in Tracking opens on the established weekly window",
  /useState<TrackingWindow>\("weekly"\)/.test(PAGE),
);
check(
  "Tracking keeps the established presentation without football-specific explainer banners",
  !PAGE.includes("CFB full tracked record") &&
    !PAGE.includes("includes sided No Plays") &&
    !PAGE.includes("Daily slice only"),
);
// Phase 6B.24 — Lifetime merge: baseline + live MUST combine when both
// exist (no longer silently picks one or the other). Three source types
// reflect the new honest categorisation.
check(
  "Lifetime merge combines baseline + live when both exist (lifetime_merged)",
  LIFETIME.includes('source_type: "lifetime_merged"'),
);
check(
  "Lifetime merge falls back to baseline-only when live has no decided picks (lifetime_baseline)",
  LIFETIME.includes('source_type: "lifetime_baseline"'),
);
check(
  "Lifetime merge labels live-only categories 'since_launch' so members don't read them as all-time",
  LIFETIME.includes('source_type: "since_launch"'),
);
check(
  "Merge math: mergedWins = baseline.lifetime_wins + liveWins",
  /mergedWins\s*=\s*base\.lifetime_wins\s*\+\s*liveWins/.test(LIFETIME),
);
check(
  "Merge math: mergedTotal = baseline.lifetime_total + liveDecided",
  /mergedTotal\s*=\s*base\.lifetime_total\s*\+\s*liveDecided/.test(LIFETIME),
);
check(
  "Lifetime row shows source label so merged vs baseline-only is visible",
  LIFETIME.includes('return `Lifetime · live +${record.live_decided_contribution}`'),
);
check(
  "Lifetime row shows 'Since launch' for live-only categories",
  LIFETIME.includes('if (record.source_type === "since_launch") return "Since launch"'),
);
check(
  "Lifetime Tracking explains MLB auto-update + maintained other sports",
  /Active models update automatically as games grade[\s\S]{0,240}Premier League, Champions League, and World Cup releases remain separate/.test(PAGE),
);
check(
  "Premier League has its own competition-scoped tracking label",
  /epl:\s*"Premier League"/.test(PAGE) && /soccer:\s*"World Cup"/.test(PAGE),
);
check(
  "Best Angles groups model categories inside separate sport sections",
  /BestAnglesBoard[\s\S]{0,1800}groups\.map[\s\S]{0,700}<SportGroupHeader sport=\{group\.sport\}/.test(PAGE) &&
    /BestAnglesBoard[\s\S]{0,2600}group\.rows\.map/.test(PAGE),
);
check(
  "Best Angles section surfaces per-category records",
  /BestAnglesBoard[\s\S]{0,2000}bestAngles[\s\S]{0,400}leans/.test(PAGE),
);
check(
  "Best Angles and Leans stay visible inside the selected model reader",
  /Best Angles &amp; Leans[\s\S]{0,500}<BestAnglesBoard rows=\{selectedRecommendationRows\}/.test(PAGE),
);

// ── MLB categories distinct ─────────────────────────────────────────

check("Market label: Moneyline",      PAGE.includes('moneyline: "Moneyline"'));
check("Market label: Over / Under",   PAGE.includes('total: "Over / Under"'));
check("Market label: NRFI distinct",  PAGE.includes('nrfi: "NRFI"'));
check("Market label: YRFI distinct",  PAGE.includes('yrfi: "YRFI"'));
check(
  "MLB order: ML, O/U, NRFI, YRFI",
  /moneyline: 1,[\s\S]{0,80}total: 2,[\s\S]{0,80}nrfi: 3,[\s\S]{0,80}yrfi: 4/.test(PAGE),
);
check(
  "first_inning rollup suppressed when NRFI/YRFI present",
  /hasNrfiOrYrfi[\s\S]{0,200}first_inning/.test(PAGE),
);

// Future-sport support
for (const sport of [["nba", "NBA"], ["nfl", "NFL"], ["nhl", "NHL"], ["cfb", "CFB"], ["cbb", "CBB"]]) {
  check(`Sport label supported: ${sport[1]}`, PAGE.includes(`${sport[0]}: "${sport[1]}"`));
}
const sportOrderBlock = PAGE.slice(PAGE.indexOf("const SPORT_ORDER"), PAGE.indexOf("// ─── Format helpers"));
check(
  "Tracking keeps related sports adjacent and World Cup beside UCL",
  ["mlb", "nba", "cbb", "wnba", "nfl", "cfb", "nhl", "soccer", "ucl"]
    .every((sport, index, order) => index === 0 || sportOrderBlock.indexOf(`${order[index - 1]}:`) < sportOrderBlock.indexOf(`${sport}:`)),
);

// ── Method section consolidates everything secondary ────────────────

check(
  "Method section combines glossary",
  /Method[\s\S]{0,2000}<Glossary/.test(PAGE),
);
check(
  "Method is a compact collapsible bottom reference",
  /title="Method" collapsible>[\s\S]{0,300}<Card>/.test(PAGE),
);
check(
  "Method section does NOT expose model versions",
  !/Method[\s\S]{0,2000}<ModelVersions/.test(PAGE),
);
check(
  "Page does NOT render model_version values in member-facing cards",
  !/pick\.model_version|model_version\}/.test(PAGE),
);
// "Legacy Historical Baseline" must NOT appear on the member-facing page
check(
  "Page does NOT use member-facing 'Legacy Historical Baseline' label",
  !PAGE.includes("Legacy Historical Baseline"),
);
check(
  "Page does NOT use 'Frozen at import' member-facing copy",
  !PAGE.includes("Frozen at import"),
);
check(
  "Page does NOT use 'pre-automated tracking' member-facing copy",
  !PAGE.includes("pre-automated tracking"),
);
check(
  "Page does NOT use 'Imported reference record' member-facing copy",
  !PAGE.includes("Imported reference record"),
);
check(
  "Page does NOT render a standalone Baselines section in Method",
  !/<Baselines/.test(PAGE),
);
check(
  "Method section ends with secondary 'All tracked predictions' footer",
  /Method[\s\S]{0,2400}<AllActionableFooter/.test(PAGE),
);
check(
  "Blended overall is labeled 'All tracked predictions'",
  PAGE.includes("All tracked predictions"),
);
check(
  "Blended overall lives at the bottom of Method, not as a hero",
  PAGE.indexOf("AllActionableFooter") > PAGE.indexOf('title="Recent Predictions"'),
);

// Baselines are NOT rendered as a wide standalone table anymore
check(
  "Baselines no longer rendered as a major <table>",
  !/<table[\s\S]{0,300}Lifetime[\s\S]{0,300}Win/.test(PAGE),
);

// Glossary terms
for (const term of ["Best Angle", "Lean", "No Bet", "Toss-Up", "Held", "Pending", "Push / Void"]) {
  check(`Glossary term present: ${term}`, PAGE.includes(term));
}

// ── Data hygiene ────────────────────────────────────────────────────

check(
  "Page marks Toss-Up and Held as state-only in recent",
  /isStateOnly[\s\S]{0,200}toss_up[\s\S]{0,80}held/.test(PAGE),
);
check(
  "Page does not roll Toss-Up/Held into win count",
  !/toss_up[\s\S]{0,80}\+=\s*wins/.test(PAGE),
);
check(
  "Page explains sided No Play / No Bet counts for prediction accuracy",
  PAGE.includes("Sided No Play stand-downs still count for prediction accuracy") &&
    PAGE.includes("still counted for prediction accuracy when it has a side"),
);
check(
  "Yesterday board uses honest empty state, not zeros",
  /Yesterday's results are pending grading/.test(PAGE),
);
check("Page renders pre-init state", PAGE.includes("Tracking is initializing"));
check("Page renders error state",    PAGE.includes("temporarily unavailable"));

// Recent picks
check(
  "Recent pick card supports Win/Loss/Push/Void/Pending/Toss-Up/Held",
  /win:\s*\{\s*label:\s*"Win"/.test(PAGE) &&
    /loss:\s*\{\s*label:\s*"Loss"/.test(PAGE) &&
    /push:\s*\{\s*label:\s*"Push"/.test(PAGE) &&
    /void:\s*\{\s*label:\s*"Void"/.test(PAGE) &&
    /pending:\s*\{\s*label:\s*"Pending"/.test(PAGE) &&
    /toss_up:\s*\{\s*label:\s*"Toss-Up"/.test(PAGE) &&
    /held:\s*\{\s*label:\s*"Held"/.test(PAGE),
);
check(
  "Recent Predictions capped at ~12 by default",
  /recentPicks[\s\S]{0,400}\.slice\(0, 12\)/.test(PAGE),
);
check(
  "Recent Predictions empty state uses 'predictions' language",
  /Recent predictions appear once the first slate has run/.test(PAGE),
);
check(
  "Candidate hides the internal Recent Predictions activity stream",
  /presentation === "current" \? \([\s\S]{0,240}<Section eyebrow="Latest activity" title=\{`\$\{prettySport\(activeModel\)\} Recent Predictions`\}/.test(PAGE),
);
check(
  "Candidate keeps Latest Results as its member-facing graded feed",
  /title=\{`\$\{prettySport\(activeModel\)\} Latest Results`\}[\s\S]{0,700}RecentlySettledCard/.test(PAGE),
);

// ── Mobile / layout ─────────────────────────────────────────────────

check("Page constrains content max width 4xl",  PAGE.includes("max-w-4xl"));
check("Page has lg breakpoint padding",          PAGE.includes("lg:px-8"));
check("Header drops big metric grid",            !/grid-cols-2 lg:grid-cols-4/.test(PAGE));

// ── Service / API (carried forward, unchanged this push) ────────────

check("Service exposes SportMarketBucket",        SERVICE.includes("export type SportMarketBucket"));
check("Service exposes RecentPickRow",            SERVICE.includes("export type RecentPickRow"));
check("Service computes bySportMarket",           /bySportMarket:\s*SportMarketBucket\[\]/.test(SERVICE));
check(
  "Service pages prediction_records instead of relying on capped select('*')",
  SERVICE.includes("TRACKING_PAGE_SIZE") &&
    SERVICE.includes("fetchAllPredictionRecords") &&
    /\.range\(fromRow, fromRow \+ TRACKING_PAGE_SIZE - 1\)/.test(SERVICE),
);
check(
  "Member Tracking projects grade labels instead of downloading full audit snapshots",
  SERVICE.includes("tracking_display_grade_override:snapshot_json->>tracking_display_grade_override") &&
    SERVICE.includes("member_facing_grade:snapshot_json->member_facing_at_lock->>grade") &&
    !/TRACKING_RECORD_SELECT[\s\S]{0,2200}\n\s*"snapshot_json",/.test(SERVICE),
);
check(
  "Service chunks prediction_grades loads so all paged records can grade",
  SERVICE.includes("TRACKING_GRADE_ID_CHUNK_SIZE") &&
    SERVICE.includes("fetchGradesForRecordIds"),
);
check(
  "Service applies official public tracking start boundary before member aggregation",
  SERVICE.includes("isPublicallyTracked") &&
    /publicRecords[\s\S]{0,300}isPublicallyTracked\(record\.sport, record\.slate_date\)/.test(SERVICE),
);
check(
  "Service preserves member_facing_at_lock before a later tracking display override",
  SERVICE.includes("memberFacingGradeAtLock") &&
    SERVICE.includes("displayGradeOverride") &&
    SERVICE.includes("member_facing_at_lock") &&
    /memberFacingGradeAtLock\(record\)[\s\S]{0,160}displayGradeOverride\(record\)/.test(SERVICE),
);
// Phase 6B.24 — first_inning records must split into virtual NRFI / YRFI
// buckets so the public Tracking page's NRFI / YRFI categories see
// today's grades alongside the historical baselines.
check(
  "Service emits virtual mlb::nrfi bucket from first_inning + pick=NRFI",
  /groups\.set\("mlb::nrfi", nrfiRows\)/.test(SERVICE),
);
check(
  "Service emits virtual mlb::yrfi bucket from first_inning + pick=YRFI",
  /groups\.set\("mlb::yrfi", yrfiRows\)/.test(SERVICE),
);
check(
  "Service splits NRFI / YRFI by uppercased pick (case-safe)",
  /String\(r\.record\.pick \?\? ""\)\.toUpperCase\(\)\s*===\s*"NRFI"/.test(SERVICE) &&
    /String\(r\.record\.pick \?\? ""\)\.toUpperCase\(\)\s*===\s*"YRFI"/.test(SERVICE),
);
check("API surfaces bySportMarket",               TRACKING_RESPONSE_PATH.includes("bySportMarket: result.bySportMarket"));
check("API surfaces yesterday",                   TRACKING_RESPONSE_PATH.includes("yesterday: result.yesterday"));
check("API surfaces thisWeek",                    TRACKING_RESPONSE_PATH.includes("thisWeek: result.thisWeek"));
check("API surfaces recentPicks",                 TRACKING_RESPONSE_PATH.includes("recentPicks: result.recentPicks"));
check("API surfaces recentlySettled (6B.21)",     TRACKING_RESPONSE_PATH.includes("recentlySettled: result.recentlySettled"));
check("API surfaces future-updating alternate-line performance", TRACKING_RESPONSE_PATH.includes("alternateLinePerformance: result.alternateLinePerformance"));
check("API does not expose raw audit fields",     !/sport_specific|fi_v2_audit|v2_2_audit|snapshot_json/.test(API));
check(
  "member tracking reads a cron-published fast snapshot before the expensive aggregate",
  API.includes("trackingFoundationSnapshotKey") &&
    API.includes("readLabResponseSnapshot") &&
    API.includes('snapshotBypass") !== "true"'),
);
check(
  "Tracking cutover primer is read-only unless explicitly applied",
  TRACKING_PRIMER.includes('process.argv.includes("--apply")') &&
    TRACKING_PRIMER.includes("buildTrackingFoundationSnapshotBody") &&
  TRACKING_PRIMER.includes("No snapshot was written") &&
    TRACKING_PRIMER.includes("refreshTrackingFoundationResponseSnapshot") &&
    TRACKING_PRIMER.includes('"alternateLinePerformance"'),
);
check(
  "background Tracking snapshot builds have a cron-safe budget while member requests still fail fast",
  API.includes("TRACKING_AGGREGATE_TIMEOUT_MS = 30000") &&
    TRACKING_SNAPSHOT.includes("TRACKING_SNAPSHOT_BUILD_TIMEOUT_MS = 120000") &&
    TRACKING_SNAPSHOT.includes("input.timeoutMs ?? TRACKING_SNAPSHOT_BUILD_TIMEOUT_MS"),
);
check("API does not expose model-version breakdowns to members", !API.includes("byModelVersion"));
check("API excludes launch-day picks",            API.includes("includeLaunchDay: false"));
check(
  "API privately caches the expensive tracking snapshot",
  API.includes("TRACKING_RESPONSE_CACHE_CONTROL") &&
    API.includes('"Cache-Control": TRACKING_RESPONSE_CACHE_CONTROL') &&
    API.includes('"X-Oddsphere-Tracking-Cache"') &&
    API.includes('"Vary": "Cookie"'),
);
check(
  "Tracking avoids stacked browser stale cache over the server aggregate",
  API.includes('TRACKING_RESPONSE_CACHE_CONTROL = "private, no-store"') &&
    !API.includes("cached.freshUntilMs > nowMs"),
);
check(
  "API shares the five-minute aggregate cache across server instances",
  API.includes("unstable_cache") &&
    API.includes('"member-tracking-aggregate-v18-dec23-nba-publication"') &&
    API.includes("TRACKING_RESPONSE_CACHE_TTL_MS / 1000"),
);
check(
  "Best Angle and Lean panels retain immutable history across model releases",
  SERVICE.includes("actionableHistory") &&
    SERVICE.includes("bySportMarket: buildSportMarketBuckets(calendarRows)") &&
    TRACKING_RESPONSE_PATH.includes("actionableHistory") &&
    PAGE.includes("data?.actionableHistory?.bySportMarket ?? data?.bySportMarket ?? []"),
);
check(
  "Current-model tracking remains separate from cross-release actionable history",
  SERVICE.includes("result.bySportMarket = buildSportMarketBuckets(rows)") &&
    SERVICE.includes("result.actionableHistory =") &&
    SERVICE.includes("bestAngles: gradeCut(calendarRows, \"best_angle\")") &&
    SERVICE.includes("leans: gradeCut(calendarRows, \"lean\")"),
);
check(
  "Member tracking rejects pre-contract snapshots that omit actionable history",
  API.includes("snapshot.payload.actionableHistory !== undefined"),
);
check(
  "Slow member routes provide immediate loading states",
  TRACKING_LOADING.includes("Loading verified tracking results") &&
    PROPS_LOADING.includes("Loading the latest player props"),
);
check(
  "Tracking retries one transient cold load and leaves a manual recovery action",
  PAGE.includes("loadAttempt === 0") &&
    PAGE.includes("setLoadAttempt(1)") &&
    PAGE.includes("Retry tracking") &&
    PAGE.includes("setLoadAttempt((attempt) => attempt + 1)"),
);
check(
  "Lab navigation shows pending feedback without changing destinations",
  LAB_NAV.includes("useLinkStatus") && LAB_NAV.includes("NavigationPendingIndicator"),
);

// ── 6B.21 — Recently Settled feed ─────────────────────────────────
check(
  "Service exposes RecentlySettledPickRow",
  SERVICE.includes("export type RecentlySettledPickRow"),
);
check(
  "Service populates result.recentlySettled",
  SERVICE.includes("result.recentlySettled ="),
);
check(
  "Service sorts recentlySettled by graded_at DESC",
  /sort\([^)]*\)[\s\S]{0,400}graded_at[\s\S]{0,200}slice\(0, 20\)/.test(SERVICE) ||
    /settledRows[\s\S]{0,400}graded_at[\s\S]{0,200}slice\(0, 20\)/.test(SERVICE),
);
check(
  "Service filters out pending from recentlySettled",
  /settledRows\s*=\s*calendarRows\.filter[\s\S]{0,200}result !== "pending"/.test(SERVICE),
);
check(
  "Page declares RecentlySettledRow type",
  PAGE.includes("type RecentlySettledRow"),
);
check(
  "Page renders Latest Results section",
  /title=\{`\$\{prettySport\(activeModel\)\} Latest Results`\}/.test(PAGE),
);
check(
  "Page caps Latest Results at ~12",
  /recentlySettled[\s\S]{0,300}\.slice\(0, 12\)/.test(PAGE),
);
check(
  "Page RecentlySettledCard handles win/loss/push/void only (no pending)",
  /RecentlySettledCard[\s\S]{0,1200}resultStyles[\s\S]{0,400}win:[\s\S]{0,400}loss:[\s\S]{0,400}push:[\s\S]{0,400}void:/.test(PAGE) &&
    !/RecentlySettledCard[\s\S]{0,1500}pending:\s*\{/.test(PAGE),
);

// ── Canonical route (from 6B.2c) ────────────────────────────────────

check(
  "/lab/track-record permanently redirects to /lab/tracking",
  TRACK_RECORD.includes('permanentRedirect("/lab/tracking")') &&
    TRACK_RECORD.includes('from "next/navigation"'),
);
check(
  "Lab nav points the Tracking tab to /lab/tracking",
  /href:\s*"\/lab\/tracking"[\s\S]{0,40}label:\s*"Tracking"/.test(LAB_NAV),
);
check(
  "Stale TrackingView component still removed",
  !existsSync("app/lab/components/TrackingView.tsx"),
);
check(
  "Stale useTracking hook still removed",
  !existsSync("app/lab/hooks/useTracking.ts"),
);

console.log(`\n  result: ${pass}/${pass + fail} pass`);
if (fail > 0) process.exit(1);
