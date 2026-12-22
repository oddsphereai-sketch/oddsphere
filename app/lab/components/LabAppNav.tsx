"use client";

/**
 * LabAppNav — persistent app-shell header for /lab/* routes (Phase 6.2).
 *
 * Replaces the old in-page LabNav (which was driven by ?section= URL state).
 * Active-state is now path-based — each module gets its own route segment.
 *
 *   /lab/daily-edge    → Daily Edge
 *   /player-props      → Player Props (resolves the first active league)
 *   /lab/tracking      → Model Tracking (member-facing, Phase 6B.2b)
 *   /lab/my-bets       → How It Works
 *   /lab/account       → Account (stub, V1)
 *
 * /lab/track-record permanently redirects to /lab/tracking so legacy
 * links keep working.
 *
 * Right side carries the RefreshIndicator (5E) + an Account placeholder.
 * The real auth/account dropdown lands in Phase 7 (Whop OAuth + Magic Link);
 * for V1 it's a text link to /lab/account so members can find it.
 *
 * Branding: "OddSphere AI Lab" wordmark on the left. The giant "🔬 The Lab"
 * hero from app/lab/page.tsx is gone — module pages own their own H1.
 */

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import AddToHomeScreenGuide from "./AddToHomeScreenGuide";
import RefreshIndicator from "./RefreshIndicator";
import { useSportSelection } from "../hooks/useSportSelection";
import { DAILY_EDGE_REVIEW_SLATES } from "../lib/dailyEdgeReviewSlates";

type Tab = {
  href: string;
  label: string;
  icon: string;
  activeHref?: string;
};

const TABS: Tab[] = [
  { href: "/lab/daily-edge",   label: "Daily Edge",   icon: "🎯" },
  { href: "/player-props",     label: "Player Props", icon: "🎮" },
  { href: "/lab/tracking",     label: "Tracking",     icon: "📈" },
  { href: "/lab/my-bets",      label: "How It Works", icon: "📖" },
];

const PRIVATE_REVIEW_TABS: Tab[] = [
  { href: `/dev/experience-preview?sport=mlb&date=${DAILY_EDGE_REVIEW_SLATES.mlb?.date ?? ""}&fresh=1`, label: "Daily Edge", icon: "🎯", activeHref: "/lab/daily-edge" },
  { href: "/dev/mlb-props-preview", label: "Player Props", icon: "🎮", activeHref: "/player-props" },
  { href: "/dev/tracking-preview", label: "Tracking", icon: "📈", activeHref: "/lab/tracking" },
];

// Routes that should highlight a given tab even if their own pathname
// doesn't start with the tab's href. /lab/design-preview is the
// in-progress Daily Edge prototype, so the Daily Edge tab should read
// as active while we're reviewing it.
const ALIASED_AS: Record<string, string> = {
  "/lab/reader-review": "/lab/daily-edge",
  "/lab/design-preview": "/lab/daily-edge",
  "/dev/reader-design-review": "/lab/daily-edge",
  "/dev/reader-design-review/site": "/lab/daily-edge",
  "/dev/reader-design-review/live": "/lab/daily-edge",
  "/dev/experience-preview": "/lab/daily-edge",
  "/dev/football-preview": "/lab/daily-edge",
  "/lab/player-props": "/player-props",
  "/mlb/props": "/player-props",
  "/dev/mlb-props-preview": "/player-props",
  "/dev/nfl-props-preview": "/player-props",
  "/dev/nba-props-preview": "/player-props",
  "/dev/tracking-preview": "/lab/tracking",
};

function isActive(currentPath: string, tabHref: string): boolean {
  const effective = ALIASED_AS[currentPath] ?? currentPath;
  return effective === tabHref || effective.startsWith(`${tabHref}/`);
}

