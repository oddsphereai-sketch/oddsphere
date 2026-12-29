"use client";

import { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, Fragment } from "react";
import { createPortal } from "react-dom";
import {CbbRecoveredMarketContext} from "@/app/lab/components/daily-edge/CbbRecoveredMarketContext";
import {SoccerThreeWayForecast} from "@/app/lab/components/SoccerThreeWayForecast";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {mobileHeaderProgress,mobileHeaderShouldCompact,mobileHeaderMotionStyles} from "@/app/lab/components/daily-edge/reader/mobileHeaderMotion";
import {compactPredictionBoxStyles,predictionBoxStyles,predictionBoxTone} from "@/app/lab/components/daily-edge/reader/predictionBoxStyles";
import type {
  DailyEdgeGameDto,
  DailyEdgeResponse,
  MarketEdgeDto,
  CbbRollingScheduleDto,
  NbaRollingScheduleDto,
} from "@/app/lab/lib/labTypes";
import type { MarketSplitDisplaySection } from "@/lib/types/domain/RecommendationDecision";
import { publishedProbabilityComparison } from "@/app/lab/lib/publishedProbabilityComparison";
import { marketSplitSectionIsStale } from "@/app/lab/lib/dailyEdgeSplitFreshness";
import type { Sport } from "@/lib/types/domain/Sport";
import { currentSlateDate } from "@/lib/dates/slateDate";
import { boardDateLabel, dateKeyInTimeZone } from "@/app/lab/lib/dailyEdgeBoardDates";
import {
  cbbAnalyzedGameForExternalId,
  cbbAnalyzedGamesForDate,
  cbbChronologicalBoardEntries,
  cbbGameSlateDate,
  cbbScheduleForDate,
  cbbSlateDays,
  initialCbbSlateDate,
  type CbbSlateDay,
} from "@/app/lab/lib/cbbDailySlate";
import {
  buildDailyEdgeSportSwitchDestination,
  DAILY_EDGE_SPORT_SWITCH_FALLBACK_MS,
  dailyEdgeSportDestinationIsCurrent,
} from "@/app/lab/lib/dailyEdgeSportSwitch";
import { keyStatIsTwoSided } from "@/lib/services/keyStatsFormatter";
import { assessNbaNetRatingAgainstSpread } from "@/lib/services/nba/nbaSpreadReaderStats";
import type {
  DailyEdgeGameAvailability,
  DailyEdgeTeamAvailability,
} from "@/lib/services/dailyEdge/gameAvailability";
import SportSelector from "@/app/lab/components/SportSelector";
import { LockBadge } from "@/app/lab/components/daily-edge/LockBadge";
import { LocalTime, useUserTimeZone } from "@/app/lab/components/UserTimeZone";
import {
  ACTIVE_DAILY_EDGE_TOP_LEVEL_SPORT_KEYS,
  DAILY_EDGE_SPORT_AVAILABILITY,
  DAILY_EDGE_TOP_LEVEL_SPORT_KEYS,
  orderDailyEdgeSportKeys,
  type DailyEdgeSportActivityMap,
} from "@/app/lab/lib/dailyEdgeSports";
import {
  buildReaderUrl,
  isMarketKey,
  primaryMarket,
  resolveInitialReaderSelection,
  type MarketKey,
} from "./readerState";
import {
  canonicalSplitRows,
  displayedConsensusSection,
  splitLeanStrength,
  splitSectionSignal,
  splitLeader,
  splitSourceComparison,
  splitSourcesConflict,
  splitDirectionalMeasure,
} from "@/app/lab/lib/marketPulsePresentation";
import { firstInningSupportTone } from "@/app/lab/lib/firstInningPresentation";
import { soccerForecastSemantics } from "@/app/lab/lib/soccerForecastSemantics";
import { soccerPublishedScorePresentation } from "@/app/lab/lib/soccerPublishedScorePresentation";
import {
  resolveFirstInningMarketPulseMovement,
  resolvePointLineMarketPulseMovement,
} from "@/app/lab/lib/dailyEdgeMarketPulseMovement";
import { publicPointLineSummary } from "@/app/lab/lib/publicPointLineSummary";
import { resolveDailyEdgeCurrentOnlyMovement } from "@/app/lab/lib/dailyEdgeCurrentOnlyMovement";
import { dailyEdgeOpposingQuotePairMatches } from "@/app/lab/lib/dailyEdgeOpposingQuotePair";
import { publicMarketBookKey,publicMarketDisplayStops,publicMarketDisplayedPrice,publicMarketDisplayedSportsbook } from "@/app/lab/lib/publicMarketDisplayTrail";
import { nflSelectedBetGrade } from "@/app/lab/lib/nflReaderPresentation";
import { pickRelativeImpliedProbabilityDelta } from "@/app/lab/lib/lineMoveTone";
import {
  dailyEdgeHeldGuide,
  dailyEdgeHeldRisk,
  dailyEdgePresentationVerdict,
  presentDailyEdgeOperationalNoPlay,
} from "@/app/lab/lib/dailyEdgeMarketPresentation";
import {
  dailyEdgeExactPriceSelectionLabel,
  dailyEdgeMarketPredictionProbability,
  dailyEdgeMarketPredictionProvenanceLabel,
  dailyEdgeOutcomeForecastLabel,
} from "@/app/lab/lib/dailyEdgeOutcomeForecast";
import {
  footballEvidenceFocus,
  prioritizeFootballEvidenceStats,
} from "@/app/lab/lib/footballEvidencePresentation";
import {
  resolveInitialCfbBoardScope,
  selectCfbBoardGames,
  type CfbBoardScope,
} from "@/app/lab/lib/cfbBoardScope";
import {
  americanOddsInRange,
  americanOddsRangeIsOrdered,
  isValidAmericanOddsInput,
  parseAmericanOddsInput,
  type AmericanOddsRange,
} from "@/app/lab/lib/footballOddsFilter";
import type { NflWeekOneEvidenceBoard } from "@/lib/services/football/nflWeekOneEvidenceBoard";
import { cfbTeamIdentity } from "@/lib/services/football/cfbTeamIdentity";
import { exactLockedEplScoreOutlook, impliedEplMatchResultScoreOutlook } from "@/lib/services/epl/eplDerivedMarketForecast";
import { uclTeamAsset, uclTeamLogo } from "@/lib/services/ucl/uclTeamAssets";
import {readerTeamLogo} from "@/app/lab/components/daily-edge/reader/readerTeamColors";
import { teamPrimaryColor } from "@/app/lab/components/daily-edge/teamColors";
import PredictionMarketPanel from "@/app/lab/components/daily-edge/PredictionMarketPanel";

type DeepView = "case" | "market" | "matchup" | "trend" | "model";

const FOOTBALL_READER_PRIMARY_EVIDENCE_LIMIT = 3;

export type PreviewHistoryPoint = {
  date: string | null;
  opponent: string;
  runsFor: number;
  runsAgainst: number;
  totalRuns: number;
  firstInningRuns: number | null;
  won: boolean;
  drawn?: boolean;
};

export type PreviewHistoryByTeam = Record<string, PreviewHistoryPoint[]>;

function readerTeamHistory(game:DailyEdgeGameDto,history:PreviewHistoryByTeam,side:"away"|"home"):PreviewHistoryPoint[]{
  return game.sport==="cbb"?game.cbbTeamHistory?.[side]??[]:history[game[side==="away"?"awayTeam":"homeTeam"]]??[];
}

export type PreviewPitcherFirstInningPoint = { date: string; runsAllowed: number };
export type PreviewPitcherFirstInningSide = { name: string; points: PreviewPitcherFirstInningPoint[] } | null;
export type PreviewPitcherFirstInningByGame = Record<string, { away: PreviewPitcherFirstInningSide; home: PreviewPitcherFirstInningSide }>;
export type PreviewAvailabilityByGame = Record<string, DailyEdgeGameAvailability>;

export type SoccerCompetitionPreview = {
  active: "premier_league" | "world_cup" | "champions_league";
  label: string;
  eplAvailable?: boolean;
  uclAvailable?: boolean;
  developmentDestinations?: Partial<Record<"premier_league" | "champions_league" | "world_cup", string>>;
};
export type WeeklySlatePreview = {
  label: string;
  previousHref: string | null;
  nextHref: string | null;
  displayGameCount?: number;
  unavailable?: boolean;
  asOf?: string;
  cadenceLabel?: string;
};

const MARKET_LABEL: Record<MarketKey, string> = {
  moneyline: "Moneyline",
  total: "Total",
  first_inning: "1st Inning",
};

const MLB_TEAM_THEME: Record<string, { primary: string; secondary: string }> = {
  ARI: { primary: "#A71930", secondary: "#E3D4AD" }, ATL: { primary: "#CE1141", secondary: "#13274F" }, BAL: { primary: "#DF4601", secondary: "#000000" },
  BOS: { primary: "#BD3039", secondary: "#0C2340" }, CHC: { primary: "#0E3386", secondary: "#CC3433" }, CWS: { primary: "#27251F", secondary: "#C4CED4" },
  CIN: { primary: "#C6011F", secondary: "#000000" }, CLE: { primary: "#E31937", secondary: "#00385D" }, COL: { primary: "#33006F", secondary: "#C4CED4" },
  DET: { primary: "#0C2340", secondary: "#FA4616" }, HOU: { primary: "#002D62", secondary: "#EB6E1F" }, KC: { primary: "#004687", secondary: "#BD9B60" },
  LAA: { primary: "#BA0021", secondary: "#003263" }, LAD: { primary: "#005A9C", secondary: "#EF3E42" }, MIA: { primary: "#00A3E0", secondary: "#EF3340" },
  MIL: { primary: "#12284B", secondary: "#FFC52F" }, MIN: { primary: "#002B5C", secondary: "#D31145" }, NYM: { primary: "#002D72", secondary: "#FF5910" },
  NYY: { primary: "#0C2340", secondary: "#C4CED4" }, ATH: { primary: "#003831", secondary: "#EFB21E" }, PHI: { primary: "#E81828", secondary: "#002D72" },
  PIT: { primary: "#27251F", secondary: "#FDB827" }, SD: { primary: "#2F241D", secondary: "#FFC425" }, SF: { primary: "#FD5A1E", secondary: "#27251F" },
  SEA: { primary: "#0C2C56", secondary: "#005C5C" }, STL: { primary: "#C41E3A", secondary: "#0C2340" }, TB: { primary: "#092C5C", secondary: "#8FBCE6" },
  TEX: { primary: "#003278", secondary: "#C0111F" }, TOR: { primary: "#134A8E", secondary: "#E8291C" }, WSH: { primary: "#AB0003", secondary: "#14225A" },
};

const MLB_TEAM_ID: Record<string, number> = {
  ARI: 109, ATL: 144, BAL: 110, BOS: 111, CHC: 112, CWS: 145, CIN: 113, CLE: 114, COL: 115, DET: 116,
  HOU: 117, KC: 118, LAA: 108, LAD: 119, MIA: 146, MIL: 158, MIN: 142, NYM: 121, NYY: 147, ATH: 133,
  PHI: 143, PIT: 134, SD: 135, SEA: 136, SF: 137, STL: 138, TB: 139, TEX: 140, TOR: 141, WSH: 120,
};

const MLB_TEAM_ACCENT: Record<string, string> = {
  ARI: "#E3D4AD", ATL: "#F23D64", BAL: "#FF6A13", BOS: "#F04A54", CHC: "#4F83E3", CWS: "#C4CED4", CIN: "#F02A43", CLE: "#F13A52",
  COL: "#A78BFA", DET: "#FA6A32", HOU: "#FF7A22", KC: "#D5AD63", LAA: "#F22D4F", LAD: "#4DA3E3", MIA: "#27C4F4", MIL: "#FFC52F",
  MIN: "#E23A5F", NYM: "#FF6A1A", NYY: "#C4CED4", ATH: "#F5C242", PHI: "#F03A47", PIT: "#FDB827", SD: "#FFC425", SEA: "#2BC4B6",
  SF: "#FF6A2A", STL: "#E33852", TB: "#8FBCE6", TEX: "#F03A4F", TOR: "#4F8DE3", WSH: "#E23B47",
};

export type DevelopmentReaderBody = (context: { game: DailyEdgeGameDto; marketKey: MarketKey; sport: Sport; variant: "desktop" | "mobile" }) => ReactNode;

export type ReaderPresentation = {body:DevelopmentReaderBody;header:DevelopmentReaderBody;card:DevelopmentCardBody;autoOpen?:boolean;autoOpenMobile?:boolean};

export type DevelopmentCardBody = (context: { game: DailyEdgeGameDto; marketKey: MarketKey; market: MarketEdgeDto; sport: Sport; score: {away: number; home: number} | null }) => ReactNode;

export default function ActualDailyEdgePreview({
  snapshot,
  history,
  pitcherFirstInningHistory,
  initialAvailability = {},
  deferredCbbGameIds = [],
  deferredCfbGameIds = [],
  deferredNflGameIds = [],
  sport,
  freshContractRead,
  reviewMode = true,
  embeddedSample = false,
  soccerCompetition,
  weeklySlate,
  nflWeekOneEvidenceBoard,
  activePreviewSports = [],
  sportSwitchDestinations,
  onEmbeddedSportChange,
  readerPresentation,
  developmentReaderBody,
  developmentCardBody,
  developmentSportActivity,
  developmentDetailEndpoint,
  developmentSourceToken,
  developmentReaderHeader,
  developmentAutoOpen = false,
}: {
  readerPresentation?: ReaderPresentation;
  /** Local reader review only. Ignored in every production build. */
  developmentReaderBody?: DevelopmentReaderBody;
  developmentCardBody?: DevelopmentCardBody;
  developmentSportActivity?: DailyEdgeSportActivityMap;
  developmentDetailEndpoint?: string;
  developmentSourceToken?: string;
  developmentReaderHeader?: DevelopmentReaderBody;
  developmentAutoOpen?: boolean;
  snapshot: DailyEdgeResponse;
  history: PreviewHistoryByTeam;
  pitcherFirstInningHistory: PreviewPitcherFirstInningByGame;
  initialAvailability?: PreviewAvailabilityByGame;
  deferredCbbGameIds?: string[];
  deferredCfbGameIds?: string[];
  deferredNflGameIds?: string[];
  sport: Sport;
  freshContractRead: boolean;
  reviewMode?: boolean;
  embeddedSample?: boolean;
  soccerCompetition?: SoccerCompetitionPreview;
  weeklySlate?: WeeklySlatePreview;
  nflWeekOneEvidenceBoard?: NflWeekOneEvidenceBoard | null;
  activePreviewSports?: Sport[];
  sportSwitchDestinations?: Partial<Record<Sport, string>>;
  onEmbeddedSportChange?: (sport: Sport) => void;
}) {
  const cardBody = readerPresentation?.card ?? (process.env.NODE_ENV === "development" ? developmentCardBody : undefined);
  const readerBody = readerPresentation?.body ?? (process.env.NODE_ENV === "development" ? developmentReaderBody : undefined);
  const readerHeader = readerPresentation?.header ?? (process.env.NODE_ENV === "development" ? developmentReaderHeader : undefined);
  const autoOpen = readerPresentation?.autoOpen ?? (process.env.NODE_ENV === "development" && developmentAutoOpen);
  const autoOpenMobile = autoOpen && readerPresentation?.autoOpenMobile !== false && !embeddedSample;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [lastGoodFootballReader, setLastGoodFootballReader] = useState<{
    sport: Sport;
    snapshot: DailyEdgeResponse;
    weeklySlate?: WeeklySlatePreview;
  } | null>(() => (sport === "nfl" || sport === "cfb") && snapshot.games.length > 0
    ? { sport, snapshot, weeklySlate }
    : null);
  const incomingFootballReadUnavailable = (sport === "nfl" || sport === "cfb") &&
    snapshot.games.length === 0 && weeklySlate?.unavailable === true;
  const retainedFootballReader = incomingFootballReadUnavailable &&
    lastGoodFootballReader?.sport === sport
    ? lastGoodFootballReader
    : null;
  if ((sport === "nfl" || sport === "cfb") && snapshot.games.length > 0 && lastGoodFootballReader?.snapshot !== snapshot) {
    setLastGoodFootballReader({ sport, snapshot, weeklySlate });
  }
  const renderedSnapshot = retainedFootballReader?.snapshot ?? snapshot;
  const renderedWeeklySlate = retainedFootballReader?.weeklySlate ?? weeklySlate;
  const displaySnapshot = useMemo(() => normalizeCandidatePicks(renderedSnapshot, sport), [renderedSnapshot, sport]);
  const requestedGameId = searchParams.get("game");
  const requestedMarket = searchParams.get("market");
  const cbbDays = useMemo(() => sport === "cbb" ? cbbSlateDays(displaySnapshot) : [], [displaySnapshot, sport]);
  const [cbbBoardDate, setCbbBoardDate] = useState(() => sport === "cbb"
    ? initialCbbSlateDate(displaySnapshot, requestedGameId, embeddedSample ? displaySnapshot.date : currentSlateDate("cbb")) : "");
  const [selectedCbbScheduleId, setSelectedCbbScheduleId] = useState<number | null>(null);
  const cbbSnapshotDate = useRef(displaySnapshot.date);
  const cbbDailySchedule = useMemo(() => sport === "cbb"
    ? cbbScheduleForDate(displaySnapshot.cbbRollingSchedule, cbbBoardDate) : undefined,
  [cbbBoardDate, displaySnapshot.cbbRollingSchedule, sport]);
  const selectedCbbSchedule = cbbDailySchedule?.games.find((candidate) => candidate.externalId === selectedCbbScheduleId);
  const [cfbBoardScope, setCfbBoardScope] = useState<CfbBoardScope>(() =>
    resolveInitialCfbBoardScope({ sport, games: displaySnapshot.games, requestedGameId }),
  );
  const scopedGames = useMemo(
    () => {
      const games = selectCfbBoardGames(displaySnapshot.games, sport, cfbBoardScope);
      return sport === "cbb" ? cbbAnalyzedGamesForDate(games, cbbBoardDate) : games;
    },
    [cbbBoardDate, cfbBoardScope, displaySnapshot.games, sport],
  );
  const initialSelection = resolveInitialReaderSelection(scopedGames, requestedGameId, requestedMarket);
  const initialReaderRequested = Boolean(
    requestedGameId &&
    displaySnapshot.games.some((candidate) => candidate.id === requestedGameId) &&
    isMarketKey(requestedMarket),
  );
  const initialGame = displaySnapshot.games.find((candidate) => candidate.id === initialSelection.gameId);
  const initialMarket = initialReaderRequested || !initialGame ? initialSelection.market : primaryMarket(initialGame);
  const [gameId, setGameId] = useState(initialSelection.gameId);
  const [marketKey, setMarketKey] = useState<MarketKey>(initialMarket);
  const [readerOpen, setReaderOpen] = useState(initialReaderRequested || autoOpen);
  const [deepOpen, setDeepOpen] = useState(false);
  const [deepView, setDeepView] = useState<DeepView>("case");
  const [sample, setSample] = useState<5 | 10>(10);
  // A saved game URL selects the board card without reopening a tap-only phone sheet.
  const [mobileSheetOpen, setMobileSheetOpen] = useState(readerPresentation?.autoOpenMobile === false ? false : initialReaderRequested || autoOpenMobile);
  const [availability, setAvailability] = useState<PreviewAvailabilityByGame>(initialAvailability);
  const [footballGameDetails, setFootballGameDetails] = useState<Record<string, { game: DailyEdgeGameDto; original: DailyEdgeGameDto; sourceLock: string; asOf: string }>>({});
  const footballDetailRequests = useRef(new Map<string, Promise<DailyEdgeGameDto | null>>());
  const footballSelectionRequest = useRef(0);
  const [footballReaderRequest, setFootballReaderRequest] = useState<{ gameId: string; status: "loading" | "failed" } | null>(null);
  const deferredFootballGames = useMemo(
    () => new Set(sport === "nfl" ? deferredNflGameIds : sport === "cfb" ? deferredCfbGameIds : sport === "cbb" ? deferredCbbGameIds : []),
    [deferredCbbGameIds, deferredCfbGameIds, deferredNflGameIds, sport],
  );
  const [sportActivity, setSportActivity] = useState<DailyEdgeSportActivityMap>(() => process.env.NODE_ENV === "development" ? developmentSportActivity ?? {} : {});
  const readerRef = useRef<HTMLDivElement>(null);
  const sportSwitchFallbackRef = useRef<number | null>(null);

  useEffect(() => {
    if (sport !== "cbb") return;
    const today = embeddedSample ? displaySnapshot.date : currentSlateDate("cbb");
    if (displaySnapshot.date !== cbbSnapshotDate.current || !cbbDays.some((day) => day.date === cbbBoardDate)) {
      cbbSnapshotDate.current = displaySnapshot.date;
      const frame = window.requestAnimationFrame(() => {
        setCbbBoardDate(initialCbbSlateDate(displaySnapshot, requestedGameId, today));
        setSelectedCbbScheduleId(null);
        setReaderOpen(false);
        setMobileSheetOpen(false);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [cbbBoardDate, cbbDays, displaySnapshot, embeddedSample, requestedGameId, sport]);

  useEffect(() => {
    if (sport !== "cbb" || selectedCbbScheduleId === null) return;
    const analyzed = cbbAnalyzedGameForExternalId(displaySnapshot.games, selectedCbbScheduleId);
    if (!analyzed) return;
    const frame = window.requestAnimationFrame(() => {
      setSelectedCbbScheduleId(null);
      setCbbBoardDate(cbbGameSlateDate(analyzed) ?? cbbBoardDate);
      setGameId(analyzed.id);
      setMarketKey(primaryMarket(analyzed));
      setReaderOpen(true);
      if (window.matchMedia("(max-width: 639px)").matches) setMobileSheetOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [cbbBoardDate, displaySnapshot.games, selectedCbbScheduleId, sport]);

  useEffect(() => {
    const requestedSport = window.sessionStorage.getItem("daily-edge-sport-focus");
    if (requestedSport !== sport) return;
    window.sessionStorage.removeItem("daily-edge-sport-focus");
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(`[data-daily-edge-sport-tab="${sport}"]`)
        ?.focus({ preventScroll: true });
    });
  }, [sport]);

  useEffect(() => () => {
    if (sportSwitchFallbackRef.current !== null) {
      window.clearTimeout(sportSwitchFallbackRef.current);
    }
  }, []);

  useEffect(() => {
    if (embeddedSample || readerBody) return;
    // Warm the three high-traffic model destinations while the current board
    // is already usable so a later sport selection can reuse Next's client
    // cache instead of starting from a cold server function.
    for (const nextSport of ["nfl", "nba", "cfb"] as const) {
      if (sport === nextSport) continue;
      const destination = buildDailyEdgeSportSwitchDestination({
        pathname,
        currentSearch: searchParams.toString(),
        nextSport,
        explicitDestinations: sportSwitchDestinations,
        slateDate: currentSlateDate,
      });
      router.prefetch(destination);
    }
  }, [embeddedSample, readerBody, pathname, router, searchParams, sport, sportSwitchDestinations]);

  function switchSport(next: Sport) {
    if (embeddedSample) {
      onEmbeddedSportChange?.(next);
      return;
    }
    const destination = buildDailyEdgeSportSwitchDestination({
      pathname,
      currentSearch: searchParams.toString(),
      nextSport: next,
      explicitDestinations: sportSwitchDestinations,
      slateDate: currentSlateDate,
    });

    setReaderOpen(false);
    setMobileSheetOpen(false);
    setDeepOpen(false);
    window.sessionStorage.setItem("daily-edge-sport-focus", next);

    if (sportSwitchFallbackRef.current !== null) {
      window.clearTimeout(sportSwitchFallbackRef.current);
    }

    try {
      // A sport change is a normal in-app history transition. The current
      // screen remains painted until the next server payload is ready, while
      // the canonical destination removes the prior game and market reader.
      router.push(destination, { scroll: false });
      sportSwitchFallbackRef.current = window.setTimeout(() => {
        const current = new URL(window.location.href);
        const target = new URL(destination, current.origin);
        if (
          current.pathname !== target.pathname &&
          !dailyEdgeSportDestinationIsCurrent(window.location.href, destination)
        ) {
          // Only recover natively when the client router genuinely failed to
          // reach a different route. A same-route server transition can take
          // longer than the watchdog without warranting a document reload.
          window.location.replace(destination);
        }
      }, DAILY_EDGE_SPORT_SWITCH_FALLBACK_MS);
    } catch {
      const current = new URL(window.location.href);
      const target = new URL(destination, current.origin);
      if (current.pathname !== target.pathname) window.location.replace(destination);
    }
  }

  function prefetchSport(next: Sport) {
    if (embeddedSample || next === sport) return;
    const destination = buildDailyEdgeSportSwitchDestination({
      pathname,
      currentSearch: searchParams.toString(),
      nextSport: next,
      explicitDestinations: sportSwitchDestinations,
      slateDate: currentSlateDate,
    });
    router.prefetch(destination);
  }

  const game = useMemo(() => {
    const boardGame = (sport === "cbb" ? scopedGames : displaySnapshot.games)
      .find((candidate) => candidate.id === gameId) ?? scopedGames[0];
    const detail = boardGame ? footballGameDetails[boardGame.id] : undefined;
    return boardGame ? detail?.asOf === displaySnapshot.as_of && detail.sourceLock===(boardGame.lockedAt??"none") && deferredFootballGames.has(boardGame.id) ? detail.game : boardGame : undefined;
  }, [footballGameDetails, displaySnapshot.games, displaySnapshot.as_of, deferredFootballGames, gameId, scopedGames, sport]);
  const selectedSourceLock=renderedSnapshot.games.find(row=>row.id===game?.id)?.lockedAt??"none";
  const hasCurrentDetail=(id:string)=>footballGameDetails[id]?.asOf===displaySnapshot.as_of && footballGameDetails[id]?.sourceLock===(renderedSnapshot.games.find(row=>row.id===id)?.lockedAt??"none");
  const originalGame = game ? (hasCurrentDetail(game.id)
    ? footballGameDetails[game.id].original : renderedSnapshot.games.find(row=>row.id===game.id) ?? game) : undefined;
  // Auto-open uses the same authenticated detail read as a card click.
  useEffect(() => {
    if (!readerPresentation || !readerOpen || !game || !deferredFootballGames.has(game.id) || hasCurrentDetail(game.id)) return;
    let active=true;
    void loadFootballGameDetail(game.id).then(detail=>{if(active)setFootballReaderRequest(detail?null:{gameId:game.id,status:"failed"})});
    return()=>{active=false};
    // loadFootballGameDetail coalesces requests by board and game identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[readerPresentation,readerOpen,game?.id,displaySnapshot.as_of,selectedSourceLock,deferredFootballGames]);
  const readerDetailState = readerPresentation && readerOpen && game && deferredFootballGames.has(game.id) && !hasCurrentDetail(game.id) && footballReaderRequest?.status !== "failed" ? "loading" : footballReaderRequest?.gameId === game?.id && !hasCurrentDetail(game?.id??"")
    ? footballReaderRequest?.status ?? null : null;

  useEffect(() => {
    if (!mobileSheetOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileSheetOpen(false);
    }
    const phoneViewport = window.matchMedia("(max-width: 639px)");
    function closeWhenLeavingPhoneViewport(event: MediaQueryListEvent) {
      if (!event.matches) setMobileSheetOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    phoneViewport.addEventListener("change", closeWhenLeavingPhoneViewport);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      phoneViewport.removeEventListener("change", closeWhenLeavingPhoneViewport);
    };
  }, [mobileSheetOpen]);

  useEffect(() => {
    if (embeddedSample || readerBody || (sport !== "mlb" && sport !== "wnba" && sport !== "nhl") || displaySnapshot.games.length === 0) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ sport, date: displaySnapshot.date });
    for (const matchup of displaySnapshot.games) {
      params.append("game", `${matchup.id}|${matchup.awayTeam}|${matchup.homeTeam}`);
    }
    fetch(`/api/lab/daily-edge-availability?${params.toString()}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((body: { reports?: PreviewAvailabilityByGame } | null) => {
        if (body?.reports) setAvailability(body.reports);
      })
      .catch(() => {
        // Availability is supplementary and fail-closed. The core reader must
        // remain usable through provider, network, and authentication errors.
      });
    return () => controller.abort();
  }, [displaySnapshot.date, displaySnapshot.games, embeddedSample, readerBody, sport]);

  useEffect(() => {
    if (embeddedSample || readerBody && !readerPresentation) return;
    const controller = new AbortController();
    fetch("/api/lab/daily-edge-sport-activity", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((body: { sports?: DailyEdgeSportActivityMap } | null) => {
        if (body?.sports) setSportActivity(body.sports);
      })
      .catch(() => {
        // Navigation activity is a progressive enhancement. The deliberate
        // product-priority order remains usable when this read is unavailable.
      });
    return () => controller.abort();
  }, [embeddedSample, readerBody, readerPresentation]);

  if (!game) {
    const basketballSchedule = sport === "nba" ? displaySnapshot.nbaRollingSchedule :
      sport === "cbb" ? cbbDailySchedule : undefined;
    return <div className="space-y-5 pb-16"><SlateHeader snapshot={displaySnapshot} sport={sport} onSportChange={switchSport} onSportPrefetch={prefetchSport} soccerCompetition={soccerCompetition} weeklySlate={renderedWeeklySlate} cbbBoardDate={cbbBoardDate} reviewMode={reviewMode} activePreviewSports={activePreviewSports} sportActivity={sportActivity} />{sport === "cbb" && cbbDays.length > 0 ? <CbbDateNavigation days={cbbDays} selectedDate={cbbBoardDate} onChange={changeCbbBoardDate} /> : null}{sport === "cbb" && selectedCbbSchedule ? <div ref={readerRef} className="scroll-mt-4"><CbbScheduledReader game={selectedCbbSchedule} /></div> : null}{nflWeekOneEvidenceBoard ? <NflWeekOneEvidenceMonitor board={nflWeekOneEvidenceBoard} /> : sport === "nfl" && renderedWeeklySlate ? <NflEvidenceUnavailable label={renderedWeeklySlate.label} /> : renderedWeeklySlate?.unavailable ? <WeeklySlateEvidenceUnavailable sport={sport} /> : displaySnapshot.slateState === "temporarily_unavailable" ? <DailySlateEvidenceUnavailable sport={sport} displayLabel={soccerCompetition?.label} /> : sport === "cbb" && basketballSchedule && basketballSchedule.games.length > 0 ? <EdgeBoard games={[]} sport={sport} activeId="" activeMarket="moneyline" selectGame={selectGame} prefetchGameDetail={prefetchGameDetail} cbbScheduledGames={basketballSchedule.games} activeCbbScheduledId={selectedCbbScheduleId} selectCbbScheduledGame={selectCbbScheduledGame} /> : sport === "nba" && displaySnapshot.nbaRollingSchedule?.games.length ? <BasketballRollingSchedule schedule={displaySnapshot.nbaRollingSchedule} sport="nba" /> : <EmptyPreview sport={sport} displayLabel={soccerCompetition?.label} />}</div>;
  }

  const selectedGame = game;
  const market = game.markets[marketKey];

  function isMobileViewport(): boolean {
    return window.matchMedia("(max-width: 639px)").matches;
  }

  function scrollReaderIntoView() {
    window.requestAnimationFrame(() => {
      readerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function loadFootballGameDetail(gameIdToLoad: string): Promise<DailyEdgeGameDto | null> {
    const loaded = footballGameDetails[gameIdToLoad];
    if (loaded && hasCurrentDetail(gameIdToLoad)) return Promise.resolve(loaded.game);
    if ((sport !== "cfb" && sport !== "nfl" && sport !== "cbb") || !deferredFootballGames.has(gameIdToLoad)) {
      return Promise.resolve(null);
    }
    const detailAsOf = displaySnapshot.as_of;
    const sourceLock=renderedSnapshot.games.find(row=>row.id===gameIdToLoad)?.lockedAt??"none";
    const requestKey = `${detailAsOf}:${gameIdToLoad}:${sourceLock}`;
    const existing = footballDetailRequests.current.get(requestKey);
    if (existing) return existing;
    const params = new URLSearchParams({ game: gameIdToLoad });
    if(readerPresentation)params.set("lock",renderedSnapshot.games.find(row=>row.id===gameIdToLoad)?.lockedAt??"none");
    const detailEndpoint = sport === "nfl"
      ? "/api/lab/nfl-game-detail"
      : sport === "cbb" ? "/api/lab/cbb-game-detail"
      : "/api/lab/cfb-game-detail";
    const localDetail = process.env.NODE_ENV === "development" && developmentDetailEndpoint === "/dev/reader-design-review/live/detail";
    if (localDetail) { if(developmentSourceToken)params.set("source",developmentSourceToken); params.set("sport", sport); params.set("asOf", detailAsOf); params.set("lock", displaySnapshot.games.find(candidate => candidate.id === gameIdToLoad)?.lockedAt ?? "none"); }
    const request = fetch(`${localDetail ? developmentDetailEndpoint : detailEndpoint}?${params.toString()}`, { signal: AbortSignal.timeout(10_000) })
      .then((response) => { if ((localDetail || readerPresentation) && response.status === 409) router.refresh(); return response.ok ? response.json() : null; })
      .then((body: { game?: DailyEdgeGameDto; availability?: DailyEdgeGameAvailability | null } | null) => {
        if (!body?.game || body.game.id !== gameIdToLoad) return null;
        const normalized = normalizeCandidateGame(body.game, sport);
        setFootballGameDetails((current) => ({ ...current, [gameIdToLoad]: { game: normalized, original: body.game!, sourceLock, asOf: detailAsOf } }));
        if (body.availability) {
          setAvailability((current) => ({ ...current, [gameIdToLoad]: body.availability! }));
        }
        return normalized;
      })
      .catch(() => null)
      .finally(() => footballDetailRequests.current.delete(requestKey));
    footballDetailRequests.current.set(requestKey, request);
    return request;
  }

  function prefetchGameDetail(next: DailyEdgeGameDto) {
    void loadFootballGameDetail(next.id);
  }

  async function selectGame(next: DailyEdgeGameDto, nextMarket: MarketKey = primaryMarket(next)) {
    const requestId = ++footballSelectionRequest.current;
    const needsDetail = (sport === "cfb" || sport === "nfl" || sport === "cbb") && deferredFootballGames.has(next.id) && !hasCurrentDetail(next.id);
    setFootballReaderRequest(needsDetail ? { gameId: next.id, status: "loading" } : null);
    // A tap opens the reader immediately; deferred evidence must not hold the
    // interaction hostage or make a second tap necessary.
    setGameId(next.id);
    setSelectedCbbScheduleId(null);
    setMarketKey(nextMarket);
    setReaderOpen(true);
    setDeepOpen(false);
    setDeepView("case");
    if (!embeddedSample) replaceReaderUrl(sport, next.id, nextMarket);
    if (isMobileViewport() && !(embeddedSample && readerBody)) setMobileSheetOpen(true);
    else scrollReaderIntoView();
    if (!needsDetail) return;
    const detailed = await loadFootballGameDetail(next.id);
    if (requestId !== footballSelectionRequest.current) return;
    setFootballReaderRequest(detailed ? null : { gameId: next.id, status: "failed" });
  }

  function selectCbbScheduledGame(next: CbbRollingScheduleDto["games"][number]) {
    setSelectedCbbScheduleId(next.externalId);
    setReaderOpen(true);
    setMobileSheetOpen(false);
    setDeepOpen(false);
    if (!embeddedSample) {
      const params = new URLSearchParams(window.location.search);
      params.delete("game");
      params.delete("market");
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    }
    scrollReaderIntoView();
  }

  function selectMarket(nextMarket: MarketKey) {
    setMarketKey(nextMarket);
    setDeepOpen(false);
    if (!embeddedSample) replaceReaderUrl(sport, selectedGame.id, nextMarket);
  }

  function selectAdjacentGame(direction: -1 | 1) {
    const index = scopedGames.findIndex((candidate) => candidate.id === selectedGame.id);
    const next = scopedGames[index + direction];
    if (!next) return;
    void selectGame(next, marketKey);
  }

  function collapseReader() {
    footballSelectionRequest.current += 1;
    setFootballReaderRequest(null);
    setReaderOpen(false);
    setMobileSheetOpen(false);
    setDeepOpen(false);
    const params = new URLSearchParams(window.location.search);
    params.delete("game");
    params.delete("market");
    if (!embeddedSample) window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }

  function changeCfbBoardScope(next: CfbBoardScope) {
    footballSelectionRequest.current += 1;
    setCfbBoardScope(next);
    const nextGames = selectCfbBoardGames(displaySnapshot.games, sport, next);
    if (nextGames.length === 0 || nextGames.some((candidate) => candidate.id === selectedGame.id)) return;
    const first = nextGames[0]!;
    setGameId(first.id);
    setMarketKey(primaryMarket(first));
    setReaderOpen(autoOpen);
    setMobileSheetOpen(autoOpenMobile);
    setDeepOpen(false);
  }

  function changeCbbBoardDate(next: string) {
    if (next === cbbBoardDate) return;
    const nextGames = cbbAnalyzedGamesForDate(displaySnapshot.games, next);
    setCbbBoardDate(next);
    setSelectedCbbScheduleId(null);
    setGameId(nextGames[0]?.id ?? "");
    setMarketKey(nextGames[0] ? primaryMarket(nextGames[0]) : "moneyline");
    setReaderOpen(autoOpen);
    setMobileSheetOpen(autoOpenMobile);
    setDeepOpen(false);
    if (!embeddedSample) {
      const params = new URLSearchParams(window.location.search);
      params.delete("game");
      params.delete("market");
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    }
  }

  const scopedGameIndex = scopedGames.findIndex((candidate) => candidate.id === game.id);
  const cfbScopeControl = sport === "cfb"
    ? {
        active: cfbBoardScope,
        fbsCount: selectCfbBoardGames(displaySnapshot.games, sport, "fbs").length,
        divisionICount: displaySnapshot.games.length,
        onChange: changeCfbBoardScope,
      }
    : undefined;

  return (
    <div className="space-y-5 pb-16">
      <SlateHeader snapshot={displaySnapshot} sport={sport} onSportChange={switchSport} onSportPrefetch={prefetchSport} sample={embeddedSample} soccerCompetition={soccerCompetition} weeklySlate={renderedWeeklySlate} cbbBoardDate={cbbBoardDate} reviewMode={reviewMode} activePreviewSports={activePreviewSports} sportActivity={sportActivity} />

      {sport === "cbb" && cbbDays.length > 0 ? <CbbDateNavigation days={cbbDays} selectedDate={cbbBoardDate} onChange={changeCbbBoardDate} /> : null}

      {displaySnapshot.uclBoardContinuity ? <p role="status" className="rounded-lg border border-amber-300/15 bg-amber-400/[0.04] px-4 py-3 text-xs text-amber-100/80">Last published {formatTimestamp(displaySnapshot.uclBoardContinuity.capturedAt)} · Forecast and market refresh delayed. Prices and play grades below retain their saved observation times.</p> : null}

      <div ref={readerRef} className={selectedCbbSchedule || embeddedSample && !!readerBody ? "scroll-mt-4" : "hidden scroll-mt-4 sm:block"}>
        {selectedCbbSchedule ? <CbbScheduledReader game={selectedCbbSchedule} /> : readerOpen ? <div>
          <ReaderSurface originalGame={originalGame} developmentReaderHeader={readerHeader} developmentReaderBody={readerBody} game={game} market={market} marketKey={marketKey} sport={sport} history={history} pitcherFirstInningHistory={pitcherFirstInningHistory} availability={availability[game.id] ?? null} sample={sample} setSample={setSample} deepOpen={deepOpen} setDeepOpen={setDeepOpen} deepView={deepView} setDeepView={setDeepView} setMarket={selectMarket} onCollapse={collapseReader} index={scopedGameIndex} total={scopedGames.length} illustrativeSample={embeddedSample} detailState={readerDetailState} onRetryDetail={() => void selectGame(game, marketKey)} />
        </div> : <CollapsedReader game={game} market={market} marketKey={marketKey} sport={sport} onOpen={() => selectGame(game, marketKey)} onOpenMarket={(nextMarket) => selectGame(game, nextMarket)} index={scopedGameIndex} total={scopedGames.length} />}
      </div>

      <EdgeBoard cardPresentation={cardBody} key={sport === "cbb" ? cbbBoardDate : "current"} games={scopedGames} sport={sport} activeId={selectedCbbScheduleId === null ? game.id : ""} activeMarket={marketKey} selectGame={selectGame} prefetchGameDetail={prefetchGameDetail} groupByDay={Boolean(renderedWeeklySlate) || sport === "cbb" || !!readerBody && !embeddedSample} cfbScopeControl={cfbScopeControl} marketingSample={embeddedSample} cbbScheduledGames={cbbDailySchedule?.games} activeCbbScheduledId={selectedCbbScheduleId} selectCbbScheduledGame={selectCbbScheduledGame} />

      {sport === "nba" && displaySnapshot.nbaRollingSchedule?.games.length ? (
        <BasketballRollingSchedule schedule={displaySnapshot.nbaRollingSchedule} sport="nba" />
      ) : null}

      {mobileSheetOpen ? (
        <MobileReaderSheet originalGame={originalGame} developmentReaderHeader={readerHeader} developmentReaderBody={readerBody} game={game} market={market} marketKey={marketKey} sport={sport} history={history} pitcherFirstInningHistory={pitcherFirstInningHistory} availability={availability[game.id] ?? null} sample={sample} setSample={setSample} deepOpen={deepOpen} setDeepOpen={setDeepOpen} deepView={deepView} setDeepView={setDeepView} setMarket={selectMarket} onClose={collapseReader} onSportChange={switchSport} onSportPrefetch={prefetchSport} activePreviewSports={activePreviewSports} sportActivity={sportActivity} soccerCompetition={soccerCompetition} onPrev={scopedGameIndex > 0 ? () => selectAdjacentGame(-1) : null} onNext={scopedGameIndex < scopedGames.length - 1 ? () => selectAdjacentGame(1) : null} index={scopedGameIndex} total={scopedGames.length} illustrativeSample={embeddedSample} detailState={readerDetailState} onRetryDetail={() => void selectGame(game, marketKey)} />
      ) : null}

      {reviewMode ? <p className="text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-700">
        Development-only read · {freshContractRead ? "fresh read-only contract assembly" : "real stored snapshot"} and completed-game history · no writers or refresh jobs invoked
      </p> : null}
    </div>
  );
}

function normalizeCandidatePicks(snapshot: DailyEdgeResponse, sport: Sport): DailyEdgeResponse {
  const games = snapshot.games.map((game) => normalizeCandidateGame(game, sport));
  return { ...snapshot, games };
}

function normalizeCandidateGame(game: DailyEdgeGameDto, sport: Sport): DailyEdgeGameDto {
  const normalized = {
    ...game,
    markets: {
      moneyline: presentDailyEdgeOperationalNoPlay(game.markets.moneyline, game.holdReason),
      total: presentDailyEdgeOperationalNoPlay(game.markets.total, game.holdReason),
      first_inning: presentDailyEdgeOperationalNoPlay(game.markets.first_inning, game.holdReason),
    },
  };
  if (sport !== "soccer" && sport !== "ucl") return normalized;
  return {
    ...normalized,
    markets: {
      ...normalized.markets,
      moneyline: { ...normalized.markets.moneyline, pick: normalizeSoccerPick(normalized.markets.moneyline.pick, normalized) },
      total: { ...normalized.markets.total, pick: normalizeSoccerSide(normalized.markets.total.pick) },
      first_inning: { ...normalized.markets.first_inning, pick: normalizeSoccerSide(normalized.markets.first_inning.pick) },
    },
  };
}

function normalizeSoccerPick(pick: string | null, game: DailyEdgeGameDto): string | null {
  const normalized = pick?.trim().toLowerCase();
  if (normalized === "home") return game.homeTeam;
  if (normalized === "away") return game.awayTeam;
  if (normalized === "draw") return "Draw";
  return normalizeSoccerSide(pick);
}

function normalizeSoccerSide(pick: string | null): string | null {
  if (!pick) return pick;
  return pick.replace(/^over\b/i, "Over").replace(/^under\b/i, "Under").replace(/^yes$/i, "Yes").replace(/^no$/i, "No");
}

type ReaderSurfaceProps = {
  originalGame?: DailyEdgeGameDto;
  developmentReaderHeader?: DevelopmentReaderBody;
  developmentReaderBody?: DevelopmentReaderBody;
  game: DailyEdgeGameDto;
  market: MarketEdgeDto;
  marketKey: MarketKey;
  sport: Sport;
  history: PreviewHistoryByTeam;
  pitcherFirstInningHistory: PreviewPitcherFirstInningByGame;
  availability: DailyEdgeGameAvailability | null;
  sample: 5 | 10;
  setSample: (sample: 5 | 10) => void;
  deepOpen: boolean;
  setDeepOpen: (open: boolean) => void;
  deepView: DeepView;
  setDeepView: (view: DeepView) => void;
  setMarket: (market: MarketKey) => void;
  onCollapse?: () => void;
  index: number;
  total: number;
  illustrativeSample: boolean;
  detailState?: "loading" | "failed" | null;
  onRetryDetail?: () => void;
};

function memberTeamName(game: DailyEdgeGameDto, side: "away" | "home", sport: Sport): string {
  const abbreviation = side === "away" ? game.awayTeam : game.homeTeam;
  if (sport !== "nfl" && sport !== "cfb" && sport !== "cbb" && !isUclGame(game)) return abbreviation;
  return (side === "away" ? game.awayTeamDisplayName : game.homeTeamDisplayName) ?? abbreviation;
}

function isUclGame(game: DailyEdgeGameDto): boolean {
  return game.soccerCompetitionContext?.competition === "uefa_champions_league" || game.id.startsWith("soccer-ucl-");
}

function DailyEdgeGameStartTime({ game, className, fallback }: { game: DailyEdgeGameDto; className?: string; fallback?: string }) {
  return <LocalTime value={game.gameStartAt} style={isUclGame(game) || game.sport === "cbb" ? "date-time" : "time"} fallback={fallback ?? game.gameTime} className={className} />;
}

function memberTeamColor(game: DailyEdgeGameDto, side: "away" | "home", sport: Sport): string {
  const abbreviation = side === "away" ? game.awayTeam : game.homeTeam;
  const supplied = side === "away" ? game.awayTeamPrimaryColor : game.homeTeamPrimaryColor;
  if (supplied) return supplied;
  if (game.soccerCompetitionContext?.competition === "uefa_champions_league") {
    return uclTeamAsset(abbreviation)?.primaryColor ?? "#6D28D9";
  }
  return teamPrimaryColor(abbreviation, sport);
}

function MatchupColorAccent({ game, sport }: { game: DailyEdgeGameDto; sport: Sport }) {
  const awayColor = memberTeamColor(game, "away", sport);
  const homeColor = memberTeamColor(game, "home", sport);
  return (
    <div
      aria-hidden="true"
      className="h-[3px] w-full shrink-0"
      style={{ background: `linear-gradient(to right, ${awayColor} 0%, ${awayColor} 28%, rgba(255,255,255,0.06) 50%, ${homeColor} 72%, ${homeColor} 100%)` }}
    />
  );
}

function memberTeamLogo(game: DailyEdgeGameDto, side: "away" | "home"): string | null {
  const abbreviation = side === "away" ? game.awayTeam : game.homeTeam;
  const supplied = side === "away" ? game.awayTeamLogo : game.homeTeamLogo;
  if (supplied) return supplied;
  if (game.sport === "cfb") return cfbTeamIdentity(abbreviation)?.logoUrl ?? null;
  return game.soccerCompetitionContext?.competition === "uefa_champions_league"
    ? uclTeamLogo(abbreviation)
    : null;
}

function CompactMatchupIdentity({ game, sport, brandedTeams=false }: { game: DailyEdgeGameDto; sport: Sport; brandedTeams?:boolean }) {
  const logoFor=(side:"away"|"home")=>brandedTeams?readerTeamLogo(game,sport,side):memberTeamLogo(game,side);
  const ucl = isUclGame(game);
  if (sport !== "cfb" && sport !== "cbb" && !ucl) {
    return <div className="flex items-center gap-2"><TeamLogo key={brandedTeams?`${game.id}:away:${logoFor("away")}`:undefined} src={logoFor("away")} label={game.awayTeam} sport={sport} primaryColor={memberTeamColor(game, "away", sport)} /><strong className="text-sm text-white">{game.awayTeam}</strong><span className="text-[9px] text-gray-700">@</span><strong className="text-sm text-white">{game.homeTeam}</strong><TeamLogo key={brandedTeams?`${game.id}:home:${logoFor("home")}`:undefined} src={logoFor("home")} label={game.homeTeam} sport={sport} primaryColor={memberTeamColor(game, "home", sport)} /></div>;
  }
  const side = (role: "away" | "home") => {
    const abbreviation = role === "away" ? game.awayTeam : game.homeTeam;
    const logo = logoFor(role);
    const fullName = memberTeamName(game, role, sport);
    const identity = ucl
      ? <span className={`block min-w-0 flex-1 overflow-hidden ${role === "home" ? "text-right" : ""}`}><strong className="block text-[12px] font-black uppercase tracking-[0.08em] text-white">{abbreviation}</strong><span className="mt-0.5 block break-words text-[9px] font-semibold leading-3 text-gray-400 [overflow-wrap:anywhere]" title={fullName}>{fullName}</span><span className="mt-0.5 block text-[7px] font-black uppercase tracking-[0.13em] text-gray-600">{role === "away" ? "Away" : "Home"}</span></span>
      : <span className={`block min-w-0 flex-1 overflow-hidden ${role === "home" ? "text-right" : ""}`}><strong className={sport === "cbb" ? "line-clamp-2 break-normal text-[11px] leading-3.5 text-white [overflow-wrap:normal] sm:text-[12px] sm:leading-4" : "line-clamp-2 break-words text-[11px] leading-3.5 text-white [overflow-wrap:anywhere] sm:text-[12px] sm:leading-4"} title={fullName}>{fullName}</strong><span className="block truncate text-[8px] font-black uppercase tracking-[0.13em] text-gray-500">{abbreviation}{role === "away" ? " · Away" : " · Home"}</span></span>;
    return role === "away"
      ? <div className="flex min-w-0 items-center gap-2 overflow-hidden"><TeamLogo key={brandedTeams?`${game.id}:${role}:${logo}`:undefined} src={logo} label={abbreviation} sport={sport} primaryColor={memberTeamColor(game, role, sport)} />{identity}</div>
      : <div className="flex min-w-0 items-center justify-end gap-2 overflow-hidden text-right">{identity}<TeamLogo key={brandedTeams?`${game.id}:${role}:${logo}`:undefined} src={logo} label={abbreviation} sport={sport} primaryColor={memberTeamColor(game, role, sport)} /></div>;
  };
  return <div className={`grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 ${sport === "cbb" ? "w-full basis-full" : ""}`} aria-label={`${memberTeamName(game, "away", sport)} at ${memberTeamName(game, "home", sport)}`}>{side("away")}<span className="text-[9px] font-black text-gray-700">@</span>{side("home")}</div>;
}

function CollapsedReader({ game, market, marketKey, sport, onOpen, onOpenMarket, index, total }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: Sport; onOpen: () => void; onOpenMarket: (market: MarketKey) => void; index: number; total: number }) {
  const footballOutcome = sport === "nfl" || sport === "cfb" ? footballOutcomeContext(game) : null;
  const footballBetGrade = footballOutcome ? nflSelectedBetGrade(market) : null;
  return (
    <section aria-label="Selected Edge collapsed reader" className="overflow-hidden rounded-2xl border border-violet-400/35 bg-gradient-to-b from-violet-500/[0.06] via-[#100e18] to-[#0d0c13] shadow-[0_12px_42px_-24px_rgba(124,58,237,0.75),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {isUclGame(game) ? <MatchupColorAccent game={game} sport={sport} /> : null}
      <div className="border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-4 w-1 shrink-0 rounded-full bg-violet-400" />
            <p className="shrink-0 text-[9px] font-black uppercase tracking-[0.2em] text-violet-200">Selected Edge</p>
            <span className="hidden truncate text-[9px] text-gray-500 sm:inline">Compact read · click any game or market below to open the full reader.</span>
          </div>
          <button type="button" onClick={onOpen} aria-label="Expand full read" className="shrink-0 rounded-full border border-violet-400/45 bg-violet-500/[0.15] px-3 py-1.5 text-[8px] font-black uppercase tracking-[0.13em] text-violet-100 transition hover:border-violet-300/70 hover:bg-violet-500/[0.25]">Expand full read ↓</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CompactMatchupIdentity game={game} sport={sport} />
          <VerdictBadge market={market} />
          <DailyEdgeGameStartTime game={game} className="text-[9px] text-gray-600" />
          <LockBadge lockState={game.lockState} lockedAt={game.lockedAt} scheduledLockAt={game.scheduledLockAt} className="font-black uppercase tracking-wider text-emerald-300" />
          <span className="ml-auto text-[8px] font-black uppercase tracking-wider text-gray-600">{index + 1} / {total}</span>
        </div>
      </div>
      <MarketStrip game={game} sport={sport} active={marketKey} setActive={onOpenMarket} />
      <button type="button" onClick={onOpen} className="grid w-full gap-3 border-t border-white/[0.06] px-4 py-3 text-left transition hover:bg-white/[0.025] sm:grid-cols-[0.8fr_0.7fr_1.5fr] sm:px-5">
        <div>
          <p className="text-[7px] font-black uppercase tracking-[0.15em] text-gray-600">{footballOutcome ? "Outcome forecast" : "Pick"}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <strong className="text-base font-black text-white">{footballOutcome?.winner ?? dailyEdgeOutcomeForecastLabel({ game, market, marketKey, sport })}</strong>
            {footballOutcome && footballBetGrade ? <span className={`text-[7px] font-bold uppercase tracking-wider ${footballBetGrade.className}`}>Bet grade {footballBetGrade.label}</span> : <><span className="font-mono text-[10px] font-black text-gray-500">{formatAmerican(currentDisplayedPrice(market))}</span>{market.currentPriceSportsbook ? <span className="text-[7px] font-bold text-gray-600">{formatSportsbook(market.currentPriceSportsbook)}</span> : null}</>}
          </div>
        </div>
        <div>
          <p className="text-[7px] font-black uppercase tracking-[0.15em] text-gray-600">{footballOutcome ? "Win probability" : "Model"}</p>
          <strong className="mt-1 block text-base font-black text-white">{footballOutcome ? formatProbability(footballOutcome.probability) : formatProbability(market.modelProb)}</strong>
        </div>
        <div className="min-w-0">
          <p className="text-[7px] font-black uppercase tracking-[0.15em] text-gray-600">Quick take</p>
          <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-400">{footballOutcome && footballBetGrade ? `The discrete football model favors ${footballOutcome.winner}. The exact-price ${marketLabelFor(marketKey, sport)} Bet grade is ${footballBetGrade.label}.` : currentAwareGuidedGuide(market, game.decisionLine)}</p>
        </div>
      </button>
    </section>
  );
}

function ReaderDetailPending({ state, onRetry }: { state: "loading" | "failed"; onRetry?: () => void }) {
  return <div className="space-y-3 p-5" role="status" aria-live="polite" aria-busy={state === "loading"}>
    <p className="text-sm font-bold text-gray-200">{state === "loading" ? "Loading game analysis…" : "The full analysis could not be loaded."}</p>
    {state === "loading" ? <><p className="text-xs text-gray-400">Your game is open. Market evidence and matchup details are loading.</p><div aria-hidden="true" className="h-28 animate-pulse rounded-xl bg-white/[0.04]" /></> : <button type="button" onClick={onRetry} className="min-h-11 rounded-lg border border-violet-400/40 bg-violet-500/10 px-4 text-sm font-bold text-violet-100">Retry analysis</button>}
  </div>;
}

function ReaderSurface({ originalGame, game, market, marketKey, sport, history, pitcherFirstInningHistory, availability, sample, setSample, deepOpen, setDeepOpen, deepView, setDeepView, setMarket, onCollapse, index, total, illustrativeSample, detailState, onRetryDetail, developmentReaderBody, developmentReaderHeader }: ReaderSurfaceProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-violet-400/30 bg-[#100e18] shadow-[0_0_0_1px_rgba(124,58,237,0.10),0_24px_90px_-48px_rgba(124,58,237,0.95)]">
      {isUclGame(game) ? <MatchupColorAccent game={game} sport={sport} /> : null}
      <ReaderHeader game={developmentReaderBody?(originalGame??game):game} market={developmentReaderBody?(originalGame??game).markets[marketKey]:market} sport={sport} onCollapse={onCollapse} index={index} total={total} brandedTeams={!!developmentReaderBody} />
      {developmentReaderHeader?.({game:originalGame??game,marketKey,sport,variant:"desktop"})}
      <MarketStrip game={developmentReaderBody?(originalGame??game):game} sport={sport} active={marketKey} setActive={setMarket} gradeLabels={!!developmentReaderBody} />
      {detailState ? <ReaderDetailPending state={detailState} onRetry={onRetryDetail} /> : developmentReaderBody ? developmentReaderBody({ game:originalGame??game, marketKey, sport, variant: "desktop" }) : <>
      <ReaderEvidence game={game} market={market} marketKey={marketKey} sport={sport} history={history} pitcherFirstInningHistory={pitcherFirstInningHistory} availability={availability} sample={sample} illustrativeSample={illustrativeSample} />
      <DeepResearchToggle open={deepOpen} setOpen={setDeepOpen} market={market} marketKey={marketKey} game={game} illustrativeSample={illustrativeSample} />
      {deepOpen ? <DeepResearch game={game} market={market} marketKey={marketKey} sport={sport} history={history} sample={sample} setSample={setSample} view={deepView} setView={setDeepView} illustrativeSample={illustrativeSample} /> : null}
      </>}
    </section>
  );
}

function ReaderEvidence({ game, market, marketKey, sport, history, pitcherFirstInningHistory, availability, sample, illustrativeSample }: Pick<ReaderSurfaceProps, "game" | "market" | "marketKey" | "sport" | "history" | "pitcherFirstInningHistory" | "availability" | "sample" | "illustrativeSample">) {
  const firstInningMode = marketKey === "first_inning" && sport === "mlb";
  const soccerLayout = sport === "soccer";
  return (
    <>
      <div className={soccerLayout ? "grid items-start gap-3 border-t border-white/[0.07] bg-black/10 p-3 lg:grid-cols-[0.96fr_1.08fr_1.06fr] sm:p-4" : "grid lg:grid-cols-[1fr_1.28fr_1fr] xl:grid-cols-[1.08fr_1.34fr_1.08fr]"}>
        <QuickRead game={game} market={market} marketKey={marketKey} sport={sport} illustrativeSample={illustrativeSample} />
        {firstInningMode ? <FirstInningIntelligence market={market} illustrativeSample={illustrativeSample} /> : <IntegratedEvidence game={game} market={market} marketKey={marketKey} sport={sport} availability={availability} illustrativeSample={illustrativeSample} />}
        <KeyStats game={game} market={market} marketKey={marketKey} history={history} sample={sample} sport={sport} availability={availability} illustrativeSample={illustrativeSample} />
      </div>
      {soccerLayout ? <div className="border-t border-white/[0.07] px-4 pb-5 sm:px-5 xl:px-6"><HistoryStatSummary game={game} market={market} marketKey={marketKey} history={history} sample={sample} sport={sport} wide illustrativeSample={illustrativeSample} /></div> : null}
      {firstInningMode ? <FirstInningRecentContext game={game} history={history} pitcherHistory={pitcherFirstInningHistory[game.id] ?? null} sample={sample} pick={market.pick} illustrativeSample={illustrativeSample} /> : null}
      <PredictionMarketPanel game={game} marketKey={marketKey} variant="desktop" illustrativeSample={illustrativeSample} />
    </>
  );
}

function SoccerDecisionSummary({ game, market, marketKey }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey }) {
  const probabilityGap = displayedProbabilityGap(market);
  const metric = (label: string, value: string) => <div className="min-w-0 rounded-lg border border-white/[0.07] bg-black/20 px-3 py-2.5"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">{label}</p><p className="mt-1 truncate text-sm font-black text-white">{value}</p></div>;
  return <section className="mt-3 rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.08] via-black/15 to-sky-500/[0.035] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2"><VerdictBadge market={market} large /><span className="text-[8px] font-black uppercase tracking-wider text-gray-600">Bet grade · exact-price decision</span></div><span className="text-[7px] font-black uppercase tracking-wider text-violet-200">Daily Edge read</span></div><div className="mt-3 flex items-end justify-between gap-3"><div><h3 className="text-2xl font-black tracking-tight text-white">{dailyEdgeOutcomeForecastLabel({ game, market, marketKey, sport: "soccer" })}</h3><p className="mt-1 text-[8px] text-gray-600">{game.awayTeam} at {game.homeTeam}</p></div><span className="text-right"><span className="block font-mono text-base font-black text-violet-100">{formatAmerican(currentDisplayedPrice(market))}</span><span className="block text-[7px] font-bold text-gray-600">{market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : "Sportsbook unavailable"}</span></span></div><div className="mt-3 grid grid-cols-2 gap-2">{metric("Outcome confidence", formatProbability(market.modelProb))}{metric("Market", formatMarketProbability(market))}{metric("Gap", probabilityGap === null ? "—" : `${probabilityGap > 0 ? "+" : ""}${probabilityGap.toFixed(1)} pp`)}{metric("Bet actionability", market.recommendationConfidence === null || market.recommendationConfidence === undefined ? "—" : `${market.recommendationConfidence.toFixed(0)}/100`)}</div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">Outcome confidence estimates the selected result. Bet grade evaluates that result at the exact offered price and market evidence; neither is a guarantee or automatic parlay recommendation.</p><div className="mt-3 grid gap-2"><div className="rounded-lg border border-emerald-400/15 bg-emerald-400/[0.035] p-3"><p className="text-[7px] font-black uppercase tracking-wider text-emerald-300">Why it rates</p><p className="mt-1.5 text-[9px] leading-relaxed text-gray-400">{currentAwareGuidedGuide(market, market.whyLine)}</p></div><div className="rounded-lg border border-amber-400/15 bg-amber-400/[0.035] p-3"><p className="text-[7px] font-black uppercase tracking-wider text-amber-300">Main risk</p><p className="mt-1.5 text-[9px] leading-relaxed text-gray-400">{displayRiskLine(market)}</p></div></div></section>;
}

// Hydrate URL-opened readers without accessing the DOM during server rendering.
const subscribeToReaderPortal = () => () => {};
const readerPortalTarget = () => document.body;
const serverReaderPortalTarget = () => null;

function MobileReaderMatchup({ game, sport, brandedTeams=false, compact=false }: { game: DailyEdgeGameDto; sport: Sport; brandedTeams?:boolean; compact?:boolean }) {
  return <div className="min-w-0" data-mobile-reader-matchup>
    <div className="flex min-w-0 items-center gap-2" aria-label={`${memberTeamName(game, "away", sport)} at ${memberTeamName(game, "home", sport)}`}>
      <TeamLogo key={brandedTeams?`${game.id}:away:${readerTeamLogo(game,sport,"away")}`:undefined} src={brandedTeams?readerTeamLogo(game,sport,"away") : memberTeamLogo(game,"away")} label={game.awayTeam} sport={sport} primaryColor={memberTeamColor(game, "away", sport)} compact />
      <strong className={`min-w-0 flex-1 font-black text-white ${sport === "cbb" ? "line-clamp-2 break-words text-[10px] leading-3" : "truncate text-sm"}`} title={memberTeamName(game, "away", sport)}>{sport === "cbb" ? memberTeamName(game, "away", sport) : game.awayTeam}</strong>
      <span className="shrink-0 text-[10px] text-gray-500">@</span>
      <strong className={`min-w-0 flex-1 font-black text-white ${sport === "cbb" ? "line-clamp-2 break-words text-[10px] leading-3" : "truncate text-sm"}`} title={memberTeamName(game, "home", sport)}>{sport === "cbb" ? memberTeamName(game, "home", sport) : game.homeTeam}</strong>
      <TeamLogo key={brandedTeams?`${game.id}:home:${readerTeamLogo(game,sport,"home")}`:undefined} src={brandedTeams?readerTeamLogo(game,sport,"home") : memberTeamLogo(game,"home")} label={game.homeTeam} sport={sport} primaryColor={memberTeamColor(game, "home", sport)} compact />
    </div>
    <div className={compact ? "hidden" : "mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px]"}>
      <DailyEdgeGameStartTime game={game} className="text-gray-400" />
      <LockBadge lockState={game.lockState} lockedAt={game.lockedAt} scheduledLockAt={game.scheduledLockAt} className="font-black uppercase tracking-wider text-emerald-300" />
    </div>
  </div>;
}

function MobileReaderFold({compact,children}:{compact:boolean;children:ReactNode}) {
  return <div data-reader-header-fold aria-hidden={compact} inert={compact} className={mobileHeaderMotionStyles.fold} style={{height:"calc(var(--reader-fold-height, 0px) * (1 - var(--reader-header-progress, 0)))",opacity:"calc(1 - var(--reader-header-progress, 0))"}}><div data-reader-header-fold-content>{children}</div></div>;
}

function MobileReaderMotionHeader({compact,children,scrollTarget}:{compact:boolean;children:ReactNode;scrollTarget?:HTMLDivElement|null}) {
  const frame=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const container=frame.current;if(!container)return;
    const folds=[...container.querySelectorAll<HTMLElement>("[data-reader-header-fold]")];
    let pendingFrame:number|null=null;
    const update=()=>{
      pendingFrame=null;
      const progress=scrollTarget?mobileHeaderProgress(scrollTarget.scrollTop,scrollTarget.scrollHeight,window.innerHeight):0;
      container.style.setProperty("--reader-header-progress",String(progress));
      container.dataset.mobileHeaderProgress=String(progress);
    };
    const measure=()=>{for(const fold of folds){const content=fold.querySelector<HTMLElement>("[data-reader-header-fold-content]");if(content)fold.style.setProperty("--reader-fold-height",`${content.getBoundingClientRect().height}px`)}update()};
    const schedule=()=>{if(pendingFrame===null)pendingFrame=requestAnimationFrame(update)};
    measure();
    if(compact&&folds.some(fold=>fold.contains(document.activeElement)))container.querySelector<HTMLButtonElement>('[aria-label="Close reader"]')?.focus({preventScroll:true});
    const observer=new ResizeObserver(measure);
    for(const fold of folds){const content=fold.querySelector<HTMLElement>("[data-reader-header-fold-content]");if(content)observer.observe(content)}
    scrollTarget?.addEventListener("scroll",schedule,{passive:true});
    return()=>{observer.disconnect();scrollTarget?.removeEventListener("scroll",schedule);if(pendingFrame!==null)cancelAnimationFrame(pendingFrame)};
  },[compact,scrollTarget]);
  return <div ref={frame} className={mobileHeaderMotionStyles.frame} data-mobile-reader-motion data-scroll-linked data-mobile-header-layer="single">{children}</div>;
}

function MobileReaderSheet({ onClose, onSportChange, onSportPrefetch, activePreviewSports, sportActivity, soccerCompetition, onPrev, onNext, ...reader }: ReaderSurfaceProps & { onClose: () => void; onSportChange: (sport: Sport) => void; onSportPrefetch: (sport: Sport) => void; activePreviewSports: Sport[]; sportActivity: DailyEdgeSportActivityMap; soccerCompetition?: SoccerCompetitionPreview; onPrev: (() => void) | null; onNext: (() => void) | null }) {
  const portalTarget = useSyncExternalStore(subscribeToReaderPortal, readerPortalTarget, serverReaderPortalTarget);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [scrollElement,setScrollElement] = useState<HTMLDivElement|null>(null);
  const [compactTop, setCompactTop] = useState(false);
  const collapsible = Boolean(reader.developmentReaderBody);
  const compact = collapsible && compactTop;

  useEffect(() => {
    if (!portalTarget || !window.matchMedia("(max-width: 639px)").matches) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [portalTarget]);

  useEffect(() => {
    const phoneViewport = window.matchMedia("(max-width: 639px)");
    let previousOverflow: string | null = null;

    function syncBodyScrollLock() {
      if (phoneViewport.matches && previousOverflow === null) {
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return;
      }
      if (!phoneViewport.matches && previousOverflow !== null) {
        document.body.style.overflow = previousOverflow;
        previousOverflow = null;
      }
    }

    syncBodyScrollLock();
    phoneViewport.addEventListener("change", syncBodyScrollLock);
    return () => {
      phoneViewport.removeEventListener("change", syncBodyScrollLock);
      if (previousOverflow !== null) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, []);

  const sportAvailability = previewSportAvailability(activePreviewSports, sportActivity, soccerCompetition, reader.sport, true);
  const readerSports = orderDailyEdgeSportKeys(ACTIVE_DAILY_EDGE_TOP_LEVEL_SPORT_KEYS, sportAvailability);

  const sportNavigation=(
      <nav aria-label="Reader sport switch" className="shrink-0 border-b border-violet-400/25 bg-[#100e18] px-4 py-2 shadow-[0_12px_35px_-24px_rgba(124,58,237,0.9)]">
        <SportSelector active={reader.sport} onChange={onSportChange} onPrefetch={onSportPrefetch} sports={readerSports} showCounts={false} showPendingState availability={sportAvailability} labelOverrides={{ soccer: "Soccer" }} density={reader.illustrativeSample ? "sample" : "compact"} activateOnPointerDown />
      </nav>
  );
  const previousNext=<div className="mt-2 flex items-center justify-between gap-2">
    <button type="button" onClick={onPrev ?? undefined} disabled={onPrev===null} className="rounded-full border border-violet-400/25 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-violet-100 disabled:border-white/[0.05] disabled:text-gray-700">← Prev</button>
    <span className="text-[9px] font-black uppercase tracking-wider text-gray-500">Game {reader.index+1} of {reader.total}</span>
    <button type="button" onClick={onNext ?? undefined} disabled={onNext===null} className="rounded-full border border-violet-400/25 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-violet-100 disabled:border-white/[0.05] disabled:text-gray-700">Next →</button>
  </div>;
  const header=(smallHeader:boolean,folding=false)=><>
        <div className={smallHeader ? "shrink-0 border-b border-white/[0.07] bg-[#100e18] px-3 py-1" : "shrink-0 border-b border-white/[0.07] bg-[#100e18] px-3 pb-2 pt-3"}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <MobileReaderMatchup game={reader.developmentReaderBody?(reader.originalGame??reader.game):reader.game} sport={reader.sport} brandedTeams={!!reader.developmentReaderBody} compact={smallHeader||folding} />
            <button ref={smallHeader ? undefined : closeRef} type="button" onClick={onClose} aria-label="Close reader" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/[0.08] text-2xl text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"><span aria-hidden="true">×</span></button>
          </div>
          {folding?<MobileReaderFold compact={compact}><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px]"><DailyEdgeGameStartTime game={reader.originalGame??reader.game} className="text-gray-400"/><LockBadge lockState={reader.game.lockState} lockedAt={reader.game.lockedAt} scheduledLockAt={reader.game.scheduledLockAt} className="font-black uppercase tracking-wider text-emerald-300"/></div>{previousNext}</MobileReaderFold>:smallHeader?null:previousNext}
        </div>
        <div className={folding?"shrink-0 [&_[data-reader-projection]]:py-2 [&_[data-reader-projection]_b]:text-2xl":smallHeader ? "shrink-0 [&_[data-reader-projection]]:py-1 [&_[data-reader-projection]>span]:sr-only [&_[data-reader-projection]_b]:text-lg" : "shrink-0"}>{reader.developmentReaderHeader?.({game:reader.originalGame??reader.game,marketKey:reader.marketKey,sport:reader.sport,variant:"mobile"})}</div>
        <div className="shrink-0"><MarketStrip compact={smallHeader} scrollLinked={folding} gradeLabels={!!reader.developmentReaderBody} game={reader.developmentReaderBody?(reader.originalGame??reader.game):reader.game} sport={reader.sport} active={reader.marketKey} setActive={reader.setMarket} /></div>
  </>;

  if (!portalTarget) return null;

  return createPortal(
    <div className="fixed left-0 top-0 z-[110] m-0 flex h-dvh w-dvw min-h-0 flex-col overflow-hidden bg-[#0a0910] pt-[env(safe-area-inset-top)] sm:hidden" role="dialog" aria-modal="true" data-reader-header-compact={collapsible ? compact : undefined} aria-label={`${reader.game.awayTeam} at ${reader.game.homeTeam} analysis`}>
      {!collapsible?sportNavigation:null}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-2xl border-t border-violet-400/35 bg-[#0a0910] shadow-[0_-24px_80px_-35px_rgba(124,58,237,0.85)]">
        {collapsible?<MobileReaderMotionHeader compact={compact} scrollTarget={scrollElement}><MobileReaderFold compact={compact}>{sportNavigation}</MobileReaderFold>{header(false,true)}</MobileReaderMotionHeader>:header(false)}
        <div ref={setScrollElement} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain scroll-pt-[88px] pb-[env(safe-area-inset-bottom)] [overflow-anchor:none]" data-reader-scroll-body role={collapsible ? "region" : undefined} aria-label={collapsible ? "Reader details" : undefined} tabIndex={collapsible ? 0 : undefined} onScroll={collapsible ? event => {
          const {scrollTop,scrollHeight}=event.currentTarget;
          setCompactTop(previous=>mobileHeaderShouldCompact(previous,scrollTop,scrollHeight,window.innerHeight));
        } : undefined}>
          {reader.detailState ? <ReaderDetailPending state={reader.detailState} onRetry={reader.onRetryDetail} /> : reader.developmentReaderBody ? reader.developmentReaderBody({ game: reader.originalGame??reader.game, marketKey: reader.marketKey, sport: reader.sport, variant: "mobile" }) : <>
          <ReaderEvidence game={reader.game} market={reader.market} marketKey={reader.marketKey} sport={reader.sport} history={reader.history} pitcherFirstInningHistory={reader.pitcherFirstInningHistory} availability={reader.availability} sample={reader.sample} illustrativeSample={reader.illustrativeSample} />
          <DeepResearchToggle open={reader.deepOpen} setOpen={reader.setDeepOpen} market={reader.market} marketKey={reader.marketKey} game={reader.game} illustrativeSample={reader.illustrativeSample} />
          {reader.deepOpen ? <DeepResearch game={reader.game} market={reader.market} marketKey={reader.marketKey} sport={reader.sport} history={reader.history} sample={reader.sample} setSample={reader.setSample} view={reader.deepView} setView={reader.setDeepView} illustrativeSample={reader.illustrativeSample} /> : null}
          </>}
        </div>
      </div>
    </div>,
    portalTarget,
  );
}

function replaceReaderUrl(sport: Sport, gameId: string, market: MarketKey) {
  window.history.replaceState(
    null,
    "",
    buildReaderUrl(window.location.pathname, window.location.search, sport, gameId, market),
  );
}

function SlateHeader({ snapshot, sport, onSportChange, onSportPrefetch, sample = false, soccerCompetition, weeklySlate, cbbBoardDate, reviewMode = true, activePreviewSports = [], sportActivity = {} }: { snapshot: DailyEdgeResponse; sport: Sport; onSportChange: (sport: Sport) => void; onSportPrefetch: (sport: Sport) => void; sample?: boolean; soccerCompetition?: SoccerCompetitionPreview; weeklySlate?: WeeklySlatePreview; cbbBoardDate?: string; reviewMode?: boolean; activePreviewSports?: Sport[]; sportActivity?: DailyEdgeSportActivityMap }) {
  const displaySport = soccerCompetition?.label ?? sportLabel(sport);
  const nbaScheduleOnlyCount = sport === "nba" ? snapshot.nbaRollingSchedule?.games.length ?? 0 : 0;
  const cbbDay = sport === "cbb" ? cbbSlateDays(snapshot).find((day) => day.date === cbbBoardDate) : undefined;
  const displayGameCount = sport === "cbb" ? (cbbDay?.analyzed ?? 0) + (cbbDay?.scheduled ?? 0)
    : weeklySlate?.displayGameCount ?? snapshot.games.length + nbaScheduleOnlyCount;
  const displayAsOf = weeklySlate?.asOf ?? snapshot.as_of;
  const sportAvailability = previewSportAvailability(activePreviewSports, sportActivity, soccerCompetition, sport, displayGameCount > 0);
  const orderedSports = orderDailyEdgeSportKeys(DAILY_EDGE_TOP_LEVEL_SPORT_KEYS, sportAvailability)
    .filter((candidate) => !sample || activePreviewSports.length === 0 || activePreviewSports.includes(candidate));
  return (
    <div>
      <div className="flex flex-col gap-2 px-1 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[9px] font-black uppercase tracking-[0.2em] text-violet-300">OddSphere · {displaySport}</p><h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">Daily Edge</h1><p className="mt-1 text-xs text-gray-500">{sample ? "Sample slate" : sport === "cbb" ? cbbBoardDate ?? snapshot.date : snapshot.date} · {sport === "cbb" ? `${cbbDay?.analyzed ?? 0} analyzed` : `${displayGameCount} ${displaySport} ${sport === "nba" && nbaScheduleOnlyCount > 0 ? "games in the next 7 days" : displayGameCount === 1 ? "game" : "games"}`}{sample ? " · Interactive product preview" : ` · updated ${formatTimestamp(displayAsOf)}`}</p></div>
        <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-gray-600"><span className="text-gray-400">Update rhythm</span> · {weeklySlate?.cadenceLabel ?? (weeklySlate ? "30-minute board" : "hourly board")} · separate market feeds · minute lock checks</p>
      </div>
      <div className="mt-5"><SportSelector active={sport} onChange={onSportChange} onPrefetch={onSportPrefetch} sports={orderedSports} showCounts={false} showPendingState availability={sportAvailability} labelOverrides={{ soccer: "Soccer" }} density={sample ? "sample" : "default"} /></div>
      {sport === "soccer" && soccerCompetition ? <SoccerCompetitionBar developmentDestinations={soccerCompetition.developmentDestinations} active={soccerCompetition.active} reviewMode={reviewMode} hasGames={snapshot.games.length > 0} eplAvailable={soccerCompetition.eplAvailable !== false} uclAvailable={soccerCompetition.uclAvailable === true} /> : null}
      {weeklySlate ? <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"><p className="min-w-0 text-[9px] font-black uppercase tracking-[0.15em] text-gray-400">{weeklySlate.label}</p><div className="flex shrink-0 gap-2">{weeklySlate.previousHref ? <Link href={weeklySlate.previousHref} className="rounded-md border border-white/[0.08] px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider text-gray-400 hover:text-white">← Previous</Link> : null}{weeklySlate.nextHref ? <Link href={weeklySlate.nextHref} className="rounded-md border border-white/[0.08] px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider text-gray-400 hover:text-white">Next →</Link> : null}</div></div> : null}
    </div>
  );
}

function previewSportAvailability(activePreviewSports: Sport[], sportActivity: DailyEdgeSportActivityMap, soccerCompetition?: SoccerCompetitionPreview, currentSport?: Sport, currentSlateHasGames?: boolean) {
  const withActiveSports = activePreviewSports.reduce(
    (availability, activeSport) => ({
      ...availability,
      [activeSport]: { isLive: true, statusLabel: "Active" },
    }),
    soccerCompetition?.active === "premier_league" || soccerCompetition?.active === "champions_league"
      ? { ...DAILY_EDGE_SPORT_AVAILABILITY, soccer: { isLive: true, statusLabel: "Active" } }
      : DAILY_EDGE_SPORT_AVAILABILITY,
  );
  const withBoardActivity = Object.entries(sportActivity).reduce(
    (availability, [activitySport, activity]) => ({
      ...availability,
      [activitySport]: {
        ...(availability[activitySport as Sport] ?? { isLive: true }),
        // A game-bearing published member artifact is the launch signal for
        // activity-gated models such as CBB. Empty/prelaunch reads preserve
        // the registry's disabled state instead of exposing a hidden board.
        isLive:
          activity && activity.gameCount > 0
            ? true
            : availability[activitySport as Sport]?.isLive ?? true,
        statusLabel: activity && activity.gameCount > 0 ? "Active" : "No games today",
      },
    }),
    withActiveSports,
  );
  if (!currentSport || currentSlateHasGames === undefined) return withBoardActivity;
  return {
    ...withBoardActivity,
    [currentSport]: {
      ...(withBoardActivity[currentSport] ?? { isLive: true }),
      statusLabel: currentSlateHasGames || currentSport === "soccer" && withBoardActivity.soccer?.statusLabel === "Active" ? "Active" : "No games today",
    },
  };
}

function SoccerCompetitionBar({ active, reviewMode, hasGames, eplAvailable, uclAvailable, developmentDestinations }: { developmentDestinations?: SoccerCompetitionPreview["developmentDestinations"]; active: SoccerCompetitionPreview["active"]; reviewMode: boolean; hasGames: boolean; eplAvailable: boolean; uclAvailable: boolean }) {
  const items = [
    { key: "premier_league", label: "Premier League", logo: "/league-logos/premier-league.svg", href: reviewMode ? "/dev/premier-league-preview" : "/lab/daily-edge?sport=soccer&league=epl", status: "Live board", dot: "bg-emerald-400" },
    { key: "champions_league", label: "Champions League", logo: "/league-logos/champions-league.svg", href: reviewMode ? "/dev/experience-preview?sport=ucl" : "/lab/daily-edge?sport=soccer&league=ucl", status: active === "champions_league" && !hasGames ? "Board unavailable" : "Match schedule", dot: active === "champions_league" && !hasGames ? "bg-gray-500" : "bg-emerald-400" },
    { key: "world_cup", label: "World Cup", logo: "/league-logos/world-cup.svg", href: reviewMode ? "/dev/experience-preview?sport=soccer&league=world-cup" : "/lab/daily-edge?sport=soccer&league=world-cup", status: "Offseason", dot: "bg-gray-600" },
  ].filter((item) => (item.key !== "premier_league" || eplAvailable) && (item.key !== "champions_league" || uclAvailable));
  return <nav aria-label="Soccer competitions" className="relative mt-3 rounded-2xl border border-violet-300/35 bg-gradient-to-br from-violet-500/[0.14] via-[#11101a] to-sky-500/[0.06] p-3 shadow-[0_18px_50px_-38px_rgba(167,139,250,0.9)] sm:p-4"><span className="absolute -top-2 left-6 h-3 w-3 rotate-45 border-l border-t border-violet-300/35 bg-[#161321]" /><div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2.5"><span className="flex h-7 w-7 items-center justify-center rounded-full border border-violet-300/30 bg-violet-400/15 text-[10px] font-black text-violet-100">2</span><div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-white">Choose a soccer competition</p><p className="mt-0.5 text-[9px] text-gray-400">Soccer is selected above. Pick the league or tournament you want to view.</p></div></div><span className="rounded-full border border-violet-300/20 bg-violet-400/[0.08] px-3 py-1 text-[8px] font-black uppercase tracking-wider text-violet-100">Viewing · {items.find((item) => item.key === active)?.label}</span></div><div role="tablist" aria-label="Soccer competition" className="grid gap-2 sm:grid-cols-3">{items.map((item) => { const selected = active === item.key; return <Link key={item.key} role="tab" href={process.env.NODE_ENV === "development" ? developmentDestinations?.[item.key as SoccerCompetitionPreview["active"]] ?? item.href : item.href} aria-selected={selected} aria-current={selected ? "page" : undefined} className={`group rounded-xl border p-3.5 transition ${selected ? "border-violet-300 bg-violet-500/25 text-white shadow-[inset_0_0_0_1px_rgba(196,181,253,0.18),0_8px_24px_-16px_rgba(167,139,250,1)]" : "border-white/[0.10] bg-black/30 text-gray-300 hover:border-violet-300/40 hover:bg-violet-400/[0.08] hover:text-white"}`}><div className="flex items-center gap-3"><span className={`flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border px-1.5 ${selected ? "border-violet-200/40 bg-violet-100/10" : "border-white/[0.08] bg-white/[0.04]"}`}><Image src={item.logo} alt={`${item.label} logo`} width={48} height={34} unoptimized className={`object-contain ${item.key === "premier_league" ? "h-auto w-full" : "h-8 w-8 brightness-0 invert"}`} /></span><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="truncate text-[11px] font-black uppercase tracking-[0.08em]">{item.label}</span><span className={`text-[9px] font-black ${selected ? "text-violet-100" : "text-gray-700 group-hover:text-gray-400"}`}>{selected ? "✓" : "→"}</span></div><span className={`mt-1 flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-wider ${selected ? "text-violet-100" : "text-gray-600"}`}><i className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />{selected ? `Selected · ${item.status}` : item.status}</span></div></div></Link>; })}</div></nav>;
}

export function ReaderHeader({ game, market, sport, onCollapse, index, total, brandedTeams=false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; sport: Sport; onCollapse?: () => void; index: number; total: number; brandedTeams?:boolean }) {
  return (
    <div className="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div>
        <div className="flex items-center gap-2"><span className="h-4 w-1 rounded-full bg-violet-400" /><p className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-300">Selected Edge</p><span className="hidden text-[10px] text-gray-600 sm:inline">One read first. Complete evidence when you ask for it.</span></div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isUclGame(game) || sport === "cbb" ? <CompactMatchupIdentity game={game} sport={sport} brandedTeams={brandedTeams} /> : brandedTeams ? <h2 data-reader-matchup aria-label={`${game.awayTeam} ${game.sport === "soccer" ? "vs" : "@"} ${game.homeTeam}`} className="flex min-w-0 max-w-full items-center gap-2 text-lg font-black tracking-tight text-white sm:text-xl">{(["away","home"] as const).map((side,i)=><Fragment key={side}>{i===1?<span className="shrink-0 text-gray-600">{game.sport === "soccer"?"vs":"@"}</span>:null}<span className="flex min-w-0 items-center gap-1.5"><TeamLogo key={`${game.id}:${side}:${readerTeamLogo(game,sport,side)}`} src={readerTeamLogo(game,sport,side)} label={game[`${side}Team`]} sport={sport} primaryColor={memberTeamColor(game,side,sport)} compact/><span className="truncate" title={memberTeamName(game,side,sport)}>{game[`${side}Team`]}</span></span></Fragment>)}</h2> : <h2 className="text-lg font-black tracking-tight text-white sm:text-xl">{game.awayTeam} <span className="text-gray-600">{game.sport === "soccer" ? "vs" : "@"}</span> {game.homeTeam}</h2>}
          <VerdictBadge market={market} />
          <DailyEdgeGameStartTime game={game} className="text-[10px] text-gray-600" />
          <LockBadge lockState={game.lockState} lockedAt={game.lockedAt} scheduledLockAt={game.scheduledLockAt} className="font-black uppercase tracking-wider text-emerald-300" />
        </div>
        {game.soccerCompetitionContext ? <p className="mt-1 text-[9px] font-semibold text-gray-500">{soccerCompetitionContextLabel(game.soccerCompetitionContext)} · Regulation time</p> : null}
      </div>
      <div className="flex items-center gap-3"><span className="text-[9px] font-black uppercase tracking-wider text-gray-700">{index + 1} / {total}</span>{onCollapse ? <button type="button" onClick={onCollapse} aria-label="Collapse reader" className="rounded-full border border-violet-400/45 bg-violet-500/[0.14] px-3 py-1.5 text-[8px] font-black uppercase tracking-[0.13em] text-violet-100 transition hover:border-violet-300/70 hover:bg-violet-500/[0.24]">Collapse read ↑</button> : null}</div>
    </div>
  );
}

function soccerCompetitionContextLabel(context: NonNullable<DailyEdgeGameDto["soccerCompetitionContext"]>): string {
  const stage = context.stage ? context.stage.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Stage pending";
  const leg = context.leg ? ` · Leg ${context.leg}` : "";
  const aggregate = context.aggregateBefore ? ` · Aggregate ${context.aggregateBefore.away}-${context.aggregateBefore.home}` : "";
  const neutral = context.neutralVenue ? " · Neutral venue" : "";
  return `${stage}${leg}${aggregate}${neutral}`;
}

function MarketStrip({ game, sport, active, setActive, gradeLabels = false, compact = false, scrollLinked=false }: { scrollLinked?:boolean; compact?: boolean; gradeLabels?: boolean; game: DailyEdgeGameDto; sport: Sport; active: MarketKey; setActive: (key: MarketKey) => void }) {
  const keys: MarketKey[] = ["moneyline", "total", "first_inning"];
  const boxStyles = compact ? compactPredictionBoxStyles : predictionBoxStyles;
  return (
    <div role="tablist" aria-label="Prediction category" style={scrollLinked?{paddingBlock:"calc(14px - 6px * var(--reader-header-progress, 0))"}:undefined} className={gradeLabels ? boxStyles.strip : "grid grid-cols-3 gap-1.5 border-b border-white/[0.07] bg-black/15 p-2 sm:gap-2 sm:p-4"}>
      {keys.map((key) => {
        const market = game.markets[key];
        const selected = active === key;
        const pulse = sourceCoherentMarketPulse(market, resolveMarketPulseMovement(market));
        const predictionProvenance = dailyEdgeMarketPredictionProvenanceLabel(market);
        const predictionLabel = dailyEdgeOutcomeForecastLabel({ game, market, marketKey: key, sport });
        const exactPriceSelection = dailyEdgeExactPriceSelectionLabel({ market, marketKey: key });
        const verdict = dailyEdgePresentationVerdict(market);
        const predictionContext = exactPriceSelection && exactPriceSelection !== predictionLabel
          ? `${predictionProvenance ?? "Model prediction"} · exact-price ${verdict.label} on ${exactPriceSelection}`
          : predictionProvenance ?? pulse.chip;
        if (gradeLabels) return (
          <button key={key} type="button" role="tab" aria-selected={selected} onClick={() => setActive(key)} data-verdict={verdict.key} style={scrollLinked?{minHeight:"calc(132px - 32px * var(--reader-header-progress, 0))",paddingBlock:"calc(12px - 4px * var(--reader-header-progress, 0))"}:undefined} className={`${boxStyles.box} ${predictionBoxTone[verdict.key] ?? predictionBoxTone.no_play}`}>
            <span className={boxStyles.category}>{marketLabelFor(key, sport)}</span>
            <span className={boxStyles.prediction} style={scrollLinked?{fontSize:"calc(16px - 2px * var(--reader-header-progress, 0))",marginTop:"calc(9px - 5px * var(--reader-header-progress, 0))"}:undefined}>{predictionLabel}</span>
            <span className={boxStyles.probability}>{formatProbability(dailyEdgeMarketPredictionProbability(market))}</span>
            <span className={boxStyles.grade} style={scrollLinked?{paddingTop:"calc(10px - 4px * var(--reader-header-progress, 0))"}:undefined}><span aria-hidden="true">{verdictSymbol(verdict.key)}</span>{verdict.label}</span>
          </button>
        );
        return (
          <button key={key} type="button" role="tab" aria-selected={selected} onClick={() => setActive(key)} className={`min-w-0 rounded-lg border px-2 py-2.5 text-left transition sm:rounded-xl sm:px-4 sm:py-3 ${selected ? "border-violet-400/55 bg-gradient-to-br from-violet-500/25 to-violet-900/10 shadow-[0_0_22px_-12px_rgba(124,58,237,0.9)]" : "border-white/[0.07] bg-white/[0.025] hover:border-violet-400/25"}`}>
            <div className="flex min-w-0 items-center justify-between gap-1"><span className={`truncate text-[7px] font-black uppercase tracking-[0.08em] sm:text-[9px] sm:tracking-[0.15em] ${selected ? "text-violet-200" : "text-gray-600"}`}>{marketLabelFor(key, sport)}</span><span className="shrink-0 text-[8px] font-black text-gray-500 sm:text-[9px]">{formatProbability(dailyEdgeMarketPredictionProbability(market))}</span></div>
            <div className="mt-1.5 flex min-w-0 items-center justify-between gap-1 sm:mt-2 sm:gap-2"><span className="truncate text-xs font-black text-white sm:text-base">{predictionLabel}</span><VerdictGlyph market={market} /></div>
            <p className={`mt-1 truncate text-[9px] ${gradeLabels ? "block text-violet-200/80" : `hidden sm:block ${selected ? "text-violet-200/65" : "text-gray-700"}`}`}>{gradeLabels ? verdict.label : predictionContext}</p>
          </button>
        );
      })}
    </div>
  );
}

function lockedLegacyScoreOutlook(game: DailyEdgeGameDto) {
  const projection = game.soccerProjection;
  return exactLockedEplScoreOutlook({
    locked: Boolean(projection && game.lockState === "locked" && game.lockedAt),
    expectedGoals: projection ? { away: game.projected.away, home: game.projected.home } : null,
    likelyScore: projection?.likelyScore ?? null,
    likelyScoreProbability: projection?.likelyScoreProbability ?? null,
    medianTotal: projection?.medianTotal ?? null,
    mostLikelyTotal: projection?.mostLikelyTotal ?? null,
  });
}

function matchResultScoreOutlook(game: DailyEdgeGameDto, market: MarketEdgeDto) {
  const projection = game.soccerProjection;
  if (!projection) return null;
  // A locked member snapshot is the public record. Older locked snapshots did
  // not yet carry matchResultOutlook, but they still retain the exact score
  // projection that members saw at lock. Prefer that immutable value before a
  // mathematical reconstruction from the locked 1X2 probabilities.
  return projection.matchResultOutlook
    ?? lockedLegacyScoreOutlook(game)
    ?? impliedEplMatchResultScoreOutlook(market.soccerMatchResultContext?.model ?? null);
}

function soccerScoreContext(game: DailyEdgeGameDto, marketKey: MarketKey, market: MarketEdgeDto) {
  const projection = game.soccerProjection!;
  const published = soccerPublishedScorePresentation(game);
  if (published) return {
    expectedGoals: projection.expectedGoals,
    displayedScore: published.score,
    medianTotal: projection.medianTotal,
    mostLikelyTotal: projection.mostLikelyTotal,
    scenario: published.scenario,
    heading: "Projected score",
    badge: "Same model · Match Result",
    scenarioLabel: "illustrative scenario",
    exactLegacyLock: false,
  };
  const resultOutlook = marketKey === "moneyline" ? matchResultScoreOutlook(game, market) : null;
  if (resultOutlook) {
    const exactLegacyLock = !projection.matchResultOutlook && Boolean(lockedLegacyScoreOutlook(game));
    return {
      expectedGoals: resultOutlook.expectedGoals,
      displayedScore: resultOutlook.expectedGoals,
      medianTotal: resultOutlook.medianTotal,
      mostLikelyTotal: resultOutlook.mostLikelyTotal,
      scenario: resultOutlook.likelyScore,
      heading: exactLegacyLock ? "Locked score projection" : "Match Result score outlook",
      badge: projection.matchResultOutlook ? "Same model · Match Result" : exactLegacyLock ? "Exact value stored at lock" : "Recovered from Match Result head",
      scenarioLabel: "most likely score",
      exactLegacyLock,
    };
  }
  return {
    expectedGoals: projection.expectedGoals,
    displayedScore: projection.expectedGoals,
    medianTotal: projection.medianTotal,
    mostLikelyTotal: projection.mostLikelyTotal,
    scenario: projection.representativeScore,
    heading: "Market-informed goal outlook",
    badge: "Context · separate heads",
    scenarioLabel: "illustrative scenario",
    exactLegacyLock: false,
  };
}

function footballOutcomeContext(game: DailyEdgeGameDto): { winner: string; probability: number } | null {
  const forecast = game.footballProjection;
  if (!forecast) return null;
  const homeWins = forecast.homeWinProbability >= forecast.awayWinProbability;
  return {
    winner: homeWins ? game.homeTeam : game.awayTeam,
    probability: homeWins ? forecast.homeWinProbability : forecast.awayWinProbability,
  };
}

function illustrativeRepresentativeScore(market: MarketEdgeDto): { away: number; home: number } | null {
  const stat = market.keyStats.find((candidate) => /^representative final$/i.test(candidate.label));
  const away = Number.parseFloat(stat?.awayValue ?? "");
  const home = Number.parseFloat(stat?.homeValue ?? "");
  return Number.isInteger(away) && Number.isInteger(home) ? { away, home } : null;
}

function QuickRead({ game, market, marketKey, sport, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: Sport; illustrativeSample?: boolean }) {
  const football = sport === "nfl" || sport === "cfb";
  const representativeScore = illustrativeSample ? illustrativeRepresentativeScore(market) : null;
  const fiProjection = market.keyStats.find((stat) => /projected.*(?:first|1st).*inning/i.test(stat.label));
  const fiProjectionValue = fiProjection?.homeValue ?? fiProjection?.awayValue ?? "Unavailable";
  const probabilityGap = displayedProbabilityGap(market);
  const soccerProjection = sport === "soccer" ? game.soccerProjection ?? null : null;
  const matchResultScoreRefreshing = marketKey === "moneyline" && Boolean(soccerProjection && !matchResultScoreOutlook(game, market));
  const soccerScore = soccerProjection ? soccerScoreContext(game, marketKey, market) : null;
  const soccerSemantics = soccerProjection && !soccerPublishedScorePresentation(game) ? soccerForecastSemantics(game, market, marketKey) : null;
  const primaryProjectedAway = football && game.footballProjection
    ? game.footballProjection.expectedAwayPoints
    : soccerScore?.displayedScore.away ?? game.projected.away;
  const primaryProjectedHome = football && game.footballProjection
    ? game.footballProjection.expectedHomePoints
    : soccerScore?.displayedScore.home ?? game.projected.home;
  const heldCurrentPrice = currentDisplayedPrice(market);
  const observedPriceAvailable = !market.pick && market.observedMarketQuote?.quotes.length === 2 && market.observedMarketQuote.quotes.every(quote=>Boolean(quote.history?.length));
  const modelPredictionLabel = dailyEdgeOutcomeForecastLabel({ game, market, marketKey, sport });
  const exactPriceSelection = dailyEdgeExactPriceSelectionLabel({ market, marketKey });
  const evaluatedSelectionLabel = !market.held && exactPriceSelection
    ? exactPriceSelection
    : modelPredictionLabel;
  const selectionAxisLabel = !market.held && exactPriceSelection
    ? exactPriceSelection === modelPredictionLabel
      ? sport === "cfb" ? "Model agrees" : "Exact-price Bet Grade selection · model prediction agrees"
      : sport === "cfb" ? `Model forecast · ${modelPredictionLabel}` : `Exact-price Bet Grade selection · model prediction: ${modelPredictionLabel}`
    : dailyEdgeMarketPredictionProvenanceLabel(market);
  const consensusLineOnly = market.held && market.marketPrediction?.status === "available" &&
    market.marketPrediction.source === "playbook_consensus" && heldCurrentPrice === null;
  return (
    <div className={sport === "soccer" ? "rounded-xl border border-emerald-400/15 bg-[#11131a] p-4 sm:p-5 xl:p-6" : "h-full border-b border-white/[0.07] p-4 sm:p-5 lg:border-b-0 lg:border-r xl:p-6"}>
      <SectionHeading tone="emerald">{sport === "soccer" ? "Forecast" : "Quick Read"}</SectionHeading>
      <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
        <QuickMatchupIdentity game={game} sport={sport} />
        <CbbRecoveredMarketContext game={game} market={marketKey} />
        {projectionIsUnavailable(game) ? <div className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/[0.045] p-3"><div className="flex items-center justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-amber-200">Projection unavailable</p><p className="mt-1 text-sm font-black text-white">No score forecast is being published yet</p></div><span className="rounded-full border border-amber-300/20 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-amber-200">Required evidence</span></div><p className="mt-2 text-[9px] leading-relaxed text-gray-500">The real matchup and market are visible below. OddSphere will add the score projection only when the authoritative model writer supplies it; a 0–0 placeholder is never shown as a forecast.</p></div> : marketKey === "first_inning" && sport === "mlb" ? <div className="mt-4 rounded-lg border border-sky-400/15 bg-sky-400/[0.04] p-3"><div className="flex items-center justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-sky-200">First-inning projection</p><p className="mt-1 text-xl font-black text-white">{fiProjectionValue}</p></div><div className="text-right"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">Decision line</p><p className="mt-1 font-mono text-sm font-black text-gray-300">0.5 runs</p></div></div><p className="mt-2 text-[9px] leading-relaxed text-gray-500">Opening-frame projection replaces the less relevant full-game score in this market view.</p></div> : matchResultScoreRefreshing ? <div className="mt-4 rounded-lg border border-amber-300/15 bg-amber-400/[0.035] p-3"><div className="flex items-center justify-between gap-3"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-amber-200">Match Result score outlook</p><span className="text-[7px] font-black uppercase tracking-wider text-gray-600">Snapshot refreshing</span></div><p className="mt-2 text-sm font-black text-white">Score context temporarily withheld</p><p className="mt-1 text-[8px] leading-relaxed text-gray-500">This stored snapshot predates the same-head score field. The separate market-informed goals outlook is intentionally hidden here; the three-way Match Result probabilities below remain authoritative.</p></div> : <div className="mt-4 rounded-lg border border-white/[0.06] bg-black/25 p-3"><div className="flex items-center justify-between gap-3"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-600">{soccerScore?.heading ?? (football || illustrativeSample ? "Expected score" : "Projected score")}</p>{soccerScore ? <span className="text-[7px] font-black uppercase tracking-wider text-gray-600">{soccerScore.badge}</span> : null}</div><div className="mt-2 flex items-center justify-between text-sm font-black text-white"><span>{game.awayTeam} <strong className="ml-1 text-xl">{football ? primaryProjectedAway.toFixed(1) : formatNumber(primaryProjectedAway)}</strong></span><span className="text-gray-700">—</span><span><strong className="mr-1 text-xl">{football ? primaryProjectedHome.toFixed(1) : formatNumber(primaryProjectedHome)}</strong> {game.homeTeam}</span></div>{football && game.footballProjection ? <p className="mt-2 text-[8px] leading-relaxed text-amber-200/70">{sport === "nfl" ? "Reachable representative final" : "Representative final"} · {game.awayTeam} {game.projected.away}–{game.projected.home} {game.homeTeam}. Spread and Total probabilities are line-specific and can differ from the score-centered winner view.</p> : representativeScore ? <p className="mt-2 text-[8px] leading-relaxed text-amber-200/70">Representative final · {game.awayTeam} {representativeScore.away}–{representativeScore.home} {game.homeTeam}. Expected points remain the decimal model projection above.</p> : null}{soccerScore ? <><p className="mt-2 text-[8px] text-gray-500">Median total {soccerScore.medianTotal} · most likely total {soccerScore.mostLikelyTotal}{soccerScore.scenario ? ` · ${soccerScore.scenarioLabel} ${game.awayTeam} ${soccerScore.scenario.away}–${soccerScore.scenario.home} ${game.homeTeam}` : ""}</p>{marketKey === "moneyline" ? <p className="mt-2 text-[8px] leading-relaxed text-emerald-200/70">{soccerScore.exactLegacyLock ? "This is the exact score projection stored in the immutable member snapshot at lock. It is not recomputed after lock." : "This score distribution is the same club model that supplies the Match Result probabilities, pick, and Bet grade."}</p> : soccerSemantics ? <SoccerForecastSemanticsNote semantics={soccerSemantics} /> : null}</> : null}</div>}
        {football && game.footballProjection ? <FootballDecisionSummary game={game} market={market} marketKey={marketKey} sport={sport} /> : null}
        {sport === "soccer" && marketKey === "moneyline" ? <SoccerThreeWayForecast game={game} market={market} /> : null}
        {sport === "soccer" && marketKey === "total" ? <SoccerTotalForecast market={market} projection={soccerProjection} /> : null}
        {sport === "soccer" && marketKey === "first_inning" ? <SoccerBttsForecast market={market} projection={soccerProjection} game={game} /> : null}
        {sport !== "soccer" && !football ? <div className="mt-4">
          <p className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-600">OddSphere read</p>
          <div className="mt-1 flex items-end justify-between gap-3"><p className="text-2xl font-black tracking-tight text-white">{evaluatedSelectionLabel}</p>{market.held ? <span className="text-right"><span className="block text-[8px] font-black uppercase tracking-wider text-amber-200">{heldCurrentPrice === null && !observedPriceAvailable ? "Sportsbook odds unavailable" : "No bet evaluated"}</span><span className="mt-0.5 block text-[7px] font-bold text-gray-600">{observedPriceAvailable ? "Paired market odds available" : heldCurrentPrice === null ? consensusLineOnly ? "Consensus line only" : "No eligible quote captured" : "Current odds shown below"}</span></span> : <span className="text-right"><span className="block font-mono text-base font-black text-gray-200">{formatAmerican(heldCurrentPrice)}</span>{market.currentPriceSportsbook ? <span className="block text-[7px] font-bold text-gray-600">{formatSportsbook(market.currentPriceSportsbook)}</span> : null}</span>}</div>
          {selectionAxisLabel ? <p className="mt-1 text-[8px] font-semibold leading-relaxed text-violet-200/65">{selectionAxisLabel}</p> : null}
          <p className="mt-1 text-[10px] text-gray-500">Outcome confidence <span className="font-black text-gray-200">{formatProbability(market.modelProb)}</span> · publish-time market <span className="font-black text-gray-200">{formatMarketProbability(market)}</span></p>
          {(probabilityGap !== null || market.recommendationConfidence !== null) ? <p className="mt-1 text-[9px] text-gray-600">Edge <span className="font-black text-gray-300">{probabilityGap === null ? "—" : `${probabilityGap > 0 ? "+" : ""}${probabilityGap.toFixed(1)} pp`}</span> · actionability <span className="font-black text-gray-300">{market.recommendationConfidence === null || market.recommendationConfidence === undefined ? "—" : `${market.recommendationConfidence.toFixed(0)}/100`}</span></p> : null}
        </div> : null}
        {sport !== "soccer" && !football ? <div className="mt-4 rounded-lg border border-violet-400/15 bg-violet-500/[0.05] p-3"><p className="text-xs leading-relaxed text-gray-300">{currentAwareGuidedGuide(market, market.whyLine)}</p><p className="mt-2 text-[10px] leading-relaxed text-amber-200/70"><span className="font-black text-amber-300">Where it gets less clean:</span> {displayRiskLine(market)}</p></div> : null}
      </div>
      {sport === "soccer" ? <SoccerDecisionSummary game={game} market={market} marketKey={marketKey} /> : null}
      {sport !== "soccer" && !football ? <><div className="mt-4"><p className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-600">Bet grade</p><div className="mt-2"><VerdictBadge market={market} large /></div><GradeScale market={market} /><p className="mt-2 text-[8px] leading-relaxed text-gray-600">{market.held ? "No Play: required evidence is incomplete, so no exact-price bet evaluation is being presented." : "Price-sensitive decision at the evaluated sportsbook quote. Outcome confidence is shown separately and does not override the Bet grade."}</p></div><DecisionMetricGrid market={market} probabilityLabel="Outcome confidence" /></> : null}
    </div>
  );
}

function SoccerForecastSemanticsNote({ semantics }: { semantics: ReturnType<typeof soccerForecastSemantics> }) {
  const warning = semantics.tone === "warning";
  return <div className={`mt-3 rounded-lg border p-2.5 ${warning ? "border-amber-400/20 bg-amber-400/[0.055]" : "border-sky-400/15 bg-sky-400/[0.035]"}`}><div className="flex flex-wrap items-center justify-between gap-2"><p className={`text-[7px] font-black uppercase tracking-[0.13em] ${warning ? "text-amber-200" : "text-sky-200"}`}>{semantics.label}</p><span className="text-[6px] font-black uppercase tracking-wider text-gray-600">Display context only</span></div>{semantics.summary ? <p className="mt-1.5 text-[8px] font-bold leading-relaxed text-gray-300">{semantics.summary}</p> : null}<p className="mt-1 text-[7.5px] leading-relaxed text-gray-500">{semantics.explanation}</p></div>;
}

function SoccerTotalForecast({ market, projection }: { market: MarketEdgeDto; projection: DailyEdgeGameDto["soccerProjection"] }) {
  const context = market.soccerTotalContext;
  if (!context || !projection) return null;
  const outcome = (label: string, probability: number, selected: boolean) => <div className={`rounded-lg border p-3 text-center ${selected ? "border-emerald-300/25 bg-emerald-400/[0.07]" : "border-white/[0.07] bg-black/20"}`}><p className="text-[8px] font-black uppercase tracking-wider text-gray-500">{label} {context.line}</p><p className={`mt-1 font-mono text-xl font-black ${selected ? "text-emerald-200" : "text-white"}`}>{(probability * 100).toFixed(1)}%</p></div>;
  return <section className="mt-3 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.025] p-3"><div className="flex items-end justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-emerald-200">Total forecast</p><p className="mt-1 text-[11px] font-black text-white">Dedicated Over/Under probabilities</p></div><span className="text-right"><span className="block text-[7px] font-black uppercase text-gray-600">Goal outlook</span><strong className="font-mono text-base text-white">{context.projected_total.toFixed(2)}</strong></span></div><div className="mt-3 grid grid-cols-2 gap-2">{outcome("Over", context.over_p, context.displayed_side === "over")}{outcome("Under", context.under_p, context.displayed_side === "under")}</div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">{projection.coherentScorePresentation ? "The Total pick and score outlook come from the same final market-informed score distribution." : <>The probabilities above set the Total pick. The goal outlook, median {projection.medianTotal}, and most likely total {projection.mostLikelyTotal} are separate scoring context.</>}</p></section>;
}

function SoccerBttsForecast({ market, projection, game }: { market: MarketEdgeDto; projection: DailyEdgeGameDto["soccerProjection"]; game: DailyEdgeGameDto }) {
  const context = market.soccerBttsContext;
  if (!context || !projection) return null;
  const awayScores = projection.teamToScoreProbabilities?.away ?? 1 - Math.exp(-projection.expectedGoals.away);
  const homeScores = projection.teamToScoreProbabilities?.home ?? 1 - Math.exp(-projection.expectedGoals.home);
  const outcome = (label: string, probability: number, selected: boolean) => <div className={`rounded-lg border p-3 text-center ${selected ? "border-emerald-300/25 bg-emerald-400/[0.07]" : "border-white/[0.07] bg-black/20"}`}><p className="text-[8px] font-black uppercase tracking-wider text-gray-500">{label}</p><p className={`mt-1 font-mono text-xl font-black ${selected ? "text-emerald-200" : "text-white"}`}>{(probability * 100).toFixed(1)}%</p></div>;
  return <section className="mt-3 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.025] p-3"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-emerald-200">Both teams to score forecast</p><p className="mt-1 text-[11px] font-black text-white">Dedicated Yes/No probabilities</p></div><div className="mt-3 grid grid-cols-2 gap-2">{outcome("Yes", context.yes_p, context.displayed_side === "yes")}{outcome("No", context.no_p, context.displayed_side === "no")}</div><div className="mt-2 grid grid-cols-2 gap-2 text-[8px]"><p className="rounded-md border border-white/[0.06] bg-black/20 px-2 py-1.5 text-gray-500"><strong className="text-gray-200">{game.awayTeam}</strong> goal-outlook score chance · {(awayScores * 100).toFixed(0)}%</p><p className="rounded-md border border-white/[0.06] bg-black/20 px-2 py-1.5 text-gray-500"><strong className="text-gray-200">{game.homeTeam}</strong> goal-outlook score chance · {(homeScores * 100).toFixed(0)}%</p></div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">{projection.coherentScorePresentation ? "BTTS and each team’s scoring chance come from the same final score distribution." : "The Yes/No probabilities above set the BTTS pick. Team scoring chances are separate goal-outlook context."}</p></section>;
}


function SoccerDoubleChancePanel({ game }: { game: DailyEdgeGameDto }) {
  const market = game.soccerDoubleChanceMarket;
  const context = market?.soccerDoubleChanceContext;
  if (!market || !context) return null;
  return <section className="mt-3 rounded-lg border border-violet-400/15 bg-violet-500/[0.035] p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-violet-200">Double Chance</p><p className="mt-1 text-[11px] font-black text-white">{market.pick}</p></div><VerdictBadge market={market} /></div><div className="mt-3 grid grid-cols-3 gap-1.5">{market.soccerPriceBoard?.rows.map((row) => <div key={row.side} className={`rounded-lg border p-2 ${row.selected ? "border-violet-300/30 bg-violet-400/[0.09]" : "border-white/[0.07] bg-black/20"}`}><p className="truncate text-[7px] font-black text-gray-400">{row.label}</p><p className="mt-1 font-mono text-[11px] font-black text-white">{formatAmerican(row.price_american)}</p><p className="mt-0.5 text-[7px] text-gray-600">Outcome confidence {(row.model_probability * 100).toFixed(1)}%</p></div>) ?? <p className="col-span-3 text-[8px] text-gray-600">Current Double Chance prices are pending.</p>}</div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">{context.side_explanation} Tracked separately from regulation Match Result.</p></section>;
}

function QuickMatchupIdentity({ game, sport }: { game: DailyEdgeGameDto; sport: Sport }) {
  const side = (role: "away" | "home", starter: DailyEdgeGameDto["awayStarter"]) => {
    const team = role === "away" ? game.awayTeam : game.homeTeam;
    const fullName = memberTeamName(game, role, sport);
    const logo = memberTeamLogo(game, role);
    const readerTeam = sport === "nfl" || sport === "cfb" || isUclGame(game) ? team : fullName;
    return <div className="min-w-0 rounded-lg border border-white/[0.08] bg-black/25 p-3"><div className={`flex min-w-0 gap-2 ${sport === "cbb" ? "flex-col items-start" : "items-center"}`}><TeamLogo key={team} src={logo} label={team} sport={sport} primaryColor={memberTeamColor(game, role, sport)} />{sport === "cbb" ? <p className="min-w-0 break-normal text-sm font-black leading-5 tracking-tight text-white [overflow-wrap:normal]" aria-label={fullName} title={fullName}>{fullName}</p> : <p className="min-w-0 break-words text-base font-black leading-5 tracking-tight text-white" aria-label={fullName} title={fullName}>{readerTeam}</p>}</div>{sport === "mlb" ? <div className="mt-3 border-t border-white/[0.07] pt-2"><p className="text-[7px] font-black uppercase tracking-[0.15em] text-gray-600">Probable starter</p><p className="mt-1 truncate text-[12px] font-black text-gray-100">{starter?.name ?? "Starter TBD"}</p><span className="mt-1 inline-flex rounded border border-gray-700 bg-gray-800/60 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider text-gray-400">{starter?.throws ? `${starter.throws}HP` : "Hand unknown"}</span></div> : <p className="mt-3 border-t border-white/[0.07] pt-2 text-[8px] font-bold uppercase tracking-[0.14em] text-gray-600">{team} · {sportLabel(sport)} matchup</p>}</div>;
  };
  return <div><div className="mb-2 flex items-center justify-between"><p className="text-[8px] font-black uppercase tracking-[0.16em] text-emerald-200">Matchup</p><span className="text-[8px] font-black text-gray-600">{game.awayTeam} @ {game.homeTeam}</span></div><div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">{side("away", game.awayStarter)}<span className="self-center text-[9px] font-black text-gray-700">AT</span>{side("home", game.homeStarter)}</div></div>;
}

function IntegratedEvidence({ game, market, marketKey, sport, availability, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: Sport; availability: DailyEdgeGameAvailability | null; illustrativeSample?: boolean }) {
  const football = sport === "nfl" || sport === "cfb";
  return (
    <div className={sport === "soccer" ? "rounded-xl border border-violet-400/15 bg-[#121019] p-4 sm:p-5 xl:p-6" : "border-b border-white/[0.07] p-4 sm:p-5 lg:border-b-0 lg:border-r"}>
      <SectionHeading tone="violet">Market & Price</SectionHeading>
      <div className="mt-4 space-y-3">
        {sport === "soccer" && marketKey === "moneyline" ? <SoccerDoubleChancePanel game={game} /> : null}
        <CompactMarketPulse market={market} showSplits sport={sport} illustrativeSample={illustrativeSample} />
        <PredictionMarketPanel game={game} marketKey={marketKey} variant="mobile" illustrativeSample={illustrativeSample} />
        {!football && availability ? <AvailabilityContext report={availability} market={market} /> : sport === "mlb" ? <MlbAvailabilityUnavailable illustrativeSample={illustrativeSample} /> : null}
      </div>
    </div>
  );
}

function FirstInningIntelligence({ market, illustrativeSample = false }: { market: MarketEdgeDto; illustrativeSample?: boolean }) {
  const projectionStat = market.keyStats.find((stat) => /projected.*(?:first|1st).*inning/i.test(stat.label));
  const projectionDisplay = projectionStat?.homeValue ?? projectionStat?.awayValue ?? "Not available";
  const projection = Number.parseFloat(projectionDisplay.replace(/[^\d.-]/g, ""));
  const gap = Number.isFinite(projection) ? projection - 0.5 : null;
  const board = market.fiMarketBoard ?? null;
  return <div className="h-full border-b border-white/[0.07] p-4 sm:p-5 lg:border-b-0 lg:border-r"><SectionHeading tone="violet">First-Inning Intelligence</SectionHeading><div className="mt-4 space-y-3"><CompactMarketPulse market={market} illustrativeSample={illustrativeSample} /><section className="rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.08] to-black/20 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-violet-200">Opening-frame decision</p><p className="mt-1 text-lg font-black text-white">{market.pick ?? "No FI side"}</p><p className="mt-1 text-[9px] text-gray-500">Outcome confidence {formatProbability(market.modelProb)} · current {formatAmerican(currentDisplayedPrice(market))}{market.currentPriceSportsbook ? ` · ${formatSportsbook(market.currentPriceSportsbook)}` : ""}</p></div><VerdictBadge market={market} /></div><div className="mt-4 grid grid-cols-3 gap-2"><ProofCell label="Projected FI runs" value={projectionDisplay} note="Combined" tone="violet" /><ProofCell label="Decision line" value="0.5" note="One run decides" tone="gray" /><ProofCell label="Projection gap" value={gap === null ? "—" : `${gap > 0 ? "+" : ""}${gap.toFixed(2)}`} note={gap === null ? "Unavailable" : gap < 0 ? "Below line" : "Above line"} tone={gap !== null && ((gap < 0 && /NRFI|under/i.test(market.pick ?? "")) || (gap > 0 && /YRFI|over/i.test(market.pick ?? ""))) ? "emerald" : "gray"} /></div></section><FirstInningBoard board={board} illustrativeSample={illustrativeSample} /></div></div>;
}

function FirstInningRecentContext({ game, history, pitcherHistory, sample, pick, illustrativeSample = false }: { game: DailyEdgeGameDto; history: PreviewHistoryByTeam; pitcherHistory: { away: PreviewPitcherFirstInningSide; home: PreviewPitcherFirstInningSide } | null; sample: 5 | 10; pick: string | null; illustrativeSample?: boolean }) {
  const awayHistory = readerTeamHistory(game,history,"away").slice(0, sample).filter((row) => row.firstInningRuns !== null);
  const homeHistory = readerTeamHistory(game,history,"home").slice(0, sample).filter((row) => row.firstInningRuns !== null);
  return <section className="border-t border-white/[0.07] bg-black/10 p-4 sm:p-5 xl:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><SectionHeading tone="violet">Recent Opening-Frame Context</SectionHeading><p className="mt-2 text-[10px] text-gray-500">{illustrativeSample ? "Illustrative team and starter context for this sample matchup" : "Each team’s completed-game results paired with its probable starter"}</p></div><span className="shrink-0 rounded-full border border-white/[0.08] px-3 py-1.5 text-[9px] font-black text-gray-400">{illustrativeSample ? "Sample" : "Actual"} L{sample}</span></div><div className="mt-5 grid gap-4 lg:grid-cols-2"><FirstInningEvidenceSide team={game.awayTeam} rows={awayHistory} starter={pitcherHistory?.away ?? null} sample={sample} pick={pick} illustrativeSample={illustrativeSample} /><FirstInningEvidenceSide team={game.homeTeam} rows={homeHistory} starter={pitcherHistory?.home ?? null} sample={sample} pick={pick} illustrativeSample={illustrativeSample} /></div><p className="mt-4 text-[9px] leading-relaxed text-gray-500">{illustrativeSample ? "These illustrative result tiles show how supporting context appears in the reader. They are sample evidence, not live team history." : "Green results support the displayed NRFI/YRFI read. Team results use combined first-inning scoring. Starter results show whether that starter’s team allowed a first-inning run in games he started; they are context, not pitcher earned-run attribution."}</p></section>;
}

function FirstInningBoard({ board, illustrativeSample = false }: { board: MarketEdgeDto["fiMarketBoard"] | undefined | null; illustrativeSample?: boolean }) {
  if (!board) return <Unavailable label={illustrativeSample ? "A two-sided first-inning market board is not included in this sample." : "A two-sided first-inning market board is not available in this snapshot."} />;
  const side = (label: "YRFI" | "NRFI", current: number | null, open: number | null, previous: number | null) => <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-gray-200">{label}</p><p className="font-mono text-sm font-black text-white">{formatAmerican(current)}</p></div><div className="mt-2 flex items-center gap-2 text-[7px] font-bold uppercase tracking-wider text-gray-600"><span>Open {formatAmerican(open)}</span><span>→</span>{previous !== null && previous !== open && previous !== current ? <><span>Prev {formatAmerican(previous)}</span><span>→</span></> : null}<span className="text-gray-400">Current {formatAmerican(current)}</span></div></div>;
  return <section className="rounded-xl border border-white/[0.09] bg-black/20 p-4"><div className="flex items-center justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">Two-sided FI price board</p><p className="mt-0.5 text-[7px] text-gray-600">Both outcomes shown; selected-side price is not treated as a public split</p></div><span className="text-[7px] font-black uppercase tracking-wider text-gray-600">{illustrativeSample ? "Illustrative consensus" : formatFiSource(board.source)}</span></div><div className="mt-3 flex flex-col gap-2">{side("YRFI", board.yrfiAmerican, board.yrfiOpenAmerican ?? null, board.yrfiPreviousAmerican ?? null)}{side("NRFI", board.nrfiAmerican, board.nrfiOpenAmerican ?? null, board.nrfiPreviousAmerican ?? null)}</div></section>;
}

function formatFiSource(source: string | null): string {
  if (!source) return "Source unavailable";
  const normalized = source.replace(/^fi_market_ok_/i, "").replaceAll("_", " ").trim().toLowerCase();
  if (normalized === "ballybet") return "Bally Bet";
  if (normalized === "draftkings") return "DraftKings";
  if (normalized === "fanduel") return "FanDuel";
  if (normalized === "hardrock") return "Hard Rock";
  return normalized.replace(/\b\w/g, (character) => character.toUpperCase());
}

function FirstInningEvidenceSide({ team, rows, starter, sample, pick, illustrativeSample = false }: { team: string; rows: PreviewHistoryPoint[]; starter: PreviewPitcherFirstInningSide; sample: 5 | 10; pick: string | null; illustrativeSample?: boolean }) {
  const scorelessCount = rows.filter((row) => row.firstInningRuns === 0).length;
  const scoringCount = rows.length - scorelessCount;
  const supportsYrfi = /yrfi/i.test(pick ?? "");
  const supportsNrfi = /nrfi/i.test(pick ?? "");
  const hasDirectionalPick = supportsYrfi || supportsNrfi;
  const supportingCount = supportsYrfi ? scoringCount : scorelessCount;
  const opposingCount = supportsYrfi ? scorelessCount : scoringCount;
  const supportingLabel = supportsYrfi ? "Games with 1+ first-inning run" : "Games with a scoreless first";
  const opposingLabel = supportsYrfi ? "Games with a scoreless first" : "Games with 1+ first-inning run";
  const chronologicalOutcomes = [...rows].reverse().map((row) => supportsYrfi ? (row.firstInningRuns ?? 0) > 0 : row.firstInningRuns === 0);
  const average = rows.length > 0 ? rows.reduce((sum, row) => sum + (row.firstInningRuns ?? 0), 0) / rows.length : null;
  const teamTone = hasDirectionalPick ? firstInningSupportTone(supportingCount, rows.length) : "neutral";
  const teamToneClass = teamTone === "support"
    ? "border-emerald-400/25 bg-emerald-400/[0.045]"
    : teamTone === "challenge"
      ? "border-rose-400/20 bg-rose-500/[0.035]"
      : "border-white/[0.10] bg-white/[0.025]";
  return (
    <div className={`rounded-xl border p-4 xl:p-5 ${teamToneClass}`}>
      <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="text-base font-black text-white">{team}</span>{hasDirectionalPick && teamTone !== "neutral" ? <span className={`rounded-full border px-2 py-0.5 text-[7px] font-black uppercase tracking-wider ${teamTone === "support" ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200" : "border-rose-400/20 bg-rose-400/[0.07] text-rose-200"}`}>{teamTone === "support" ? `Recent context aligns with ${pick}` : `Recent context opposes ${pick}`}</span> : null}</div><span className="text-[9px] font-black uppercase tracking-wider text-gray-500">Team · {rows.length} games</span></div>
      <div className="mt-4 grid gap-3 xl:grid-cols-2">
        <div className="rounded-lg border border-white/[0.07] bg-black/20 p-4">
          <div className="flex items-end justify-between gap-3"><div><p className={`font-mono text-3xl font-black ${hasDirectionalPick ? "text-emerald-300" : "text-sky-200"}`}>{rows.length === 0 ? "—" : `${supportingCount}/${rows.length}`}</p><p className="mt-1 text-[9px] font-black uppercase tracking-wider text-gray-300">{supportingLabel}</p></div><div className="text-right"><p className={`font-mono text-xl font-black ${hasDirectionalPick ? "text-rose-300" : "text-gray-300"}`}>{rows.length === 0 ? "—" : `${opposingCount}/${rows.length}`}</p><p className="mt-1 text-[8px] text-gray-500">{opposingLabel}</p></div></div>
          {rows.length > 0 ? <div className="mt-4"><SampleTally outcomes={chronologicalOutcomes} color="#34d399" hitLabel={supportsYrfi ? "1+ first-inning run" : "Scoreless first inning"} missLabel={supportsYrfi ? "Scoreless first inning" : "1+ first-inning run"} neutral={!hasDirectionalPick} /></div> : null}
          {rows.length > 0 ? <p className="mt-2 text-[8px] leading-relaxed text-gray-500">Each tile is one {illustrativeSample ? "sample" : "completed"} game. Oldest → newest · {hasDirectionalPick ? `green = supports ${pick} · red = opposes ${pick}` : "blue/gray = result context"}.</p> : <p className="mt-2 text-[8px] text-gray-500">{illustrativeSample ? "No illustrative first-inning team history is included." : "No completed first-inning team sample is available."}</p>}
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3"><span className="text-[9px] text-gray-500">Avg first-inning runs</span><strong className="font-mono text-base text-gray-100">{average === null ? "—" : average.toFixed(1)}</strong></div>
        </div>
        <PitcherFirstInningRate starter={starter} sample={sample} pick={pick} illustrativeSample={illustrativeSample} />
      </div>
    </div>
  );
}

function PitcherFirstInningRate({ starter, sample, pick, illustrativeSample = false }: { starter: PreviewPitcherFirstInningSide; sample: 5 | 10; pick: string | null; illustrativeSample?: boolean }) {
  const points = (starter?.points ?? []).slice(0, sample);
  const scorelessStarts = points.filter((point) => point.runsAllowed === 0).length;
  const average = points.length > 0 ? points.reduce((sum, point) => sum + point.runsAllowed, 0) / points.length : null;
  if (points.length === 0) return <div className="rounded-lg border border-dashed border-gray-700 bg-black/20 p-4"><p className="text-[8px] font-black uppercase tracking-[0.14em] text-sky-300">Starter opening frames</p><p className="mt-1 text-sm font-black text-white">{starter?.name ?? "Starter unavailable"}</p><p className="mt-3 text-[10px] font-black text-gray-300">{illustrativeSample ? "No recent sample included" : "No verified recent sample"}</p><p className="mt-1.5 text-[9px] leading-relaxed text-gray-500">{illustrativeSample ? "No illustrative starter history is included for this matchup." : starter?.name ? `No completed starter games were linked to ${starter.name} in this snapshot. This is a data-availability gap, not a 0% result.` : "The probable starter was not available, so starter-specific first-inning history cannot be shown."}</p></div>;
  const supportsYrfi = /yrfi/i.test(pick ?? "");
  const supportsNrfi = /nrfi/i.test(pick ?? "");
  const hasDirectionalPick = supportsYrfi || supportsNrfi;
  const supportingStarts = supportsYrfi ? points.length - scorelessStarts : scorelessStarts;
  const tone = hasDirectionalPick ? firstInningSupportTone(supportingStarts, points.length) : "neutral";
  const toneClass = tone === "support" ? "border-emerald-400/25 bg-emerald-400/[0.045]" : tone === "challenge" ? "border-rose-400/20 bg-rose-500/[0.035]" : "border-sky-400/15 bg-sky-400/[0.035]";
  const primaryCount = supportsYrfi ? points.length - scorelessStarts : scorelessStarts;
  const primaryLabel = supportsYrfi ? "Starts with 1+ first-inning run allowed" : "Starts with no first-inning run allowed";
  return <div className={`rounded-lg border p-4 ${toneClass}`}><div className="flex items-start justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.14em] text-sky-300">Starter opening frames</p><p className="mt-1 text-sm font-black text-white">{starter?.name ?? "Starter unavailable"}</p></div>{hasDirectionalPick && tone !== "neutral" ? <span className={`rounded-full border px-2 py-0.5 text-[7px] font-black uppercase tracking-wider ${tone === "support" ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200" : "border-rose-400/20 bg-rose-400/[0.07] text-rose-200"}`}>{tone === "support" ? `Recent context aligns with ${pick}` : `Recent context opposes ${pick}`}</span> : null}</div><div className="mt-3 flex items-end justify-between gap-3"><div><p className={`font-mono text-xl font-black ${tone === "support" ? "text-emerald-300" : tone === "challenge" ? "text-rose-300" : "text-white"}`}>{primaryCount}/{points.length}</p><p className="mt-0.5 text-[8px] text-gray-500">{primaryLabel}</p></div><div className="text-right"><p className="font-mono text-sm font-black text-gray-200">{average === null ? "—" : average.toFixed(2)}</p><p className="mt-0.5 text-[8px] text-gray-500">Avg FI runs allowed</p></div></div><p className="mt-3 border-t border-white/[0.07] pt-3 text-[9px] leading-relaxed text-gray-500">{primaryCount} of {points.length} recent starts aligned with {pick ?? "the displayed FI read"}. This is recent-result context, not the model grade itself, and each starter is evaluated against the prediction independently.</p></div>;
}

export function DecisionMetricGrid({ market, probabilityLabel, compact = false }: { market: MarketEdgeDto; probabilityLabel: string; compact?: boolean }) {
  const comparison = publishedProbabilityComparison(market);
  const probabilityGap = comparison.probabilityGap;
  return <div className="mt-4"><p className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-600">Decision metrics</p><div className="mt-2 grid grid-cols-2 gap-2"><ProofCell label={probabilityLabel} value={formatProbability(market.modelProb)} note={compact ? "Selected side" : "Exact-price selected-side probability"} tone="violet" /><ProofCell label="Market at publish" value={comparison.marketProbabilityText} note={comparison.storedBasis && !comparison.marketAvailable ? "Unavailable" : market.marketSource ? `${formatSportsbook(market.marketSource)} · no-vig` : "Unavailable"} tone="gray" /><ProofCell label="Publish-time gap" value={probabilityGap === null ? "—" : `${probabilityGap > 0 ? "+" : ""}${probabilityGap.toFixed(1)} pp`} note={compact ? "Model minus market" : "Displayed probability gap"} tone={probabilityGap !== null && probabilityGap >= 1 ? "emerald" : "gray"} /><ProofCell label="Bet actionability" value={market.recommendationConfidence === null || market.recommendationConfidence === undefined ? "—" : `${market.recommendationConfidence.toFixed(0)}/100`} note={compact ? "Exact-price strength" : "Exact-price grade strength"} tone="violet" /></div></div>;
}

function CompactMarketPulse({ market, showSplits = false, sport = null, illustrativeSample = false }: { market: MarketEdgeDto; showSplits?: boolean; sport?: Sport | null; illustrativeSample?: boolean }) {
  const football = sport === "nfl" || sport === "cfb";
  const movement = resolveMarketPulseMovement(market);
  const claimsDirectionalMove = market.marketReadV2?.movement?.directionRelativeToPick === "support" || market.marketReadV2?.movement?.directionRelativeToPick === "resistance";
  const movementClaimIsUnverified = claimsDirectionalMove && !movement.coherentTrail;
  const presentation = sourceCoherentMarketPulse(market, movement);
  const chip = movementClaimIsUnverified ? "Directional Move Unavailable" : presentation.chip;
  const detail = movementClaimIsUnverified ? "The current market is available, but this snapshot does not contain a continuous same-book trail that can support a directional movement claim." : presentation.detail;
  const tone = movementClaimIsUnverified ? "gray" : presentation.tone;
  const style = pulseToneStyle(tone);
  return (
    <div className={`rounded-xl border bg-gradient-to-r to-transparent p-4 ${style.container}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div><div className="flex flex-wrap items-center gap-2"><p className={`text-[8px] font-black uppercase tracking-[0.18em] ${style.title}`}>OddSphere Market Pulse</p><span className={`rounded-full border px-2 py-0.5 text-[7px] font-black uppercase tracking-wider ${style.badge}`}>{style.label}</span></div>{football ? null : <p className="mt-1 text-sm font-black text-white">{chip}</p>}</div>
        <span className="text-[8px] font-bold text-gray-600">{illustrativeSample ? "Illustrative market snapshot" : football ? "Stored market evidence" : "Real market snapshot"}</span>
      </div>
      {football ? <FootballMarketSignalRail market={market} movement={movement} sport={sport === "cfb" ? "cfb" : "nfl"} illustrativeSample={illustrativeSample} /> : <p className="mt-3 text-[10px] leading-relaxed text-gray-400">{illustrativeSample ? market.guidedGuide : detail || "No additional market interpretation is available for this snapshot."}</p>}
      {showSplits
        ? <CompactOddsMovement market={market} tone={tone} lineClass={style.line} compact={football} illustrativeSample={illustrativeSample} />
        : <CompactFirstInningOddsMovement market={market} tone={tone} lineClass={style.line} illustrativeSample={illustrativeSample} />}
      {showSplits ? <CompactPointLineMovement market={market} /> : null}
      {showSplits ? <DefaultSplitSummary market={market} sport={sport} /> : null}
    </div>
  );
}

type FootballMarketSignal = {
  label: string;
  value: string;
  note: string;
  tone: "emerald" | "amber" | "violet" | "gray";
};

function FootballMarketSignalRail({ market, movement, sport, illustrativeSample = false }: { market: MarketEdgeDto; movement: CoherentMovement; sport: "nfl" | "cfb"; illustrativeSample?: boolean }) {
  const probabilityGap = displayedProbabilityGap(market);
  const movementSignal = footballMovementSignal(market, movement);
  const publicSignal = footballPublicPriceSignal(market, movement);
  const sharpSignal = footballSharpSignal(market, sport, illustrativeSample);
  const gapSignal: FootballMarketSignal = {
    label: "Model vs market",
    value: probabilityGap === null ? "Unavailable" : `${probabilityGap > 0 ? "+" : ""}${probabilityGap.toFixed(1)} pp`,
    note: probabilityGap === null ? "Missing stays neutral" : "Selected-side gap",
    tone: probabilityGap !== null && probabilityGap >= 1 ? "emerald" : probabilityGap !== null && probabilityGap < 0 ? "amber" : "gray",
  };
  return <div className="mt-3 grid grid-cols-2 gap-2" aria-label="Football market signal summary">{[gapSignal, movementSignal, publicSignal, sharpSignal].map((signal) => <FootballMarketSignalCell key={signal.label} signal={signal} />)}</div>;
}

function FootballMarketSignalCell({ signal }: { signal: FootballMarketSignal }) {
  const tone = signal.tone === "emerald" ? "border-emerald-400/20 bg-emerald-400/[0.045] text-emerald-200" : signal.tone === "amber" ? "border-amber-400/20 bg-amber-400/[0.045] text-amber-200" : signal.tone === "violet" ? "border-violet-400/20 bg-violet-400/[0.045] text-violet-200" : "border-white/[0.07] bg-black/20 text-gray-300";
  return <div className={`min-w-0 rounded-lg border px-2.5 py-2 ${tone}`}><p className="text-[6px] font-black uppercase tracking-[0.14em] text-gray-600">{signal.label}</p><p className="mt-1 break-words text-[9px] font-black leading-tight">{signal.value}</p><p className="mt-0.5 break-words text-[7px] leading-tight text-gray-600">{signal.note}</p></div>;
}

function footballMovementSignal(market: MarketEdgeDto, movement: CoherentMovement): FootballMarketSignal {
  const sportsbook = movement.sportsbook ? formatSportsbook(movement.sportsbook) : "Book unavailable";
  const movementLabel = !movement.coherentTrail
    ? "Movement"
    : movement.sportsbook?.trim().toLowerCase() === "consensus"
      ? "Consensus movement"
      : "Same-book move";
  if (!movement.coherentTrail || movement.open === null || movement.current === null) {
    return { label: movementLabel, value: "Unverified", note: "No continuous trail", tone: "gray" };
  }
  const lineChanged = !sameTrackedLine(movement.openLine, movement.currentLine);
  if (lineChanged) {
    const direction = movementRowDirection(market, movement, true);
    return {
      label: movementLabel,
      value: `${formatNumber(movement.openLine!)} → ${formatNumber(movement.currentLine!)}`,
      note: `${direction.label} · ${sportsbook}`,
      tone: direction.tone === "emerald" || direction.tone === "teal" ? "emerald" : direction.tone === "red" || direction.tone === "amber" ? "amber" : "gray",
    };
  }
  const impliedDelta = 100 * (pickRelativeImpliedProbabilityDelta(movement.open, movement.current) ?? 0);
  const magnitude = Math.abs(impliedDelta);
  if (magnitude < 0.1) {
    return { label: movementLabel, value: "Market flat", note: `${formatAmerican(movement.open)} → ${formatAmerican(movement.current)} · ${sportsbook}`, tone: "gray" };
  }
  const convictionRose = impliedDelta > 0;
  const entryImproved = movement.current > movement.open;
  return {
    label: movementLabel,
    value: `Conviction ${convictionRose ? "rose" : "eased"} ${magnitude.toFixed(1)} pp`,
    note: `Entry ${formatAmerican(movement.open)} → ${formatAmerican(movement.current)} ${entryImproved ? "improved" : "worsened"}`,
    tone: convictionRose ? "emerald" : "amber",
  };
}

function footballPublicPriceSignal(market: MarketEdgeDto, movement: CoherentMovement): FootballMarketSignal {
  const consensus = displayedConsensusSection(market);
  const publicRead = splitSectionSignal(consensus);
  const moneyLeader = publicRead.moneyLeader;
  const ticketLeader = publicRead.ticketLeader;
  if (!moneyLeader && !ticketLeader) {
    return { label: "Public vs price", value: "Unavailable", note: "Missing stays neutral", tone: "gray" };
  }
  if (publicRead.internallySplit && moneyLeader && ticketLeader) {
    return { label: "Public vs price", value: `Money ${moneyLeader} · tickets ${ticketLeader}`, note: "Public split · not sharp", tone: "gray" };
  }
  const publicLeader = moneyLeader ?? ticketLeader!;
  const movementDirection = coherentMovementDirection(market, movement);
  if (movementDirection === "neutral" || !market.pick) {
    return { label: "Public vs price", value: `Public leans ${publicLeader}`, note: "Price direction neutral", tone: "gray" };
  }
  const publicSupportsPick = sideMatchesPick(publicLeader, market.pick);
  const priceSupportsPick = movementDirection === "support";
  const agrees = publicSupportsPick === priceSupportsPick;
  return { label: "Public vs price", value: agrees ? "Signals agree" : "Signals diverge", note: `${splitDirectionalMeasure(publicRead)} → ${publicLeader} · retail context`, tone: agrees ? "emerald" : "amber" };
}

function footballSharpSignal(market: MarketEdgeDto, sport: "nfl" | "cfb", illustrativeSample = false): FootballMarketSignal {
  const sharp = resolveDisplayedSharpSplit(market, sport);
  const leader = splitLeader(sharp.section, "moneyPct");
  if (sharp.section?.rows.length) {
    // Source provenance remains in the response DTO for audit and hierarchy
    // selection, but every approved complete fallback occupies the established
    // member-facing Sharp Book Splits surface without substitute-book labeling.
    return illustrativeSample
      ? { label: "Sample sharp-book read", value: leader ? `Sample · ${leader}` : "Sample", note: "Illustrative Sharp Book Splits", tone: "violet" }
      : { label: "Verified sharp", value: leader ? `Verified · ${leader}` : "Verified", note: "Sharp Book Splits", tone: "violet" };
  }
  const status = sharp.availabilityStatus === "pending" || sharp.availabilityStatus === "provider_limited" ? "Pending" : "Unavailable";
  return illustrativeSample
    ? { label: "Sample sharp-book read", value: status, note: status === "Pending" ? "Sample split not supplied" : "Missing stays neutral", tone: "gray" }
    : { label: "Verified sharp", value: status, note: status === "Pending" ? "No verified split yet" : "Missing stays neutral", tone: "gray" };
}

function CompactFirstInningOddsMovement({ market, tone, lineClass, illustrativeSample = false }: { market: MarketEdgeDto; tone: "emerald" | "amber" | "gray"; lineClass: string; illustrativeSample?: boolean }) {
  const board = market.fiMarketBoard ?? null;
  if (!board) {
    return <section className="mt-3 rounded-lg border border-white/[0.09] bg-black/25 p-3"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">First-inning odds</p><p className="mt-2 text-[8px] leading-relaxed text-gray-600">{illustrativeSample ? "A two-sided NRFI/YRFI price board is not included in this sample." : "A verified two-sided NRFI/YRFI price board is unavailable in this snapshot."}</p></section>;
  }
  const directionalPick = /^(NRFI|YRFI)$/i.test(market.pick?.trim() ?? "");
  const row = (label: "NRFI" | "YRFI", open: number | null, previous: number | null, current: number | null) => {
    const currentTone = tone === "emerald" ? "emerald" : tone === "amber" ? "amber" : "gray";
    return <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-gray-200">{label}</p><p className="font-mono text-sm font-black text-white">{formatAmerican(current)}</p></div><div className="mt-3 grid grid-cols-[auto_1fr_auto_1fr_auto] items-center gap-2"><PricePoint label="First observed" value={formatAmerican(open)} line={board.line} /><div className={`h-px bg-gradient-to-r ${lineClass}`} /><PricePoint label="Prior observed" value={formatAmerican(previous)} line={board.line} /><div className={`h-px bg-gradient-to-r ${lineClass}`} /><PricePoint label="Current" value={formatAmerican(current)} line={board.line} tone={currentTone} /></div></div>;
  };
  return <section className="mt-3 rounded-lg border border-white/[0.09] bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">First-inning odds movement</p><p className="mt-0.5 text-[7px] font-semibold text-gray-600">NRFI and YRFI · {illustrativeSample ? "Illustrative consensus" : formatFiSource(board.source)} · {board.line === null ? "line unavailable" : `line ${formatNumber(board.line)}`}</p></div><span className="text-[7px] font-black uppercase tracking-wider text-gray-500">Two-sided market</span></div><div className="mt-3 flex flex-col gap-2">{row("NRFI", board.nrfiOpenAmerican ?? null, board.nrfiPreviousAmerican ?? null, board.nrfiAmerican)}{row("YRFI", board.yrfiOpenAmerican ?? null, board.yrfiPreviousAmerican ?? null, board.yrfiAmerican)}</div><p className="mt-2 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? `Both outcomes use illustrative price history. The ${market.pick ?? "displayed"} direction is sample context, not a live signal.` : directionalPick ? `Both outcomes are shown for context. Directional support for ${market.pick} is only claimed when its same-book price trail is verified.` : "Both outcomes are shown because a Toss-Up has no selected side. No directional movement claim is made without a verified selected-side trail."}</p></section>;
}

function CompactOddsMovement({ market, tone, lineClass, compact = false, illustrativeSample = false }: { market: MarketEdgeDto; tone: "emerald" | "amber" | "gray"; lineClass: string; compact?: boolean; illustrativeSample?: boolean }) {
  const movement = resolveCoherentMovement(market);
  const opposingMovement = resolveOpposingMovement(market);
  const observed = !market.pick && market.observedMarketQuote?.quotes.length === 2 && market.observedMarketQuote.quotes.every(quote=>Boolean(quote.history?.length)) ? market.observedMarketQuote : null;
  const soccerBoard = market.soccerPriceBoard;
  const publishedIsVerified = market.oddspherePostedMatchesPick === true;
  const trackedBook = soccerBoard?.sportsbook ?? observed?.sportsbook ?? movement.sportsbook;
  const pickAlreadyIncludesLine = market.pick !== null && /(?:^|\s)[+-]?\d+(?:\.\d+)?(?:\s|$)/.test(market.pick);
  const trackedLine = movement.currentLine ?? market.line;
  const pickContext = market.pick && trackedLine !== null && !pickAlreadyIncludesLine ? `${market.pick} ${formatNumber(trackedLine)}` : market.pick;
  const consensusMovement = trackedBook?.trim().toLowerCase() === "consensus";
  const movementProvenance = movement.coherentTrail
    ? consensusMovement ? "consensus price movement" : "same-book trail"
    : null;
  const context = [pickContext, consensusMovement ? null : trackedBook ? formatSportsbook(trackedBook) : null, movementProvenance].filter(Boolean).join(" · ");
  const evaluatedPrice = market.gradePriceAmerican ?? market.priceAmerican;
  const currentPrice = currentDisplayedPrice(market);
  const contextOnlyPrediction = market.marketPrediction?.status === "available" &&
    market.marketPrediction.source === "playbook_consensus" && currentPrice === null
    ? market.marketPrediction
    : null;
  if (contextOnlyPrediction) {
    return <section className="mt-3 rounded-lg border border-amber-300/15 bg-amber-400/[0.035] p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-amber-200">Sportsbook odds unavailable</p><p className="mt-1 text-sm font-black text-white">{contextOnlyPrediction.label}</p></div><span className="rounded-full border border-amber-300/20 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-amber-200">Consensus line only</span></div><p className="mt-2 text-[8px] leading-relaxed text-gray-400">Playbook consensus{contextOnlyPrediction.observedAt ? ` · ${formatTimestamp(contextOnlyPrediction.observedAt)}` : ""}. No eligible named-book American price was captured for this market in the current snapshot, so OddSphere does not display a price, implied market probability, or movement trail.</p></section>;
  }
  const evaluationDiffers = evaluatedPrice !== null && currentPrice !== null && evaluatedPrice !== currentPrice;
  const movementReferenceDiffers =
    movement.sportsbook !== null &&
    market.currentPriceSportsbook !== null &&
    market.currentPriceSportsbook !== undefined &&
    movement.sportsbook.toLowerCase() !== market.currentPriceSportsbook.toLowerCase();
  const movementRow = (label: string, value: CoherentMovement, selected: boolean) => {
    const direction = observed ? {label:"Recorded",tone:"gray" as const} : movementRowDirection(market, value, selected);
    const directionClass = direction.tone === "emerald" ? "text-emerald-300" : direction.tone === "teal" ? "text-teal-300" : direction.tone === "red" ? "text-red-300" : direction.tone === "amber" ? "text-amber-300" : "text-gray-600";
    const connectorClass = direction.tone === "emerald" ? "from-gray-700 via-emerald-500/50 to-emerald-400/50" : direction.tone === "teal" ? "from-gray-700 via-teal-500/40 to-teal-400/40" : direction.tone === "red" ? "from-gray-700 via-red-500/55 to-red-400/55" : direction.tone === "amber" ? "from-gray-700 via-amber-500/45 to-amber-400/45" : selected ? lineClass : "from-gray-700 via-violet-500/40 to-gray-600";
    const openingPoint = <PricePoint label={value.openingLabel} value={formatAmerican(value.open)} line={value.openLine} />;
    // A repeated Prior is still a real timestamped market observation. Keep
    // the compact football map at Opening -> Prior -> Current whenever the
    // same-book trail actually contains an intermediate capture; suppressing
    // a duplicate value falsely makes a three-observation trail look like a
    // two-observation trail. Never manufacture Prior for a two-stop trail.
    const showPrior = !compact || value.hasIntermediateObservation === true;
    const compactDirection = compact && selected && value.coherentTrail && value.open !== null && value.current !== null
      ? footballMovementSignal(market, value).value
      : direction.label;
    return <div className="rounded-lg border border-white/[0.08] bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-gray-200">{label}</p><div className="flex items-center gap-2"><span className={`text-[7px] font-black uppercase tracking-wider ${directionClass}`}>{compactDirection}</span><p className="text-[7px] font-semibold text-gray-600">{value.sportsbook ? formatSportsbook(value.sportsbook) : "book unavailable"}</p></div></div>{value.coherentTrail ? <div className={`mt-3 grid items-center gap-2 ${showPrior ? "grid-cols-[auto_1fr_auto_1fr_auto]" : "grid-cols-[auto_1fr_auto]"}`}>{openingPoint}<div className={`h-px bg-gradient-to-r ${connectorClass}`} />{showPrior ? <><PricePoint label="Prior" value={formatAmerican(value.previous)} line={value.previousLine} /><div className={`h-px bg-gradient-to-r ${connectorClass}`} /></> : null}<PricePoint label="Current" value={formatAmerican(value.current)} line={value.currentLine} tone={direction.tone} /></div> : <div className="mt-3 flex items-end justify-between gap-3"><div><p className="text-[6px] font-black uppercase tracking-wider text-gray-600">Current quote</p><p className="mt-0.5 font-mono text-sm font-black text-gray-200">{formatAmerican(value.current)}</p></div><p className="max-w-[13rem] text-right text-[7px] leading-relaxed text-gray-600">No earlier different same-book quote is stored.</p></div>}</div>;
  };
  const rows = soccerBoard?.rows.length
    ? [...soccerBoard.rows]
        .sort((a, b) => Number(b.selected) - Number(a.selected))
        .map((row) => ({
          key: row.side,
          label: row.label,
          selected: row.selected,
          movement: resolveStandaloneMovement(row.odds_trail ?? [], row.price_american, soccerBoard.sportsbook, market.line),
        }))
    : observed ? observed.quotes.map((quote,index)=>({
        key:`observed-${index}`,label:quote.label,selected:false,
        movement:{...resolveStandaloneMovement(quote.history??[],quote.american,observed.sportsbook,quote.line),
          openingLabel:quote.history?.[0]?.source==="provider_opening"?"Opening" as const:"First recorded" as const},
      })) : [
        { key: "selected", label: market.pick ?? heldTrackedSideLabel(market), selected: true, movement },
        ...(opposingMovement && market.opposingOddsTrail
          ? [{ key: "opposing", label: market.opposingOddsTrail.label, selected: false, movement: opposingMovement }]
          : []),
      ];
  const selectedRow = rows.find((row) => row.selected) ?? null;
  const opposingRow = rows.find((row) => !row.selected) ?? null;
  const opposingUsesDifferentLine =
    selectedRow !== null && opposingRow !== null && !dailyEdgeOpposingQuotePairMatches({
      selectedLine: selectedRow.movement.currentLine,
      opposingLine: opposingRow.movement.currentLine,
      selectedBook: selectedRow.movement.sportsbook,
      opposingBook: opposingRow.movement.sportsbook,
      opposingSide: market.opposingOddsTrail?.side ?? null,
    });
  return <section data-movement-evidence-release={market.movementEvidenceRelease} className="mt-3 rounded-lg border border-white/[0.09] bg-black/25 p-3"><div className="flex items-center justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">{compact ? "Exact price map" : "Odds movement"}</p>{context ? <p className="mt-0.5 text-[7px] font-semibold text-gray-600">{context}</p> : null}</div><span className={`text-[7px] font-black uppercase tracking-wider ${tone === "emerald" ? "text-emerald-300" : tone === "amber" ? "text-amber-300" : "text-gray-500"}`}>{tone === "emerald" ? "Supporting" : tone === "amber" ? "Resisting" : "Neutral"}</span></div><div className="mt-3 grid gap-2">{rows.map((row) => <div key={row.key}>{movementRow(row.label, row.movement, row.selected)}</div>)}</div>{opposingUsesDifferentLine ? <p className="mt-2 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? "The sample opposing outcome uses its own illustrative line and is context only—not a two-sided fair-price pair or grading input." : "The available opposing outcome is shown at its own verified book and line because no trusted matching pair was available. It is market context only—not a two-sided fair-price pair or a grading input."}</p> : null}{movementReferenceDiffers ? <p className="mt-2 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? "The illustrative movement trail and current sample quote use separate labeled sources; they are not mixed into one trail." : <>Movement uses the richest verified two-sided same-book history at {formatSportsbook(movement.sportsbook!)}. The current best quote remains {formatAmerican(currentPrice)} at {formatSportsbook(market.currentPriceSportsbook!)}; the books are never mixed into one trail.</>}</p> : null}{soccerBoard ? <p className="mt-2 text-[7px] leading-relaxed text-gray-600">All outcomes use the same Daily Edge movement timeline. The highlighted row is the graded side; the other rows are market context only.</p> : null}{evaluationDiffers ? <p className="mt-2 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? `Sample quote ${formatAmerican(currentPrice)}; sample recommendation evaluated at ${formatAmerican(evaluatedPrice)}.` : <>Current quote {formatAmerican(currentPrice)}{market.currentPriceSportsbook ? ` at ${formatSportsbook(market.currentPriceSportsbook)}` : ""}; recommendation evaluated at {formatAmerican(evaluatedPrice)}. Live movement does not silently re-grade the pick.</>}</p> : null}{market.oddspherePostedAmerican != null && !publishedIsVerified ? <p className="mt-1 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? "Published sample price omitted because it does not match the selected side." : "Published price omitted because its selected side was not explicitly verified."}</p> : null}</section>;
}

function CompactPointLineMovement({ market }: { market: MarketEdgeDto }) {
  const isTotal = /^(Over|Under)\b/i.test(market.pick ?? "") || market.modelTotal !== null || market.marketTotal !== null;
  const stops = (market.lineTrail ?? []).filter((stop) => stop.line !== null && Number.isFinite(stop.line));
  const isSpread = !isTotal && market.line !== null && /(?:^|\s)[+-]\d+(?:\.\d+)?(?:\s|$)/.test(market.pick ?? "");
  if (!isTotal && !isSpread) return null;
  const terminal = stops[stops.length - 1] ?? null;
  const current = terminal?.line ?? market.line;
  if (current === null) return null;
  const sameBook = terminal?.sportsbook
    ? stops.filter((stop) => publicMarketBookKey(stop.sportsbook) === publicMarketBookKey(terminal.sportsbook))
    : [];
  const coherent = sameBook.length >= 2 && (terminal?.label === "current" || terminal?.label === "locked");
  let first = coherent ? sameBook[0]?.line ?? null : null;
  let previous: number | null = null;
  if (coherent) {
    for (let index = sameBook.length - 2; index > 0; index -= 1) {
      const candidate = sameBook[index]?.line ?? null;
      if (candidate !== null && !sameTrackedLine(candidate, current)) {
        previous = candidate;
        break;
      }
    }
    if (previous === null && sameBook.length >= 2) previous = sameBook[sameBook.length - 2]?.line ?? null;
  }
  const pointSummary = publicPointLineSummary(market);
  if (pointSummary) { first = pointSummary.openLine; previous = pointSummary.previousLine; }
  const spreadSide = !isTotal ? (market.pick ?? "Spread").replace(/\s+[+-]?\d+(?:\.\d+)?(?:\s|$).*/, "").trim() || "Selected side" : null;
  const direction = !coherent || first === null
    ? "Pending"
    : sameTrackedLine(first, current)
      ? pointSummary?.returnedToOpening ? "Returned to opening" : "Unchanged"
      : isTotal
        ? current > first ? "Total rose" : "Total fell"
        : current < first ? `${spreadSide} strengthened` : `${spreadSide} eased`;
  const formatPointLine = (value: number) => isSpread ? formatSigned(value) : formatNumber(value);
  const point = (label: string, value: number | null, currentPoint = false) => <div className="min-w-0"><p className="text-[6px] font-black uppercase tracking-wider text-gray-600">{label}</p><p className={`mt-0.5 font-mono text-sm font-black ${currentPoint ? "text-violet-200" : "text-gray-200"}`}>{value === null ? "—" : formatPointLine(value)}</p></div>;
  const firstLabel = pointSummary?.openingLabel ?? (coherent && market.lockedLineAt == null && sameBook[0]?.source !== "provider_opening" ? "First recorded" : "Opening");
  const marketLabel = isTotal ? "Total" : `${spreadSide} spread`;
  const lineSource = terminal?.sportsbook?.trim().toLowerCase() === "consensus"
    ? "Consensus line history"
    : terminal?.sportsbook
      ? `${formatSportsbook(terminal.sportsbook)} · same-book line`
      : `Current ${isTotal ? "total" : "spread"} line`;
  return <section className="mt-3 rounded-lg border border-white/[0.09] bg-black/25 p-3"><div className="flex items-center justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">{marketLabel} line movement</p><p className="mt-0.5 text-[7px] font-semibold text-gray-600">{lineSource}</p></div><span className={`text-[7px] font-black uppercase tracking-wider ${coherent ? "text-violet-300" : "text-gray-500"}`}>{direction}</span></div><div className="mt-3 grid grid-cols-[auto_1fr_auto_1fr_auto] items-center gap-2">{point(firstLabel, first)}<div className="h-px bg-gradient-to-r from-gray-700 via-violet-500/50 to-violet-400/50" />{point("Prior", previous)}<div className="h-px bg-gradient-to-r from-gray-700 via-violet-500/50 to-violet-400/50" />{point("Current", current, true)}</div>{coherent ? null : <p className="mt-2 text-[7px] leading-relaxed text-gray-600">A coherent same-book opener is unavailable. The current line is shown without a movement claim.</p>}</section>;
}

function AvailabilityContext({ report, market }: { report: DailyEdgeGameAvailability; market: MarketEdgeDto }) {
  const players = report.teams.flatMap((team) => team.players);
  if (players.length === 0) return <Unavailable label="The external availability report returned no listed players; absence is not treated as confirmed availability." />;
  const relationship = availabilityMoveRelationship(report, market);
  const latestReport = latestAvailabilityReportTime(report);
  const previousReport = report.freshnessStatus === "previous_day";
  return <section className="rounded-xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.07] to-black/20 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-amber-200">Injuries &amp; Availability</p><p className="mt-1 text-[11px] font-black text-white">{report.sourceLabel}</p><p className="mt-1 text-[7px] text-gray-600">{latestReport ? `Latest listed update · ${formatAvailabilityTime(latestReport)}` : "Report time unavailable"}</p></div>{previousReport ? <span className="rounded-full border border-amber-300/25 bg-amber-400/[0.08] px-2 py-1 text-[7px] font-black uppercase tracking-wider text-amber-200">Previous report</span> : report.sourceUrl ? <a href={report.sourceUrl} target="_blank" rel="noreferrer" className="rounded-full border border-white/[0.10] px-2 py-1 text-[7px] font-black uppercase tracking-wider text-gray-400 hover:text-white">View source ↗</a> : <span className="rounded-full border border-white/[0.08] px-2 py-1 text-[7px] font-black uppercase tracking-wider text-gray-500">{report.source}</span>}</div>{previousReport ? <p className="mt-3 rounded-lg border border-amber-300/15 bg-amber-400/[0.05] px-3 py-2 text-[8px] leading-relaxed text-amber-100/75">Playbook has not published a report dated for today. Showing its latest report dated {report.reportDate ?? "the previous day"}; verify player statuses before acting.</p> : null}<div className="mt-3 grid grid-cols-2 gap-2">{report.teams.map((team) => <div key={team.abbreviation} className="rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-white">{team.abbreviation}</p><span className="text-[8px] font-black text-amber-200">{team.players.length} listed</span></div><p className="mt-1 truncate text-[7px] text-gray-600">{team.players.length > 0 ? team.players.map((player) => player.name).join(", ") : "No players listed"}</p></div>)}</div><p className="mt-3 text-[8px] leading-relaxed text-gray-500">{relationship}</p><details className="group mt-3 rounded-lg border border-white/[0.08] bg-black/20 px-3"><summary className="flex cursor-pointer list-none items-center justify-between py-2 text-[8px] font-black text-gray-300"><span>View {players.length} reported player{players.length === 1 ? "" : "s"}</span><span className="text-gray-600 transition-transform group-open:rotate-180">⌄</span></summary><div className="grid gap-2 border-t border-white/[0.06] py-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{report.teams.map((team) => <AvailabilityTeam key={team.abbreviation} team={team} />)}</div></details><p className="mt-3 text-[7px] leading-relaxed text-gray-600">This external report is explanatory context only. It does not change the displayed OddSphere prediction, grade, or stake, and an omitted player is not treated as confirmed available.</p></section>;
}

function MlbAvailabilityUnavailable({ illustrativeSample = false }: { illustrativeSample?: boolean }) {
  return <section className="rounded-xl border border-amber-300/15 bg-amber-400/[0.025] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-amber-200">Injuries &amp; Availability</p><p className="mt-1 text-[11px] font-black text-white">{illustrativeSample ? "Not included in this sample" : "Report temporarily unavailable"}</p></div><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2 py-1 text-[7px] font-black uppercase tracking-wider text-amber-200">{illustrativeSample ? "Sample context" : "Verify status"}</span></div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">{illustrativeSample ? "No illustrative MLB injury report is attached to this sample matchup. No player availability should be inferred." : "No verified MLB injury report is attached to this matchup right now. The section remains visible because a missing report is not evidence that every player is available."}</p></section>;
}

function AvailabilityTeam({ team }: { team: DailyEdgeTeamAvailability }) {
  return <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-white">{team.abbreviation}</p><span className="text-[7px] font-bold text-gray-600">{team.players.length} listed</span></div>{team.players.length > 0 ? <div className="mt-2 space-y-2">{team.players.map((player) => <div key={`${player.name}-${player.reportedAt}`} className="border-t border-white/[0.06] pt-2 first:border-t-0 first:pt-0"><div className="flex items-start justify-between gap-2"><p className="text-[8px] font-black text-gray-200">{player.name}{player.position ? <span className="ml-1 font-semibold text-gray-600">{player.position}</span> : null}</p><span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-1.5 py-0.5 text-[6px] font-black uppercase text-amber-200">{player.status}</span></div><p className="mt-0.5 text-[7px] text-gray-600">{player.detail ?? "Reason unavailable"}{player.reportedAt ? ` · ${formatAvailabilityTime(player.reportedAt)}` : " · time unavailable"}</p></div>)}</div> : <p className="mt-2 text-[7px] text-gray-600">No listed players in this report.</p>}</div>;
}

function availabilityMoveRelationship(report: DailyEdgeGameAvailability, market: MarketEdgeDto): string {
  if (report.source === "Playbook") {
    return "This team injury report is current slate context. It does not establish that an absence caused the price move or that every listed player affects this matchup equally.";
  }
  const reportTimes = report.teams.flatMap((team) => team.players).map((player) => Date.parse(player.reportedAt ?? "")).filter(Number.isFinite);
  const moveTimes = (market.oddsTrail ?? []).map((stop) => Date.parse(stop.observedAt ?? "")).filter(Number.isFinite);
  if (reportTimes.length === 0 || moveTimes.length < 2) return "Listed availability belongs beside the market move, but the stored timestamps are not complete enough to claim what caused it.";
  const firstMove = Math.min(...moveTimes);
  const lastMove = Math.max(...moveTimes);
  const overlaps = reportTimes.some((time) => time >= firstMove && time <= lastMove);
  return overlaps
    ? "At least one availability update falls inside the tracked same-book movement window. That timing is relevant context, but it does not by itself prove causation."
    : "The report and market trail are both verified, but their stored timestamps do not establish that the listed availability caused this move.";
}

function formatAvailabilityTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "time unavailable";
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(date);
}

function latestAvailabilityReportTime(report: DailyEdgeGameAvailability): string | null {
  const times = report.teams
    .flatMap((team) => team.players)
    .map((player) => player.reportedAt)
    .filter((value): value is string => value !== null)
    .sort((a, b) => Date.parse(b) - Date.parse(a));
  return times[0] ?? report.reportUpdatedAt;
}

type OddsTrailStop = NonNullable<MarketEdgeDto["oddsTrail"]>[number];

type CoherentMovement = {
  open: number | null;
  previous: number | null;
  current: number | null;
  openLine: number | null;
  previousLine: number | null;
  currentLine: number | null;
  sportsbook: string | null;
  coherentTrail: boolean;
  openingLabel: "Opening" | "First recorded";
  hasIntermediateObservation?: boolean;
  verifiedDirection?: "support" | "resistance";
};

function resolveCoherentMovement(market: MarketEdgeDto): CoherentMovement {
  const pointSummary = publicPointLineSummary(market);
  if (pointSummary) return pointSummary;
  const displayedPrice = currentDisplayedPrice(market);
  const displayedBook = currentDisplayedSportsbook(market);
  // Group by book—not by point line—through the same public helper as the chart.
  const {trail,coherent}=publicMarketDisplayStops(market,displayedPrice,displayedBook);
  if (coherent) {
    const first = coherent[0]!;
    const terminal = coherent[coherent.length - 1]!;
    // Prefer the latest genuinely different quote so Prior communicates a
    // movement rather than repeating Current. If the book has multiple timed
    // observations but the quote never changed, retain the latest observation
    // as Prior so the timestamped three-point history remains honest.
    let previous: OddsTrailStop | null = null;
    for (let index = coherent.length - 2; index > 0; index -= 1) {
      const candidate = coherent[index]!;
      if (candidate.american !== terminal.american || !sameTrackedLine(candidate.line, terminal.line)) {
        previous = candidate;
        break;
      }
    }
    if (previous === null && coherent.length >= 2) previous = coherent[coherent.length - 2]!;
    return { open: first.american, previous: previous?.american ?? null, current: terminal.american, openLine: first.line, previousLine: previous?.line ?? null, currentLine: terminal.line ?? first.line, sportsbook: terminal.sportsbook, coherentTrail: true, openingLabel: market.movementEvidenceRelease && first.source !== "provider_opening" ? "First recorded" : "Opening", hasIntermediateObservation: coherent.length >= 3 };
  }
  // A current-only best-price trail must stay attached to that exact stored
  // quote. `marketReadV2.movement` belongs to the writer-time evaluation and
  // can legitimately reference a different book/line. Combining its price or
  // line with the response-time displayed sportsbook creates a tuple that
  // never existed. Use the persisted terminal trail stop whenever one exists
  // and fail closed on Opening/Prior until that same book has another capture.
  const currentOnly = resolveDailyEdgeCurrentOnlyMovement({
    trail,
    displayedPrice,
    displayedBook,
    fallbackLine: market.line,
  });
  return {
    open: currentOnly.open,
    previous: null,
    current: currentOnly.current,
    openLine: currentOnly.openLine,
    previousLine: null,
    currentLine: currentOnly.currentLine,
    sportsbook: currentOnly.sportsbook,
    coherentTrail: false,
    openingLabel: "Opening",
    hasIntermediateObservation: false,
  };
}

function formatSportsbook(value: string): string {
  const known: Record<string, string> = { fanduel: "FanDuel", draftkings: "DraftKings", betmgm: "BetMGM", hardrock: "Hard Rock", thescorebet: "theScore Bet", betonline: "BetOnline", ballybet: "Bally Bet", pinnacle: "Pinnacle", circa: "Circa", saba: "Saba" };
  return known[value.toLowerCase()] ?? value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

function sameTrackedLine(first: number | null, current: number | null): boolean {
  if (first === null || current === null) return first === current;
  return Math.abs(first - current) < 0.001;
}

type MarketPulseTone = "emerald" | "amber" | "gray";
function resolveMarketPulseMovement(market: MarketEdgeDto): CoherentMovement {
  return resolveFirstInningMarketPulseMovement(market) ??
    resolvePointLineMarketPulseMovement(market) ??
    resolveCoherentMovement(market);
}

function movementRowDirection(market: MarketEdgeDto, movement: CoherentMovement, selected: boolean): { label: "Toward pick" | "Against pick" | "Slight toward" | "Slight against" | "Flat" | "Unverified"; tone: "emerald" | "teal" | "red" | "amber" | "gray" } {
  if (!movement.coherentTrail || movement.open === null || movement.current === null) return { label: "Unverified", tone: "gray" };
  if (!sameTrackedLine(movement.openLine, movement.currentLine)) {
    if (!selected) return { label: "Unverified", tone: "gray" };
    const direction = coherentMovementDirection(market, movement);
    return direction === "support" ? { label: "Toward pick", tone: "emerald" } : direction === "resistance" ? { label: "Against pick", tone: "red" } : { label: "Flat", tone: "gray" };
  }
  const impliedDelta = 100 * (pickRelativeImpliedProbabilityDelta(movement.open, movement.current) ?? 0);
  const magnitude = Math.abs(impliedDelta);
  if (magnitude < 0.1) return { label: "Flat", tone: "gray" };
  const helpsPick = selected ? impliedDelta > 0 : impliedDelta < 0;
  // The Market Pulse already uses 1.25 implied-probability points as the
  // boundary for a meaningful directional move. Keep the row-level visual
  // language on that same scale: real but sub-threshold changes are amber,
  // while only material resistance is red and material support is green.
  if (magnitude < 1.25) return helpsPick ? { label: "Slight toward", tone: "teal" } : { label: "Slight against", tone: "amber" };
  return helpsPick ? { label: "Toward pick", tone: "emerald" } : { label: "Against pick", tone: "red" };
}

function resolveStandaloneMovement(
  stops: OddsTrailStop[],
  fallbackCurrent: number | null,
  fallbackSportsbook: string | null,
  fallbackLine: number | null,
): CoherentMovement {
  const valid = stops.filter((stop) => Number.isFinite(stop.american));
  const terminal = valid.at(-1) ?? null;
  const terminalBook = terminal?.sportsbook ?? fallbackSportsbook;
  const sameBook = terminalBook ? valid.filter((stop) => publicMarketBookKey(stop.sportsbook) === publicMarketBookKey(terminalBook)) : valid;
  const hasProviderOpening = sameBook.some((stop) => stop.source === "provider_opening");
  const coherentTrail = sameBook.length >= 2 && (
    terminal?.label === "current" ||
    terminal?.label === "locked" ||
    hasProviderOpening
  );
  const first = coherentTrail ? sameBook[0]! : null;
  let previous: OddsTrailStop | null = null;
  if (coherentTrail) {
    for (let index = sameBook.length - 2; index > 0; index -= 1) {
      const candidate = sameBook[index]!;
      if (candidate.american !== terminal?.american || !sameTrackedLine(candidate.line, terminal?.line ?? null)) {
        previous = candidate;
        break;
      }
    }
    if (previous === null && sameBook.length > 2) previous = sameBook[sameBook.length - 2]!;
  }
  return {
    open: first?.american ?? valid.find((stop) => stop.label === "first" || stop.label === "open")?.american ?? null,
    previous: previous?.american ?? null,
    current: terminal?.american ?? fallbackCurrent,
    openLine: first?.line ?? fallbackLine,
    previousLine: previous?.line ?? null,
    currentLine: terminal?.line ?? fallbackLine,
    sportsbook: terminalBook,
    coherentTrail,
    openingLabel: "Opening",
    hasIntermediateObservation: sameBook.length >= 3,
  };
}

function resolveOpposingMovement(market: MarketEdgeDto): CoherentMovement | null {
  const stops = (market.opposingOddsTrail?.stops ?? []).filter((stop) => Number.isFinite(stop.american));
  if (stops.length === 0) return null;
  const terminal = stops[stops.length - 1]!;
  const pointSummary = publicPointLineSummary({ ...market, line: terminal.line, currentPriceAmerican: terminal.american, currentPriceSportsbook: terminal.sportsbook, lineTrail: stops, oddsTrail: stops });
  if (pointSummary) return pointSummary;
  const sameBook = terminal.sportsbook
    ? stops.filter((stop) => publicMarketBookKey(stop.sportsbook) === publicMarketBookKey(terminal.sportsbook))
    : [];
  const coherentTrail =
    sameBook.length >= 2 &&
    (terminal.label === "current" || terminal.label === "locked");
  const first = coherentTrail ? sameBook[0]! : null;
  let previous: OddsTrailStop | null = null;
  if (coherentTrail) {
    for (let index = sameBook.length - 2; index > 0; index -= 1) {
      const candidate = sameBook[index]!;
      if (candidate.american !== terminal.american || !sameTrackedLine(candidate.line, terminal.line)) {
        previous = candidate;
        break;
      }
    }
    if (previous === null && sameBook.length >= 2) previous = sameBook[sameBook.length - 2]!;
  }
  return {
    open: first?.american ?? null,
    previous: previous?.american ?? null,
    current: terminal.american,
    openLine: first?.line ?? null,
    previousLine: previous?.line ?? null,
    currentLine: terminal.line,
    sportsbook: terminal.sportsbook,
    coherentTrail,
    openingLabel: market.movementEvidenceRelease && first?.source !== "provider_opening" ? "First recorded" : "Opening",
    hasIntermediateObservation: sameBook.length >= 3,
  };
}

function sourceCoherentMarketPulse(market: MarketEdgeDto, movement: CoherentMovement): { chip: string; detail: string; tone: MarketPulseTone } {
  const decision = market.recommendationDecision;
  // `publicSplits` is the display authority: response-time provider data on
  // open cards and the persisted recommendation snapshot after lock. The
  // pulse and the bars must describe the same coherent snapshot.
  const consensus = displayedConsensusSection(market);
  const sharp = decision?.sharpBookSplits ?? null;
  const consensusSignal = splitSectionSignal(consensus);
  const sharpSignal = splitSectionSignal(sharp);
  const consensusLeader = consensusSignal.direction;
  const sharpLeader = sharpSignal.direction;
  const splitConflict = splitSourcesConflict(consensus, sharp);
  const movementDirection = coherentMovementDirection(market, movement);
  const movementCopy = coherentMovementSummary(market, movement, movementDirection);
  const splitCopy = splitConflict ? [
    splitSourceComparison("Money", consensusSignal.moneyLeader, sharpSignal.moneyLeader),
    splitSourceComparison("Tickets", consensusSignal.ticketLeader, sharpSignal.ticketLeader),
  ].filter(Boolean).join(" · ") : null;

  if (splitConflict) {
    return {
      chip: "Split sources disagree",
      detail: [movementCopy, splitCopy].filter(Boolean).join(" "),
      tone: "gray",
    };
  }

  if (movementDirection === "support") {
    return { chip: "Price movement supports our side", detail: movementCopy ?? "", tone: "emerald" };
  }
  if (movementDirection === "resistance") {
    return { chip: "Price movement resists our side", detail: movementCopy ?? "", tone: "amber" };
  }

  if (consensusSignal.internallySplit || sharpSignal.internallySplit) {
    const sections = [
      consensusSignal.internallySplit && consensusSignal.moneyLeader && consensusSignal.ticketLeader
        ? `Public money leans ${consensusSignal.moneyLeader}, while public tickets lean ${consensusSignal.ticketLeader}.`
        : null,
      sharpSignal.internallySplit && sharpSignal.moneyLeader && sharpSignal.ticketLeader
        ? `Sharp-book money leans ${sharpSignal.moneyLeader}, while sharp-book tickets lean ${sharpSignal.ticketLeader}.`
        : null,
      !sharpSignal.internallySplit && sharpLeader
        ? `The sharp-book snapshot ${splitLeanStrength(sharp, market.pick ?? "") === "slight" ? "slightly " : ""}leans ${sharpLeader}.`
        : null,
    ];
    return {
      chip: consensusSignal.internallySplit ? "Public consensus is split" : "Sharp-book splits are mixed",
      detail: [movementCopy, ...sections].filter(Boolean).join(" "),
      tone: "gray",
    };
  }

  if (sharpLeader && market.pick && !splitSectionIsStale(sharp)) {
    const sharpSupports = sideMatchesPick(sharpLeader, market.pick);
    const strength = splitLeanStrength(sharp, market.pick);
    const slight = strength === "slight";
    return {
      chip: sharpSupports
        ? slight ? "Sharp-book splits slightly lean our side" : "Sharp-book splits support our side"
        : slight ? "Sharp-book splits slightly lean against our side" : "Sharp-book splits lean against our side",
      detail: [movementCopy, `The current sharp-book split snapshot ${slight ? "slightly " : ""}leans ${sharpLeader}.`].filter(Boolean).join(" "),
      tone: slight ? "gray" : sharpSupports ? "emerald" : "amber",
    };
  }

  const rawChip = market.marketReadV2?.label ?? decision?.resolvedMarketRead.label ?? market.marketInterpretation?.chipLabel ?? dailyEdgePresentationVerdict(market).label;
  const rawDetail = market.marketReadV2?.explanation ?? decision?.resolvedMarketRead.copy ?? market.marketInterpretation?.detail?.[0] ?? market.riskLine;
  if (/sharp money/i.test(rawChip)) {
    const consensusSupports = consensusLeader && market.pick ? sideMatchesPick(consensusLeader, market.pick) : null;
    const measure = splitDirectionalMeasure(consensusSignal);
    const consensusLabel = measure === "Money" ? "Consensus money split" : measure === "Tickets" ? "Consensus ticket split" : "Consensus split";
    return {
      chip: consensusSupports === true ? `${consensusLabel} supports our side` : consensusSupports === false ? `${consensusLabel} leans against our side` : "Consensus split signal",
      detail: [movementCopy, rawDetail.replace(/sharp money/gi, consensusLabel.toLowerCase())].filter(Boolean).join(" "),
      tone: consensusSupports === true ? "emerald" : consensusSupports === false ? "amber" : "gray",
    };
  }
  return {
    chip: rawChip,
    detail: [movementCopy, rawDetail].filter(Boolean).join(" "),
    tone: market.marketReadV2?.tone ?? decision?.resolvedMarketRead.tone ?? market.marketInterpretation?.chipTone ?? "gray",
  };
}

function currentAwareGuidedGuide(market: MarketEdgeDto, fallback: string): string {
  const heldGuide = dailyEdgeHeldGuide(market);
  if (heldGuide) return heldGuide;
  const guide = market.guidedGuide || fallback;
  if (!/market support is on the same side/i.test(guide)) return guide;
  const pulse = sourceCoherentMarketPulse(market, resolveMarketPulseMovement(market));
  if (pulse.tone === "emerald") return guide;
  const currentMarketCopy = pulse.tone === "amber"
    ? " Current market signals add resistance."
    : " Current market signals are mixed.";
  return guide.replace(/,?\s*and market support is on the same side\./i, ".") + currentMarketCopy;
}

function coherentMovementDirection(market: MarketEdgeDto, movement: CoherentMovement): "support" | "resistance" | "neutral" {
  if (!movement.coherentTrail || movement.open === null || movement.current === null) return "neutral";
  if (movement.verifiedDirection) return movement.verifiedDirection;
  const canonical = market.marketReadV2?.movement;
  const canonicalDirection = canonical?.directionRelativeToPick;
  const isVerifiedFirstInningPriceBoard =
    market.fiMarketBoard !== null &&
    market.fiMarketBoard !== undefined &&
    /^(NRFI|YRFI)$/i.test(market.pick?.trim() ?? "");
  const canonicalLineMatchesVisibleTrail =
    isVerifiedFirstInningPriceBoard ||
    (
      sameTrackedLine(canonical?.firstTrackedLine ?? null, movement.openLine) &&
      sameTrackedLine(canonical?.currentLine ?? null, movement.currentLine)
    );
  const canonicalMatchesVisibleTrail =
    canonical !== null &&
    canonical !== undefined &&
    canonical.firstTrackedPrice === movement.open &&
    canonical.currentPrice === movement.current &&
    canonicalLineMatchesVisibleTrail;
  if (sameTrackedLine(movement.openLine, movement.currentLine)) {
    // Same-line prices are selected-side American odds. Their raw numeric
    // direction reverses across favorites and underdogs, so the visible
    // endpoints—not a stale writer label—own the classification.
    const impliedDelta = 100 * (pickRelativeImpliedProbabilityDelta(movement.open, movement.current) ?? 0);
    if (Math.abs(impliedDelta) < 1.25) return "neutral";
    return impliedDelta > 0 ? "support" : "resistance";
  }
  if (
    canonicalMatchesVisibleTrail &&
    (canonicalDirection === "support" || canonicalDirection === "resistance")
  ) {
    return canonicalDirection;
  }
  if (!sameTrackedLine(movement.openLine, movement.currentLine)) {
    if (market.writerMovementDirection) return market.writerMovementDirection;
    return canonicalDirection === "support" || canonicalDirection === "resistance"
      ? canonicalDirection
      : "neutral";
  }
  return "neutral";
}

function coherentMovementSummary(market: MarketEdgeDto, movement: CoherentMovement, direction: "support" | "resistance" | "neutral"): string | null {
  if (!movement.coherentTrail || movement.open === null || movement.current === null) return null;
  const consensusMovement = movement.sportsbook?.trim().toLowerCase() === "consensus";
  const book = movement.sportsbook ? `${formatSportsbook(movement.sportsbook)} ` : "The same-book trail ";
  if (
    movement.openLine !== null &&
    movement.currentLine !== null &&
    !sameTrackedLine(movement.openLine, movement.currentLine)
  ) {
    const directionCopy = direction === "neutral"
      ? "with no verified directional edge"
      : `${direction === "support" ? "toward" : "against"} our side`;
    return consensusMovement
      ? `Consensus price movement ran from ${formatNumber(movement.openLine)} (${formatAmerican(movement.open)}) to ${formatNumber(movement.currentLine)} (${formatAmerican(movement.current)}), ${directionCopy}.`
      : `${book}line moved from ${formatNumber(movement.openLine)} (${formatAmerican(movement.open)}) to ${formatNumber(movement.currentLine)} (${formatAmerican(movement.current)}), ${directionCopy}.`;
  }
  const line = movement.currentLine ?? market.line;
  const lineCopy = line === null ? "" : ` at ${formatNumber(line)}`;
  if (consensusMovement) {
    return direction === "neutral"
      ? `Consensus price movement ran from ${formatAmerican(movement.open)} to ${formatAmerican(movement.current)}${lineCopy}; no meaningful directional edge was verified.`
      : `Consensus price movement ran from ${formatAmerican(movement.open)} to ${formatAmerican(movement.current)}${lineCopy}, ${direction === "support" ? "toward" : "against"} our side.`;
  }
  if (direction === "neutral") return `${book}moved from ${formatAmerican(movement.open)} to ${formatAmerican(movement.current)}${lineCopy}; no meaningful directional edge was verified.`;
  return `${book}moved from ${formatAmerican(movement.open)} to ${formatAmerican(movement.current)}${lineCopy}, ${direction === "support" ? "toward" : "against"} our side.`;
}

type SharpAvailabilityStatus = "complete" | "provider_limited" | "pending" | "stale" | "unavailable" | null;

function resolveDisplayedSharpSplit(market: MarketEdgeDto, sport: Sport | null): { section: MarketSplitDisplaySection | null; availabilityStatus: SharpAvailabilityStatus; selectedSharpIsSportsbook: boolean } {
  const decision = market.recommendationDecision;
  const sportsbook = market.sportsbookSplits ?? null;
  const sharp = decision?.sharpBookSplits ?? null;
  // Old cached MLB responses may predate the explicit availability field.
  // Keep their Sharp panel visible as Pending until the next snapshot refresh;
  // other sports retain their established unsupported/absent behavior.
  const sharpAvailability = market.sharpBookAvailability ?? (sport === "mlb" ? {
    status: "pending" as const,
    message: "Sharp-book split data is awaiting the next verified SharpAPI snapshot.",
    lastUpdated: null,
  } : null);
  const currentSharp = sharp?.rows.length && market.sharpBookAvailability?.status !== "stale" && !splitSectionIsStale(sharp)
    ? sharp
    : null;
  // One member-facing Sharp Book Splits card only. A current Circa row wins;
  // otherwise a complete named-book fill-in occupies the same established
  // card until Circa is current again. Stale Circa remains visible only when
  // no fresher approved sportsbook row is available.
  // `sportsbookSplits` is the response-boundary authority only when the
  // server has already determined that a complete fresher fallback should
  // silently replace the writer-captured row. Otherwise it is cleared.
  const selectedSharp = sportsbook?.rows.length ? sportsbook : currentSharp ?? sharp;
  const selectedSharpIsSportsbook = selectedSharp !== null && selectedSharp === sportsbook;
  const displayedSharp = selectedSharp ?? (sharpAvailability === null ? null : {
    label: "Sharp Book Signal" as const,
    rows: [],
    signal: sharpAvailability.message,
    lastUpdated: sharpAvailability.lastUpdated,
  });
  const availabilityStatus = selectedSharpIsSportsbook
    ? (splitSectionIsStale(displayedSharp) ? "stale" : "complete")
    : sharpAvailability?.status ?? (splitSectionIsStale(displayedSharp) ? "stale" : displayedSharp?.rows.length ? "complete" : displayedSharp ? "provider_limited" : null);
  return { section: displayedSharp, availabilityStatus, selectedSharpIsSportsbook };
}

function DefaultSplitSummary({ market, sport = null }: { market: MarketEdgeDto; sport?: Sport | null }) {
  const consensus = displayedConsensusSection(market);
  const sharpDisplay = resolveDisplayedSharpSplit(market, sport);
  const displayedSharp = sharpDisplay.section;
  // Source identity remains internal; use the shared public heading for every book.
  const draftKingsNetwork = sport === "cbb" && displayedSharp?.sourceBook === "draftkings_network" && displayedSharp.label === "DraftKings Splits";
  const displayedConflict = splitSourcesConflict(consensus, displayedSharp);
  if (consensus === null && displayedSharp === null) return <Unavailable label="Consensus and sharp-book split data are unavailable for this market." />;
  const hasSourceSpecificEvidence = displayedSharp !== null;
  return (
    <div className="mt-3 border-t border-white/[0.06] pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-gray-300">Market splits</p><p className="mt-0.5 text-[7px] text-gray-600">{hasSourceSpecificEvidence ? "Public and sharp splits remain separate signals" : "Public money and ticket distribution"}</p></div>{displayedConflict ? <span className="rounded-full border border-amber-400/25 bg-amber-400/[0.08] px-2 py-0.5 text-[7px] font-black uppercase tracking-wider text-amber-200">Sources conflict</span> : null}</div>
      <div className="mt-2 space-y-2">
        <SplitSourcePanel source="PUBLIC CONSENSUS" section={consensus} pick={market.pick} />
        {displayedSharp ? <SplitSourcePanel source={displayedSharp.label === "Sharp Book Signal" ? "SHARP SPLITS" : "SHARP BOOK SPLITS"} section={displayedSharp} pick={market.pick} availabilityStatus={draftKingsNetwork ? null : sharpDisplay.availabilityStatus} /> : null}
      </div>
      {displayedSharp?.rows.length ? <CrossSourceSplitRead consensus={consensus} sharp={displayedSharp} /> : null}
    </div>
  );
}

function SplitSourcePanel({ source, section, pick, availabilityStatus = null }: { source: "PUBLIC CONSENSUS" | "SHARP BOOK SPLITS" | "SHARP SPLITS"; section: MarketSplitDisplaySection | null; pick: string | null; availabilityStatus?: SharpAvailabilityStatus }) {
  const moneyLeader = splitLeader(section, "moneyPct");
  const ticketLeader = splitLeader(section, "betsPct");
  const isSharp = source === "SHARP BOOK SPLITS" || source === "SHARP SPLITS";
  const displayRows = canonicalSplitRows(section);
  const reconstructedPreLock = section?.evidenceContext === "locked_prelock_reconstruction";
  // Complete retained named-book rows show the values and established source
  // heading only. Do not turn continuity into a new status badge, timestamp,
  // warning, or replacement subtitle.
  const silentNamedBook = isSharp && Boolean(section?.rows.length) && !reconstructedPreLock;
  const availabilityLabel = reconstructedPreLock ? "Pre-lock evidence" : silentNamedBook ? null : availabilityStatus === "provider_limited" ? "Limited" : availabilityStatus === "pending" ? "Pending" : availabilityStatus === "complete" ? "Complete" : availabilityStatus === "unavailable" ? "Unavailable" : null;
  const splitPending = availabilityStatus === "pending" || availabilityStatus === "provider_limited";
  return <section className={`rounded-lg border p-3 ${isSharp ? "border-violet-400/20 bg-violet-500/[0.045]" : "border-white/[0.10] bg-black/20"}`}><div className="flex items-start justify-between gap-2"><div><div className="flex flex-wrap items-center gap-1.5"><p className={`text-[8px] font-black uppercase tracking-[0.14em] ${isSharp ? "text-violet-200" : "text-gray-300"}`}>{source}</p>{availabilityLabel ? <span className="rounded-full border border-violet-400/20 bg-violet-400/[0.07] px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wider text-violet-200">{availabilityLabel}</span> : null}</div>{!silentNamedBook ? <p className="mt-0.5 text-[7px] text-gray-600">{section?.lastUpdated ? `${reconstructedPreLock ? "Captured before lock · " : ""}${formatTimestamp(section.lastUpdated)}` : splitPending ? "No verified split yet" : section ? "Current snapshot" : "Unavailable"}</p> : null}</div>{moneyLeader ? <span className="rounded-full border border-white/[0.09] bg-black/20 px-2 py-0.5 text-[7px] font-black text-gray-300">Money → {moneyLeader}</span> : null}</div>{displayRows.length ? <div className="mt-3 space-y-3">{displayRows.slice(0, 2).map((row) => <SplitSideCard key={`${source}-${row.side}`} label={row.label} moneyPct={row.moneyPct} betsPct={row.betsPct} isPick={sideMatchesPick(row.label, pick)} />)}</div> : splitPending ? null : section?.signal ? <p className="mt-3 text-[9px] leading-relaxed text-gray-400">{section.signal}</p> : null}{moneyLeader && ticketLeader && moneyLeader.toLowerCase() !== ticketLeader.toLowerCase() ? <p className="mt-3 border-t border-white/[0.06] pt-2 text-[8px] leading-relaxed text-amber-200/80">Money leans {moneyLeader}; ticket count leans {ticketLeader}.</p> : null}</section>;
}

function SplitSideCard({ label, moneyPct, betsPct, isPick }: { label: string; moneyPct: number | null; betsPct: number | null; isPick: boolean }) {
  return <div><div className="mb-1.5 flex items-center gap-1.5"><p className="text-[9px] font-black text-gray-200">{label}</p>{isPick ? <span className="rounded border border-violet-400/20 bg-violet-400/[0.07] px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wider text-violet-200">Our read</span> : null}</div><div className="space-y-1.5"><SingleSplitBar label="Money" value={moneyPct} /><SingleSplitBar label="Tickets" value={betsPct} /></div></div>;
}

function SingleSplitBar({ label, value }: { label: "Money" | "Tickets"; value: number | null }) {
  const width = value === null ? 0 : Math.max(0, Math.min(100, value));
  const fill = label === "Money" ? "from-violet-700 to-violet-300" : "from-violet-900 to-violet-500";
  return <div className="grid grid-cols-[48px_1fr_38px] items-center gap-2.5"><span className="text-[8px] font-black uppercase tracking-wider text-gray-400">{label}</span><div className="relative h-4 overflow-hidden rounded-md border border-white/[0.08] bg-white/[0.07] shadow-inner" aria-label={`${label} ${value === null ? "unavailable" : `${Math.round(value)} percent`}`}><span className={`absolute inset-y-0 left-0 rounded-[3px] bg-gradient-to-r ${fill} shadow-[0_0_12px_rgba(167,139,250,0.35)] transition-[width] duration-300`} style={{ width: `${width}%` }} /><span className="absolute inset-y-0 left-1/2 w-px bg-white/25" /><span className="absolute inset-y-0 left-1/4 w-px bg-white/[0.07]" /><span className="absolute inset-y-0 left-3/4 w-px bg-white/[0.07]" /></div><span className="text-right font-mono text-[10px] font-black text-white">{value === null ? "—" : `${Math.round(value)}%`}</span></div>;
}

function CrossSourceSplitRead({ consensus, sharp, sourceName = "Sharp" }: { consensus: MarketSplitDisplaySection | null; sharp: MarketSplitDisplaySection | null; sourceName?: string }) {
  const publicMoney = splitLeader(consensus, "moneyPct");
  const sharpMoney = splitLeader(sharp, "moneyPct");
  const publicTickets = splitLeader(consensus, "betsPct");
  const sharpTickets = splitLeader(sharp, "betsPct");
  if (!publicMoney && !sharpMoney && !publicTickets && !sharpTickets) return null;
  const moneyRead = splitSourceComparison("Money", publicMoney, sharpMoney, sourceName);
  const ticketRead = splitSourceComparison("Tickets", publicTickets, sharpTickets, sourceName);
  return <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/[0.07] bg-black/15 px-3 py-2"><span className="text-[7px] font-black uppercase tracking-[0.14em] text-gray-500">Cross-source read</span>{moneyRead ? <span className="text-[8px] font-bold text-gray-300">{moneyRead}</span> : null}{moneyRead && ticketRead ? <span className="hidden h-3 w-px bg-white/10 sm:block" /> : null}{ticketRead ? <span className="text-[8px] font-bold text-gray-400">{ticketRead}</span> : null}</div>;
}

function splitSectionIsStale(section: MarketSplitDisplaySection | null): boolean {
  return marketSplitSectionIsStale(section);
}

function RelevantTrend({ game, market, marketKey, sport, history, sample, setSample, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: Sport; history: PreviewHistoryByTeam; sample: 5 | 10; setSample: (sample: 5 | 10) => void; illustrativeSample?: boolean }) {
  const away = readerTeamHistory(game,history,"away").slice(0, sample).reverse();
  const home = readerTeamHistory(game,history,"home").slice(0, sample).reverse();
  const footballSpread = marketKey === "first_inning" && (sport === "nfl" || sport === "cfb");
  const rows = mergeHistory(away, home, marketKey, sport);
  const threshold = marketKey === "total" ? market.line : footballSpread ? 0 : marketKey === "first_inning" ? 0.5 : null;
  const title = marketKey === "moneyline" ? "Recent game results" : marketKey === "total" ? "Recent game totals" : footballSpread ? "Recent scoring margins" : "Recent first-inning scoring";
  const interpretation = recentTrendInterpretation(away, home, marketKey, market, game.awayTeam, game.homeTeam, sport);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-sky-200">Relevant trends</p><p className="mt-1 text-xs font-black text-gray-300">{title}</p><p className="mt-1 text-[8px] text-gray-600">{illustrativeSample ? "Sample results show how recent context appears in the reader." : "Past results are context—not standalone proof of today’s edge."}</p></div><div className="inline-flex rounded-lg border border-gray-800 bg-black/25 p-1">{([5, 10] as const).map((value) => <button key={value} type="button" onClick={() => setSample(value)} className={`rounded-md px-3 py-1.5 text-[8px] font-black ${sample === value ? "bg-violet-500/20 text-violet-200" : "text-gray-600"}`}>L{value}</button>)}</div></div>
      <section className="mt-4 rounded-xl border border-sky-400/15 bg-sky-400/[0.035] p-4"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-sky-200">What the recent sample says</p><p className="mt-2 text-[11px] leading-relaxed text-gray-300">{interpretation}</p></section>
      {rows.length > 0 ? <MarketSpecificTrend rows={rows} threshold={threshold} away={game.awayTeam} home={game.homeTeam} marketKey={marketKey} pick={market.pick} sport={sport} /> : <p className="mt-4 rounded-lg border border-gray-800 bg-black/20 p-4 text-[10px] text-gray-600">{illustrativeSample ? "Sample history is not included for one or both teams." : "Completed-game history is unavailable for one or both teams."}</p>}
    </div>
  );
}

type MergedHistoryPoint = { away: number; home: number; awayOutcome?: "W" | "D" | "L"; homeOutcome?: "W" | "D" | "L" };

function MarketSpecificTrend({ rows, threshold, away, home, marketKey, pick, sport }: { rows: MergedHistoryPoint[]; threshold: number | null; away: string; home: string; marketKey: MarketKey; pick: string | null; sport: Sport }) {
  if (marketKey === "moneyline") return <BinaryResultRows rows={rows} away={away} home={home} mode="moneyline" pick={pick} />;
  if (marketKey === "first_inning" && (sport === "nfl" || sport === "cfb")) return <MarginResultRows rows={rows} away={away} home={home} />;
  if (marketKey === "first_inning") return <BinaryResultRows rows={rows} away={away} home={home} mode="first_inning" pick={pick} />;
  return <TotalResultRows rows={rows} line={threshold} away={away} home={home} />;
}

function MarginResultRows({ rows, away, home }: { rows: MergedHistoryPoint[]; away: string; home: string }) {
  const renderRow = (team: string, key: "away" | "home") => <div className="grid grid-cols-[42px_1fr_auto] items-center gap-2"><span className="text-[9px] font-black text-gray-300">{team}</span><div className="flex gap-1">{rows.map((row, index) => { const margin = row[key]; return <span key={index} title={`${team}: ${margin > 0 ? "+" : ""}${margin} scoring margin`} className={`flex h-9 min-w-7 flex-1 flex-col items-center justify-center rounded border ${margin > 0 ? "border-emerald-300/30 bg-emerald-400/20 text-emerald-200" : margin < 0 ? "border-rose-300/25 bg-rose-500/15 text-rose-200" : "border-gray-600 bg-gray-700/50 text-gray-300"}`}><strong className="text-[8px] leading-none">{margin > 0 ? "W" : margin < 0 ? "L" : "T"}</strong><span className="mt-1 font-mono text-[7px] leading-none opacity-80">{margin > 0 ? "+" : ""}{margin}</span></span>; })}</div><span className="w-14 text-right text-[8px] font-black text-gray-500">{rows.filter((row) => row[key] > 0).length}-{rows.filter((row) => row[key] < 0).length}</span></div>;
  return <div className="mt-4 space-y-2">{renderRow(away, "away")}{renderRow(home, "home")}<p className="text-right text-[8px] text-gray-600">Oldest → newest · completed-game scoring margin</p></div>;
}

function BinaryResultRows({ rows, away, home, mode, pick }: { rows: MergedHistoryPoint[]; away: string; home: string; mode: "moneyline" | "first_inning"; pick: string | null }) {
  const supportsYrfi = mode === "first_inning" && /yrfi/i.test(pick ?? "");
  const supportsNrfi = mode === "first_inning" && /nrfi/i.test(pick ?? "");
  const hasDirectionalFiPick = supportsYrfi || supportsNrfi;
  const supportsRead = (value: number) => mode === "moneyline" ? value > 0 : supportsNrfi ? value === 0 : value > 0;
  const renderRow = (team: string, key: "away" | "home") => {
    const hits = rows.filter((row) => supportsRead(row[key])).length;
    const outcomeKey = key === "away" ? "awayOutcome" : "homeOutcome";
    const wins = rows.filter((row) => row[outcomeKey] === "W").length;
    const draws = rows.filter((row) => row[outcomeKey] === "D").length;
    const losses = rows.filter((row) => row[outcomeKey] === "L").length;
    return <div className="grid grid-cols-[42px_1fr_auto] items-center gap-2"><span className="text-[9px] font-black text-gray-400">{team}</span><div className="flex gap-1">{rows.map((row, index) => { const hit = supportsRead(row[key]); const rawRun = row[key] > 0; const outcome = row[outcomeKey]; const soccerStyle = outcome === "W" ? "border-emerald-300/30 bg-emerald-400/20 text-emerald-200" : outcome === "D" ? "border-amber-300/30 bg-amber-400/15 text-amber-200" : "border-rose-300/25 bg-rose-500/15 text-rose-200"; const directionalStyle = hit ? "border-emerald-300/30 bg-emerald-400/20 text-emerald-200" : "border-rose-300/25 bg-rose-500/15 text-rose-200"; const neutralStyle = rawRun ? "border-sky-300/30 bg-sky-400/20 text-sky-200" : "border-gray-500/30 bg-gray-600/20 text-gray-300"; return <span key={index} title={`${team}: ${mode === "moneyline" ? outcome === "W" ? "win" : outcome === "D" ? "draw" : "loss" : rawRun ? "1+ run in first" : "scoreless first"}${hasDirectionalFiPick ? ` · ${hit ? "supports" : "challenges"} ${pick}` : ""}`} className={`flex h-7 min-w-6 flex-1 items-center justify-center rounded border text-[8px] font-black ${mode === "moneyline" ? soccerStyle : mode === "first_inning" && !hasDirectionalFiPick ? neutralStyle : directionalStyle}`}>{mode === "moneyline" ? outcome ?? "—" : rawRun ? "1+" : "0"}</span>; })}</div><span className="w-14 text-right text-[8px] font-black text-gray-400">{mode === "moneyline" ? `${wins}-${draws}-${losses}` : `${hits}/${rows.length}`}</span></div>;
  };
  const legend = mode === "moneyline"
    ? "green = win · amber = draw · red = loss · record shown W-D-L"
    : hasDirectionalFiPick
      ? `green = supports ${pick} · red = challenges ${pick}`
      : "blue = 1+ run · gray = scoreless first";
  return <div className="mt-4 space-y-2">{renderRow(away, "away")}{renderRow(home, "home")}<p className="text-right text-[8px] text-gray-600">Oldest → newest · {legend}</p></div>;
}

function TotalResultRows({ rows, line, away, home }: { rows: MergedHistoryPoint[]; line: number | null; away: string; home: string }) {
  const renderRow = (team: string, key: "away" | "home") => {
    const overs = line === null ? 0 : rows.filter((row) => row[key] > line).length;
    const unders = line === null ? 0 : rows.filter((row) => row[key] < line).length;
    const pushes = line === null ? 0 : rows.length - overs - unders;
    return <div className="grid grid-cols-[42px_1fr_auto] items-center gap-2"><span className="text-[9px] font-black text-gray-300">{team}</span><div className="flex gap-1">{rows.map((row, index) => { const value = row[key]; const result = line === null ? "—" : value > line ? "O" : value < line ? "U" : "P"; const style = result === "O" ? "border-violet-400/35 bg-violet-400/15 text-violet-200" : result === "U" ? "border-sky-400/35 bg-sky-400/15 text-sky-200" : "border-gray-600 bg-gray-700/50 text-gray-300"; return <span key={index} title={`${team}: ${value} total runs`} className={`${index < rows.length - 5 ? "hidden sm:flex" : "flex"} h-9 min-w-7 flex-1 flex-col items-center justify-center rounded border ${style}`}><strong className="text-[8px] leading-none">{result}</strong><span className="mt-1 font-mono text-[7px] leading-none opacity-80">{value}</span></span>; })}</div><span className="w-14 text-right text-[8px] font-black text-gray-500">{line === null ? "No line" : `${overs}O · ${unders}U${pushes ? ` · ${pushes}P` : ""}`}</span></div>;
  };
  return <div className="mt-4 space-y-2">{renderRow(away, "away")}{renderRow(home, "home")}<p className="text-right text-[8px] text-gray-600">Oldest → newest · O/U compares each completed-game total with today&rsquo;s {line ?? "unavailable"} line</p></div>;
}

type HistoryComparison = {
  label: string;
  awayValue: number;
  homeValue: number;
  awayDisplay: string;
  homeDisplay: string;
  kind: "rate" | "record" | "average";
  context?: string;
  advantage?: "higher" | "lower";
  supportLabel?: string;
  selectedSide?: "away" | "home" | null;
  awaySampleSize?: number;
  homeSampleSize?: number;
  awayOutcomes?: Array<boolean | "draw">;
  homeOutcomes?: Array<boolean | "draw">;
};

function HistoryStatSummary({ game, market, marketKey, history, sample, sport, wide = false, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; history: PreviewHistoryByTeam; sample: 5 | 10; sport: Sport; wide?: boolean; illustrativeSample?: boolean }) {
  const away = readerTeamHistory(game,history,"away").slice(0, sample);
  const home = readerTeamHistory(game,history,"home").slice(0, sample);
  if (away.length === 0 || home.length === 0) {
    const soccerCompetition = game.soccerCompetitionContext?.competition === "uefa_champions_league"
      ? "Champions League"
      : game.soccerCompetitionContext?.competition === "fifa_world_cup"
        ? "World Cup"
        : "EPL";
    const competition = sport === "soccer" ? `${soccerCompetition} matches` : sport === "nfl" || sport === "cfb" ? "football games" : "games";
    return <div className="mt-4 rounded-xl border border-amber-400/15 bg-amber-400/[0.035] p-4"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black uppercase tracking-[0.15em] text-amber-200">Recent team context</p><span className="text-[8px] font-semibold text-gray-500">Comparable completed games only</span></div><div className="mt-3 grid gap-2 sm:grid-cols-2"><InfoCard label={game.awayTeam} value={away.length ? `${away.length} completed ${competition}` : "No prior sample"} /><InfoCard label={game.homeTeam} value={home.length ? `${home.length} completed ${competition}` : "No prior sample"} /></div><p className="mt-3 text-[9px] leading-relaxed text-gray-500">The comparison is withheld when either team lacks a comparable completed-game sample. Results from a different competition or level are not silently mixed into the reader.</p></div>;
  }
  const average = (rows: PreviewHistoryPoint[], select: (row: PreviewHistoryPoint) => number) => rows.reduce((sum, row) => sum + select(row), 0) / rows.length;
  const rate = (rows: PreviewHistoryPoint[], test: (row: PreviewHistoryPoint) => boolean) => (rows.filter(test).length / rows.length) * 100;
  const scoringNoun = sport === "soccer" || sport === "nhl" ? "goals" : sport === "nba" || sport === "wnba" || sport === "nfl" || sport === "cfb" || sport === "cbb" ? "points" : "runs";
  const normalizedPick = market.pick?.toLowerCase() ?? "";
  const selectedSide = sideMatchesPick(game.awayTeam, market.pick) ? "away" as const : sideMatchesPick(game.homeTeam, market.pick) ? "home" as const : null;
  let comparisons: HistoryComparison[];
  if (marketKey === "moneyline") {
    const awayWins = away.filter((row) => row.won).length;
    const homeWins = home.filter((row) => row.won).length;
    const awayDraws = sport === "soccer" ? away.filter((row) => row.drawn).length : 0;
    const homeDraws = sport === "soccer" ? home.filter((row) => row.drawn).length : 0;
    comparisons = [
      { label: `Recent record · L${sample}`, awayValue: rate(away, (row) => row.won), homeValue: rate(home, (row) => row.won), awayDisplay: sport === "soccer" ? `${awayWins}-${awayDraws}-${away.length - awayWins - awayDraws}` : `${awayWins}-${away.length - awayWins}`, homeDisplay: sport === "soccer" ? `${homeWins}-${homeDraws}-${home.length - homeWins - homeDraws}` : `${homeWins}-${home.length - homeWins}`, kind: "record", context: sport === "soccer" ? "Completed-game W-D-L" : "Completed-game wins and losses", advantage: "higher", supportLabel: `Supports ${market.pick ?? "moneyline read"}`, selectedSide, awaySampleSize: away.length, homeSampleSize: home.length, awayOutcomes: [...away].reverse().map((row) => sport === "soccer" && row.drawn ? "draw" : row.won), homeOutcomes: [...home].reverse().map((row) => sport === "soccer" && row.drawn ? "draw" : row.won) },
      { label: `Avg ${scoringNoun} scored`, awayValue: average(away, (row) => row.runsFor), homeValue: average(home, (row) => row.runsFor), awayDisplay: average(away, (row) => row.runsFor).toFixed(1), homeDisplay: average(home, (row) => row.runsFor).toFixed(1), kind: "average", advantage: "higher", supportLabel: `Supports ${market.pick ?? "moneyline read"}`, selectedSide },
      { label: `Avg ${scoringNoun} allowed`, awayValue: average(away, (row) => row.runsAgainst), homeValue: average(home, (row) => row.runsAgainst), awayDisplay: average(away, (row) => row.runsAgainst).toFixed(1), homeDisplay: average(home, (row) => row.runsAgainst).toFixed(1), kind: "average", context: "Lower is better defensively", advantage: "lower", supportLabel: `Supports ${market.pick ?? "moneyline read"}`, selectedSide },
    ];
  } else if (marketKey === "total") {
    const line = market.line;
    const totalSupportsOver = normalizedPick.includes("over");
    const totalSupportsUnder = normalizedPick.includes("under");
    const totalDirection = totalSupportsOver ? "higher" as const : totalSupportsUnder ? "lower" as const : undefined;
    const totalTest = (row: PreviewHistoryPoint) => totalSupportsUnder ? row.totalRuns < (line ?? 8.5) : row.totalRuns > (line ?? 8.5);
    const totalLabel = totalSupportsUnder ? `Games below ${line ?? 8.5}` : `Games above ${line ?? 8.5}`;
    comparisons = [
      { label: `Avg game total · L${sample}`, awayValue: average(away, (row) => row.totalRuns), homeValue: average(home, (row) => row.totalRuns), awayDisplay: average(away, (row) => row.totalRuns).toFixed(1), homeDisplay: average(home, (row) => row.totalRuns).toFixed(1), kind: "average", advantage: totalDirection, supportLabel: totalDirection ? `More supportive of ${market.pick}` : undefined },
      { label: totalLabel, awayValue: rate(away, totalTest), homeValue: rate(home, totalTest), awayDisplay: `${rate(away, totalTest).toFixed(0)}%`, homeDisplay: `${rate(home, totalTest).toFixed(0)}%`, kind: "rate", context: `Green = game supported ${market.pick ?? "today's total read"} · oldest → newest`, advantage: "higher", supportLabel: totalDirection ? `More supportive of ${market.pick}` : undefined, awaySampleSize: away.length, homeSampleSize: home.length, awayOutcomes: [...away].reverse().map(totalTest), homeOutcomes: [...home].reverse().map(totalTest) },
      { label: `Avg ${scoringNoun} scored`, awayValue: average(away, (row) => row.runsFor), homeValue: average(home, (row) => row.runsFor), awayDisplay: average(away, (row) => row.runsFor).toFixed(1), homeDisplay: average(home, (row) => row.runsFor).toFixed(1), kind: "average", advantage: totalDirection, supportLabel: totalDirection ? `More supportive of ${market.pick}` : undefined },
    ];
  } else if (sport === "nfl" || sport === "cfb") {
    const margin = (row: PreviewHistoryPoint) => row.runsFor - row.runsAgainst;
    comparisons = [
      { label: `Avg scoring margin · L${sample}`, awayValue: average(away, margin), homeValue: average(home, margin), awayDisplay: `${average(away, margin) >= 0 ? "+" : ""}${average(away, margin).toFixed(1)}`, homeDisplay: `${average(home, margin) >= 0 ? "+" : ""}${average(home, margin).toFixed(1)}`, kind: "average", context: "Completed-game point differential", advantage: "higher", supportLabel: `Supports ${market.pick ?? "spread read"}`, selectedSide },
      { label: `Avg ${scoringNoun} scored`, awayValue: average(away, (row) => row.runsFor), homeValue: average(home, (row) => row.runsFor), awayDisplay: average(away, (row) => row.runsFor).toFixed(1), homeDisplay: average(home, (row) => row.runsFor).toFixed(1), kind: "average", advantage: "higher", supportLabel: `Supports ${market.pick ?? "spread read"}`, selectedSide },
      { label: `Avg ${scoringNoun} allowed`, awayValue: average(away, (row) => row.runsAgainst), homeValue: average(home, (row) => row.runsAgainst), awayDisplay: average(away, (row) => row.runsAgainst).toFixed(1), homeDisplay: average(home, (row) => row.runsAgainst).toFixed(1), kind: "average", context: "Lower is better defensively", advantage: "lower", supportLabel: `Supports ${market.pick ?? "spread read"}`, selectedSide },
    ];
  } else {
    const awayFirst = away.filter((row) => row.firstInningRuns !== null);
    const homeFirst = home.filter((row) => row.firstInningRuns !== null);
    if (awayFirst.length === 0 || homeFirst.length === 0) return null;
    const supportsYrfi = normalizedPick.includes("yrfi");
    const supportsNrfi = normalizedPick.includes("nrfi");
    const fiTest = (row: PreviewHistoryPoint) => supportsYrfi ? (row.firstInningRuns ?? 0) > 0 : row.firstInningRuns === 0;
    const fiDirection = supportsYrfi ? "higher" as const : supportsNrfi ? "lower" as const : undefined;
    comparisons = [
      { label: supportsYrfi ? `First inning with 1+ run · L${sample}` : `Scoreless first · L${sample}`, awayValue: rate(awayFirst, fiTest), homeValue: rate(homeFirst, fiTest), awayDisplay: `${rate(awayFirst, fiTest).toFixed(0)}%`, homeDisplay: `${rate(homeFirst, fiTest).toFixed(0)}%`, kind: "rate", context: `${supportsYrfi || supportsNrfi ? `Green = game supported ${market.pick}` : "Result context"} · oldest → newest`, advantage: "higher", supportLabel: supportsYrfi || supportsNrfi ? `More supportive of ${market.pick}` : undefined, awaySampleSize: awayFirst.length, homeSampleSize: homeFirst.length, awayOutcomes: [...awayFirst].reverse().map(fiTest), homeOutcomes: [...homeFirst].reverse().map(fiTest) },
      { label: "Avg first-inning runs", awayValue: average(awayFirst, (row) => row.firstInningRuns ?? 0), homeValue: average(homeFirst, (row) => row.firstInningRuns ?? 0), awayDisplay: average(awayFirst, (row) => row.firstInningRuns ?? 0).toFixed(1), homeDisplay: average(homeFirst, (row) => row.firstInningRuns ?? 0).toFixed(1), kind: "average", context: "Combined opening-frame scoring", advantage: fiDirection, supportLabel: fiDirection ? `More supportive of ${market.pick}` : undefined },
    ];
  }
  if (!wide && (sport === "nfl" || sport === "cfb")) {
    return <FootballRecentSummary game={game} market={market} marketKey={marketKey} sample={sample} comparisons={comparisons} illustrativeSample={illustrativeSample} />;
  }
  return <div className="mt-4 rounded-xl border border-white/[0.10] bg-black/20 p-4"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-200">Recent team context</p><span className="text-[8px] font-semibold text-gray-500">{illustrativeSample ? "Illustrative sample" : "Actual completed games"}</span></div><div className={wide ? "mt-4 grid gap-4 xl:grid-cols-3" : "mt-4 space-y-4"}>{comparisons.map((comparison) => <StatComparison key={comparison.label} comparison={comparison} away={game.awayTeam} home={game.homeTeam} />)}</div></div>;
}

function FootballRecentSummary({ game, market, marketKey, sample, comparisons, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sample: 5 | 10; comparisons: HistoryComparison[]; illustrativeSample?: boolean }) {
  const pick = dailyEdgeOutcomeForecastLabel({ game, market, marketKey, sport: game.sport });
  const cell = (side: "away" | "home", display: string, signal: ReturnType<typeof comparisonSignal>) => {
    const supports = signal.support === side;
    const challenges = signal.risk === side;
    return <span className={`rounded-md border px-2 py-1.5 text-center font-mono text-[10px] font-black ${supports ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-200" : challenges ? "border-amber-400/25 bg-amber-400/[0.06] text-amber-200" : "border-white/[0.06] bg-black/20 text-gray-200"}`}>{display}</span>;
  };
  return <div className="mt-4 rounded-xl border border-white/[0.10] bg-black/20 p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-[9px] font-black uppercase tracking-[0.15em] text-gray-200">Recent team context</p><p className="mt-1 text-[7px] text-gray-600">Supporting context for {pick}</p></div><span className="shrink-0 text-[8px] font-semibold text-gray-500">{illustrativeSample ? "Sample" : "Actual"} L{sample}</span></div><div className="mt-3 overflow-hidden rounded-lg border border-white/[0.07]"><div className="grid grid-cols-[minmax(0,1.25fr)_minmax(54px,0.65fr)_minmax(54px,0.65fr)] gap-1.5 border-b border-white/[0.06] bg-white/[0.025] px-2.5 py-2 text-[7px] font-black uppercase tracking-wider text-gray-600"><span>Recent metric</span><span className="text-center">{game.awayTeam}</span><span className="text-center">{game.homeTeam}</span></div>{comparisons.map((comparison) => { const signal = comparisonSignal(comparison); return <div key={comparison.label} className="grid grid-cols-[minmax(0,1.25fr)_minmax(54px,0.65fr)_minmax(54px,0.65fr)] items-center gap-1.5 border-t border-white/[0.06] px-2.5 py-2 first:border-t-0"><span className="min-w-0 text-[8px] font-bold leading-tight text-gray-400">{comparison.label.replace(` · L${sample}`, "")}</span>{cell("away", comparison.awayDisplay, signal)}{cell("home", comparison.homeDisplay, signal)}</div>; })}</div><p className="mt-2 text-[7px] leading-relaxed text-gray-600">Green highlights the recent comparison that supports {pick}; amber flags a conflicting comparison.</p><details className="group mt-2 rounded-lg border border-white/[0.07] bg-white/[0.02]"><summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-[7px] font-black uppercase tracking-wider text-gray-500"><span>View game-by-game context</span><span className="transition group-open:rotate-180">⌄</span></summary><div className="space-y-4 border-t border-white/[0.06] p-3">{comparisons.map((comparison) => <StatComparison key={comparison.label} comparison={comparison} away={game.awayTeam} home={game.homeTeam} />)}</div></details></div>;
}

function StatComparison({ comparison, away, home }: { comparison: HistoryComparison; away: string; home: string }) {
  if (comparison.kind === "rate") return <RateComparison comparison={comparison} away={away} home={home} />;
  if (comparison.kind === "record") return <RecordComparison comparison={comparison} away={away} home={home} />;
  return <AverageComparison comparison={comparison} away={away} home={home} />;
}

function comparisonSignal(comparison: HistoryComparison): { support: "away" | "home" | null; risk: "away" | "home" | null; label: string | null } {
  if (!comparison.advantage || !comparison.supportLabel) return { support: null, risk: null, label: null };
  const difference = comparison.awayValue - comparison.homeValue;
  if (Math.abs(difference) < 0.05) return { support: null, risk: null, label: "Even" };
  const directionalSide = comparison.advantage === "higher"
    ? difference > 0 ? "away" : "home"
    : difference < 0 ? "away" : "home";
  if (!comparison.selectedSide) return { support: directionalSide, risk: null, label: comparison.supportLabel };
  if (directionalSide === comparison.selectedSide) return { support: directionalSide, risk: null, label: comparison.supportLabel };
  return { support: null, risk: directionalSide, label: `Challenges ${comparison.supportLabel.replace(/^Supports\s+/i, "")}` };
}

function RecordComparison({ comparison, away, home }: { comparison: HistoryComparison; away: string; home: string }) {
  const signal = comparisonSignal(comparison);
  const side = (team: string, display: string, value: number, opponentValue: number, outcomes: Array<boolean | "draw"> | undefined) => {
    const sideKey = team === away ? "away" : "home";
    const supportive = signal.support === sideKey;
    const challenging = signal.risk === sideKey;
    return <div className={`min-w-0 rounded-xl border p-3 ${supportive ? "border-emerald-400/25 bg-emerald-400/[0.055]" : challenging ? "border-amber-400/25 bg-amber-400/[0.045]" : "border-white/[0.08] bg-white/[0.025]"}`}><div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="flex flex-wrap items-center gap-1.5"><i className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: teamAccent(team) }} /><span className="text-[10px] font-black text-gray-200">{team}</span>{supportive || challenging ? <span className={`rounded-full border px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider ${supportive ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-200" : "border-amber-400/20 bg-amber-400/[0.08] text-amber-200"}`}>{signal.label}</span> : null}</div><p className="mt-1 text-[8px] text-gray-500">{value.toFixed(0)}% of completed games</p></div><strong className="shrink-0 whitespace-nowrap font-mono text-base font-black text-white">{display}</strong></div><div className="mt-3"><SampleTally outcomes={outcomes ?? []} color={teamAccent(team)} hitLabel="Win" missLabel="Loss" /></div></div>;
  };
  return <section><ComparisonHeading comparison={comparison} /><div className="grid gap-2 sm:grid-cols-2">{side(away, comparison.awayDisplay, comparison.awayValue, comparison.homeValue, comparison.awayOutcomes)}{side(home, comparison.homeDisplay, comparison.homeValue, comparison.awayValue, comparison.homeOutcomes)}</div><p className="mt-1.5 text-right text-[7px] font-semibold text-gray-600">{comparison.context === "Completed-game W-D-L" ? "Oldest → newest · green = win · amber = draw · red = loss · W-D-L" : "Oldest → newest · green = win · red = loss"}</p></section>;
}

function AverageComparison({ comparison, away, home }: { comparison: HistoryComparison; away: string; home: string }) {
  const difference = Math.abs(comparison.awayValue - comparison.homeValue);
  const signal = comparisonSignal(comparison);
  const supportiveTeam = signal.support === "away" ? away : signal.support === "home" ? home : null;
  const challengingTeam = signal.risk === "away" ? away : signal.risk === "home" ? home : null;
  const higherTeam = comparison.awayValue > comparison.homeValue ? away : comparison.homeValue > comparison.awayValue ? home : null;
  const summary = difference < 0.05
    ? "Even across the recent sample"
    : supportiveTeam
      ? comparison.selectedSide
        ? `${supportiveTeam}'s recent sample supports ${comparison.supportLabel?.replace(/^Supports\s+/i, "") ?? "the read"}`
        : `${supportiveTeam} is more supportive of ${comparison.supportLabel?.replace(/^More supportive of\s+/i, "").replace(/^Supports\s+/i, "") ?? "the read"} in this comparison`
      : challengingTeam
        ? `${challengingTeam}'s recent sample challenges ${comparison.supportLabel?.replace(/^Supports\s+/i, "") ?? "the read"}`
      : `${higherTeam ?? "The teams"} is ${difference.toFixed(1)} higher in the recent sample`;
  const side = (team: string, display: string, value: number, opponentValue: number) => {
    void value; void opponentValue;
    const sideKey = team === away ? "away" : "home";
    const supportive = signal.support === sideKey;
    const challenging = signal.risk === sideKey;
    return <div className={`relative min-w-0 overflow-hidden rounded-xl border px-3 py-3 ${supportive ? "border-emerald-400/25 bg-emerald-400/[0.045]" : challenging ? "border-amber-400/25 bg-amber-400/[0.045]" : "border-white/[0.08] bg-black/20"}`}><span className="absolute inset-x-0 top-0 h-0.5" style={{ backgroundColor: teamAccent(team) }} /><div className="flex min-w-0 items-start justify-between gap-2"><div className="min-w-0"><div className="flex min-w-0 flex-wrap items-center gap-1.5"><i className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: teamAccent(team) }} /><span className="truncate text-[10px] font-black text-gray-200">{team}</span>{supportive || challenging ? <span className={`rounded-full border px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider ${supportive ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-200" : "border-amber-400/20 bg-amber-400/[0.08] text-amber-200"}`}>{signal.label}</span> : null}</div><p className="mt-1 text-[8px] font-semibold text-gray-500">Recent-game average</p></div><strong className="max-w-[55%] shrink-0 overflow-hidden text-ellipsis whitespace-nowrap font-mono text-xl font-black leading-none text-white sm:text-2xl">{display}</strong></div></div>;
  };
  return <section><ComparisonHeading comparison={comparison} /><div className="grid min-w-0 gap-2 sm:grid-cols-2">{side(away, comparison.awayDisplay, comparison.awayValue, comparison.homeValue)}{side(home, comparison.homeDisplay, comparison.homeValue, comparison.awayValue)}</div><div className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-center"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" /><p className="text-[8px] font-bold text-gray-400">{summary}</p></div></section>;
}

function ComparisonHeading({ comparison }: { comparison: HistoryComparison }) {
  return <div className="mb-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1"><p className="text-[9px] font-black text-gray-300">{comparison.label}</p>{comparison.context ? <span className="text-[8px] font-semibold text-gray-500">{comparison.context}</span> : null}</div>;
}

function RateComparison({ comparison, away, home }: { comparison: HistoryComparison; away: string; home: string }) {
  const row = (team: string, value: number, total: number | undefined, outcomes: Array<boolean | "draw"> | undefined) => {
    const sampleSize = total ?? 10;
    const hits = Math.round(value / 100 * sampleSize);
    const displayedOutcomes = outcomes ?? Array.from({ length: sampleSize }, (_, index) => index < hits);
    return <div className="grid grid-cols-[36px_1fr_auto] items-center gap-2"><span className="text-[8px] font-black text-gray-300">{team}</span><SampleTally outcomes={displayedOutcomes} color={teamAccent(team)} /><span className="text-right font-mono text-[9px] font-black text-white">{hits}/{sampleSize}</span></div>;
  };
  const legend = comparison.context ?? (comparison.label.startsWith("Scoreless first")
    ? "Green = scoreless first · red = 1+ run"
    : "Green = result supports the displayed read · red = it does not");
  return <div><ComparisonHeading comparison={comparison} /><div className="space-y-2">{row(away, comparison.awayValue, comparison.awaySampleSize, comparison.awayOutcomes)}{row(home, comparison.homeValue, comparison.homeSampleSize, comparison.homeOutcomes)}</div><p className="mt-1.5 text-right text-[7px] font-semibold text-gray-600">{legend}</p></div>;
}

function SampleTally({ outcomes, color: _color, hitLabel = "Hit", missLabel = "Miss", neutral = false }: { outcomes: Array<boolean | "draw">; color: string; hitLabel?: string; missLabel?: string; neutral?: boolean }) {
  void _color;
  return <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(1, outcomes.length)}, minmax(0, 1fr))` }}>{outcomes.map((hit, index) => { const label = hit === "draw" ? "Draw" : hit ? hitLabel : missLabel; return <span key={index} title={`Game ${index + 1}: ${label}`} aria-label={`Game ${index + 1}: ${label}`} className={`h-4 rounded-[4px] border shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] ${hit === "draw" ? "border-amber-300/35 bg-amber-400/70" : neutral ? hit ? "border-sky-300/30 bg-sky-400/65" : "border-gray-500/30 bg-gray-600/55" : hit ? "border-emerald-300/35 bg-emerald-400/80" : "border-rose-300/30 bg-rose-500/65"}`} />; })}</div>;
}

function KeyStats({ game, market, marketKey, history, sample, sport, availability, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; history: PreviewHistoryByTeam; sample: 5 | 10; sport: Sport; availability: DailyEdgeGameAvailability | null; illustrativeSample?: boolean }) {
  const football = sport === "nfl" || sport === "cfb";
  if (sport === "soccer") return <SoccerMarketEvidence game={game} market={market} marketKey={marketKey} illustrativeSample={illustrativeSample} />;
  if (football) return <FootballMarketEvidence game={game} market={market} marketKey={marketKey} sport={sport} availability={availability} illustrativeSample={illustrativeSample} />;
  const visibleStats = market.keyStats;
  return (
    <div className="h-full p-4 sm:p-5 xl:p-6">
      <SectionHeading tone="sky">Key Stats & Notes</SectionHeading>
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2"><p className="text-[8px] font-black uppercase tracking-[0.17em] text-sky-200">{visibleStats.length > 0 ? "Prediction drivers" : "Decision snapshot"}</p><span className="text-[7px] font-semibold text-gray-600">{visibleStats.length > 0 ? `${visibleStats.length} most relevant` : "Core model output"}</span></div>
        {visibleStats.length > 0 ? <div className="mt-2 space-y-2">{visibleStats.map((stat) => <PredictionDriverCard key={`${stat.label}-${stat.awayValue}-${stat.homeValue}`} stat={stat} away={game.awayTeam} home={game.homeTeam} awayStarter={game.awayStarter?.name ?? null} homeStarter={game.homeStarter?.name ?? null} marketKey={marketKey} pick={market.pick} competitionLabel={soccerCompetitionLabel(game)} illustrativeSample={illustrativeSample} />)}</div> : <CoreDecisionSnapshot game={game} market={market} marketKey={marketKey} />}
      </div>
      {marketKey === "first_inning" && sport === "mlb" ? null : <HistoryStatSummary game={game} market={market} marketKey={marketKey} history={history} sample={sample} sport={sport} illustrativeSample={illustrativeSample} />}
      <OddSphereNotes market={market} />
    </div>
  );
}

function FootballMarketEvidence({ game, market, marketKey, sport, availability, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: "nfl" | "cfb"; availability: DailyEdgeGameAvailability | null; illustrativeSample?: boolean }) {
  const focus = footballEvidenceFocus(marketKey);
  const orderedStats = prioritizeFootballEvidenceStats(market.keyStats, marketKey);
  const primary = orderedStats.slice(0, FOOTBALL_READER_PRIMARY_EVIDENCE_LIMIT);
  const supporting = orderedStats.slice(FOOTBALL_READER_PRIMARY_EVIDENCE_LIMIT);
  const driver = (stat: MarketEdgeDto["keyStats"][number]) => <PredictionDriverCard key={`${stat.label}-${stat.awayValue}-${stat.homeValue}`} stat={stat} away={game.awayTeam} home={game.homeTeam} awayStarter={game.awayStarter?.name ?? null} homeStarter={game.homeStarter?.name ?? null} marketKey={marketKey} pick={market.pick} competitionLabel={soccerCompetitionLabel(game)} compact illustrativeSample={illustrativeSample} />;
  return <div className="h-full p-4 sm:p-5 xl:p-6"><SectionHeading tone="sky">Key Stats &amp; Notes</SectionHeading><div className="mt-4 rounded-xl border border-sky-400/15 bg-sky-400/[0.035] p-3.5"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.17em] text-sky-200">{focus.eyebrow}</p><h4 className="mt-1 text-sm font-black leading-tight text-white">{focus.title}</h4></div><span className="shrink-0 rounded-full border border-white/[0.08] bg-black/20 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-gray-500">{orderedStats.length} {illustrativeSample ? "sample" : "verified"}</span></div><p className="mt-2 text-[9px] leading-relaxed text-gray-500">{focus.description} The projected score and market price remain in their dedicated panels.</p></div>{primary.length > 0 ? <div className="mt-3 space-y-2">{primary.map(driver)}</div> : <CoreDecisionSnapshot game={game} market={market} marketKey={marketKey} />}{primary.length > 0 ? <p className="mt-2 text-[7px] leading-relaxed text-gray-600">{illustrativeSample ? "Sample supporting evidence for this illustrative matchup." : "Verified inputs and context from the stored Daily Edge snapshot."}</p> : null}{supporting.length > 0 ? <details className="group mt-3 rounded-xl border border-white/[0.08] bg-black/20"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3"><span><span className="block text-[8px] font-black uppercase tracking-[0.14em] text-gray-300">More supporting evidence</span><span className="mt-0.5 block text-[8px] text-gray-600">{supporting.length} additional {illustrativeSample ? "sample inputs" : "verified inputs"}</span></span><span className="text-sm text-gray-600 transition group-open:rotate-180">⌄</span></summary><div className="space-y-2 border-t border-white/[0.07] p-2.5">{supporting.map(driver)}</div></details> : null}<FootballAvailabilityPanel report={availability} sport={sport} illustrativeSample={illustrativeSample} /></div>;
}

function FootballAvailabilityPanel({ report, sport, illustrativeSample = false }: { report: DailyEdgeGameAvailability | null; sport: Sport; illustrativeSample?: boolean }) {
  if (!report) {
    return <section className="mt-4 rounded-xl border border-amber-300/15 bg-amber-400/[0.025] p-3.5"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-amber-200">Injuries &amp; availability</p><p className="mt-1 text-[11px] font-black text-white">{illustrativeSample ? "Not included in this sample" : "Not verified for this matchup"}</p></div><span className="shrink-0 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-2 py-1 text-[6px] font-black uppercase tracking-wider text-amber-200">{illustrativeSample ? "Sample context" : "Check pending"}</span></div><p className="mt-2 text-[8px] leading-relaxed text-gray-500">{illustrativeSample ? "No illustrative injury report is attached to this sample matchup. No player availability should be inferred." : sport === "cfb" ? "No verified matchup report has been published by the configured official sources. No player is assumed healthy because a report is missing." : "No verified injury report is attached to this game yet. The projection stays unchanged and availability remains a bettor check."}</p></section>;
  }

  const players = report.teams.flatMap((team) => team.players);
  const quarterbacks = players.filter((player) => player.position?.toUpperCase() === "QB");
  const latestReport = latestAvailabilityReportTime(report);
  const headline = quarterbacks.length > 0
    ? `${quarterbacks[0]!.name} · ${quarterbacks[0]!.status}`
    : players.length > 0
      ? `${players.length} player${players.length === 1 ? "" : "s"} listed · no QB listed`
      : "No players returned by the provider";
  const teamSummary = (team: DailyEdgeTeamAvailability) => {
    const priority = [...team.players].sort((first, second) => availabilityPriority(second) - availabilityPriority(first))[0] ?? null;
    return <div key={team.abbreviation} className="min-w-0 rounded-lg border border-white/[0.08] bg-black/25 p-2.5"><div className="flex items-center justify-between gap-2"><p className="text-[9px] font-black text-white">{team.abbreviation}</p><span className={`rounded-full border px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wider ${availabilityTone(priority?.status ?? null)}`}>{priority?.position?.toUpperCase() === "QB" ? `QB ${priority.status}` : `${team.players.length} listed`}</span></div><p className="mt-1.5 truncate text-[8px] font-bold text-gray-300">{priority ? `${priority.name}${priority.position ? ` · ${priority.position}` : ""}` : "No player listed"}</p><p className="mt-0.5 truncate text-[7px] text-gray-600">{priority?.detail ?? "Absence from the feed is not a clearance."}</p></div>;
  };

  return <details className="group mt-4 rounded-xl border border-amber-300/15 bg-amber-400/[0.025]"><summary className="cursor-pointer list-none p-3.5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[8px] font-black uppercase tracking-[0.16em] text-amber-200">Injuries &amp; availability</p><p className="mt-1 truncate text-[11px] font-black text-white">{headline}</p></div><span className="shrink-0 text-sm text-gray-600 transition group-open:rotate-180">⌄</span></div><div className="mt-3 grid grid-cols-2 gap-2">{report.teams.map(teamSummary)}</div><div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[7px] text-gray-600"><span>{report.sourceLabel}</span><span>{latestReport ? `Updated ${formatAvailabilityTime(latestReport)}` : "Update time unavailable"}</span></div></summary><div className="border-t border-white/[0.07] p-3"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{report.teams.map((team) => <AvailabilityTeam key={team.abbreviation} team={team} />)}</div><p className="mt-3 text-[7px] leading-relaxed text-gray-600">Injury reporting is context only here. It does not silently change the prediction or play grade. In preseason, expected participation and coach-managed rest must be verified separately from injury status.</p></div></details>;
}

function availabilityPriority(player: DailyEdgeTeamAvailability["players"][number]): number {
  const status = player.status.toLowerCase();
  const position = player.position?.toUpperCase();
  const severity = /out|injured reserve|inactive/.test(status) ? 40 : /doubtful/.test(status) ? 30 : /questionable|limited/.test(status) ? 20 : 10;
  return severity + (position === "QB" ? 100 : position === "LT" || position === "OT" ? 20 : position === "WR" || position === "CB" ? 10 : 0);
}

function availabilityTone(status: string | null): string {
  const normalized = status?.toLowerCase() ?? "";
  if (/out|injured reserve|inactive|doubtful/.test(normalized)) return "border-rose-400/20 bg-rose-400/[0.06] text-rose-200";
  if (/questionable|limited|monitor/.test(normalized)) return "border-amber-400/20 bg-amber-400/[0.06] text-amber-200";
  return "border-white/[0.08] bg-white/[0.025] text-gray-500";
}

function soccerEvidencePriority(label: string, marketKey: MarketKey): number {
  const priorities = marketKey === "moneyline"
    ? [/result probabilities/i, /^expected goals$/i, /recent form|points from/i, /xg created|xg allowed/i, /goals for \/ against/i, /shots|big chances/i, /injury|lineup/i]
    : marketKey === "total"
      ? [/expected goals|projected total|goal projection/i, /over|under/i, /goals for \/ against/i, /xg created|xg allowed/i, /shots|big chances/i, /injury|lineup/i]
      : [/btts yes \/ no|both teams/i, /expected goals|goal projection/i, /goals for \/ against/i, /xg created|xg allowed/i, /shots|big chances/i, /injury|lineup/i];
  const index = priorities.findIndex((pattern) => pattern.test(label));
  return index === -1 ? priorities.length : index;
}

function soccerEvidenceFocus(marketKey: MarketKey): { eyebrow: string; title: string; description: string } {
  if (marketKey === "moneyline") return { eyebrow: "Match Result evidence", title: "Who has the stronger path to win?", description: "Team-strength, scoring and form inputs most relevant to the three-way result." };
  if (marketKey === "total") return { eyebrow: "Totals evidence", title: "What shapes the scoring environment?", description: "Attacking creation and defensive resistance organized around the displayed total." };
  return { eyebrow: "BTTS evidence", title: "Can both teams find a goal?", description: "Each club’s scoring path and the defensive conditions behind Yes or No." };
}

function soccerEvidenceRepeatsForecast(label: string, marketKey: MarketKey): boolean {
  if (marketKey === "moneyline") return /^result probabilities$/i.test(label) || /^expected goals$/i.test(label);
  if (marketKey === "total") return /^projected total goals$/i.test(label) || /^over \/ under 2\.5$/i.test(label);
  return /^expected goals by side$/i.test(label) || /^btts yes \/ no$/i.test(label);
}

function SoccerMarketEvidence({ game, market, marketKey, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; illustrativeSample?: boolean }) {
  const focus = soccerEvidenceFocus(marketKey);
  const orderedStats = market.keyStats
    .filter((stat) => !soccerEvidenceRepeatsForecast(stat.label, marketKey))
    .map((stat, index) => ({ stat, index, priority: soccerEvidencePriority(stat.label, marketKey) }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index)
    .map(({ stat }) => stat);
  const primary = orderedStats.slice(0, 4);
  const supporting = orderedStats.slice(4);
  return <div className="rounded-xl border border-sky-400/15 bg-[#0f141c] p-4 sm:p-5 xl:p-6"><SectionHeading tone="sky">Market Evidence</SectionHeading><div className="mt-4 rounded-xl border border-sky-400/15 bg-sky-400/[0.035] p-3.5"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.17em] text-sky-200">{focus.eyebrow}</p><h4 className="mt-1 text-sm font-black leading-tight text-white">{focus.title}</h4></div><span className="shrink-0 rounded-full border border-white/[0.08] bg-black/20 px-2 py-1 text-[7px] font-black uppercase tracking-wider text-gray-500">{orderedStats.length} {illustrativeSample ? "sample" : "verified"}</span></div><p className="mt-2 text-[9px] leading-relaxed text-gray-500">{focus.description} Forecast probabilities remain in the Forecast panel above.</p></div>{primary.length > 0 ? <div className="mt-3 space-y-2">{primary.map((stat, index) => <SoccerEvidenceRow key={`${stat.label}-${stat.awayValue}-${stat.homeValue}`} stat={stat} game={game} market={market} marketKey={marketKey} rank={index + 1} illustrativeSample={illustrativeSample} />)}</div> : <CoreDecisionSnapshot game={game} market={market} marketKey={marketKey} />}{supporting.length > 0 ? <details className="group mt-3 rounded-xl border border-white/[0.08] bg-black/20"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3"><span><span className="block text-[8px] font-black uppercase tracking-[0.14em] text-gray-300">More supporting stats</span><span className="mt-0.5 block text-[8px] text-gray-600">{supporting.length} additional {illustrativeSample ? "sample inputs" : "verified inputs"}</span></span><span className="text-sm text-gray-600 transition group-open:rotate-180">⌄</span></summary><div className="space-y-2 border-t border-white/[0.07] p-2.5">{supporting.map((stat, index) => <SoccerEvidenceRow key={`${stat.label}-${stat.awayValue}-${stat.homeValue}`} stat={stat} game={game} market={market} marketKey={marketKey} rank={primary.length + index + 1} compact illustrativeSample={illustrativeSample} />)}</div></details> : null}<SoccerAvailabilityPanel game={game} /></div>;
}

function SoccerFormSequence({ value, team }: { value: string | null; team: string }) {
  const normalized = value?.trim() ?? "";
  const results = /^[WDL](?:\s*·\s*[WDL])*$/.test(normalized) ? normalized.split(/\s*·\s*/) : [];
  if (results.length === 0) return <p className="mt-1 break-words text-[10px] font-black leading-tight text-gray-300">{value ?? "Not reported"}</p>;
  const resultLabel = { W: "Win", D: "Draw", L: "Loss" } as const;
  const resultTone = {
    W: "border-emerald-300/25 bg-emerald-400/[0.12] text-emerald-200",
    D: "border-amber-300/25 bg-amber-400/[0.10] text-amber-200",
    L: "border-rose-300/25 bg-rose-400/[0.10] text-rose-200",
  } as const;
  return <div className="mt-1.5" aria-label={`${team} recent form, newest first: ${results.map((result) => resultLabel[result as keyof typeof resultLabel]).join(", ")}`}><div className="flex flex-wrap gap-1">{results.map((result, index) => <span key={`${result}-${index}`} title={`${index === 0 ? "Newest · " : ""}${resultLabel[result as keyof typeof resultLabel]}`} className={`flex h-6 w-6 items-center justify-center rounded-md border text-[8px] font-black ${resultTone[result as keyof typeof resultTone]}`}>{result}</span>)}</div><p className="mt-1 text-[6px] font-bold uppercase tracking-wider text-gray-600">Newest first</p></div>;
}

function SoccerCompoundStat({ label, value, compact }: { label: string; value: string; compact: boolean }) {
  const names = /goals for \/ against/i.test(label)
    ? ["For", "Against"]
    : /shots \/ on target/i.test(label)
      ? ["Shots", "On target"]
      : null;
  const values = names ? value.split(/\s*\/\s*/) : [];
  if (!names || values.length !== 2) return <p className={`mt-1 break-words font-black leading-tight ${compact ? "text-[10px]" : "text-[12px]"}`}>{value}</p>;
  return <div className="mt-1.5 grid grid-cols-2 gap-1"><div><p className="text-[6px] font-bold uppercase tracking-wider text-gray-600">{names[0]}</p><p className={`${compact ? "text-[10px]" : "text-[12px]"} font-black text-gray-100`}>{values[0]}</p></div><div className="border-l border-white/[0.07] pl-2"><p className="text-[6px] font-bold uppercase tracking-wider text-gray-600">{names[1]}</p><p className={`${compact ? "text-[10px]" : "text-[12px]"} font-black text-gray-100`}>{values[1]}</p></div></div>;
}

function SoccerAvailabilityPanel({ game }: { game: DailyEdgeGameDto }) {
  const report = game.soccerAvailability;
  if (!report) return null;
  const teams = [
    { side: "away" as const, name: game.awayTeam, report: report.away },
    { side: "home" as const, name: game.homeTeam, report: report.home },
  ];
  const updatedAt = teams
    .flatMap((team) => team.report.injuries.map((row) => row.updatedAt))
    .filter((value): value is string => Boolean(value))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
  const teamSummary = (team: typeof teams[number]) => <div key={team.side} className="min-w-0 rounded-lg border border-white/[0.08] bg-black/25 p-2.5"><div className="flex min-w-0 items-center justify-between gap-2"><span className="truncate text-[8px] font-black uppercase tracking-wider text-gray-200">{team.name}</span><span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[6px] font-black uppercase ${team.report.startersPosted >= 11 ? "border-emerald-400/20 text-emerald-200" : "border-gray-700 text-gray-500"}`}>{team.report.startersPosted >= 11 ? "Lineup posted" : "Lineup pending"}</span></div><p className="mt-1.5 text-[8px] text-gray-500">{team.report.startersPosted > 0 ? `${team.report.startersPosted} starters listed` : "No starters posted yet"}</p><p className="mt-0.5 text-[8px] font-bold text-amber-200">{team.report.listedPlayerCount} provider-listed {team.report.listedPlayerCount === 1 ? "player" : "players"}</p></div>;
  return <details className="group mt-3 rounded-xl border border-amber-300/15 bg-amber-400/[0.025]"><summary className="cursor-pointer list-none p-3.5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-amber-200">Lineups &amp; availability</p><p className="mt-1 text-[8px] leading-relaxed text-gray-600">Provider report · absence from this list does not confirm availability.</p></div><span className="shrink-0 text-sm text-gray-600 transition group-open:rotate-180">⌄</span></div><div className="mt-3 grid grid-cols-2 gap-2">{teams.map(teamSummary)}</div>{updatedAt ? <p className="mt-2 text-[7px] text-gray-600">Latest provider update · {formatAvailabilityTime(updatedAt)}</p> : null}</summary><div className="grid gap-2 border-t border-white/[0.07] p-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{teams.map((team) => <div key={team.side} className="min-w-0 rounded-lg border border-white/[0.07] bg-black/20 p-2.5"><p className="text-[8px] font-black text-gray-200">{team.name}</p>{team.report.injuries.length > 0 ? <div className="mt-2 space-y-2">{team.report.injuries.map((player) => <div key={`${player.name}-${player.updatedAt}`} className="min-w-0 border-t border-white/[0.06] pt-2 first:border-0 first:pt-0"><div className="flex min-w-0 items-start justify-between gap-2"><p className="min-w-0 break-words text-[8px] font-bold leading-tight text-gray-300">{player.name}</p><span className="shrink-0 rounded-full border border-amber-400/15 px-1.5 py-0.5 text-[6px] font-black uppercase text-amber-200">{player.status ?? "Listed"}</span></div><p className="mt-0.5 break-words text-[7px] leading-relaxed text-gray-600">{player.injury ?? "Reason not reported"}</p></div>)}</div> : <p className="mt-2 text-[7px] leading-relaxed text-gray-600">No players returned by the provider for this club.</p>}</div>)}</div></details>;
}

function SoccerEvidenceRow({ stat, game, market, marketKey, rank, compact = false, illustrativeSample = false }: { stat: MarketEdgeDto["keyStats"][number]; game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; rank: number; compact?: boolean; illustrativeSample?: boolean }) {
  const category = driverCategory(stat.label);
  const context = illustrativeSample ? "Sample supporting evidence for this illustrative matchup." : driverContext(stat.label, marketKey, market.pick, soccerCompetitionLabel(game));
  const signal = contextualDriverSignal({ label: stat.label, awayValue: stat.awayValue, homeValue: stat.homeValue, away: game.awayTeam, home: game.homeTeam, marketKey, pick: market.pick });
  const twoSided = keyStatIsTwoSided(stat.label, stat.awayValue, stat.homeValue);
  const cellLabels = /btts yes \/ no/i.test(stat.label)
    ? { away: "Yes", home: "No" }
    : /over \/ under/i.test(stat.label)
      ? { away: "Over", home: "Under" }
      : /result probabilities/i.test(stat.label)
        ? { away: `${game.awayTeam} / Draw`, home: game.homeTeam }
        : { away: game.awayTeam, home: game.homeTeam };
  const cell = (side: "away" | "home", team: string, value: string | null) => { const supports = signal?.support === side; const challenges = signal?.risk === side; return <div className={`min-w-0 rounded-md border px-2.5 py-2 ${supports ? "border-emerald-400/25 bg-emerald-400/[0.065]" : challenges ? "border-amber-400/20 bg-amber-400/[0.05]" : "border-white/[0.06] bg-black/20"}`}><div className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: teamAccent(team) }} /><span className="truncate text-[7px] font-black uppercase tracking-wider text-gray-500">{team}</span></div>{/recent form/i.test(stat.label) ? <SoccerFormSequence value={value} team={team} /> : <SoccerCompoundStat label={stat.label} value={value ?? "Not reported"} compact={compact} />}</div>; };
  const singleValue = stat.homeValue ?? stat.awayValue ?? "Not reported";
  return <section className={`rounded-xl border border-white/[0.08] bg-[#10131b] ${compact ? "p-2.5" : "p-3"}`}><div className="flex items-start gap-2.5"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-sky-400/20 bg-sky-400/[0.07] text-[7px] font-black text-sky-200">{rank}</span><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-[7px] font-black uppercase tracking-[0.13em] text-sky-300">{category}</p><p className="mt-0.5 break-words text-[10px] font-black text-gray-100">{stat.label}</p></div>{signal && twoSided ? <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wider ${signal.support ? "border-emerald-400/20 text-emerald-200" : "border-amber-400/20 text-amber-200"}`}>{signal.label}</span> : null}</div>{twoSided ? <div className="mt-2 grid grid-cols-2 gap-1.5">{cell("away", cellLabels.away, stat.awayValue)}{cell("home", cellLabels.home, stat.homeValue)}</div> : <div className="mt-2 rounded-md border border-white/[0.06] bg-black/20 px-3 py-2.5"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">Match projection</p><p className="mt-1 font-mono text-lg font-black text-white">{singleValue}</p></div>}{compact ? null : <p className="mt-2 text-[7.5px] leading-relaxed text-gray-600">{context}</p>}</div></div></section>;
}

function OddSphereNotes({ market }: { market: MarketEdgeDto }) {
  return <div className="mt-5 border-t border-white/[0.06] pt-4"><p className="text-[8px] font-black uppercase tracking-[0.17em] text-gray-600">OddSphere notes</p><Note label="Why" text={market.whyLine} tone="positive" /><Note label="Risk" text={displayRiskLine(market)} tone="risk" /><Note label="Data" text={coverageSentence(market)} tone="neutral" /></div>;
}

function CoreDecisionSnapshot({ game, market, marketKey }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey }) {
  if (game.sport === "soccer" && game.soccerProjection) {
    const projection = game.soccerProjection;
    if (marketKey === "moneyline" && !matchResultScoreOutlook(game, market)) {
      return <div className="mt-2 grid grid-cols-2 gap-2"><ProofCell label="Match Result score outlook" value="Refreshing" note="Legacy snapshot; conflicting goals context withheld" tone="violet" /><ProofCell label="Outcome confidence" value={formatProbability(market.modelProb)} note="Three-way Match Result head remains authoritative" tone="violet" /><ProofCell label="Bet grade" value={dailyEdgePresentationVerdict(market).label} note="Unchanged by reader refresh" tone="gray" /><ProofCell label="Current price" value={formatAmerican(currentDisplayedPrice(market))} note={market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : market.marketSource ?? "Source unavailable"} tone="gray" /></div>;
    }
    const score = soccerScoreContext(game, marketKey, market);
    const marketNumber = marketKey === "moneyline" ? formatAmerican(currentDisplayedPrice(market)) : market.line === null ? "—" : formatNumber(market.line);
    const published = soccerPublishedScorePresentation(game);
    if (published) return <div className="mt-2 grid grid-cols-2 gap-2">
      <ProofCell label="Projected score" value={`${published.score.away.toFixed(1)} · ${published.score.home.toFixed(1)}`} note="Same final forecast across all three markets" tone="violet" />
      <ProofCell label="Expected goals" value={`${score.expectedGoals.away.toFixed(2)} · ${score.expectedGoals.home.toFixed(2)}`} note="Averages across possible scores" tone="violet" />
      <ProofCell label="Illustrative scenario" value={published.scenario ? `${game.awayTeam} ${published.scenario.away} · ${game.homeTeam} ${published.scenario.home}` : "No shared scenario"} note={published.scenarioProbability === null ? "No exact score satisfies every selected direction" : `${(published.scenarioProbability * 100).toFixed(1)}% exact-score probability`} tone="gray" />
      <ProofCell label={marketKey === "moneyline" ? "Current price" : "Market line"} value={marketNumber} note={market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : market.marketSource ?? "Source unavailable"} tone="gray" />
    </div>;
    return <div className="mt-2 grid grid-cols-2 gap-2"><ProofCell label={marketKey === "moneyline" ? score.exactLegacyLock ? "Locked score projection" : "Match Result score outlook" : "Goal outlook"} value={`${score.expectedGoals.away.toFixed(2)} · ${score.expectedGoals.home.toFixed(2)}`} note={marketKey === "moneyline" ? score.exactLegacyLock ? "Exact immutable member snapshot" : "Same model as Match Result probabilities" : "Away · home scoring context"} tone="violet" /><ProofCell label={marketKey === "moneyline" ? "Match Result total" : "Goal-outlook total"} value={`Median ${score.medianTotal} · Mode ${score.mostLikelyTotal}`} note={`Mean ${(score.expectedGoals.away + score.expectedGoals.home).toFixed(2)} · scoring context`} tone="violet" /><ProofCell label={marketKey === "moneyline" ? "Most likely score" : "Illustrative scenario"} value={score.scenario ? `${game.awayTeam} ${score.scenario.away} · ${game.homeTeam} ${score.scenario.home}` : "No shared scenario"} note={marketKey === "moneyline" ? score.exactLegacyLock ? "Stored at lock; never recomputed" : "Generated by the active Match Result head" : projection.representativeScoreProbability === null ? "Market-specific forecasts remain separate" : `${(projection.representativeScoreProbability * 100).toFixed(1)}% in the goal outlook · not a shared forecast source`} tone="gray" /><ProofCell label={marketKey === "moneyline" ? "Current price" : "Market line"} value={marketNumber} note={marketKey === "moneyline" && market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : market.marketSource ?? "Source unavailable"} tone="gray" /></div>;
  }
  if (projectionIsUnavailable(game)) {
    const marketNumber = marketKey === "moneyline" ? "Two-sided board" : market.line === null ? "—" : formatNumber(market.line);
    return <div className="mt-2 grid grid-cols-2 gap-2"><ProofCell label="Score projection" value="Forecast unavailable" note="Authoritative model output pending" tone="violet" /><ProofCell label="Outcome confidence" value="Forecast unavailable" note="Not replaced by market odds" tone="violet" /><ProofCell label="Bet grade" value="No Play" note="Exact-price writer pending" tone="gray" /><ProofCell label={marketKey === "moneyline" ? "Current market" : "Market line"} value={marketNumber} note={market.marketSource ? formatSportsbook(market.marketSource) : "Source unavailable"} tone="gray" /></div>;
  }
  const expectedAway = game.footballProjection?.expectedAwayPoints ?? game.projected.away;
  const expectedHome = game.footballProjection?.expectedHomePoints ?? game.projected.home;
  const expectedTotal = expectedAway + expectedHome;
  const expectedMargin = Math.abs(expectedHome - expectedAway);
  const expectedLeader = expectedHome === expectedAway ? "Even" : expectedHome > expectedAway ? game.homeTeam : game.awayTeam;
  const marketNumber = marketKey === "moneyline"
    ? formatAmerican(currentDisplayedPrice(market))
    : market.line === null ? "—" : formatNumber(market.line);
  if (!game.footballProjection) {
    return <div className="mt-2 grid grid-cols-2 gap-2">
      <ProofCell label="Projected score" value={`${game.awayTeam} ${formatNumber(game.projected.away)} · ${game.homeTeam} ${formatNumber(game.projected.home)}`} note="Away · home" tone="violet" />
      <ProofCell label="Projected total" value={expectedTotal.toFixed(1)} note="Combined points" tone="violet" />
      <ProofCell label="Projected margin" value={expectedLeader === "Even" ? "Even" : `${expectedLeader} by ${expectedMargin.toFixed(1)}`} note="Score difference" tone="gray" />
      <ProofCell label={marketKey === "moneyline" ? "Current price" : "Market line"} value={marketNumber} note={marketKey === "moneyline" && market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : market.marketSource ?? "Source unavailable"} tone="gray" />
    </div>;
  }
  return <div className="mt-2 grid grid-cols-2 gap-2"><ProofCell label="Expected score" value={`${game.awayTeam} ${expectedAway.toFixed(1)} · ${game.homeTeam} ${expectedHome.toFixed(1)}`} note="Primary prediction · joint PMF means" tone="violet" /><ProofCell label="Representative final" value={`${game.awayTeam} ${formatNumber(game.projected.away)} · ${game.homeTeam} ${formatNumber(game.projected.home)}`} note="Reachable secondary outcome · same PMF" tone="violet" /><ProofCell label="Expected margin" value={expectedLeader === "Even" ? "Even" : `${expectedLeader} by ${expectedMargin.toFixed(1)}`} note={`Expected total ${expectedTotal.toFixed(1)} · same PMF`} tone="gray" /><ProofCell label={marketKey === "moneyline" ? "Current price" : "Market line"} value={marketNumber} note={marketKey === "moneyline" && market.currentPriceSportsbook ? formatSportsbook(market.currentPriceSportsbook) : market.marketSource ?? "Source unavailable"} tone="gray" /></div>;
}

function FootballDecisionSummary({ game, market, marketKey, sport }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: "nfl" | "cfb" }) {
  const forecast = game.footballProjection;
  if (!forecast) return null;
  const footballOnly = game.sport === "cfb" ? game.footballOnlyProjection ?? null : null;
  const homeWins = forecast.homeWinProbability >= forecast.awayWinProbability;
  const winner = homeWins ? game.homeTeam : game.awayTeam;
  const probability = homeWins ? forecast.homeWinProbability : forecast.awayWinProbability;
  const baselineHomeWins = footballOnly ? footballOnly.homeWinProbability >= footballOnly.awayWinProbability : false;
  const baselineWinner = footballOnly ? baselineHomeWins ? game.homeTeam : game.awayTeam : null;
  const baselineProbability = footballOnly ? baselineHomeWins ? footballOnly.homeWinProbability : footballOnly.awayWinProbability : null;
  const modelPredictionLabel = dailyEdgeOutcomeForecastLabel({ game, market, marketKey, sport });
  const exactPriceSelection = dailyEdgeExactPriceSelectionLabel({ market, marketKey });
  const evaluatedSelection = !market.held && exactPriceSelection ? exactPriceSelection : modelPredictionLabel;
  const evaluatedPrice = market.gradePriceAmerican ?? market.priceAmerican;
  const evaluatedBook = market.marketSource ? formatSportsbook(market.marketSource) : null;
  const selectionDiffers = Boolean(exactPriceSelection && exactPriceSelection !== modelPredictionLabel);
  const betGrade = nflSelectedBetGrade(market);
  const priceCalibratedValueLane = sport === "nfl" && marketKey === "moneyline" &&
    (market.capReasons ?? []).includes("nfl_r6_exact_price_moneyline_lean");
  const selectedProbabilityLabel = sport === "cfb"
    ? "Model probability"
    : priceCalibratedValueLane
      ? "Price-calibrated bet probability"
      : "Selected-side probability";
  return <section className="mt-4 rounded-lg border border-violet-400/15 bg-violet-400/[0.035] p-3" aria-label="Football decision summary"><div className="flex items-start justify-between gap-3"><div><p className="text-[8px] font-black uppercase tracking-[0.15em] text-violet-200">Outcome forecast</p><p className="mt-1 text-lg font-black text-white">{winner} · {(probability * 100).toFixed(1)}%</p><p className="mt-1 text-[7px] font-semibold text-gray-600">{game.awayTeam} {(forecast.awayWinProbability * 100).toFixed(1)}% · {game.homeTeam} {(forecast.homeWinProbability * 100).toFixed(1)}%</p></div>{sport === "nfl" ? <span className={`rounded-full border border-gray-700 px-2 py-1 text-[7px] font-black uppercase tracking-wider ${betGrade.className}`}>Bet grade {betGrade.label}</span> : <div className="flex flex-wrap justify-end gap-1.5"><VerdictBadge market={market} />{market.parlayProfile ? <ParlayLeanBadge /> : null}</div>}</div>{footballOnly && baselineWinner && baselineProbability !== null ? <p className="mt-2 text-[8px] text-gray-600">Football baseline · <span className="font-black text-gray-400">{baselineWinner} {(baselineProbability * 100).toFixed(1)}%</span></p> : sport === "cfb" ? <p className="mt-2 text-[8px] text-gray-600">Pre-release football-only snapshot</p> : null}<div className="mt-3 flex items-end justify-between gap-3 border-t border-white/[0.07] pt-3"><div className="min-w-0"><p className="text-[7px] font-black uppercase tracking-[0.15em] text-gray-600">Exact-price decision</p><p className="mt-1 break-words text-xl font-black leading-tight text-white">{evaluatedSelection}</p><p className="mt-1 text-[8px] font-semibold leading-relaxed text-violet-200/65">{selectionDiffers ? `Forecast · ${modelPredictionLabel}` : "Forecast and evaluated side agree"}</p></div>{market.held ? <span className="shrink-0 text-right"><span className="block text-[8px] font-black uppercase tracking-wider text-amber-200">No bet evaluated</span><span className="mt-0.5 block text-[7px] text-gray-600">Current context remains below</span></span> : <span className="shrink-0 text-right"><span className="block font-mono text-base font-black text-gray-100">{formatAmerican(evaluatedPrice)}</span><span className="mt-0.5 block text-[7px] font-bold text-gray-600">{evaluatedBook ?? "Sportsbook unavailable"}</span></span>}</div><DecisionMetricGrid market={market} probabilityLabel={selectedProbabilityLabel} compact /></section>;
}

function PredictionDriverCard({ stat, away, home, awayStarter, homeStarter, marketKey, pick, competitionLabel, compact = false, illustrativeSample = false }: { stat: MarketEdgeDto["keyStats"][number]; away: string; home: string; awayStarter: string | null; homeStarter: string | null; marketKey: MarketKey; pick: string | null; competitionLabel?: string; compact?: boolean; illustrativeSample?: boolean }) {
  const category = driverCategory(stat.label);
  const context = driverContext(stat.label, marketKey, pick, competitionLabel);
  const evidenceRole = driverEvidenceRole(stat.label, stat.source);
  const displayLabel = stat.label.replace(/^(?:Outcome-model input|Decision-model input|Current context)\s*·\s*/i, "");
  const isPitching = category === "Pitching";
  const twoSided = keyStatIsTwoSided(stat.label, stat.awayValue, stat.homeValue);
  const signal = contextualDriverSignal({ label: stat.label, awayValue: stat.awayValue, homeValue: stat.homeValue, away, home, marketKey, pick });
  const teamValue = (side: "away" | "home", team: string, person: string | null, value: string | null) => { const supports = signal?.support === side; const challenges = signal?.risk === side; return <div className={`rounded-lg border px-3 py-2 ${supports ? "border-emerald-400/30 bg-emerald-400/[0.07]" : challenges ? "border-amber-400/25 bg-amber-400/[0.055]" : "border-white/[0.07] bg-black/25"}`}><div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: teamAccent(team) }} /><span className={`text-[8px] font-black ${supports ? "text-emerald-200" : challenges ? "text-amber-200" : "text-gray-400"}`}>{team}</span></div>{isPitching && person ? <p className={`mt-1 truncate text-[9px] font-black ${supports ? "text-emerald-100" : challenges ? "text-amber-100" : "text-gray-100"}`}>{person}</p> : null}<p className={`${isPitching && person ? "mt-0.5" : "mt-1"} text-sm font-black ${supports ? "text-emerald-200" : challenges ? "text-amber-200" : "text-white"}`}>{value ?? "—"}</p></div>; };
  const genericContext = context === "Verified input or context surfaced by the Daily Edge snapshot.";
  return <section className={`rounded-xl border border-sky-400/20 bg-[#111723] shadow-[inset_0_1px_0_rgba(255,255,255,0.025)] ${compact ? "p-2.5" : "p-3"}`}><div className="flex items-start justify-between gap-3"><div><span className="text-[7px] font-black uppercase tracking-[0.14em] text-sky-300">{category}</span><p className="mt-0.5 text-[10px] font-black text-gray-100">{displayLabel}</p></div><div className="text-right"><span className="block text-[7px] font-bold uppercase tracking-wider text-gray-600">{illustrativeSample ? "Sample evidence" : evidenceRole}</span>{signal ? <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[7px] font-black ${signal.support ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200" : signal.risk ? "border-amber-400/25 bg-amber-400/[0.08] text-amber-200" : "border-gray-700 bg-gray-800/60 text-gray-500"}`}>{signal.label}</span> : null}</div></div>{twoSided ? <div className="mt-2 grid grid-cols-2 gap-2">{teamValue("away", away, awayStarter, stat.awayValue)}{teamValue("home", home, homeStarter, stat.homeValue)}</div> : <p className="mt-2 text-base font-black text-white">{stat.homeValue ?? stat.awayValue ?? "—"}</p>}{compact && genericContext ? null : <p className="mt-2 text-[8px] leading-relaxed text-gray-500">{illustrativeSample ? "Sample supporting evidence for this illustrative matchup." : context}</p>}</section>;
}

function DeepResearchToggle({ open, setOpen, market, marketKey, game, illustrativeSample = false }: { open: boolean; setOpen: (open: boolean) => void; market: MarketEdgeDto; marketKey: MarketKey; game: DailyEdgeGameDto; illustrativeSample?: boolean }) {
  const supporting = market.keyStats.filter((stat) => contextualDriverSignal({ label: stat.label, awayValue: stat.awayValue, homeValue: stat.homeValue, away: game.awayTeam, home: game.homeTeam, marketKey, pick: market.pick })?.support).length;
  const conflict = splitSourcesConflict(displayedConsensusSection(market), market.recommendationDecision?.sharpBookSplits ?? null) || market.marketInterpretation?.chipTone === "amber";
  return <div className="border-t border-violet-400/15 bg-black/20 px-4 py-3 sm:px-5"><button type="button" onClick={() => setOpen(!open)} className="group flex w-full items-center justify-between gap-4 rounded-xl border border-violet-400/25 bg-gradient-to-r from-violet-500/[0.10] via-violet-500/[0.04] to-transparent px-4 py-3 text-left transition hover:border-violet-400/45"><div><div className="flex flex-wrap items-center gap-2"><p className="text-[9px] font-black uppercase tracking-[0.17em] text-violet-100">{open ? "Close full analysis" : "Explore the full analysis"}</p><span className="rounded-full border border-white/[0.08] bg-black/20 px-2 py-0.5 text-[7px] font-black uppercase tracking-wider text-gray-400">{market.keyStats.length > 0 ? `${market.keyStats.length} ${illustrativeSample ? "sample drivers" : "verified drivers"}` : "Core snapshot available"}</span>{conflict ? <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-0.5 text-[7px] font-black uppercase tracking-wider text-amber-200">Market conflict to inspect</span> : supporting > 0 ? <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2 py-0.5 text-[7px] font-black uppercase tracking-wider text-emerald-200">{supporting} directional edge{supporting === 1 ? "" : "s"}</span> : null}</div><p className="mt-1 text-[10px] text-gray-400">The case, market evidence, matchup, relevant trends and model trust—in decision order.</p></div><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-violet-400/20 bg-violet-500/10 text-sm text-violet-200 transition group-hover:bg-violet-500/20">{open ? "↑" : "↓"}</span></button></div>;
}

function DeepResearch({ game, market, marketKey, sport, history, sample, setSample, view, setView, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; sport: Sport; history: PreviewHistoryByTeam; sample: 5 | 10; setSample: (sample: 5 | 10) => void; view: DeepView; setView: (view: DeepView) => void; illustrativeSample?: boolean }) {
  const views: Array<{ key: DeepView; label: string }> = [{ key: "case", label: "The Case" }, { key: "market", label: "Market Intelligence" }, { key: "matchup", label: "Matchup" }, { key: "trend", label: "Relevant Trends" }, { key: "model", label: "Model & Trust" }];
  return (
    <section className="border-t border-white/[0.07] bg-[#09080e] px-4 py-5 sm:px-5">
      <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-gray-800 bg-black/30 p-1">{views.map((item) => <button key={item.key} type="button" onClick={() => setView(item.key)} className={`min-w-max flex-1 rounded-md px-4 py-2 text-[8px] font-black uppercase tracking-[0.12em] ${view === item.key ? "bg-violet-500/15 text-violet-200 ring-1 ring-inset ring-violet-400/25" : "text-gray-600"}`}>{item.label}</button>)}</div>
      <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
        {view === "case" && <CaseDeepDive game={game} market={market} marketKey={marketKey} illustrativeSample={illustrativeSample} />}
        {view === "trend" && <RelevantTrend game={game} market={market} marketKey={marketKey} sport={sport} history={history} sample={sample} setSample={setSample} illustrativeSample={illustrativeSample} />}
        {view === "market" && <MarketDeepDive market={market} sport={sport} illustrativeSample={illustrativeSample} />}
        {view === "matchup" && <MatchupDeepDive game={game} sport={sport} history={history} sample={sample} illustrativeSample={illustrativeSample} />}
        {view === "model" && <ModelDeepDive game={game} market={market} />}
      </div>
    </section>
  );
}

function CaseDeepDive({ game, market, marketKey, illustrativeSample = false }: { game: DailyEdgeGameDto; market: MarketEdgeDto; marketKey: MarketKey; illustrativeSample?: boolean }) {
  const pulse = sourceCoherentMarketPulse(market, resolveMarketPulseMovement(market));
  const decisionCopy = illustrativeSample ? currentAwareGuidedGuide(market, market.guidedGuide) : pulse.detail || "Market confirmation is unavailable.";
  const primaryFactor = stripReasonPrefix(market.whyLine);
  const topDrivers = market.keyStats.slice(0, 3);
  return <div><div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-[8px] font-black uppercase tracking-[0.17em] text-violet-200">The case for {market.pick ?? "this read"}</p><h3 className="mt-1 text-lg font-black tracking-tight text-white">Why it rates—and what could break it.</h3></div><VerdictBadge market={market} large /></div><div className="mt-4 grid gap-3 lg:grid-cols-2"><AnalysisCard label="Primary model factor" text={primaryFactor} /><section className="rounded-xl border border-amber-400/20 bg-amber-400/[0.045] p-4"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-amber-200">Biggest watch-out</p><p className="mt-2 text-[11px] leading-relaxed text-gray-300">{stripRiskPrefix(market.riskLine)}</p></section></div><section className="mt-4 rounded-xl border border-violet-400/15 bg-violet-500/[0.035] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-violet-200">Market verdict</p><span className={`rounded-full border px-2 py-0.5 text-[7px] font-black uppercase tracking-wider ${pulse.tone === "emerald" ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200" : pulse.tone === "amber" ? "border-amber-400/20 bg-amber-400/[0.07] text-amber-200" : "border-gray-700 bg-gray-800/60 text-gray-400"}`}>{pulse.chip}</span></div><p className="mt-2 text-[11px] leading-relaxed text-gray-300">{decisionCopy}</p></section><div className="mt-5"><div className="flex items-end justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-sky-200">{illustrativeSample ? "Sample supporting evidence" : "Verified evidence"}</p><p className="mt-1 text-[9px] text-gray-600">The most relevant formatted rows supplied with this {illustrativeSample ? "illustrative market sample" : "market snapshot"}.</p></div><span className="text-[8px] font-black text-gray-600">{topDrivers.length} shown</span></div>{topDrivers.length > 0 ? <div className="mt-3 grid gap-2 lg:grid-cols-3">{topDrivers.map((stat) => <PredictionDriverCard key={`${stat.label}-${stat.awayValue}-${stat.homeValue}`} stat={stat} away={game.awayTeam} home={game.homeTeam} awayStarter={game.awayStarter?.name ?? null} homeStarter={game.homeStarter?.name ?? null} marketKey={marketKey} pick={market.pick} competitionLabel={soccerCompetitionLabel(game)} illustrativeSample={illustrativeSample} />)}</div> : <Unavailable label="No formatted evidence rows are available for this market snapshot." />}</div></div>;
}

function MarketDeepDive({ market, sport, illustrativeSample = false }: { market: MarketEdgeDto; sport: Sport; illustrativeSample?: boolean }) {
  return (
    <div>
      <div className="flex flex-col gap-2 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[8px] font-black uppercase tracking-[0.17em] text-violet-200">Market intelligence</p><h3 className="mt-1 text-lg font-black tracking-tight text-white">How price and bettors reacted.</h3></div><span className="text-[8px] font-bold text-gray-600">{illustrativeSample ? "Sample source · consensus" : `Source · ${market.marketSource ?? "Unavailable"}`}</span></div>
      <section className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.015] p-4"><p className="text-[9px] font-black uppercase tracking-[0.16em] text-violet-200">{illustrativeSample ? "Illustrative price history" : "Observed price history"}</p><div className="grid gap-3 lg:grid-cols-[0.8fr_1.2fr]"><PriceStops market={market} />{(market.oddsTrail?.length ?? 0) > 0 ? <div className="mt-3 space-y-2">{market.oddsTrail?.map((point, index) => <div key={`${point.observedAt}-${index}`} className="grid grid-cols-[1fr_auto_auto] gap-3 rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2 text-[9px]"><span className="text-gray-500">{point.observedAt ? formatTimestamp(point.observedAt) : point.label}</span><span className="font-black text-gray-200">{formatAmerican(point.american)}</span><span className="w-20 truncate text-right text-gray-600">{point.sportsbook ?? point.source}</span></div>)}</div> : <Unavailable label={illustrativeSample ? "No illustrative price trail is included for this market." : "No persisted price trail for this market."} />}</div></section>
      <DefaultSplitSummary market={market} sport={sport} />
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><InfoCard label="Current price" value={`${formatAmerican(currentDisplayedPrice(market))}${market.currentPriceSportsbook ? ` · ${formatSportsbook(market.currentPriceSportsbook)}` : ""}`} /><InfoCard label="Market probability" value={formatMarketProbability(market)} /><InfoCard label="Market EV" value={market.pinnacleEvPct === null ? "Unavailable" : `${market.pinnacleEvPct > 0 ? "+" : ""}${market.pinnacleEvPct.toFixed(1)}%`} /><InfoCard label="Data quality" value={market.marketDataQuality.replaceAll("_", " ")} /></div>
      {(market.modelTotal !== null || market.marketTotal !== null || market.fiMarketBoard) ? <div className="mt-3 grid gap-2 sm:grid-cols-3">{market.modelTotal !== null ? <InfoCard label="Projected total" value={market.modelTotal.toFixed(1)} /> : null}{market.marketTotal !== null ? <InfoCard label="Market total" value={market.marketTotal.toFixed(1)} /> : null}{market.fiMarketBoard ? <InfoCard label="First-inning board" value={`NRFI ${formatAmerican(market.fiMarketBoard.nrfiAmerican)} · YRFI ${formatAmerican(market.fiMarketBoard.yrfiAmerican)}`} /> : null}</div> : null}
    </div>
  );
}

function MatchupDeepDive({ game, sport, history, sample, illustrativeSample = false }: { game: DailyEdgeGameDto; sport: Sport; history: PreviewHistoryByTeam; sample: 5 | 10; illustrativeSample?: boolean }) {
  const allStats = dedupeStats(["moneyline", "total", "first_inning"].flatMap((key) => game.markets[key as MarketKey].keyStats));
  const pitcherStats = allStats.filter((stat) => /starter|pitcher|whip|era|fip/i.test(stat.label));
  const contextStats = allStats.filter((stat) => !pitcherStats.includes(stat));
  return <div><div className="border-b border-white/[0.07] pb-4"><p className="text-[8px] font-black uppercase tracking-[0.17em] text-violet-200">Matchup</p><h3 className="mt-1 text-lg font-black tracking-tight text-white">The matchup factors behind the numbers.</h3><p className="mt-1 text-[9px] text-gray-600">Relevant evidence is gathered across every displayed market so changing tabs never hides useful context.</p></div>{sport === "mlb" ? <div className="mt-4 grid gap-3 sm:grid-cols-2"><StarterDetailCard team={game.awayTeam} logo={game.awayTeamLogo} starter={game.awayStarter} stats={pitcherStats} side="away" /><StarterDetailCard team={game.homeTeam} logo={game.homeTeamLogo} starter={game.homeStarter} stats={pitcherStats} side="home" /></div> : null}<div className="mt-5"><p className="text-[9px] font-black uppercase tracking-[0.16em] text-violet-200">{sport === "mlb" ? "Bullpen, lineup and environment" : "Team form and game environment"}</p>{contextStats.length > 0 ? <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{contextStats.map((stat) => <DetailedStatCard key={stat.label} stat={stat} away={game.awayTeam} home={game.homeTeam} />)}</div> : <Unavailable label={illustrativeSample ? "No additional matchup rows are included in this sample." : "No additional matchup rows are available across this game snapshot."} />}</div><CrossMarketMatchup game={game} sport={sport} history={history} sample={sample} />{sport === "mlb" ? <CoverageGap text={illustrativeSample ? "Additional pitcher, lineup, bullpen and environment inputs are outside this illustrative example." : "This preview only presents fields already supplied by the read-only snapshot. Pitch mix, K-BB%, xFIP/SIERA, platoon hitting, bullpen workload and confirmed park/weather detail should be added only after the coverage audit verifies their freshness and availability."} /> : null}</div>;
}

function CrossMarketMatchup({ game, sport, history, sample }: { game: DailyEdgeGameDto; sport: Sport; history: PreviewHistoryByTeam; sample: 5 | 10 }) {
  const away = readerTeamHistory(game,history,"away").slice(0, sample);
  const home = readerTeamHistory(game,history,"home").slice(0, sample);
  if (away.length === 0 || home.length === 0) return null;
  const avg = (rows: PreviewHistoryPoint[], select: (row: PreviewHistoryPoint) => number) => rows.reduce((sum, row) => sum + select(row), 0) / rows.length;
  const nrfiRate = (rows: PreviewHistoryPoint[]) => { const known = rows.filter((row) => row.firstInningRuns !== null); return known.length === 0 ? null : (known.filter((row) => row.firstInningRuns === 0).length / known.length) * 100; };
  const cards = [
    { label: "Recent scoring margin", market: "Moneyline", away: avg(away, (row) => row.runsFor - row.runsAgainst), home: avg(home, (row) => row.runsFor - row.runsAgainst), format: (value: number | null) => value === null ? "—" : `${value > 0 ? "+" : ""}${value.toFixed(1)}` },
    { label: "Average game total", market: "Total", away: avg(away, (row) => row.totalRuns), home: avg(home, (row) => row.totalRuns), format: (value: number | null) => value === null ? "—" : value.toFixed(1) },
    ...(sport === "mlb" ? [{ label: "Scoreless first rate", market: "1st Inning", away: nrfiRate(away), home: nrfiRate(home), format: (value: number | null) => value === null ? "—" : `${value.toFixed(0)}%` }] : []),
  ];
  return <section className="mt-5"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[9px] font-black uppercase tracking-[0.16em] text-violet-200">Cross-market matchup context</p><p className="mt-1 text-[8px] text-gray-600">L{sample} completed games · context, not model proof</p></div></div><div className="mt-2 grid gap-2 sm:grid-cols-3">{cards.map((card) => <div key={card.label} className="rounded-lg border border-white/[0.08] bg-black/25 p-3"><span className="text-[7px] font-black uppercase tracking-wider text-violet-300">{card.market}</span><p className="mt-1 text-[9px] font-black text-gray-300">{card.label}</p><div className="mt-3 space-y-1.5"><MetricPair team={game.awayTeam} value={card.format(card.away)} /><MetricPair team={game.homeTeam} value={card.format(card.home)} /></div></div>)}</div></section>;
}

function MetricPair({ team, value }: { team: string; value: string }) {
  return <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-[8px] font-black text-gray-400"><i className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: teamAccent(team) }} />{team}</span><strong className="font-mono text-[10px] text-white">{value}</strong></div>;
}

function ModelDeepDive({ game, market }: { game: DailyEdgeGameDto; market: MarketEdgeDto }) {
  const coverage = [{ label: "Prediction drivers", value: `${market.keyStats.length}` }, { label: "Split sources", value: `${Number(Boolean(market.recommendationDecision?.consensusSplits)) + Number(Boolean(market.recommendationDecision?.sharpBookSplits))}/2` }, { label: "Price observations", value: `${market.oddsTrail?.length ?? 0}` }, { label: "Market quality", value: market.marketDataQuality.replaceAll("_", " ") }];
  const probabilityGap = displayedProbabilityGap(market);
  return <div><div className="border-b border-white/[0.07] pb-4"><p className="text-[8px] font-black uppercase tracking-[0.17em] text-violet-200">Model & trust</p><h3 className="mt-1 text-lg font-black tracking-tight text-white">What OddSphere measured—and how complete the read is.</h3></div><div className="mt-4 grid gap-3 lg:grid-cols-2"><AnalysisCard label="Model take" text={game.breakdown.modelBreakdown ?? "No generated model breakdown is available for this snapshot."} /><AnalysisCard label="Market interpretation" text={game.breakdown.sharpRead.sentence} /></div><div className="mt-5"><p className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-400">Decision math at publication</p><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><InfoCard label="Outcome confidence" value={formatProbability(market.modelProb)} /><InfoCard label="Publish-time market" value={formatMarketProbability(market)} /><InfoCard label="Publish-time gap" value={probabilityGap === null ? "Unavailable" : `${probabilityGap > 0 ? "+" : ""}${probabilityGap.toFixed(1)} pp`} /><InfoCard label="Bet actionability" value={market.recommendationConfidence === null || market.recommendationConfidence === undefined ? "Unavailable" : `${market.recommendationConfidence.toFixed(0)}/100`} /></div><p className="mt-2 text-[8px] leading-relaxed text-gray-600">Outcome confidence is the selected-result forecast. Bet grade and actionability remain attached to the evaluated sportsbook price. The latest observed price is shown separately as Market Intelligence context.</p></div><section className="mt-5 rounded-xl border border-white/[0.08] bg-black/20 p-4"><div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-sky-200">Coverage & provenance</p><p className="mt-1 text-[9px] text-gray-600">Honest visibility into what this read can actually support.</p></div><span className="text-[8px] font-bold text-gray-600">Market source · {market.marketSource ?? "Unavailable"}</span></div><div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">{coverage.map((item) => <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">{item.label}</p><p className="mt-1 text-xs font-black capitalize text-gray-200">{item.value}</p></div>)}</div></section>{market.reviewFlags.length > 0 ? <div className="mt-4"><p className="text-[8px] font-black uppercase tracking-wider text-amber-200">Factors that affected the final grade</p><div className="mt-2 flex flex-wrap gap-2">{market.reviewFlags.map((flag) => <span key={flag} className="rounded-full border border-amber-400/25 bg-amber-400/[0.08] px-2.5 py-1 text-[8px] font-black uppercase tracking-wider text-amber-200">{flag.replaceAll("_", " ")}</span>)}</div></div> : null}<details className="mt-5 rounded-lg border border-gray-800 bg-black/20"><summary className="cursor-pointer px-4 py-3 text-[8px] font-black uppercase tracking-[0.14em] text-gray-500">Technical review trail</summary><div className="grid gap-2 border-t border-gray-800 p-3 sm:grid-cols-3"><InfoCard label="Reviewer action" value={market.reviewActionSummary.replaceAll("_", " ")} /><InfoCard label="Raw grade" value={market.rawGrade?.replaceAll("_", " ") ?? "Unavailable"} /><InfoCard label="Final Bet grade" value={market.held ? "No Play" : market.finalGrade?.replaceAll("_", " ") ?? dailyEdgePresentationVerdict(market).label} /></div></details></div>;
}

function PriceStops({ market }: { market: MarketEdgeDto }) {
  const movement = resolveCoherentMovement(market);
  const stops = [
    { label: "Opening", value: movement.open ?? market.lineOpenAmerican, pending: "Not captured", note: movement.sportsbook },
    { label: "Prior", value: movement.previous, pending: "No prior move", note: movement.sportsbook },
    { label: "Current", value: movement.current, pending: "Price pending", note: movement.sportsbook ?? market.currentPriceSportsbook },
    { label: "Locked", value: market.lockedLineAmerican ?? null, pending: "Not locked", note: null },
  ];
  return <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">{stops.map((stop) => <div key={stop.label} className="rounded-lg border border-white/[0.08] bg-black/25 px-3 py-2"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">{stop.label}</p><p className={`mt-1 font-mono font-black ${stop.value === null ? "text-[9px] text-gray-500" : "text-xs text-gray-200"}`}>{stop.value === null ? stop.pending : formatAmerican(stop.value)}</p>{stop.note ? <p className="mt-0.5 truncate text-[7px] text-gray-700">{formatSportsbook(stop.note)}</p> : null}</div>)}</div>;
}

function StarterDetailCard({ team, logo, starter, stats, side }: { team: string; logo: string | null; starter: DailyEdgeGameDto["awayStarter"]; stats: MarketEdgeDto["keyStats"]; side: "away" | "home" }) {
  return <section className="rounded-xl border border-white/[0.10] bg-[#12111b] p-4"><div className="flex items-center gap-3"><TeamLogo src={logo} label={team} sport="mlb" /><div><p className="text-[8px] font-black uppercase tracking-[0.14em] text-gray-500">{team} probable starter</p><p className="mt-0.5 text-sm font-black text-white">{starter?.name ?? "Starter TBD"}</p><p className="text-[9px] font-semibold text-gray-500">{starter?.throws ? `${starter.throws}HP` : "Handedness unavailable"}</p></div></div><div className="mt-4 border-t border-white/[0.07] pt-3">{stats.length > 0 ? <div className="grid gap-2">{stats.map((stat) => <div key={stat.label} className="flex items-center justify-between gap-3"><span className="text-[8px] font-bold uppercase tracking-wider text-gray-500">{stat.label}</span><span className="text-xs font-black text-gray-200">{side === "away" ? stat.awayValue ?? "—" : stat.homeValue ?? "—"}</span></div>)}</div> : <p className="text-[9px] text-gray-600">No pitcher-stat row is available for this selected market.</p>}</div></section>;
}

function DetailedStatCard({ stat, away, home }: { stat: MarketEdgeDto["keyStats"][number]; away: string; home: string }) {
  const twoSided = stat.awayValue !== null && stat.homeValue !== null;
  return <div className="rounded-lg border border-white/[0.08] bg-black/25 p-3"><p className="text-[8px] font-black uppercase tracking-[0.12em] text-gray-500">{stat.label}</p>{twoSided ? <div className="mt-2 space-y-1"><div className="flex justify-between gap-3 text-[10px]"><span className="font-black text-gray-400">{away}</span><span className="font-black text-gray-200">{stat.awayValue}</span></div><div className="flex justify-between gap-3 text-[10px]"><span className="font-black text-gray-400">{home}</span><span className="font-black text-gray-200">{stat.homeValue}</span></div></div> : <p className="mt-2 text-xs font-black text-gray-200">{stat.homeValue ?? stat.awayValue ?? "—"}</p>}<p className="mt-2 text-[7px] font-bold uppercase tracking-wider text-gray-700">{stat.source.replaceAll("_", " ")}</p></div>;
}

function AnalysisCard({ label, text }: { label: string; text: string }) {
  return <section className="rounded-xl border border-violet-400/20 bg-violet-500/[0.05] p-4"><p className="text-[8px] font-black uppercase tracking-[0.15em] text-violet-200">{label}</p><p className="mt-2 text-[11px] leading-relaxed text-gray-300">{text}</p></section>;
}

type BoardFilter = "all" | "best_angle" | "lean" | "parlay_lean" | "watchlist" | "caution" | "no_play";

export function cbbBoardEntriesForFilter(analyzed: DailyEdgeGameDto[], pending: CbbRollingScheduleDto["games"], filter: BoardFilter) {
  return cbbChronologicalBoardEntries(analyzed, filter === "all" ? pending : []);
}

export function EdgeBoard({ games, sport, activeId, activeMarket, selectGame, prefetchGameDetail, groupByDay = false, cfbScopeControl, marketingSample = false, cbbScheduledGames = [], activeCbbScheduledId = null, selectCbbScheduledGame, developmentCardBody, cardPresentation }: { cardPresentation?: DevelopmentCardBody; developmentCardBody?: DevelopmentCardBody; games: DailyEdgeGameDto[]; sport: Sport; activeId: string; activeMarket: MarketKey; selectGame: (game: DailyEdgeGameDto, market?: MarketKey) => void | Promise<void>; prefetchGameDetail: (game: DailyEdgeGameDto) => void; groupByDay?: boolean; cfbScopeControl?: { active: CfbBoardScope; fbsCount: number; divisionICount: number; onChange: (scope: CfbBoardScope) => void }; marketingSample?: boolean; cbbScheduledGames?: CbbRollingScheduleDto["games"]; activeCbbScheduledId?: number | null; selectCbbScheduledGame?: (game: CbbRollingScheduleDto["games"][number]) => void }) {
  const [filter, setFilter] = useState<BoardFilter>("all");
  const [focus, setFocus] = useState<MarketKey | null>(null);
  const [cfbSearch, setCfbSearch] = useState("");
  const [cbbSearch, setCbbSearch] = useState("");
  const [oddsMinInput, setOddsMinInput] = useState("");
  const [oddsMaxInput, setOddsMaxInput] = useState("");
  const userTimeZone = useUserTimeZone();
  const filters: Array<{ key: BoardFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "best_angle", label: "Best Angle" },
    { key: "lean", label: "Lean" },
    ...(sport === "cfb" ? [{ key: "parlay_lean" as const, label: "Parlay Lean" }] : []),
    { key: "watchlist", label: "Watchlist" },
    ...(marketingSample ? [] : [{ key: "caution" as const, label: "Caution" }]),
    { key: "no_play", label: "No Play" },
  ];
  const footballBoard = groupByDay && (sport === "nfl" || sport === "cfb");
  const uclBoard = sport === "soccer" && games.some(isUclGame);
  const dateGroupedBoard = groupByDay || uclBoard;
  const groupingTimeZone = uclBoard ? userTimeZone : "America/New_York";
  const marketKeys: MarketKey[] = ["moneyline", "total", "first_inning"];
  const marketsInScope = (): MarketKey[] => focus === null ? marketKeys : [focus];
  const scopedMarketKeys = marketsInScope();
  const minOddsValid = isValidAmericanOddsInput(oddsMinInput);
  const maxOddsValid = isValidAmericanOddsInput(oddsMaxInput);
  const oddsRange: AmericanOddsRange = {
    min: parseAmericanOddsInput(oddsMinInput),
    max: parseAmericanOddsInput(oddsMaxInput),
  };
  const oddsRangeOrdered = americanOddsRangeIsOrdered(oddsRange);
  const oddsInputsValid = minOddsValid && maxOddsValid && oddsRangeOrdered;
  const oddsFilterActive = footballBoard
    && oddsInputsValid
    && (oddsRange.min !== null || oddsRange.max !== null);
  const matchesFilter = (market: MarketEdgeDto, key: Exclude<BoardFilter, "all">) =>
    key === "parlay_lean"
      ? market.parlayProfile?.role === "parlay_only"
      : dailyEdgePresentationVerdict(market).key === key;
  const marketMatchesOdds = (market: MarketEdgeDto) => !oddsFilterActive
    || americanOddsInRange(currentDisplayedPrice(market), oddsRange);
  const searchedGames = sport === "cfb" && cfbSearch.trim()
    ? games.filter((game) => cfbGameMatchesSearch(game, cfbSearch))
    : sport === "cbb" && cbbSearch.trim()
      ? games.filter((game) => cfbGameMatchesSearch(game, cbbSearch)) : games;
  const oddsFilteredGames = oddsFilterActive
    ? searchedGames.filter((game) => scopedMarketKeys.some((market) => marketMatchesOdds(game.markets[market])))
    : searchedGames;
  const analyzedCbbExternalIds = new Set(games.map((game) => game.external_id));
  const pendingCbbGames = sport === "cbb"
    ? cbbScheduledGames.filter((game) => !analyzedCbbExternalIds.has(game.externalId) && cfbGameMatchesSearch(game, cbbSearch))
    : [];
  const predictionCount = oddsFilterActive
    ? oddsFilteredGames.reduce((total, game) => total + scopedMarketKeys.filter((market) => marketMatchesOdds(game.markets[market])).length, 0)
    : searchedGames.reduce((total) => total + scopedMarketKeys.length, 0);
  const count = (key: BoardFilter) => key === "all"
    ? oddsFilteredGames.length + pendingCbbGames.length
    : oddsFilteredGames.filter((game) => scopedMarketKeys.some((market) => marketMatchesOdds(game.markets[market]) && matchesFilter(game.markets[market], key))).length;
  const visibleGames = filter === "all"
    ? oddsFilteredGames
    : oddsFilteredGames.filter((game) => scopedMarketKeys.some((market) => marketMatchesOdds(game.markets[market]) && matchesFilter(game.markets[market], filter)));
  const orderedGames = [...visibleGames].sort((a, b) => {
    if (sport === "cbb") {
      const timeOrder = Date.parse(a.gameStartAt ?? "") - Date.parse(b.gameStartAt ?? "");
      if (Number.isFinite(timeOrder) && timeOrder !== 0) return timeOrder;
    }
    const completedOrder = Number(a.result?.finalScore !== null) - Number(b.result?.finalScore !== null);
    if (completedOrder !== 0) return completedOrder;
    return Date.parse(a.gameStartAt ?? "") - Date.parse(b.gameStartAt ?? "");
  });
  const boardEntries = sport === "cbb"
    ? cbbBoardEntriesForFilter(orderedGames, pendingCbbGames, filter)
    : orderedGames.map((game) => ({ kind: "analyzed" as const, game }));
  const groupedGames = dateGroupedBoard
    ? Object.entries(Object.groupBy(boardEntries, (entry) => entry.game.gameStartAt ? dateKeyInTimeZone(entry.game.gameStartAt, groupingTimeZone) : "Unscheduled"))
    : [["", boardEntries] as const];
  const progressiveBasketballBoard = (sport === "nba" || sport === "cbb") && dateGroupedBoard && filter === "all" && groupedGames.length > 1;
  const [visibleDateGroupCount, setVisibleDateGroupCount] = useState(1);
  useEffect(() => {
    if (!progressiveBasketballBoard || visibleDateGroupCount >= groupedGames.length) return;
    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const revealNextDate = () => {
      if (cancelled) return;
      startTransition(() => {
        setVisibleDateGroupCount((current) => Math.min(current + 1, groupedGames.length));
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(revealNextDate, { timeout: 750 });
    } else {
      timeoutHandle = window.setTimeout(revealNextDate, 50);
    }
    return () => {
      cancelled = true;
      if (idleHandle !== null) window.cancelIdleCallback(idleHandle);
      if (timeoutHandle !== null) window.clearTimeout(timeoutHandle);
    };
  }, [groupedGames.length, progressiveBasketballBoard, visibleDateGroupCount]);
  const renderedGameGroups = progressiveBasketballBoard
    ? groupedGames.slice(0, visibleDateGroupCount)
    : groupedGames;
  const marketFilters: Array<{ key: MarketKey | null; label: string }> = [{ key: null, label: footballBoard ? "All markets" : "Best market" }, { key: "moneyline", label: "Moneyline" }, { key: "total", label: "Totals" }, { key: "first_inning", label: marketLabelFor("first_inning", sport) }];
  const countNote = focus === null
    ? "Counts show games containing at least one market with each grade; a game can appear in more than one grade."
    : `Counts show games by their ${marketLabelFor(focus, sport).toLowerCase()} grade.`;
  const oddsFilterError = !minOddsValid || !maxOddsValid
    ? "Enter American odds of -100 or shorter, or +100 or longer."
    : !oddsRangeOrdered
      ? "Minimum odds cannot be greater than maximum odds."
      : null;
  const setOddsPreset = (min: string, max: string) => {
    setOddsMinInput(min);
    setOddsMaxInput(max);
  };
  const headlineMarketFor = (game: DailyEdgeGameDto): MarketKey => {
    if (focus !== null) return focus;
    const preferred = primaryMarket(game);
    const qualifies = (key: MarketKey) => marketMatchesOdds(game.markets[key])
      && (filter === "all" || matchesFilter(game.markets[key], filter));
    if (qualifies(preferred)) return preferred;
    return marketKeys.find(qualifies)
      ?? marketKeys.find((key) => marketMatchesOdds(game.markets[key]))
      ?? preferred;
  };
  const changeScope = (scope: CfbBoardScope) => {
    setFilter("all");
    cfbScopeControl?.onChange(scope);
  };
  return (
    <section>
      <div className="mb-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
        {sport === "cbb" ? <div className="mb-3 flex items-center gap-2"><label htmlFor="cbb-game-search" className="sr-only">Find a college basketball game</label><input id="cbb-game-search" type="search" value={cbbSearch} onChange={(event) => setCbbSearch(event.target.value)} placeholder="Find a school or abbreviation" className="min-w-0 flex-1 rounded-lg border border-white/[0.09] bg-black/25 px-3 py-2 text-[11px] font-semibold text-white outline-none placeholder:text-gray-700 focus:border-violet-400/55 focus:ring-2 focus:ring-violet-400/15" />{cbbSearch ? <button type="button" onClick={() => setCbbSearch("")} className="shrink-0 rounded-md border border-white/[0.08] px-2.5 py-2 text-[8px] font-black uppercase tracking-wider text-gray-400 hover:text-white">Clear</button> : null}<span className="shrink-0 text-[8px] font-black uppercase tracking-wider text-gray-600">{searchedGames.length + pendingCbbGames.length} found</span></div> : null}
        {cfbScopeControl ? <div className="mb-3 rounded-lg border border-violet-400/15 bg-violet-500/[0.04] px-3 py-2.5"><div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-[8px] font-black uppercase tracking-[0.16em] text-violet-200">College football board</p><p className="mt-1 text-[8px] font-semibold text-gray-500">FBS-involved games are the member default. Every model-covered Division I forecast remains available.</p></div><div className="flex gap-1.5" role="group" aria-label="College football board scope"><button type="button" onClick={() => changeScope("fbs")} aria-pressed={cfbScopeControl.active === "fbs"} className={`rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${cfbScopeControl.active === "fbs" ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : "border-white/[0.06] text-gray-500"}`}>FBS {cfbScopeControl.fbsCount}</button><button type="button" onClick={() => changeScope("division_i")} aria-pressed={cfbScopeControl.active === "division_i"} className={`rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${cfbScopeControl.active === "division_i" ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : "border-white/[0.06] text-gray-500"}`}>All Division I {cfbScopeControl.divisionICount}</button></div></div><div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-3"><label htmlFor="cfb-game-search" className="sr-only">Find a college football game</label><input id="cfb-game-search" type="search" value={cfbSearch} onChange={(event) => setCfbSearch(event.target.value)} placeholder="Find a school or abbreviation" className="min-w-0 flex-1 rounded-lg border border-white/[0.09] bg-black/25 px-3 py-2 text-[11px] font-semibold text-white outline-none placeholder:text-gray-700 focus:border-violet-400/55 focus:ring-2 focus:ring-violet-400/15" />{cfbSearch ? <button type="button" onClick={() => setCfbSearch("")} className="shrink-0 rounded-md border border-white/[0.08] px-2.5 py-2 text-[8px] font-black uppercase tracking-wider text-gray-400 hover:text-white">Clear</button> : null}<span className="shrink-0 text-[8px] font-black uppercase tracking-wider text-gray-600">{searchedGames.length} found</span></div></div> : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-2"><span className="h-3.5 w-1 rounded-full bg-violet-400/65" /><h2 className="text-[10px] font-black uppercase tracking-[0.18em] text-violet-200">{footballBoard ? "Weekly Slate" : sport === "cbb" ? "Daily Slate" : uclBoard ? "Match Schedule" : "Slate Board"}</h2><span className="text-[11px] text-gray-600">·</span><span className="text-[11px] text-gray-400">{sport === "cbb" ? `${searchedGames.length} analyzed${pendingCbbGames.length ? ` · ${pendingCbbGames.length} pending` : ""}` : `${orderedGames.length === games.length ? games.length : `${orderedGames.length} of ${games.length}`} ${games.length === 1 ? "game" : "games"}${footballBoard ? ` · ${predictionCount} ${oddsFilterActive ? "matching markets" : "predictions"}` : ""}`}</span></div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">{marketFilters.map((item) => <button key={item.key ?? "best"} type="button" onClick={() => setFocus(item.key)} aria-pressed={focus === item.key} className={`whitespace-nowrap rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${focus === item.key ? "border-white/20 bg-white/[0.09] text-white" : "border-white/[0.06] text-gray-500"}`}>{item.label}</button>)}</div>
        </div>
        {footballBoard ? (
          <div className="mt-3 border-t border-white/[0.05] pt-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.16em] text-violet-200">Current odds filter</p>
                <p id="football-odds-filter-help" className="mt-1 text-[8px] font-semibold text-gray-600">Filters current displayed prices only. Bet grades, predictions, and tracking do not change.</p>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex gap-1.5" role="group" aria-label="Odds range presets">
                  <button type="button" onClick={() => setOddsPreset("", "")} aria-pressed={!oddsMinInput && !oddsMaxInput} className={`rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${!oddsMinInput && !oddsMaxInput ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : "border-white/[0.07] text-gray-500"}`}>Any odds</button>
                  <button type="button" onClick={() => setOddsPreset("-200", "+200")} aria-pressed={oddsMinInput === "-200" && oddsMaxInput === "+200"} className={`rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${oddsMinInput === "-200" && oddsMaxInput === "+200" ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : "border-white/[0.07] text-gray-500"}`}>Common range</button>
                  <button type="button" onClick={() => setOddsPreset("+100", "")} aria-pressed={oddsMinInput === "+100" && !oddsMaxInput} className={`rounded-md border px-2.5 py-1.5 text-[8px] font-black uppercase tracking-wider ${oddsMinInput === "+100" && !oddsMaxInput ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : "border-white/[0.07] text-gray-500"}`}>Plus money</button>
                </div>
                <label className="grid gap-1 text-[7px] font-black uppercase tracking-wider text-gray-600">Min<input type="text" inputMode="numeric" value={oddsMinInput} onChange={(event) => setOddsMinInput(event.target.value)} aria-invalid={!minOddsValid || !oddsRangeOrdered} aria-describedby="football-odds-filter-help football-odds-filter-status" placeholder="Any" className="w-20 rounded-md border border-white/[0.09] bg-black/25 px-2.5 py-1.5 font-mono text-[10px] text-white outline-none placeholder:text-gray-700 focus:border-violet-400/55" /></label>
                <label className="grid gap-1 text-[7px] font-black uppercase tracking-wider text-gray-600">Max<input type="text" inputMode="numeric" value={oddsMaxInput} onChange={(event) => setOddsMaxInput(event.target.value)} aria-invalid={!maxOddsValid || !oddsRangeOrdered} aria-describedby="football-odds-filter-help football-odds-filter-status" placeholder="Any" className="w-20 rounded-md border border-white/[0.09] bg-black/25 px-2.5 py-1.5 font-mono text-[10px] text-white outline-none placeholder:text-gray-700 focus:border-violet-400/55" /></label>
              </div>
            </div>
            <p id="football-odds-filter-status" role={oddsFilterError ? "alert" : "status"} className={`mt-2 text-[8px] font-semibold ${oddsFilterError ? "text-amber-300" : "text-gray-600"}`}>{oddsFilterError ?? (oddsFilterActive ? `${predictionCount} current ${predictionCount === 1 ? "price matches" : "prices match"} this range.` : "Use a preset or enter one or both bounds.")}</p>
          </div>
        ) : null}
        {uclBoard ? <p className="mt-3 border-t border-white/[0.05] pt-3 text-[8px] font-semibold text-gray-600">Matches are grouped by your local calendar date. Every card also shows its localized kickoff date and time.</p> : null}
        <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.05] pt-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-1.5 overflow-x-auto">{filters.map((item) => { const total = count(item.key); const active = filter === item.key; const disabled = item.key !== "all" && total === 0; return <button key={item.key} type="button" disabled={disabled} onClick={() => setFilter(item.key)} aria-pressed={active} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider ${active ? "border-violet-400/55 bg-violet-500/[0.18] text-white" : disabled ? "border-white/[0.04] text-gray-800" : "border-white/[0.08] bg-white/[0.03] text-gray-400 hover:border-white/[0.16]"}`}>{item.label}<span className={active ? "text-violet-200" : "text-gray-600"}>{total}</span></button>; })}</div>{footballBoard ? <p className="max-w-xl text-[8px] font-semibold leading-relaxed text-gray-600">{countNote}</p> : null}</div>
      </div>
      {boardEntries.length === 0 ? <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-5 py-10 text-center"><p className="text-sm font-black text-white">No {footballBoard ? "football " : ""}games match these filters.</p><p className="mt-1 text-[9px] text-gray-600">Try another {sport === "cfb" || sport === "cbb" ? "school, abbreviation, " : ""}{footballBoard ? "odds range, " : ""}market, or Bet grade.</p>{cfbSearch || cbbSearch ? <button type="button" onClick={() => { setCfbSearch(""); setCbbSearch(""); }} className="mt-3 rounded-full border border-violet-400/30 px-3 py-1.5 text-[8px] font-black uppercase tracking-wider text-violet-200">Clear search</button> : null}</div> : <div className="space-y-6" aria-busy={progressiveBasketballBoard && visibleDateGroupCount < groupedGames.length}>
        {renderedGameGroups.map(([date, dayGames]) => {
          const rows = dayGames ?? [];
          return <section key={date || "slate"}>
            {date ? <div className="mb-3 flex items-center gap-3 border-b border-white/[0.07] pb-2"><span className="rounded-lg border border-violet-400/25 bg-violet-500/[0.08] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-violet-100">{date === "Unscheduled" ? "Date TBD" : boardDateLabel(rows[0]?.game.gameStartAt, groupingTimeZone)}</span><span className="text-[9px] font-bold text-gray-600">{rows.length} {rows.length === 1 ? "match" : "matches"}</span></div> : null}
            <div className={cardPresentation ? "grid gap-4 md:grid-cols-2 2xl:grid-cols-3" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"}>{rows.map((entry) => entry.kind === "analyzed"
              ? <BoardGameCard developmentCardBody={cardPresentation ?? (process.env.NODE_ENV === "development" ? developmentCardBody : undefined)} key={entry.game.id} game={entry.game} sport={sport} headlineMarket={headlineMarketFor(entry.game)} active={activeId === entry.game.id} activeMarket={activeId === entry.game.id ? activeMarket : null} selectGame={selectGame} prefetchGameDetail={prefetchGameDetail} illustrativeSample={marketingSample} />
              : selectCbbScheduledGame ? <CbbScheduledCard key={entry.game.id} game={entry.game} active={activeCbbScheduledId === entry.game.externalId} onSelect={selectCbbScheduledGame} /> : null)}</div>
          </section>;
        })}
      </div>}

    </section>
  );
}

function cfbGameMatchesSearch(game: Pick<DailyEdgeGameDto, "awayTeam" | "homeTeam" | "awayTeamDisplayName" | "homeTeamDisplayName">, query: string): boolean {
  const needle = query.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!needle) return true;
  return [game.awayTeam, game.homeTeam, game.awayTeamDisplayName, game.homeTeamDisplayName]
    .some((value) => value?.toLowerCase().replace(/[^a-z0-9]/g, "").includes(needle));
}

function BoardGameCard({ game, sport, headlineMarket, active, activeMarket, selectGame, prefetchGameDetail, illustrativeSample = false, developmentCardBody }: { developmentCardBody?: DevelopmentCardBody; game: DailyEdgeGameDto; sport: Sport; headlineMarket: MarketKey; active: boolean; activeMarket: MarketKey | null; selectGame: (game: DailyEdgeGameDto, market?: MarketKey) => void | Promise<void>; prefetchGameDetail: (game: DailyEdgeGameDto) => void; illustrativeSample?: boolean }) {
  const compactBody = developmentCardBody;
  const finalScore = game.result?.finalScore ?? null;
  const headlineKey = headlineMarket;
  const headlineMarketData = game.markets[headlineKey];
  const headline = {
    ...headlineMarketData,
    priceAmerican: currentDisplayedPrice(headlineMarketData),
  };
  const headlineVerdict = dailyEdgePresentationVerdict(headline);
  const soccerMoneylineScoreRefreshing = headlineKey === "moneyline" && Boolean(game.soccerProjection && !matchResultScoreOutlook(game, headline));
  // The compact game card must summarize the authoritative Match Result head,
  // even when BTTS or Total happens to be the strongest Bet Grade. Otherwise
  // an illustrative market-specific scenario can look like the game's primary
  // score prediction (for example 2-1 while the 1X2 mode is actually 1-1).
  const boardScoreMarketKey: MarketKey = game.soccerProjection && matchResultScoreOutlook(game, game.markets.moneyline)
    ? "moneyline"
    : headlineKey;
  const boardScoreMarket = boardScoreMarketKey === "moneyline" ? game.markets.moneyline : headline;
  const soccerScore = game.soccerProjection && !soccerMoneylineScoreRefreshing
    ? soccerScoreContext(game, boardScoreMarketKey, boardScoreMarket)
    : null;
  const footballOutcome = sport === "nfl" || sport === "cfb" ? footballOutcomeContext(game) : null;
  const footballExpectedAway = game.footballProjection?.expectedAwayPoints ?? null;
  const footballExpectedHome = game.footballProjection?.expectedHomePoints ?? null;
  const representativeScore = illustrativeSample ? illustrativeRepresentativeScore(headline) : null;
  const marketKeys: MarketKey[] = ["moneyline", "total", "first_inning"];
  return (
    <article
      role="button"
      tabIndex={0}
      data-game-id={game.id}
      aria-pressed={active}
      onClick={() => selectGame(game, headlineKey)}
      onPointerEnter={() => prefetchGameDetail(game)}
      onFocus={() => prefetchGameDetail(game)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectGame(game, headlineKey);
        }
      }}
      data-reader-card-grade={compactBody ? headlineVerdict.key : undefined}
      className={`group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border ${compactBody ? boardCardFill(headlineVerdict.key) : "bg-[#0D0D14]"} shadow-[0_4px_16px_-6px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.05)] transition ${compactBody ? `${boardCardBorder(headlineVerdict.key)} ${active ? "outline outline-2 outline-white/30 outline-offset-2" : ""}` : active ? "border-white/35 outline outline-2 outline-violet-400/25 outline-offset-2" : boardCardBorder(headlineVerdict.key)}`}
    >
      <MatchupColorAccent game={game} sport={sport} />
      <div className={compactBody ? "flex flex-1 flex-col p-5" : "flex flex-1 flex-col p-5 sm:p-6"}>
        {!compactBody ? <div className="grid gap-3">
          <CompactMatchupIdentity game={game} sport={sport} />
          <div className="flex min-h-8 flex-wrap items-center gap-2">
            <VerdictBadge market={headline} large />
            {headline.parlayProfile ? <ParlayLeanBadge /> : null}
            {finalScore ? <span className="rounded-full border border-white/[0.10] bg-white/[0.05] px-2 py-1 text-[9px] font-black uppercase tracking-wider text-gray-300">Final · {game.awayTeam} {finalScore.away}–{finalScore.home} {game.homeTeam}</span> : <DailyEdgeGameStartTime game={game} className="text-[10px] text-gray-500" />}
            <LockBadge lockState={game.lockState} lockedAt={game.lockedAt} scheduledLockAt={game.scheduledLockAt} className="font-black uppercase tracking-wider text-emerald-300" />
          </div>
        </div> : null}
        {compactBody ? compactBody({ game, marketKey: headlineKey, market: headline, sport, score: game.lockState === "locked" ? game.projected : projectionIsUnavailable(game) || soccerMoneylineScoreRefreshing ? null : { away: footballExpectedAway ?? soccerScore?.displayedScore.away ?? game.projected.away, home: footballExpectedHome ?? soccerScore?.displayedScore.home ?? game.projected.home } }) : <>
        <div className="mt-5 flex flex-wrap items-baseline gap-2">
          <span className="text-[30px] font-black leading-none tracking-tight text-white sm:text-[34px]">{footballOutcome?.winner ?? dailyEdgeOutcomeForecastLabel({ game, market: headline, marketKey: headlineKey, sport })}</span>
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">{footballOutcome ? "Outcome forecast" : marketLabelFor(headlineKey, sport)}</span>
          <span className="text-[15px] font-black text-gray-200">{formatProbability(footballOutcome?.probability ?? headline.modelProb)}</span>
          {footballOutcome ? <><span className={`text-[9px] font-black uppercase tracking-wider ${headlineVerdict.key === "lean" ? "text-sky-300" : headline.held ? "text-amber-200" : "text-gray-500"}`}>Bet grade {headlineVerdict.label}</span><span className="font-mono text-[12px] font-bold text-violet-200">Current price {formatAmerican(headline.priceAmerican)}</span>{currentDisplayedSportsbook(headline) ? <span className="text-[8px] font-bold text-gray-600">{formatSportsbook(currentDisplayedSportsbook(headline)!)}</span> : null}</> : <span className="font-mono text-[12px] font-bold text-gray-500">{formatAmerican(headline.priceAmerican)}</span>}
        </div>
        {sport === "soccer" && headlineKey === "moneyline" && headline.soccerMatchResultContext ? <div className="mt-2 rounded-lg border border-sky-400/12 bg-sky-400/[0.025] px-2.5 py-2"><div className="grid grid-cols-3 gap-2 text-center">{([{ key: "away", label: game.awayTeam }, { key: "draw", label: "Draw" }, { key: "home", label: game.homeTeam }] as const).map((outcome) => <div key={outcome.key}><p className="truncate text-[7px] font-black uppercase tracking-wider text-gray-600">{outcome.label}</p><p className={`font-mono text-[10px] font-black ${outcome.key === headline.soccerMatchResultContext?.displayed_side ? "text-sky-200" : "text-gray-300"}`}>{(headline.soccerMatchResultContext!.model[outcome.key] * 100).toFixed(1)}%</p></div>)}</div></div> : null}
        {sport !== "cfb" ? <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-gray-400">{footballOutcome ? headline.held ? dailyEdgeHeldGuide(headline) : `The ${game.footballOnlyProjection ? "primary market-informed outcome forecast" : "discrete football model"} favors ${footballOutcome.winner}; the ${headlineVerdict.label} Bet grade separately evaluates the exact ${marketLabelFor(headlineKey, sport)} price.` : currentAwareGuidedGuide(headline, game.decisionLine)}</p> : null}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-[9px] font-black uppercase tracking-wider text-gray-600">{soccerScore ? boardScoreMarketKey === "moneyline" ? "Result score outlook" : "Goal outlook" : sport === "nfl" || sport === "cfb" || illustrativeSample ? "Expected score" : "Proj"}</span>
          {projectionIsUnavailable(game) ? <span className="text-[12px] font-bold text-amber-200/75">No model score available</span> : soccerMoneylineScoreRefreshing ? <span className="text-[12px] font-bold text-amber-200/75">Refreshing · conflicting goals context withheld</span> : <span className="text-[12px] text-gray-400">{game.awayTeam} <strong className="text-[13px] text-white">{footballExpectedAway === null ? formatNumber(soccerScore?.displayedScore.away ?? game.projected.away) : footballExpectedAway.toFixed(1)}</strong> <span className="mx-1 text-gray-700">·</span> {game.homeTeam} <strong className="text-[13px] text-white">{footballExpectedHome === null ? formatNumber(soccerScore?.displayedScore.home ?? game.projected.home) : footballExpectedHome.toFixed(1)}</strong>{(sport === "nfl" || sport === "cfb") && footballExpectedAway !== null && footballExpectedHome !== null ? <span className="ml-2 text-[9px] text-gray-600">Representative {game.projected.away}–{game.projected.home}</span> : representativeScore ? <span className="ml-2 text-[9px] text-gray-600">Representative {representativeScore.away}–{representativeScore.home}</span> : soccerScore?.scenario ? <span className="ml-2 text-[9px] text-gray-600">{soccerPublishedScorePresentation(game) ? "Illustration" : boardScoreMarketKey === "moneyline" ? "Mode" : "Illustration"} {soccerScore.scenario.away}–{soccerScore.scenario.home}</span> : null}</span>}
        </div>
        </>}
        <div className={compactBody ? "mt-auto" : "mt-auto pt-3"}>
          {!compactBody ? <div className="flex items-center justify-between gap-1 overflow-hidden text-[9px] font-black uppercase tracking-[0.06em]">
            {marketKeys.map((key, index) => {
              const item = game.markets[key];
              const itemVerdict = dailyEdgePresentationVerdict(item);
              return <span key={key} className="inline-flex min-w-0 items-center gap-1">{index > 0 ? <span className="mr-1 text-gray-700">·</span> : null}<span className="text-gray-600">{marketShortLabelFor(key, sport)}</span><span className={boardVerdictText(itemVerdict.key)}>{verdictSymbol(itemVerdict.key)} {itemVerdict.label}</span></span>;
            })}
          </div> : null}
          <div className={compactBody ? "mt-3 grid grid-cols-3 gap-1.5" : "mt-4 grid grid-cols-3 gap-2"}>
            {marketKeys.map((key) => {
              const item = game.markets[key];
              const itemVerdict = dailyEdgePresentationVerdict(item);
              const selected = active && activeMarket === key;
              return <button key={key} type="button" data-market={key} onClick={(event) => { event.stopPropagation(); selectGame(game, key); }} className={`${compactBody ? "min-h-[76px] rounded-lg border px-2.5 py-2.5 text-left transition" : "min-h-[70px] rounded-lg border px-3 py-3 text-left transition sm:min-h-[76px] sm:px-3.5"} ${compactBody ? `${boardMarketPill(itemVerdict.key)} ${selected ? "ring-1 ring-white/40" : ""}` : `${boardMarketPill(itemVerdict.key)} ${selected ? "ring-2 ring-white/45 ring-offset-1 ring-offset-[#0D0D14]" : ""}`}`}><span className={compactBody ? "block text-[8.5px] font-bold uppercase tracking-[0.1em] text-gray-400" : `block text-[8.5px] font-black uppercase tracking-[0.1em] ${boardVerdictText(itemVerdict.key)}`}>{marketShortLabelFor(key, sport)}</span><span className={compactBody ? "mt-1.5 block break-words text-[14px] font-black leading-tight text-gray-100 sm:text-[15px]" : "mt-1.5 block truncate text-[14px] font-black text-gray-100 sm:text-[15px]"}>{dailyEdgeOutcomeForecastLabel({ game, market: item, marketKey: key, sport })}</span>{compactBody ? <span className={`mt-1.5 block text-[11px] font-bold ${boardVerdictText(itemVerdict.key)}`}>{itemVerdict.label}</span> : null}</button>;
            })}
          </div>
          {!compactBody ? <div className="mt-2 flex min-h-3 justify-end"><span className={`text-[8px] font-black uppercase tracking-[0.1em] ${active ? "text-gray-300" : "text-violet-200/60"}`}>{active ? "Open in reader ↑" : "View breakdown ↑"}</span></div> : null}
        </div>
      </div>
    </article>
  );
}

function boardCardFill(verdict:string):string {
 if(verdict==="best_angle")return "bg-gradient-to-br from-emerald-500/[0.13] to-[#0D0D14]";
 if(verdict==="lean")return "bg-gradient-to-br from-sky-500/[0.13] to-[#0D0D14]";
 if(verdict==="watchlist")return "bg-gradient-to-br from-indigo-500/[0.15] to-[#0D0D14]";
 if(verdict==="caution")return "bg-gradient-to-br from-amber-500/[0.13] to-[#0D0D14]";
 return "bg-[#0D0D14]";
}

function boardCardBorder(verdict: string): string {
  if (verdict === "best_angle") return "border-emerald-500/25 hover:border-emerald-400/45";
  if (verdict === "lean") return "border-sky-500/20 hover:border-sky-400/40";
  if (verdict === "watchlist") return "border-indigo-500/15 hover:border-indigo-400/35";
  if (verdict === "caution") return "border-amber-500/20 hover:border-amber-400/40";
  return "border-white/[0.06] hover:border-white/[0.12]";
}

function boardMarketPill(verdict: string): string {
  if (verdict === "best_angle") return "border-emerald-500/25 bg-emerald-500/[0.07]";
  if (verdict === "lean") return "border-sky-500/25 bg-sky-500/[0.06]";
  if (verdict === "watchlist") return "border-indigo-500/20 bg-indigo-500/[0.05]";
  if (verdict === "caution") return "border-amber-500/25 bg-amber-500/[0.06]";
  return "border-white/[0.07] bg-white/[0.025]";
}

function boardVerdictText(verdict: string): string {
  if (verdict === "best_angle") return "text-emerald-300";
  if (verdict === "lean") return "text-sky-300";
  if (verdict === "watchlist") return "text-indigo-300";
  if (verdict === "caution") return "text-amber-300";
  return "text-gray-600";
}

function EmptyPreview({ sport, displayLabel }: { sport: Sport; displayLabel?: string }) {
  const label = displayLabel ?? sportLabel(sport);
  return <section className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/[0.05] to-gray-950/60 p-10 text-center"><span className="inline-flex rounded-full border border-violet-400/20 bg-violet-400/[0.06] px-3 py-1 text-[8px] font-black uppercase tracking-wider text-violet-200">Model available</span><p className="mt-4 text-[9px] font-black uppercase tracking-wider text-gray-500">{label} · Daily Edge</p><h2 className="mt-2 text-2xl font-black text-white">No {label} games today</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-gray-500">The {label} model remains part of OddSphere. There is no current slate to analyze, so the board correctly stays empty instead of showing games from an older date.</p></section>;
}

function formatNbaScheduleDay(slateDate: string): string {
  const timestamp = Date.parse(`${slateDate}T12:00:00.000Z`);
  if (!Number.isFinite(timestamp)) return slateDate;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(timestamp));
}

function basketballScheduleStatusLabel(status: string): string {
  if (status === "STATUS_FINAL") return "Final";
  if (status === "STATUS_CANCELED") return "Canceled";
  if (status === "STATUS_POSTPONED") return "Postponed";
  if (status === "STATUS_DELAYED") return "Delayed";
  if (
    status === "STATUS_IN_PROGRESS" ||
    status === "STATUS_HALFTIME" ||
    status === "STATUS_END_PERIOD" ||
    status === "STATUS_SUSPENDED"
  ) return "In progress";
  return "Scheduled";
}

type BasketballScheduleGame = NbaRollingScheduleDto["games"][number];

function CbbDateNavigation({ days, selectedDate, onChange }: {
  days: CbbSlateDay[];
  selectedDate: string;
  onChange: (date: string) => void;
}) {
  return <nav aria-label="College basketball slate date" className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
    <p className="mb-2 text-[9px] font-black uppercase tracking-[0.16em] text-violet-200">College basketball · choose a game day</p>
    <div className="flex gap-2 overflow-x-auto pb-1">
      {days.map((day) => <button key={day.date} type="button" onClick={() => onChange(day.date)}
        aria-pressed={selectedDate === day.date}
        className={`shrink-0 rounded-lg border px-3 py-2 text-left ${selectedDate === day.date
          ? "border-violet-400/55 bg-violet-500/[0.18] text-white"
          : "border-white/[0.08] bg-black/20 text-gray-400 hover:border-white/[0.18] hover:text-white"}`}>
        <span className="block text-[10px] font-black">{formatNbaScheduleDay(day.date)}</span>
        <span className="mt-0.5 block text-[8px] font-semibold text-gray-500">{day.analyzed > 0 ? `${day.analyzed} analyzed` : `${day.scheduled} scheduled`}</span>
      </button>)}
    </div>
  </nav>;
}

type CbbScheduledGame = CbbRollingScheduleDto["games"][number];

function CbbScheduledIdentity({ game }: { game: CbbScheduledGame }) {
  return <div className="flex min-w-0 items-center gap-2" aria-label={`${game.awayTeamDisplayName} at ${game.homeTeamDisplayName}`}>
    <TeamLogo src={game.awayTeamLogo} label={game.awayTeam} sport="cbb" primaryColor={teamPrimaryColor(game.awayTeam, "cbb")} />
    <strong className="min-w-0 truncate text-sm text-white" title={game.awayTeamDisplayName}>{game.awayTeamDisplayName || game.awayTeam}</strong>
    <span className="text-[9px] text-gray-700">@</span>
    <strong className="min-w-0 truncate text-sm text-white" title={game.homeTeamDisplayName}>{game.homeTeamDisplayName || game.homeTeam}</strong>
    <TeamLogo src={game.homeTeamLogo} label={game.homeTeam} sport="cbb" primaryColor={teamPrimaryColor(game.homeTeam, "cbb")} />
  </div>;
}

function CbbScheduledReader({ game }: { game: CbbScheduledGame }) {
  return <section aria-label="Selected matchup schedule" className="rounded-xl border border-white/[0.08] bg-black/20 p-4">
    <CbbScheduledIdentity game={game} />
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-gray-500">{game.timeConfirmed===false?<time dateTime={game.slateDate}>TBD</time>:<LocalTime value={game.gameStartAt} style="date-time" />}<span>{basketballScheduleStatusLabel(game.status)}</span></div>
  </section>;
}

function CbbScheduledCard({ game }: {
  game: CbbScheduledGame;
  active?: boolean;
  onSelect?: (game: CbbScheduledGame) => void;
}) {
  return <article data-game-id={game.id} className="rounded-lg border border-white/[0.06] bg-black/15 p-3">
    <CbbScheduledIdentity game={game} />
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[9px] text-gray-500">{game.timeConfirmed===false?<time dateTime={game.slateDate}>TBD</time>:<LocalTime value={game.gameStartAt} style="date-time" />}<span>{basketballScheduleStatusLabel(game.status)}</span></div>
  </article>;
}

function BasketballRollingSchedule({ schedule, sport }: {
  schedule: NbaRollingScheduleDto;
  sport: "nba";
}) {
  const gamesByDate = schedule.games.reduce<Map<string, BasketballScheduleGame[]>>(
    (groups, game) => {
      const current = groups.get(game.slateDate) ?? [];
      current.push(game);
      groups.set(game.slateDate, current);
      return groups;
    },
    new Map(),
  );

  return (
    <section className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[0.06] via-[#11101a] to-orange-400/[0.035] p-4 shadow-[0_18px_50px_-38px_rgba(167,139,250,0.8)] sm:p-5" aria-labelledby={`${sport}-schedule`}>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.2em] text-orange-300/80">Official schedule</p>
          <h2 id={`${sport}-schedule`} className="mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">NBA · Next 7 Days</h2>
        </div>
        <p className="max-w-2xl text-[11px] leading-relaxed text-gray-400 sm:text-right">These matchups could not clear the complete model-and-market coverage gate. The last coherent analyzed board remains authoritative.</p>
      </div>
      <div className="space-y-5">
        {[...gamesByDate.entries()].map(([slateDate, games]) => (
          <div key={slateDate}>
            <div className="mb-2 flex items-center gap-3">
              <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-300">{formatNbaScheduleDay(slateDate)}</h3>
              <div className="h-px flex-1 bg-white/[0.07]" aria-hidden="true" />
              <span className="text-[9px] tabular-nums text-gray-600">{games.length} {games.length === 1 ? "game" : "games"}</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {games.map((game) => (
                <article key={game.id} className="rounded-xl border border-white/[0.08] bg-black/20 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <TeamLogo src={game.awayTeamLogo} label={game.awayTeam} sport={sport} />
                      <strong className="text-sm text-white">{game.awayTeam}</strong>
                      <span className="text-[9px] text-gray-700">@</span>
                      <strong className="text-sm text-white">{game.homeTeam}</strong>
                      <TeamLogo src={game.homeTeamLogo} label={game.homeTeam} sport={sport} />
                    </div>
                    <LocalTime value={game.gameStartAt} className="shrink-0 text-[10px] tabular-nums font-semibold text-gray-300" />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                    <span className="text-[8px] font-black uppercase tracking-[0.13em] text-gray-500">{basketballScheduleStatusLabel(game.status)}</span>
                    <span className="text-[8px] text-gray-500">Analysis temporarily unavailable</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DailySlateEvidenceUnavailable({ sport, displayLabel }: { sport: Sport; displayLabel?: string }) {
  const label = displayLabel ?? sportLabel(sport);
  return <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.07] to-gray-950/70 p-10 text-center"><span className="inline-flex rounded-full border border-amber-300/25 bg-amber-300/[0.07] px-3 py-1 text-[8px] font-black uppercase tracking-wider text-amber-200">Board refreshing</span><p className="mt-4 text-[9px] font-black uppercase tracking-wider text-gray-500">{label} · Daily Edge</p><h2 className="mt-2 text-2xl font-black text-white">The current {label} board is temporarily unavailable</h2><p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-gray-500">A current published slate could not be loaded for this request. Refresh in a moment; this does not mean today has no games.</p></section>;
}

function WeeklySlateEvidenceUnavailable({ sport }: { sport: Sport }) {
  const label = sportLabel(sport);
  return <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.07] to-gray-950/70 p-10 text-center"><span className="inline-flex rounded-full border border-amber-300/25 bg-amber-300/[0.07] px-3 py-1 text-[8px] font-black uppercase tracking-wider text-amber-200">Board refreshing</span><p className="mt-4 text-[9px] font-black uppercase tracking-wider text-gray-500">{label} · Weekly slate</p><h2 className="mt-2 text-2xl font-black text-white">The current board is temporarily unavailable</h2><p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-gray-500">A current verified slate could not be loaded for this request. Refresh in a moment; this does not mean the weekly schedule is empty.</p></section>;
}

function NflWeekOneEvidenceMonitor({ board }: { board: NflWeekOneEvidenceBoard }) {
  const coverage = board.coverage;
  return <div className="space-y-4">
    <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.08] via-gray-950/90 to-violet-500/[0.06] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <span className="inline-flex rounded-full border border-amber-300/25 bg-amber-300/[0.08] px-3 py-1 text-[8px] font-black uppercase tracking-[0.16em] text-amber-200">Model validation hold</span>
          <p className="mt-4 text-[9px] font-black uppercase tracking-[0.2em] text-violet-300">2026 Regular Season · Week 1</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-white">The real Week 1 market is live. Predictions are still being validated.</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-400">These are the actual Week 1 games, sportsbook prices, movement captures, public splits, injuries and expected quarterbacks. OddSphere is continuously collecting the inputs, but it is not presenting market prices as model probabilities or converting an unvalidated forecast into a Bet grade.</p>
        </div>
        <div className="shrink-0 rounded-xl border border-white/[0.08] bg-black/25 px-4 py-3 text-right">
          <p className="text-[8px] font-black uppercase tracking-wider text-gray-600">Latest evidence capture</p>
          <p className="mt-1 text-xs font-black text-white">{formatTimestamp(board.capturedAt)}</p>
          <p className="mt-1 text-[8px] font-semibold text-gray-600">No publication or tracking decision was issued</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <EvidenceCoverage label="Current odds" value={`${coverage.currentOddsGames}/${board.games.length}`} tone="emerald" />
        <EvidenceCoverage label="Opening trails" value={`${coverage.openingGames}/${board.games.length}`} tone="emerald" />
        <EvidenceCoverage label="Public splits" value={`${coverage.playbookSplitGames}/${board.games.length}`} tone="emerald" />
        <EvidenceCoverage label="Injury reports" value={`${coverage.injuryGames}/${board.games.length}`} tone="emerald" />
        <EvidenceCoverage label="Expected QBs" value={`${coverage.expectedQuarterbacks}/${board.games.length * 2}`} tone="emerald" />
        <EvidenceCoverage label="Confirmed QBs" value={`${coverage.confirmedQuarterbacks}/${board.games.length * 2}`} tone={coverage.confirmedQuarterbacks === board.games.length * 2 ? "emerald" : "amber"} />
        <EvidenceCoverage label="Sharp splits" value={`${coverage.sharpSplitGames}/${board.games.length}`} tone={coverage.sharpSplitGames > 0 ? "emerald" : "gray"} />
      </div>
      <p className="mt-4 text-[9px] leading-relaxed text-gray-500">A projected depth-chart QB is not labeled confirmed. SharpAPI coverage is shown only when its NFL fixture identity matches exactly. Missing validation keeps the Bet grade at No Play with its reason while preserving the model forecast.</p>
    </section>

    <section>
      <div className="mb-3 flex items-end justify-between gap-3 px-1">
        <div><p className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-300">Week 1 evidence board</p><p className="mt-1 text-[9px] text-gray-600">Opening → current FanDuel market, public consensus and availability state</p></div>
        <span className="text-[9px] font-black text-gray-600">{board.games.length} games</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {board.games.map((game) => <NflEvidenceGameCard key={game.providerGameId} game={game} />)}
      </div>
    </section>
  </div>;
}

function NflEvidenceUnavailable({ label }: { label: string }) {
  return <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.07] to-gray-950/70 p-10 text-center"><span className="inline-flex rounded-full border border-amber-300/25 bg-amber-300/[0.07] px-3 py-1 text-[8px] font-black uppercase tracking-wider text-amber-200">Evidence unavailable</span><p className="mt-4 text-[9px] font-black uppercase tracking-wider text-gray-500">{label}</p><h2 className="mt-2 text-2xl font-black text-white">The current NFL board is temporarily unavailable</h2><p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-gray-500">OddSphere could not verify the complete current-week evidence set for this request. The reader will not manufacture predictions from incomplete inputs.</p></section>;
}

function EvidenceCoverage({ label, value, tone }: { label: string; value: string; tone: "emerald" | "amber" | "gray" }) {
  const style = tone === "emerald"
    ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200"
    : tone === "amber"
      ? "border-amber-300/20 bg-amber-300/[0.06] text-amber-200"
      : "border-white/[0.07] bg-white/[0.025] text-gray-400";
  return <div className={`rounded-lg border px-3 py-2.5 ${style}`}><p className="text-[7px] font-black uppercase tracking-wider opacity-60">{label}</p><p className="mt-1 text-sm font-black">{value}</p></div>;
}

function NflEvidenceGameCard({ game }: { game: NflWeekOneEvidenceBoard["games"][number] }) {
  const splits = game.playbookSplits;
  return <article className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.035] to-black/30 p-4 sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2"><span className="text-lg font-black text-white">{game.awayTeam}</span><span className="text-[9px] text-gray-700">@</span><span className="text-lg font-black text-white">{game.homeTeam}</span></div>
        <LocalTime value={game.gameStartAt} fallback="Kickoff pending" className="mt-1 block text-[9px] font-semibold text-gray-500" />
      </div>
      <span className="rounded-full border border-amber-300/20 bg-amber-300/[0.06] px-2.5 py-1 text-[7px] font-black uppercase tracking-wider text-amber-200">Bet grade No Play</span>
    </div>

    <div className="mt-4 grid gap-2 sm:grid-cols-3">
      <EvidenceMarket label="Moneyline" opening={`${game.awayTeam} ${formatAmerican(game.opening.moneyline.awayPrice)} · ${game.homeTeam} ${formatAmerican(game.opening.moneyline.homePrice)}`} current={`${game.awayTeam} ${formatAmerican(game.current.moneyline.awayPrice)} · ${game.homeTeam} ${formatAmerican(game.current.moneyline.homePrice)}`} />
      <EvidenceMarket label="Spread" opening={`${game.awayTeam} ${formatSigned(game.opening.spread.awayLine)} ${formatAmerican(game.opening.spread.awayPrice)} · ${game.homeTeam} ${formatSigned(game.opening.spread.homeLine)} ${formatAmerican(game.opening.spread.homePrice)}`} current={`${game.awayTeam} ${formatSigned(game.current.spread.awayLine)} ${formatAmerican(game.current.spread.awayPrice)} · ${game.homeTeam} ${formatSigned(game.current.spread.homeLine)} ${formatAmerican(game.current.spread.homePrice)}`} />
      <EvidenceMarket label="Total" opening={`O ${formatNumber(game.opening.total.line)} ${formatAmerican(game.opening.total.overPrice)} · U ${formatNumber(game.opening.total.line)} ${formatAmerican(game.opening.total.underPrice)}`} current={`O ${formatNumber(game.current.total.line)} ${formatAmerican(game.current.total.overPrice)} · U ${formatNumber(game.current.total.line)} ${formatAmerican(game.current.total.underPrice)}`} />
    </div>

    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
        <p className="text-[7px] font-black uppercase tracking-wider text-gray-600">Expected quarterbacks · not confirmed</p>
        <p className="mt-1.5 text-[9px] font-bold text-gray-300">{game.awayTeam} · {game.awayQuarterback.name ?? "Unavailable"} <span className="text-gray-600">({game.awayQuarterback.status})</span></p>
        <p className="mt-1 text-[9px] font-bold text-gray-300">{game.homeTeam} · {game.homeQuarterback.name ?? "Unavailable"} <span className="text-gray-600">({game.homeQuarterback.status})</span></p>
      </div>
      <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
        <p className="text-[7px] font-black uppercase tracking-wider text-gray-600">Availability & venue</p>
        <p className="mt-1.5 text-[9px] font-bold text-gray-300">Listed injuries · {game.awayTeam} {game.awayInjuryCount ?? "—"} · {game.homeTeam} {game.homeInjuryCount ?? "—"}</p>
        <p className="mt-1 text-[9px] text-gray-600">{game.venueName} · {weatherStatusLabel(game.weatherStatus)}</p>
      </div>
    </div>

    <div className="mt-3 rounded-xl border border-indigo-400/10 bg-indigo-400/[0.025] p-3">
      <div className="flex items-center justify-between gap-2"><p className="text-[7px] font-black uppercase tracking-wider text-indigo-200">Public consensus</p><span className="text-[7px] font-semibold text-gray-600">{splits ? `Playbook · ${splits.moneyline.booksUsed ?? "—"} books` : "Unavailable"}</span></div>
      {splits ? <div className="mt-2 grid gap-2 text-[8px] text-gray-400 sm:grid-cols-3">
        <p><span className="font-black text-gray-300">ML</span> · money {game.awayTeam} {splits.moneyline.awayMoneyPct ?? "—"}% / {game.homeTeam} {splits.moneyline.homeMoneyPct ?? "—"}% · tickets {game.awayTeam} {splits.moneyline.awayBetsPct ?? "—"}% / {game.homeTeam} {splits.moneyline.homeBetsPct ?? "—"}%</p>
        <p><span className="font-black text-gray-300">Spread</span> · money {game.awayTeam} {splits.spread.awayMoneyPct ?? "—"}% / {game.homeTeam} {splits.spread.homeMoneyPct ?? "—"}% · tickets {game.awayTeam} {splits.spread.awayBetsPct ?? "—"}% / {game.homeTeam} {splits.spread.homeBetsPct ?? "—"}%</p>
        <p><span className="font-black text-gray-300">Total</span> · money O {splits.total.overMoneyPct ?? "—"}% / U {splits.total.underMoneyPct ?? "—"}% · tickets O {splits.total.overBetsPct ?? "—"}% / U {splits.total.underBetsPct ?? "—"}%</p>
      </div> : <p className="mt-2 text-[8px] text-gray-600">Public split evidence is unavailable for this fixture.</p>}
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[7px] font-semibold text-gray-700"><span>{humanizeSportsbook(game.current.sportsbook)} current · {formatTimestamp(game.current.observedAt)}</span><span>{game.openingProvenance === "provider_opening" ? "Sportsbook opening" : "Earliest verified OddSphere quote"} · {formatTimestamp(game.opening.observedAt)}</span></div>
  </article>;
}

function EvidenceMarket({ label, opening, current }: { label: string; opening: string; current: string }) {
  return <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3"><p className="text-[7px] font-black uppercase tracking-wider text-gray-600">{label}</p><p className="mt-1.5 text-[8px] leading-relaxed text-gray-600">Opening · {opening}</p><p className="mt-1 text-[9px] font-bold leading-relaxed text-white">Current · {current}</p></div>;
}

function formatSigned(value: number): string {
  return value > 0 ? `+${formatNumber(value)}` : formatNumber(value);
}

function humanizeSportsbook(value: string): string {
  return value.toLowerCase() === "fanduel" ? "FanDuel" : value;
}

function weatherStatusLabel(value: string): string {
  if (value === "controlled_indoor") return "controlled indoor";
  if (value === "forecast_available") return "forecast available";
  if (value === "outside_forecast_window") return "outside forecast window";
  if (value === "not_captured_for_unlocked") return "weather captured closer to kickoff";
  return "weather unavailable";
}

function SectionHeading({ tone, children }: { tone: "emerald" | "violet" | "sky"; children: React.ReactNode }) {
  const color = tone === "emerald" ? "bg-emerald-400 text-emerald-200" : tone === "violet" ? "bg-violet-400 text-violet-200" : "bg-sky-400 text-sky-200";
  const [bar, text] = color.split(" ");
  return <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3"><span className={`h-4 w-1 rounded-full ${bar}`} /><h3 className={`text-[9px] font-black uppercase tracking-[0.2em] ${text}`}>{children}</h3></div>;
}

function ProofCell({ label, value, note, tone }: { label: string; value: string; note: string; tone: "violet" | "gray" | "emerald" }) {
  const style = tone === "violet" ? "border-violet-400/20 bg-violet-400/[0.05] text-violet-200" : tone === "emerald" ? "border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-200" : "border-gray-800 bg-black/20 text-gray-300";
  return <div className={`rounded-lg border p-3 ${style}`}><p className="text-[7px] font-black uppercase tracking-wider opacity-55">{label}</p><p className="mt-1 text-sm font-black">{value}</p><p className="mt-1 truncate text-[8px] text-gray-600">{note}</p></div>;
}

function PricePoint({ label, value, line = null, tone = "gray" }: { label: string; value: string; line?: number | null; tone?: "emerald" | "teal" | "amber" | "red" | "gray" }) {
  const color = tone === "emerald" ? "text-emerald-300" : tone === "teal" ? "text-teal-300" : tone === "red" ? "text-red-300" : tone === "amber" ? "text-amber-300" : "text-gray-300";
  return <div><p className="text-[7px] font-black uppercase tracking-[0.14em] text-gray-700">{label}</p><p className={`mt-1 font-mono text-sm font-black ${color}`}>{value}</p>{line !== null ? <p className="mt-0.5 text-[7px] font-bold text-gray-600">Line {formatNumber(line)}</p> : null}</div>;
}

function Note({ label, text, tone }: { label: string; text: string; tone: "positive" | "risk" | "neutral" }) {
  const style = tone === "positive" ? "text-emerald-300" : tone === "risk" ? "text-amber-300" : "text-sky-300";
  return <div className="mt-3 grid grid-cols-[42px_1fr] gap-2"><span className={`text-[8px] font-black uppercase tracking-[0.12em] ${style}`}>{label}</span><p className="text-[10px] leading-relaxed text-gray-500">{text || "Unavailable"}</p></div>;
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-white/[0.06] bg-black/20 p-3"><p className="text-[8px] font-black uppercase tracking-[0.12em] text-gray-700">{label}</p><p className="mt-2 text-xs font-black capitalize text-gray-300">{value}</p></div>;
}

function Unavailable({ label }: { label: string }) {
  return <p className="mt-3 rounded-lg border border-gray-800 bg-black/20 p-4 text-[10px] leading-relaxed text-gray-600">{label}</p>;
}

function CoverageGap({ text }: { text: string }) {
  return <div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-[9px] leading-relaxed text-amber-200/55"><span className="font-black text-amber-300">Coverage gap:</span> {text}</div>;
}

function TeamLogo({ src, label, sport, primaryColor, compact = false }: { src: string | null; label: string; sport?: Sport; primaryColor?: string | null; compact?: boolean }) {
  // The response owns team identity. Several WNBA abbreviations overlap MLB
  // (ATL, CHI, SEA, TOR), so an MLB-first fallback silently replaced correct
  // WNBA assets in the candidate reader. Legacy MLB rows still contain the
  // retired mlbstatic.com `*-72.png` URLs, which now return 404. Replace only
  // that known MLB format (or a blank value) with the working ESPN team mark
  // used by the previous product surface; valid league-owned assets stay put.
  const suppliedSrc = src?.trim() || null;
  const suppliedIsMlbStatic = suppliedSrc ? suppliedSrc.includes("mlbstatic.com/team-logos/") : false;
  const resolvedSrc = sport === "mlb"
    ? (!suppliedSrc || suppliedIsMlbStatic ? mlbLogoUrl(label) : suppliedSrc)
    : suppliedIsMlbStatic ? null : suppliedSrc;
  const [imageFailed, setImageFailed] = useState(!resolvedSrc);
  const theme = teamTheme(label, sport);
  const accent = primaryColor ?? (sport ? teamPrimaryColor(label, sport) : teamAccent(label));
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-[#f7f8fb] text-[7px] font-black shadow-[0_4px_14px_rgba(0,0,0,0.28)] ${compact ? "h-7 w-7" : "h-10 w-10"}`} style={{ borderColor: `${accent}99`, color: primaryColor ?? theme.primary }}>
      <span className="relative z-10 tracking-tight">{label.slice(0, 3)}</span>
      {resolvedSrc && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt=""
          onError={() => setImageFailed(true)}
          className="absolute inset-0 z-20 h-full w-full bg-[#f7f8fb] object-contain p-0.5"
        />
      ) : null}
      <span className="absolute inset-x-0 bottom-0 z-30 h-1" style={{ backgroundColor: accent }} />
    </span>
  );
}

function VerdictBadge({ market, large = false }: { market: MarketEdgeDto; large?: boolean }) {
  const verdict = dailyEdgePresentationVerdict(market);
  const style = verdictStyle(verdict.key);
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-full border font-black uppercase tracking-[0.12em] ${style} ${large ? "px-3 py-1.5 text-[10px]" : "px-2.5 py-1 text-[8px]"}`}>{verdictSymbol(verdict.key)} {verdict.label}</span>;
}

function ParlayLeanBadge() {
  return <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-fuchsia-400/30 bg-fuchsia-400/[0.09] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-fuchsia-200">◆ Parlay Lean</span>;
}

function VerdictGlyph({ market }: { market: MarketEdgeDto }) {
  const verdict = dailyEdgePresentationVerdict(market);
  return <span className={verdictStyle(verdict.key).split(" ").find((part) => part.startsWith("text-")) ?? "text-gray-500"}>{verdictSymbol(verdict.key)}</span>;
}

function GradeScale({ market }: { market: MarketEdgeDto }) {
  if (market.held) {
    return <div className="mt-3 rounded-lg border border-amber-300/15 bg-amber-400/[0.035] px-3 py-2"><div className="flex items-center justify-between gap-3"><span className="text-[7px] font-black uppercase tracking-[0.1em] text-amber-200">No Play</span><span className="text-right text-[7px] font-semibold text-gray-600">Required evidence incomplete</span></div></div>;
  }
  const grades = ["no_play", "caution", "watchlist", "lean", "best_angle"];
  const index = Math.max(0, grades.indexOf(market.verdict.key));
  const activeColor = gradeScaleColor(market.verdict.key);
  return <div className="mt-3"><div className="flex gap-1.5">{grades.map((grade, gradeIndex) => <span key={grade} className={`h-1.5 flex-1 rounded-full ${gradeIndex <= index ? activeColor : "bg-gray-800"}`} />)}</div><div className="mt-2 flex justify-between text-[7px] font-black uppercase tracking-[0.08em] text-gray-700"><span>No play</span><span>Lean</span><span>Best</span></div></div>;
}

function heldTrackedSideLabel(market: MarketEdgeDto): string {
  const opposingSide = market.opposingOddsTrail?.side ?? null;
  return market.publicSplits.find((row) => row.side !== opposingSide)?.label ?? "Tracked market side";
}

function gradeScaleColor(key: string): string {
  if (key === "best_angle") return "bg-emerald-400";
  if (key === "lean") return "bg-sky-400";
  if (key === "watchlist") return "bg-indigo-400";
  if (key === "caution") return "bg-amber-400";
  return "bg-gray-500";
}

function sportLabel(sport: Sport): string {
  const labels: Record<Sport, string> = { mlb: "MLB", nba: "NBA", wnba: "WNBA", nfl: "NFL", cbb: "CBB", cfb: "CFB", nhl: "NHL", soccer: "Soccer", ucl: "UCL" };
  return labels[sport];
}

function marketLabelFor(key: MarketKey, sport: Sport): string {
  if (key === "first_inning" && (sport === "nba" || sport === "wnba" || sport === "nfl" || sport === "cfb" || sport === "cbb")) return "Spread";
  if (key === "first_inning" && sport === "nhl") return "Puck Line";
  if (key === "first_inning" && sport === "soccer") return "Both Teams To Score";
  if (key === "moneyline" && sport === "soccer") return "Match Result";
  return MARKET_LABEL[key];
}

function marketShortLabelFor(key: MarketKey, sport: Sport): string {
  if (key === "moneyline") return "ML";
  if (key === "total") return "Total";
  if (sport === "nba" || sport === "wnba" || sport === "nfl" || sport === "cfb" || sport === "cbb") return "Sprd";
  if (sport === "nhl") return "PL";
  if (sport === "soccer") return "BTTS";
  return "1st";
}

function mergeHistory(away: PreviewHistoryPoint[], home: PreviewHistoryPoint[], marketKey: MarketKey, sport?: Sport): MergedHistoryPoint[] {
  const count = Math.min(away.length, home.length);
  return Array.from({ length: count }, (_, index) => ({
    away: marketKey === "moneyline" ? (away[index].won ? 1 : 0) : marketKey === "total" ? away[index].totalRuns : sport === "nfl" || sport === "cfb" ? away[index].runsFor - away[index].runsAgainst : away[index].firstInningRuns ?? 0,
    home: marketKey === "moneyline" ? (home[index].won ? 1 : 0) : marketKey === "total" ? home[index].totalRuns : sport === "nfl" || sport === "cfb" ? home[index].runsFor - home[index].runsAgainst : home[index].firstInningRuns ?? 0,
    awayOutcome: marketKey === "moneyline" ? away[index].won ? "W" : away[index].drawn ? "D" : "L" : undefined,
    homeOutcome: marketKey === "moneyline" ? home[index].won ? "W" : home[index].drawn ? "D" : "L" : undefined,
  }));
}

function projectionIsUnavailable(game: DailyEdgeGameDto): boolean {
  return !game.footballProjection &&
    Object.values(game.markets).every((market) => market.modelProb === null) &&
    game.projected.away === 0 &&
    game.projected.home === 0;
}

function driverCategory(label: string): string {
  if (/projected result|projected scoring margin|projected total vs betting line|model total vs market line|model cushion vs spread|model vs market margin/i.test(label)) return "Model vs line";
  if (/adjusted net rating/i.test(label)) return "Team strength";
  if (/adjusted offensive efficiency/i.test(label)) return "Scoring efficiency";
  if (/adjusted defensive efficiency/i.test(label)) return "Defensive efficiency";
  if (/quarterback|passer rating/i.test(label)) return "Quarterback play";
  if (/turnover/i.test(label)) return "Ball security";
  if (/offensive plays per game|20\+ yard plays|neutral-situation pace|explosive-play rate/i.test(label)) return "Scoring profile";
  if (/net yards per play|early-down pass efficiency|success rate/i.test(label)) return "Team strength";
  if (/expected goals|\bxg\b/i.test(label)) return "Expected goals";
  if (/recent form|points from|prior-season/i.test(label)) return "Club form";
  if (/tempo.*possessions per 40/i.test(label)) return "Pace";
  if (/shots|big chances|possession/i.test(label)) return "Team performance";
  if (/injury|availability|lineup/i.test(label) && !/ops|top-of-order/i.test(label)) return "Availability";
  if (/starter|pitcher|era|whip|fip/i.test(label)) return "Pitching";
  if (/bullpen/i.test(label)) return "Bullpen";
  if (/lineup|ops|top-of-order/i.test(label)) return "Lineup matchup";
  if (/park|weather|wind/i.test(label)) return "Environment";
  if (/projected|projection/i.test(label)) return "Model projection";
  return "Team comparison";
}

function soccerCompetitionLabel(game: DailyEdgeGameDto): string {
  return game.soccerCompetitionContext?.competition === "uefa_champions_league"
    ? "Champions League"
    : game.soccerCompetitionContext?.competition === "fifa_world_cup"
      ? "World Cup"
      : "EPL";
}

function driverContext(label: string, marketKey: MarketKey, pick: string | null, competitionLabel = "EPL"): string {
  const normalizedPick = pick?.toLowerCase() ?? "";
  if (/projected result|projected scoring margin/i.test(label)) return "The model’s expected winner and final margin. This is the simplest view of which team the model rates higher.";
  if (/adjusted net rating/i.test(label)) return "Points scored minus points allowed per 100 possessions after accounting for opponent strength. The reader compares the rating gap with today’s handicap; a small cushion is treated as near-even.";
  if (/adjusted offensive efficiency/i.test(label)) return "Expected points scored per 100 possessions after accounting for opponent strength. Higher is better; it shows the scoring side of the spread matchup.";
  if (/adjusted defensive efficiency/i.test(label)) return "Expected points allowed per 100 possessions after accounting for opponent strength. Lower is better; it shows the prevention side of the spread matchup.";
  if (/quarterback passer rating/i.test(label)) return "A familiar summary of passing production. Higher is better, but the expected quarterback rotation still needs to be confirmed before kickoff.";
  if (/turnover margin per game/i.test(label)) return "Takeaways minus giveaways per game. Positive teams create more extra possessions; negative teams give more away.";
  if (/opponent-adjusted net epa\/play/i.test(label)) return "Expected points added per play after accounting for opponent strength. Positive is above average; higher is better.";
  if (/quarterback availability/i.test(label)) return "Whether the expected quarterback situation is stable enough to trust the projection. Monitor means the read needs another availability check.";
  if (/projected total vs betting line|model total vs market line/i.test(label)) return "The model’s expected combined score beside the sportsbook line. Projection above the line supports Over; below it supports Under.";
  if (/offensive plays per game/i.test(label)) return "How many offensive snaps each team typically creates. More plays mean more chances to score, especially for an Over.";
  if (/20\+ yard plays per game/i.test(label)) return "How often the offense produces a gain of at least 20 yards. Big plays create faster scoring chances and make totals more volatile.";
  if (/neutral-situation pace/i.test(label)) return "Estimated plays before score and clock force a team to change style. More plays usually create more scoring opportunities.";
  if (/explosive-play rate/i.test(label)) return "Share of plays producing large gains. Higher rates add scoring upside, but also make the total more volatile.";
  if (/model cushion vs spread|model vs market margin/i.test(label)) return "How much room the model leaves after accounting for today’s spread. A larger positive cushion makes the spread pick more forgiving.";
  if (/net yards per play/i.test(label)) return "Yards gained per play minus yards allowed per play. Positive is better and gives a quick read on overall team efficiency.";
  if (/early-down pass efficiency/i.test(label)) return "Expected points added per pass on first and second down. Higher positive values mean the offense creates more value before obvious passing situations.";
  if (/opponent-adjusted success rate/i.test(label)) return "Share of plays that keep the offense on schedule after adjusting for opponent strength. Higher is better; small differences should not decide a bet alone.";
  if (/xg created/i.test(label)) return marketKey === "moneyline" ? `Higher recent xG creation supports ${pick ?? "the selected side"} when it belongs to that club.` : `Recent attacking chance quality, interpreted specifically against the ${pick ?? "displayed"} market.`;
  if (/xg allowed/i.test(label)) return marketKey === "moneyline" ? `Lower recent xG allowed supports ${pick ?? "the selected side"}.` : `Recent defensive chance quality, interpreted specifically against the ${pick ?? "displayed"} market.`;
  if (/points from recent form|recent form/i.test(label)) return `Completed ${competitionLabel} form only; newest result is shown first.`;
  if (/prior-season finish/i.test(label)) return `Final prior-season ${competitionLabel} table position and W-D-L record; promoted clubs are explicitly marked unavailable.`;
  if (/tempo.*possessions per 40/i.test(label)) return "Average possessions per 40 minutes in the displayed completed Division I games.";
  if (/shots|big chances|possession/i.test(label)) return `Recent ${competitionLabel} team-performance sample used as matchup context for ${pick ?? "this read"}.`;
  if (/injury|availability|lineup/i.test(label)) return "Current provider-listed availability; lineup counts appear only after starters are posted.";
  if (/era|whip|fip/i.test(label)) {
    if (marketKey === "first_inning") return normalizedPick.includes("yrfi") ? "Higher opening-frame run-allowed values support YRFI; lower values support NRFI." : normalizedPick.includes("nrfi") ? "Lower opening-frame run-allowed values support NRFI; higher values support YRFI." : "Opening-frame run-prevention comparison; no side is highlighted for a neutral read.";
    if (marketKey === "total") return normalizedPick.includes("over") ? "Higher run-allowed values are more supportive of the Over." : normalizedPick.includes("under") ? "Lower run-allowed values are more supportive of the Under." : "Run-prevention profile shown as neutral matchup context.";
    return `Lower run-prevention values support ${pick ?? "the selected moneyline side"} only when they belong to the selected team.`;
  }
  if (/bullpen/i.test(label)) return marketKey === "total" ? `Bullpen quality is interpreted in the direction of ${pick ?? "the displayed total"}, not as a generic winner.` : "Late-inning run prevention is highlighted only when it supports the displayed pick.";
  if (/lineup.*starter|ops|top-of-order/i.test(label)) {
    if (marketKey === "first_inning") return normalizedPick.includes("yrfi") ? "Higher early-order offense is more supportive of YRFI." : normalizedPick.includes("nrfi") ? "Lower early-order offense is more supportive of NRFI." : "Early-order offense is shown as neutral matchup context.";
    if (marketKey === "total") return normalizedPick.includes("over") ? "Higher lineup offense is more supportive of the Over." : normalizedPick.includes("under") ? "Lower lineup offense is more supportive of the Under." : "Lineup offense is shown as neutral matchup context.";
    return `Higher lineup offense supports ${pick ?? "the selected moneyline side"} only when it belongs to the selected team.`;
  }
  if (/park/i.test(label)) return "Expected scoring influence from the ballpark.";
  if (/weather|wind/i.test(label)) return "Expected scoring influence from current weather conditions.";
  if (/first-inning/i.test(label)) return "Direct context for the NRFI/YRFI prediction category.";
  return "Verified input or context surfaced by the Daily Edge snapshot.";
}

function contextualDriverSignal({ label, awayValue, homeValue, away, home, marketKey, pick }: { label: string; awayValue: string | null; homeValue: string | null; away: string; home: string; marketKey: MarketKey; pick: string | null }): { support: "away" | "home" | null; risk: "away" | "home" | null; label: string } | null {
  if (awayValue === null || homeValue === null) return null;
  if (/^Current context\s*·/i.test(label)) return null;
  if (!pick || /toss.?up|held/i.test(pick)) return null;
  const isRunPrevention = /era|whip|fip|runs allowed/i.test(label);
  const isOffense = /ops|lineup vs starter|top.of.order/i.test(label);
  const isBullpenQuality = /bullpen|quality/i.test(label);
  const isSoccerAttack = /xg created|shots \/ on target|avg big chances|avg possession|points from recent form/i.test(label);
  const isSoccerDefense = /xg allowed/i.test(label);
  const isTableRank = /prior-season finish/i.test(label);
  const isQuarterback = /quarterback passer rating/i.test(label);
  const isTurnoverMargin = /turnover margin per game/i.test(label);
  const isFootballScoring = /offensive plays per game|20\+ yard plays per game/i.test(label);
  const isFootballTeamStrength = /net yards per play/i.test(label);
  const isFootballTeamMetric = isQuarterback || isTurnoverMargin || isFootballTeamStrength;
  const isBasketballNetRating = /adjusted net rating/i.test(label);
  const isBasketballOffense = /adjusted offensive efficiency/i.test(label);
  const isBasketballDefense = /adjusted defensive efficiency/i.test(label);
  const isBasketballTeamMetric = isBasketballNetRating || isBasketballOffense || isBasketballDefense;
  if (!isRunPrevention && !isOffense && !isBullpenQuality && !isSoccerAttack && !isSoccerDefense && !isTableRank && !isFootballTeamMetric && !isFootballScoring && !isBasketballTeamMetric) return null;
  const parse = (value: string) => {
    if (/no .*sample|unavailable|^—$/i.test(value)) return null;
    if (/league average/i.test(value)) return 0;
    const relative = value.match(/([+-]?\d+(?:\.\d+)?)%\s+(better|stronger|worse|weaker)/i);
    if (relative) return Number(relative[1]) * (/worse|weaker/i.test(relative[2]) ? -1 : 1);
    const numeric = Number.parseFloat(value.replace(/[^\d.+-]/g, ""));
    return Number.isFinite(numeric) ? numeric : null;
  };
  const awayNumber = parse(awayValue);
  const homeNumber = parse(homeValue);
  if (awayNumber === null || homeNumber === null) return null;
  const rawDiff = awayNumber - homeNumber;
  const abs = Math.abs(rawDiff);
  if (isBasketballTeamMetric) {
    if (marketKey !== "first_inning" || !isBasketballNetRating) return null;
    const selectedSide = sideMatchesPick(away, pick) ? "away" : sideMatchesPick(home, pick) ? "home" : null;
    const handicapMatch = pick.match(/([+-]\d+(?:\.\d+)?)\s*$/);
    const handicap = handicapMatch ? Number(handicapMatch[1]) : Number.NaN;
    if (!selectedSide || !Number.isFinite(handicap)) return null;
    const assessment = assessNbaNetRatingAgainstSpread({
      awayNetRating: awayNumber,
      homeNetRating: homeNumber,
      selectedSide,
      selectedHandicap: handicap,
    });
    if (assessment.status === "near") {
      return { support: null, risk: null, label: "Near today’s spread" };
    }
    if (assessment.status === "support") {
      return { support: selectedSide, risk: null, label: `Supports ${pick}` };
    }
    return { support: null, risk: selectedSide, label: `Challenges ${pick}` };
  }
  const thresholds = /quarterback passer rating/i.test(label) ? [1.5, 5] : /turnover margin/i.test(label) ? [0.15, 0.5] : /offensive plays per game/i.test(label) ? [1, 3] : /20\+ yard plays/i.test(label) ? [0.25, 0.8] : /net yards per play/i.test(label) ? [0.1, 0.35] : /ops/i.test(label) ? [0.02, 0.05] : /whip/i.test(label) ? [0.05, 0.15] : /era|fip/i.test(label) ? [0.2, 0.5] : /xg/i.test(label) ? [0.12, 0.3] : /points from/i.test(label) ? [2, 5] : /prior-season/i.test(label) ? [2, 6] : /possession/i.test(label) ? [2, 5] : /shots/i.test(label) ? [1, 3] : /big chances/i.test(label) ? [0.4, 1] : [3, 7];
  if (abs < thresholds[0]) return { support: null, risk: null, label: "Even for this read" };

  const normalizedPick = pick.toLowerCase();
  let higherSupports: boolean;
  if (marketKey === "moneyline") {
    higherSupports = !isRunPrevention && !isSoccerDefense && !isTableRank;
    if (isBullpenQuality) higherSupports = true;
  } else if (marketKey === "total") {
    const over = normalizedPick.includes("over");
    const under = normalizedPick.includes("under");
    if (!over && !under) return null;
    higherSupports = isBullpenQuality ? under : over;
  } else if (isFootballTeamMetric) {
    higherSupports = true;
  } else {
    const nrfi = normalizedPick.includes("nrfi");
    const yrfi = normalizedPick.includes("yrfi");
    const bttsYes = normalizedPick === "yes";
    const bttsNo = normalizedPick === "no";
    if (!nrfi && !yrfi && !bttsYes && !bttsNo) return null;
    higherSupports = bttsYes || (isBullpenQuality ? nrfi : yrfi);
  }

  const directionalSide: "away" | "home" = higherSupports
    ? rawDiff > 0 ? "away" : "home"
    : rawDiff < 0 ? "away" : "home";
  const strength = abs >= thresholds[1] ? "clear" : "slight";

  const sideMarket = marketKey === "moneyline" || (marketKey === "first_inning" && isFootballTeamMetric);
  if (!sideMarket) {
    return { support: directionalSide, risk: null, label: `${directionalSide === "away" ? away : home} ${strength} support for ${pick}` };
  }

  const selectedSide = sideMatchesPick(away, pick) ? "away" : sideMatchesPick(home, pick) ? "home" : null;
  if (!selectedSide) return null;
  if (directionalSide === selectedSide) {
    return { support: selectedSide, risk: null, label: `Supports ${pick}` };
  }
  return { support: null, risk: directionalSide, label: `Challenges ${pick}` };
}

function driverSourceLabel(source: string): string {
  if (source === "computed") return "Model output";
  if (source === "feature_snapshot") return "Team data";
  return source.replaceAll("_", " ");
}

function driverEvidenceRole(label: string, source: string): string {
  if (/^Outcome-model input\s*·/i.test(label)) return "Outcome model input";
  if (/^Decision-model input\s*·/i.test(label)) return "Bet model input";
  if (/^Current context\s*·/i.test(label)) return "Current context";
  return driverSourceLabel(source);
}

function coverageSentence(market: MarketEdgeDto): string {
  const pieces = [
    `${market.keyStats.length} key stats`,
    `${market.publicSplits.length} split sides`,
    `${market.oddsTrail?.length ?? 0} price observations`,
  ];
  if (market.marketFairProb === null && market.marketImpliedPct === null) pieces.push("market probability unavailable");
  return pieces.join(" · ");
}

function stripRiskPrefix(value: string): string {
  return value
    .replace(/^where it gets less clean:\s*/i, "")
    .replace(/^risk:\s*/i, "");
}

function stripReasonPrefix(value: string): string {
  const stripped = value
    .replace(/^why:\s*/i, "")
    .replace(/^primary driver:\s*/i, "");
  return stripped.length > 0 ? `${stripped.charAt(0).toUpperCase()}${stripped.slice(1)}` : "Unavailable";
}

function dedupeStats(stats: MarketEdgeDto["keyStats"]): MarketEdgeDto["keyStats"] {
  const seen = new Set<string>();
  return stats.filter((stat) => {
    const key = stat.label.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function recentTrendInterpretation(away: PreviewHistoryPoint[], home: PreviewHistoryPoint[], marketKey: MarketKey, market: MarketEdgeDto, awayTeam: string, homeTeam: string, sport?: Sport): string {
  if (away.length === 0 || home.length === 0) return "A comparable recent sample is unavailable for one or both teams.";
  if (marketKey === "moneyline") {
    const awayWins = away.filter((row) => row.won).length;
    const homeWins = home.filter((row) => row.won).length;
    const awayDraws = away.filter((row) => row.drawn).length;
    const homeDraws = home.filter((row) => row.drawn).length;
    return `${awayTeam} went ${awayWins}-${awayDraws}-${away.length - awayWins - awayDraws}; ${homeTeam} went ${homeWins}-${homeDraws}-${home.length - homeWins - homeDraws} (W-D-L). This is form context for the ${market.pick ?? "match-result"} read, not a substitute for today’s price and matchup.`;
  }
  if (marketKey === "total") {
    const line = market.line;
    if (line === null) return "The current total line is unavailable, so recent games cannot be compared honestly with today’s number.";
    const awayOvers = away.filter((row) => row.totalRuns > line).length;
    const homeOvers = home.filter((row) => row.totalRuns > line).length;
    return `${awayTeam} games finished above ${line} in ${awayOvers} of ${away.length}; ${homeTeam} games did so in ${homeOvers} of ${home.length}. The tiles below show every result behind those rates.`;
  }
  if (sport === "nfl" || sport === "cfb") {
    const averageMargin = (rows: PreviewHistoryPoint[]) => rows.reduce((sum, row) => sum + row.runsFor - row.runsAgainst, 0) / rows.length;
    const awayMargin = averageMargin(away);
    const homeMargin = averageMargin(home);
    return `${awayTeam} averaged a ${awayMargin >= 0 ? "+" : ""}${awayMargin.toFixed(1)} scoring margin; ${homeTeam} averaged ${homeMargin >= 0 ? "+" : ""}${homeMargin.toFixed(1)}. This is recent form behind the ${market.pick ?? "spread"} read, not an against-the-spread record.`;
  }
  const awayKnown = away.filter((row) => row.firstInningRuns !== null);
  const homeKnown = home.filter((row) => row.firstInningRuns !== null);
  const awayScoreless = awayKnown.filter((row) => row.firstInningRuns === 0).length;
  const homeScoreless = homeKnown.filter((row) => row.firstInningRuns === 0).length;
  return `${awayTeam} had a scoreless first in ${awayScoreless} of ${awayKnown.length || 0}; ${homeTeam} did so in ${homeScoreless} of ${homeKnown.length || 0}. Use this as matchup context alongside starters and the first-inning market price.`;
}

function displayedProbabilityGap(market: MarketEdgeDto): number | null {
  return publishedProbabilityComparison(market).probabilityGap;
}

function displayRiskLine(market: MarketEdgeDto): string {
  const heldRisk = dailyEdgeHeldRisk(market);
  if (heldRisk) return heldRisk;
  const risk = stripRiskPrefix(market.guidedWatchOut || market.riskLine);
  if (!risk.trim()) return "No additional risk note is available for this snapshot.";
  if (/model favors .* by [-+]?\d+(?:\.\d+)?\s*pp/i.test(risk)) {
    return "The publish-time model comparison and latest observed price should be judged separately before acting.";
  }
  return risk;
}

function formatProbability(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${(value <= 1 ? value * 100 : value).toFixed(1)}%`;
}

function formatMarketProbability(market: MarketEdgeDto): string {
  return publishedProbabilityComparison(market).marketProbabilityText;
}

function currentDisplayedPrice(market: MarketEdgeDto): number | null {
  return publicMarketDisplayedPrice(market);
}

function currentDisplayedSportsbook(market: MarketEdgeDto): string | null {
  return publicMarketDisplayedSportsbook(market);
}

function formatAmerican(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value > 0 ? `+${value}` : `${value}`;
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1) : "—";
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(date);
}

function sideMatchesPick(label: string, pick: string | null): boolean {
  if (!pick) return false;
  const normalizedLabel = label.toLowerCase();
  const normalizedPick = pick.toLowerCase();
  return normalizedLabel === normalizedPick || normalizedLabel.includes(normalizedPick) || normalizedPick.includes(normalizedLabel);
}

function teamTheme(team: string, sport: Sport = "mlb"): { primary: string; secondary: string } {
  if (sport !== "mlb") {
    return { primary: teamPrimaryColor(team, sport), secondary: "#38BDF8" };
  }
  return MLB_TEAM_THEME[team.toUpperCase()] ?? { primary: "#6D28D9", secondary: "#38BDF8" };
}

function teamAccent(team: string): string {
  return MLB_TEAM_ACCENT[team.toUpperCase()] ?? "#A78BFA";
}

function mlbLogoUrl(team: string): string | null {
  const normalized = team.toUpperCase();
  if (!MLB_TEAM_ID[normalized]) return null;
  const slug = normalized === "CWS" ? "chw" : normalized === "ATH" ? "oak" : normalized.toLowerCase();
  return `https://a.espncdn.com/i/teamlogos/mlb/500/${slug}.png`;
}

function pulseToneStyle(tone: "emerald" | "amber" | "gray") {
  if (tone === "emerald") return { container: "border-emerald-400/25 from-emerald-500/[0.08]", title: "text-emerald-200", badge: "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300", label: "Market supporting read", line: "from-gray-700 via-emerald-500/60 to-emerald-400" };
  if (tone === "amber") return { container: "border-amber-400/25 from-amber-500/[0.08]", title: "text-amber-200", badge: "border-amber-400/20 bg-amber-400/[0.06] text-amber-300", label: "Market resisting read", line: "from-gray-700 via-amber-500/60 to-amber-400" };
  return { container: "border-violet-400/20 from-violet-500/[0.07]", title: "text-violet-200", badge: "border-gray-600/30 bg-gray-500/[0.06] text-gray-400", label: "Market mixed / neutral", line: "from-gray-700 via-violet-500/50 to-gray-500" };
}

function verdictStyle(key: string): string {
  if (key === "best_angle") return "border-emerald-400/30 bg-emerald-400/[0.09] text-emerald-300";
  if (key === "lean") return "border-sky-400/30 bg-sky-400/[0.09] text-sky-300";
  if (key === "watchlist") return "border-indigo-400/25 bg-indigo-400/[0.08] text-indigo-300";
  if (key === "caution") return "border-amber-400/30 bg-amber-400/[0.09] text-amber-300";
  return "border-gray-700 bg-gray-800/40 text-gray-500";
}

function verdictSymbol(key: string): string {
  if (key === "best_angle") return "★";
  if (key === "lean") return "↗";
  if (key === "caution") return "△";
  return "○";
}

// Export the actual member Quick Read for end-to-end fixture rendering.
export {QuickRead,CompactOddsMovement,KeyStats};

// Reuse the member identity and grade surfaces in the private card layout.
export { TeamLogo, VerdictBadge, DailyEdgeGameStartTime, memberTeamLogo, memberTeamColor, memberTeamName };
