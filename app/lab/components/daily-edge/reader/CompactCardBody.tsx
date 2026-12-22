"use client";
import { TeamLogo, VerdictBadge, memberTeamLogo, memberTeamColor, memberTeamName, type DevelopmentCardBody } from "@/app/dev/experience-preview/ActualDailyEdgePreview";
import { publicMarketDisplayedPrice, publicMarketDisplayedSportsbook } from "@/app/lab/lib/publicMarketDisplayTrail";
import { LocalTime } from "@/app/lab/components/UserTimeZone";
import { SPORT_CONTRACTS, type ReviewSport } from "./contracts";
import styles from "./reader.module.css";

export default function CompactCardBody({ game, marketKey, market, sport, score,scoreDecimals=1,finalScore,dateLabel }: Parameters<DevelopmentCardBody>[0]&{dateLabel?:string;scoreDecimals?:number;finalScore?:{away:number;home:number}}) {
  const price = publicMarketDisplayedPrice(market), book = publicMarketDisplayedSportsbook(market);
  const bookLabel = book ? ({fanduel:"FanDuel",draftkings:"DraftKings",betmgm:"BetMGM",betrivers:"BetRivers"}[book] ?? book.replace(/\b\w/g,c=>c.toUpperCase())) : "";
  const number = (value: number | undefined) => value !== undefined && Number.isFinite(value) ? value.toFixed(scoreDecimals) : "—";
  const final = finalScore??game.result?.finalScore;
  const status = game.lockState === "locked" ? "Locked" : game.lockState === "locking" ? "Locking" : game.lockState === "missed" ? "Missed lock" : null;
  const team = (side: "away" | "home") => <div className={styles.scoreboardTeam} title={memberTeamName(game,side,sport)}>
    <TeamLogo src={memberTeamLogo(game,side)} label={side==="away"?game.awayTeam:game.homeTeam} sport={sport} primaryColor={memberTeamColor(game,side,sport)}/>
    <strong>{side==="away"?game.awayTeam:game.homeTeam}</strong>
  </div>;
  return <div className={styles.compactCardBody} data-compact-card-body>
    <header className={styles.matchupCardMeta}><div><LocalTime value={game.gameStartAt} style="date-time" fallback={dateLabel?`${dateLabel} · ${game.gameTime}`:game.gameTime}/>{status ? <span className={styles.cardLockState} data-state={game.lockState}><i aria-hidden="true"/>{status}</span> : null}</div><VerdictBadge market={market}/></header>
    <div className={styles.matchupScoreboard} aria-label={`Projected score: ${game.awayTeam} ${number(score?.away)}, ${game.homeTeam} ${number(score?.home)}`}>
      {team("away")}
      <div className={styles.scoreboardCenter}><span className={styles.scoreboardLabel}>Projected score</span><div className={styles.scoreboardNumbers}><span data-leading={score && score.away > score.home ? true : undefined}>{number(score?.away)}</span><i aria-hidden="true">–</i><span data-leading={score && score.home > score.away ? true : undefined}>{number(score?.home)}</span></div>{final ? <small className={styles.secondaryFinal}>Final · {final.away}–{final.home}</small> : null}</div>
      {team("home")}
    </div>
    <div className={styles.cardPrice}><span>{SPORT_CONTRACTS[sport as ReviewSport]?.markets[marketKey] ?? marketKey}</span><strong>{price === null ? "—" : `${price > 0 ? "+" : ""}${price}`}</strong>{bookLabel ? <small>{bookLabel}</small> : null}</div>
  </div>;
}