export default function LabAppNav() {
  const pathname = usePathname() ?? "";
  const { sport } = useSportSelection();
  const isPrivatePreview =
    pathname === "/dev/mlb-props-preview" ||
    pathname === "/dev/nfl-props-preview" ||
    pathname === "/dev/nba-props-preview" ||
    pathname === "/dev/experience-preview" ||
    pathname === "/dev/tracking-preview" ||
    pathname === "/dev/relaunch-review";
  const tabs = isPrivatePreview
    ? PRIVATE_REVIEW_TABS.map((tab) => tab.activeHref === "/player-props" && pathname === "/dev/nfl-props-preview" ? { ...tab, href: "/dev/nfl-props-preview" } : tab.activeHref === "/player-props" && pathname === "/dev/nba-props-preview" ? { ...tab, href: "/dev/nba-props-preview" } : tab)
    : TABS;

  return (
    <header className="sticky top-0 z-40 bg-gray-950/85 backdrop-blur-md border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 sm:gap-4 xl:h-16 xl:flex-nowrap xl:py-0">
          {/* Left: real OddSphere brand mark — matches production Navbar
              pattern (icon-logo on mobile, full wordmark on sm+). */}
          <Link
            href={isPrivatePreview ? "/dev/relaunch-review" : "/lab/daily-edge"}
            className="inline-flex items-center transition-all duration-200 hover:brightness-110 hover:scale-[1.02] whitespace-nowrap"
            aria-label="OddSphere AI Lab"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon-logo.png"
              alt="OddSphere"
              className="block sm:hidden h-9 w-auto invert drop-shadow-[0_0_8px_rgba(167,139,250,0.5)]"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-transparent.png"
              alt="OddSphere AI Lab"
              className="hidden sm:block h-11 w-auto invert drop-shadow-[0_0_8px_rgba(167,139,250,0.5)]"
            />
          </Link>

          {/* Center / mobile: section tabs */}
          {/* Mobile: justify-start so the leftmost (and usually active)
              tab is fully visible rather than getting the leading letter
              clipped by the centered-overflow scroll. Desktop keeps the
              centered layout. */}
          <nav
            role="tablist"
            aria-label="Lab sections"
            className="order-3 flex w-full justify-center overflow-visible sm:mx-0 xl:order-none xl:w-auto xl:flex-1"
          >
            <div className="flex w-full justify-between gap-0.5 sm:w-auto sm:min-w-max sm:justify-start sm:gap-1">
              {tabs.map((t) => {
                const active = isActive(pathname, t.activeHref ?? t.href);
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    role="tab"
                    aria-selected={active}
                    aria-label={t.label}
                    className={`relative inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors focus-visible:outline-none focus-visible:bg-gray-900/60 focus-visible:text-white sm:gap-1.5 sm:px-3 sm:text-xs sm:tracking-[0.1em] ${
                      active
                        ? "text-white"
                        : "text-gray-400 hover:text-violet-300"
                    }`}
                  >
                    <span aria-hidden="true" className="text-sm leading-none">
                      {t.icon}
                    </span>
                    {/* Full label on sm+; abbreviated on mobile for the wider tabs */}
                    <span className="hidden sm:inline">{t.label}</span>
                    <span className="sm:hidden">
                      {abbreviateLabel(t.label)}
                    </span>
                    <NavigationPendingIndicator />
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-1.5 -bottom-px h-[2px] bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.7)] rounded-full"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Right: status pill + account placeholder */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:block">
              {isPrivatePreview ? <PreviewStatus /> : <RefreshIndicator sport={sport} />}
            </div>
            <Link
              href={isPrivatePreview ? "/dev/relaunch-review" : "/lab/account"}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-10 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:bg-gray-900/60 focus-visible:text-white ${
                isPrivatePreview || isActive(pathname, "/lab/account")
                  ? "text-white"
                  : "text-gray-400 hover:text-violet-300"
              }`}
            >
              <span aria-hidden="true" className="text-sm leading-none">{isPrivatePreview ? "◈" : "👤"}</span>
              <span className="hidden sm:inline">{isPrivatePreview ? "Review Hub" : "Account"}</span>
            </Link>
          </div>
        </div>

        {/* Mobile-only utility row. It wraps instead of shrinking either
            control so enlarged text and narrow screens remain usable. */}
        <div className="-mt-1 flex flex-wrap items-start justify-between gap-x-2 gap-y-1 pb-2 sm:hidden">
          <AddToHomeScreenGuide />
          <div className="ml-auto shrink-0">
            {isPrivatePreview ? <PreviewStatus /> : <RefreshIndicator sport={sport} />}
          </div>
        </div>
      </div>
    </header>
  );
}

function NavigationPendingIndicator() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`hidden h-2 w-2 shrink-0 rounded-full border border-current border-r-transparent transition-opacity sm:inline-block ${
        pending ? "animate-spin opacity-80" : "opacity-0"
      }`}
    />
  );
}

function PreviewStatus() {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/[0.08] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />Preview mode</span>;
}

function abbreviateLabel(label: string): string {
  switch (label) {
    case "Daily Edge":   return "Edge";
    case "Player Props": return "Props";
    case "Tracking":     return "Track";
    case "How It Works": return "Guide";
    default:             return label;
  }
}
