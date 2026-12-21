"use client";
import type { DevelopmentCardBody } from "../../experience-preview/ActualDailyEdgePreview";
import { publicMarketDisplayedPrice, publicMarketDisplayedSportsbook } from "@/app/lab/lib/publicMarketDisplayTrail";
import { SPORT_CONTRACTS, type ReviewSport } from "../contracts";
import styles from "../review.module.css";

export default function CompactCardBody({ game, marketKey, sport, score }: Parameters<DevelopmentCardBody>[0]) {
  const market = game.markets[marketKey];
  const price = publicMarketDisplayedPrice(market), book = publicMarketDisplayedSportsbook(market);
  const bookLabel = book ? ({fanduel:"FanDuel",draftkings:"DraftKings",betmgm:"BetMGM",betrivers:"BetRivers"}[book] ?? book.replace(/\b\w/g,c=>c.toUpperCase())) : "";
  const number = (value: number) => Number.isFinite(value) ? value.toFixed(1) : "—";
  return <div className={styles.compactCardBody} data-compact-card-body>
    <div className={styles.scoreLabel}>Projected score</div>
    {score ? <div className={styles.cardScore} aria-label={`Projected score: ${game.awayTeam} ${number(score.away)}, ${game.homeTeam} ${number(score.home)}`}><div><span>{game.awayTeam}</span><strong>{number(score.away)}</strong></div><span aria-hidden="true">–</span><div><span>{game.homeTeam}</span><strong>{number(score.home)}</strong></div></div> : <p className={styles.noScore}>Projection unavailable</p>}
    <div className={styles.cardPrice}><span>{SPORT_CONTRACTS[sport as ReviewSport]?.markets[marketKey] ?? marketKey}</span><strong>{price === null ? "—" : `${price > 0 ? "+" : ""}${price}`}</strong>{bookLabel ? <small>{bookLabel}</small> : null}</div>
  </div>;
}
