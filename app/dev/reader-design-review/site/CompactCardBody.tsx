"use client";
import { TeamLogo, VerdictBadge, DailyEdgeGameStartTime, memberTeamLogo, memberTeamColor, memberTeamName, type DevelopmentCardBody } from "../../experience-preview/ActualDailyEdgePreview";
import { publicMarketDisplayedPrice, publicMarketDisplayedSportsbook } from "@/app/lab/lib/publicMarketDisplayTrail";
import { SPORT_CONTRACTS, type ReviewSport } from "../contracts";
import styles from "../review.module.css";

export default function CompactCardBody({ game, marketKey, market, sport, score }: Parameters<DevelopmentCardBody>[0]) {
  const price = publicMarketDisplayedPrice(market), book = publicMarketDisplayedSportsbook(market);
  const bookLabel = book ? ({fanduel:"FanDuel",draftkings:"DraftKings",betmgm:"BetMGM",betrivers:"BetRivers"}[book] ?? book.replace(/\b\w/g,c=>c.toUpperCase())) : "";
  const number = (value: number | undefined) => value !== undefined && Number.isFinite(value) ? value.toFixed(1) : "—";
  const final = game.result?.finalScore;
  const status = game.lockState === "locked" ? "Locked" : game.lockState === "locking" ? "Locking" : game.lockState === "missed" ? "Missed lock" : null;
  return <div className={styles.compactCardBody} data-compact-card-body>
    <header className={styles.matchupCardMeta}><div><DailyEdgeGameStartTime game={game}/>{status ? <span className={styles.cardLockState} data-state={game.lockState}><i aria-hidden="true"/>{status}</span> : null}</div><VerdictBadge market={market} large/></header>
    <div className={styles.scoreColumns}><span>Matchup</span><span>Projected score</span></div>
    <div className={styles.matchupScoreboard} aria-label={`Projected score: ${game.awayTeam} ${number(score?.away)}, ${game.homeTeam} ${number(score?.home)}`}>
      {(["away","home"] as const).map(side=><div className={styles.scoreTeamRow} key={side}><TeamLogo src={memberTeamLogo(game,side)} label={side==="away"?game.awayTeam:game.homeTeam} sport={sport} primaryColor={memberTeamColor(game,side,sport)} compact/><strong className={styles.scoreTeamName}>{memberTeamName(game,side,sport)}</strong><span className={styles.projectedTeamScore}>{number(score?.[side])}</span></div>)}
    </div>
    {final ? <p className={styles.secondaryFinal}>Final · {game.awayTeam} {final.away}–{final.home} {game.homeTeam}</p> : null}
    <div className={styles.cardPrice}><span>{SPORT_CONTRACTS[sport as ReviewSport]?.markets[marketKey] ?? marketKey}</span><strong>{price === null ? "—" : `${price > 0 ? "+" : ""}${price}`}</strong>{bookLabel ? <small>{bookLabel}</small> : null}</div>
  </div>;
}
