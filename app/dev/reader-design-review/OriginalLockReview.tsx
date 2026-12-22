"use client";

import {useState} from "react";
import {formatKeyStats} from "@/lib/services/keyStatsFormatter";
import type {ReviewDataset} from "./contracts";
import {isMatchupStat} from "./statCategories";
import styles from "./review.module.css";

type Archive=NonNullable<ReviewDataset["archiveQuarantine"]>[number];
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
const literal=(value:unknown)=>value===null||value===undefined?"—":typeof value==="object"?JSON.stringify(value):String(value);

/** A quarantined assembler is never patched into a new pseudo-legacy DTO.
 * Review the original selected record first, with complete payload access. */
export default function OriginalLockReview({archive,initialMarket="first_inning",initialTab="Stats"}:{archive:Archive;initialMarket?:string;initialTab?:string}){
  const [gameId,setGameId]=useState(archive.records[0].game_id);
  const [market,setMarket]=useState(initialMarket);
  const [tab,setTab]=useState(initialTab);
  const rows=archive.records.filter(r=>r.game_id===gameId);
  const row=rows.find(r=>r.market===market)??rows[0];
  const raw=row.snapshot_json,member=object(raw.member_facing_at_lock);
  const scores=object(raw.predicted_scores_at_lock);
  const matchup=literal(member.matchup);
  const stats=formatKeyStats(object(raw.auto_factors),row.market as "moneyline"|"total"|"first_inning");
  const contextual=stats.filter(s=>isMatchupStat("mlb",row.market as "moneyline"|"total"|"first_inning",s));
  const audit=object(raw.fi_v2_audit);
  return <article className={styles.reader} aria-label="Original MLB locked evidence review"><header className={styles.readerHeader}><div><p className={styles.eyebrow}>Original MLB locked record</p><h2>{matchup}</h2></div><p className={styles.muted}>{row.locked_at}</p></header><div className={styles.body}>
    <p className={styles.empty}>{archive.reason}</p>
    <div className={styles.segment} aria-label="Original archived games">{[...new Set(archive.records.map(r=>r.game_id))].map(id=><button type="button" key={id} aria-pressed={id===gameId} onClick={()=>setGameId(id)}>{literal(object(archive.records.find(r=>r.game_id===id)!.snapshot_json.member_facing_at_lock).matchup)} · {archive.records.find(r=>r.game_id===id)!.locked_at.slice(0,10)}</button>)}</div>
    <div className={styles.marketStrip} aria-label="Original MLB market">{rows.map(r=><button type="button" key={r.market} aria-pressed={row.market===r.market} onClick={()=>setMarket(r.market)}><span>{r.market==="first_inning"?"First inning":r.market==="moneyline"?"Moneyline":"Total"}</span><strong>{literal(object(r.snapshot_json.member_facing_at_lock).pick)}</strong></button>)}</div>
    <section className={styles.card}><h3>Exact selected-market lock</h3><div className={styles.metrics}>{[["Stored pick",member.pick],["Stored grade",member.grade],["Stored price",member.odds_american],["Stored confidence",member.confidence],["Stored away score",scores.away],["Stored home score",scores.home]].map(([label,value])=><div key={String(label)}><span>{String(label)}</span><strong>{literal(value)}</strong></div>)}</div><p className={styles.statsScope}>Literal values from this market’s record. Confidence is shown in its stored units; it is not relabeled as a calibrated probability. Different per-market scores are retained.</p></section>
    <nav className={styles.tabs} aria-label="Original record sections">{["Market","Stats","Model"].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {tab==="Stats"?<section className={styles.card}><h3>{row.market==="first_inning"?"Starter opening frames & top of order":"Full-game starter, lineup & bullpen context"}</h3><p className={styles.statsScope}>Existing stat formatter, applied only to the original captured features. No current-season values or later starter information are substituted.</p>{contextual.length?<div className={styles.archiveStats}>{contextual.map(s=><div key={s.label}><h4>{s.label}</h4><div><span>Away <strong>{s.awayValue??"—"}</strong></span><span>Home <strong>{s.homeValue??"—"}</strong></span></div></div>)}</div>:<p className={styles.empty}>No native matchup fields were stored for this category.</p>}<p className={styles.muted}>Recent team and starter opening-frame histories need their own verified receipts. Full-game win/loss is not used as a first-inning substitute.</p></section>:tab==="Market"?<section className={styles.card}><h3>{row.market==="first_inning"?"NRFI / YRFI stored board":"Original quoted market"}</h3>{row.market==="first_inning"?<div className={styles.metrics}>{[["NRFI price",audit.market_nrfi_odds_american],["YRFI price",audit.market_yrfi_odds_american],["Evaluated book",audit.market_evaluation_sportsbook]].map(([label,value])=><div key={String(label)}><span>{String(label)}</span><strong>{literal(value)}</strong></div>)}</div>:<p>Stored evaluated price: {literal(member.odds_american)}</p>}<p className={styles.muted}>These are literal stored observations. No absent history, split, or exchange curve is reconstructed.</p><details><summary>Original lines and movement</summary><pre>{JSON.stringify({lines_at_lock:raw.lines_at_lock,line_movement:raw.line_movement},null,2)}</pre></details></section>:<section className={`${styles.card} ${styles.modelPanel}`}><h3>Original model evidence</h3><div className={styles.archiveStats}>{stats.map(s=><div key={s.label}><h4>{s.label}</h4><div><span>Away <strong>{s.awayValue??"—"}</strong></span><span>Home <strong>{s.homeValue??"—"}</strong></span></div></div>)}</div><p className={styles.statsScope}>No held selection is promoted into an actionable pick. The original member tuple has precedence over newer reader semantics.</p></section>}
    <details className={styles.originalRecord}><summary>Complete original selected-market locked payload</summary><pre>{JSON.stringify(row,null,2)}</pre></details>
  </div></article>;
}
