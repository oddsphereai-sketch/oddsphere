import {CBB_TOTAL_OUTCOME_GRADE_RELEASE} from '../../cbb/conditionalTotalOutcome';
import {CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE} from "../../cbb/conditionalMarginOutcome";
import {cbbProviderFixtureIdentity} from "@/lib/cbb/providerInstitutionIdentity";
import {cbbObservedMarketQuote} from "./cbbObservedMarketQuote";
import {resolveCbbContextualOutcomeRelease,readCbbContextualOutcomeEvidence,type CbbReleasedOutcomeBoard} from "./cbbContextualOutcomeRuntime";
import {CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_OWNED_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_EXECUTION_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PRICE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_RESISTANCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_PREVIOUS_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_LEGACY_GRADE_RELEASE,CBB_CONTEXTUAL_OUTCOME_GAME_RELEASE} from "@/lib/cbb/contextualOutcomeBoard";
import {CBB_NATIVE_COUNTERPRESSURE_GRADE_RELEASE} from "@/lib/cbb/marketBehaviorCandidate";
import {CBB_MONEYLINE_VALUE_GRADE_RELEASE} from "@/lib/cbb/marketBehaviorCandidate";
import {CBB_GAME_OUTCOME_RELEASE} from "@/lib/cbb/gameForecastBoard";
import type { DailyEdgeGameDto, DailyEdgeResponse, MarketEdgeDto, PickResult } from "@/app/lab/lib/labTypes";
import type { Grade } from "@/lib/types/domain/Grade";
import type { Verdict } from "@/lib/services/verdictDerivation";
import { SHARP_READ_SENTENCES } from "@/lib/services/sharpReadSelector";
import { computeSlateDate } from "@/lib/dates/slateDate";
import { settleLockedCbbProvisionalBoard, type CbbProvisionalSnapshot } from "@/lib/cbb/provisionalLifecycle";
import { cbbImpliedProbability } from "@/lib/cbb/marketEvidence";
import type { CbbGame, CbbMarket, CbbQuote } from "@/lib/cbb/types";
import type { cbbCurrentSplitEvidence } from "@/lib/cbb/owlsSplitEvidence";
import { buildDailyEdgeMemberPresentation } from "@/app/lab/lib/dailyEdgeResponseCoherence";
import { CBB_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_INFORMATIONAL_WATCHLIST_GRADE_RELEASE,CBB_EPISODE_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_INTERMEDIATE_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_PRIOR_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_PREVIOUS_MARKET_BEHAVIOR_GRADE_RELEASE } from "@/lib/cbb/marketBehaviorCandidate";
import {CBB_CONTINUITY_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_SOURCE_ALIAS_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_JOINT_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_ALIGNED_MARKET_BEHAVIOR_GRADE_RELEASE,CBB_RETAIL_MARKET_BEHAVIOR_GRADE_RELEASE} from "@/lib/cbb/marketBehaviorCandidate";

export const CBB_MEMBER_ADAPTER_RELEASE="cbb_member_adapter_2026_12_04_r44_verified_sources_runtime" as const;
type GradeLabel="Best Angle"|"Lean"|"Watchlist"|"No Play"|"Held";
type BoardRow=CbbProvisionalSnapshot["board"]["rows"][number];
type SplitEvidence=ReturnType<typeof cbbCurrentSplitEvidence>;
const verdict=(grade:GradeLabel):Verdict=>grade==="Best Angle"?"best_angle":grade==="Lean"?"lean":grade==="Watchlist"?"watchlist":"no_play";
const gradeCode=(grade:GradeLabel,reference:BoardRow["referenceState"],action:boolean|undefined,contextualPolicy=false):Grade|null=>
  contextualPolicy?(grade==="Best Angle"?"best_signal":grade==="Lean"?"model_only":grade==="Watchlist"?"market_watch":null):
  action===undefined?(grade==="Best Angle"?"best_signal":grade==="Lean"?reference==="agrees"?"sharp_confirmed":"model_only":grade==="Watchlist"?"market_watch":null):
  grade==="Best Angle"?action?"best_signal":"model_only":grade==="Lean"?action?"sharp_confirmed":"model_only":grade==="Watchlist"?"market_watch":null;
const etTimeFormatter=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"numeric",minute:"2-digit"});
const etMinuteFormatter=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const etTime=(date:string)=>etTimeFormatter.format(new Date(date));
const etMinutes=(date:string)=>{const parts=etMinuteFormatter.formatToParts(new Date(date));
  return Number(parts.find(p=>p.type==="hour")?.value??0)*60+Number(parts.find(p=>p.type==="minute")?.value??0);};
export function cbbFixtureChronology(date:string){return {gameTime:etTime(date),gameStartAt:date,gameStartMinutes:etMinutes(date),
  scheduledLockAt:new Date(Date.parse(date)-3600_000).toISOString()};}
const selectionLabel=(game:CbbGame,row:BoardRow):string|null=>{
  if(row.selection===null)return null;
  if(row.market==="total")return `${row.selection==="first"?"Over":"Under"} ${row.line}`;
  const code=row.selection==="first"?game.home_team.abbreviation:game.visitor_team.abbreviation;
  if(row.market==="moneyline")return `${code} ML`;
  const line=row.selection==="first"?row.line:row.line===null?null:-row.line;
  return line===null?null:`${code} ${line>0?"+":""}${line}`;
};
function marketEdge(game:CbbGame,row:BoardRow,projectedTotal:number,homeWinProbability:number,preciseReason=false,informationalWatchlist=false,contextualPolicy=false):MarketEdgeDto{
  const held=row.grade==="Held",label=selectionLabel(game,row),code=gradeCode(row.grade,row.referenceState,(row as {actualActionConfirmation?:boolean}).actualActionConfirmation,contextualPolicy);
  const selectedLine=row.market==="moneyline"?null:row.market==="spread"&&row.selection==="second"&&row.line!==null?-row.line:row.line;
  const v=verdict(row.grade),probability=row.probability,price=row.price;
  // Outcome probability is not confidence in a wager at this price. New
  // informational watches and priced passes retain that probability but supply no actionable
  // recommendation confidence to the shared Top Available Angles fallback.
  const priceOnlyWatch=contextualPolicy?(row.grade==="Watchlist"||row.grade==="No Play"):
    informationalWatchlist&&row.grade==="Watchlist"&&row.expectedValue!==null&&row.expectedValue<0;
  const priceImplied=price===null?null:cbbImpliedProbability(price);
  const fair=row.marketFairProbability;
  const behavior=row as {actualActionConfirmation?:boolean;pathResistance?:boolean;marketResistanceAssessment?:{applied:boolean}};
  const currentBehavior=behavior.actualActionConfirmation!==undefined;
  const action=currentBehavior&&behavior.actualActionConfirmation===true&&behavior.marketResistanceAssessment?.applied!==true;
  const resistance=currentBehavior?(behavior.pathResistance===true||row.referenceState==="opposes"):row.referenceState==="opposes";
  const sharpStatus=currentBehavior?(action?"confirm":resistance?"caution":"mixed"):
    row.referenceState==="agrees"?"confirm":row.referenceState==="opposes"?"caution":"mixed";
  const directionalLabel=label??(row.market==="moneyline"?`${homeWinProbability>=.5?game.home_team.abbreviation:game.visitor_team.abbreviation} ML`:null);
  const directionalProbability=probability??(row.market==="moneyline"?Math.max(homeWinProbability,1-homeWinProbability):null);
  const riskExplanation:Record<string,string>={
    moneyline_price_below_owner_actionable_limit:"The moneyline is more expensive than -500; the winner prediction remains visible, but this wager is No Play.",
    current_professional_price_response_opposes_pick_at_offered_contract:"Current professional book movement opposes this pick at the offered line; watch for the resistance to clear.",
    outcome_confidence_supports_lean_price_value_recorded_separately:"The final forecast supports a Lean on this outcome; the offered price keeps it below Best Angle.",
    price_advantage_sensitive_to_fitted_location_uncertainty:"Small forecast changes could erase the value at this price.",
    price_advantage_too_thin_for_adverse_case_stress:"The estimated value is too slight to recommend at this price.",
    price_return_cannot_support_declared_model_risk_even_at_certain_win:"The payout is too small for an actionable recommendation.",
    positive_value_with_moderate_risk_support_below_best_stability:"Value supports a cautious Lean; uncertainty keeps it below Best Angle.",
    native_conditional_total_parameter_or_location_risk_unresolved:"Small forecast changes could erase the value at this price.",
    native_conditional_total_risk_supported:"The total forecast supports this price after accounting for uncertainty.",
    native_conditional_margin_parameter_or_location_risk_unresolved:"Small forecast changes could erase the value at this price.",
    outcome_confidence_with_native_conditional_parameter_risk:"The final forecast supports a Lean on this outcome; the offered price keeps it below Best Angle.",
    native_conditional_best_stability_supports_lean:"Value supports a cautious Lean; uncertainty keeps it below Best Angle.",
  };
  const riskReason=row.reason?riskExplanation[row.reason]:undefined;
  return {pick:label,confidence:probability,grade:code,signalType:(currentBehavior?action:row.referenceState==="agrees")?"balanced":"model_only",
    marketSignal:currentBehavior?(action?"market_confirmed":resistance?"market_resistance":"market_neutral"):
      row.referenceState==="agrees"?"market_confirmed":row.referenceState==="opposes"?"market_resistance":"market_neutral",
    sharpStatus,held,verdict:{key:v,label:row.grade==="Held"?"No Play":row.grade},
    marketPrediction:{status:directionalLabel?"available":"market_data_unavailable",label:directionalLabel,line:row.line,probability:directionalProbability,
      source:label?"model_at_exact_book_line":directionalLabel?"model_outcome":null,sportsbook:row.targetBook,observedAt:row.quoteObservedAt,freshnessCheckedAt:null,
      reason:directionalLabel?null:"No complete executable quote for this market"},
    guidedGuide:label?`Model projects ${label}.`:"Model has not published an exact-line pick.",
    guidedWatchOut:resistance?preciseReason&&row.referenceState!=="opposes"?
      "Market evidence is incomplete or unresolved for this price.":"Professional books disagree with this side.":
      row.referenceState==="unavailable"?"Professional reference is not yet available.":"Price and lineup context can change before lock.",
    whyLine:riskReason??(row.reason??"stored_contextual_decision").replaceAll("_"," "),riskLine:riskReason??"This is an early-season provisional grade; the quoted line may change.",
    modelProb:probability,marketFairProb:fair,pinnacleEvPct:null,moneyPct:null,betsPct:null,publicSplits:[],
    priceAmerican:price,currentPriceAmerican:price,currentPriceSportsbook:row.targetBook,currentPriceObservedAt:row.quoteObservedAt,
    lineOpenAmerican:null,modelTotal:row.market==="total"?projectedTotal:null,marketTotal:row.market==="total"?row.line:null,
    observedMarketQuote:row.observedQuote&&row.targetBook&&row.quoteObservedAt?{
      sportsbook:row.targetBook,observedAt:row.quoteObservedAt,quotes:[
        {label:row.market==="total"?"Over":game.home_team.abbreviation,american:row.observedQuote.firstPrice,line:row.observedQuote.line},
        {label:row.market==="total"?"Under":game.visitor_team.abbreviation,american:row.observedQuote.secondPrice,
          line:row.market==="spread"&&row.observedQuote.line!==null?-row.observedQuote.line:row.observedQuote.line},
      ]}:undefined,
    line:selectedLine,
    keyStats:[],modelTrustPct:probability===null?null:probability*100,marketImpliedPct:priceImplied===null?null:priceImplied*100,
    modelMarketGapPct:probability===null||fair===null?null:(probability-fair)*100,recommendationConfidence:held||priceOnlyWatch?null:probability===null?null:probability*100,
    marketSource:row.targetBook,marketDataQuality:price===null?"unavailable":"two_sided_consensus",
    reviewFlags:priceOnlyWatch?["informational_non_actionable_price"]:[],reviewActionSummary:"keep",oddsTrail:price===null?[]:[{american:price,line:selectedLine,
      observedAt:row.quoteObservedAt,sportsbook:row.targetBook,source:"current_line",label:"current"}],
    lineTrail:[],opposingOddsTrail:null};
}
const settled=(value:"win"|"loss"|"push"|null):PickResult|null=>value;
export function cbbOfficialGameResult(game:CbbGame,snapshot:CbbProvisionalSnapshot):DailyEdgeGameDto["result"]{
  return cbbOfficialGameResultFromScores(snapshot,{status:game.status,statusState:game.status_state??null,
    homeScore:game.home_score,awayScore:game.away_score});
}
export function cbbOfficialGameResultFromScores(snapshot:CbbProvisionalSnapshot,game:{status:string|null;statusState:string|null;
  homeScore:number|null;awayScore:number|null}):DailyEdgeGameDto["result"]{
  if(snapshot.lockedAt===null||game.status!=="post"&&game.status!=="STATUS_FINAL"||
    game.status==="post"&&game.statusState!=="final"||game.homeScore===null||game.awayScore===null)return null;
  const rows=settleLockedCbbProvisionalBoard(snapshot,{home:game.homeScore,away:game.awayScore});
  const result=(market:CbbMarket)=>{const row=rows.find(r=>r.market===market)!;const outcome=settled(row.outcome);
    if(market==="moneyline"&&row.selection===null&&(snapshot.board.gameForecast?.release===CBB_GAME_OUTCOME_RELEASE||snapshot.board.gameForecast?.release===CBB_CONTEXTUAL_OUTCOME_GAME_RELEASE)){
      const chosen=snapshot.board.gameForecast.selection;
      return {pickResult:((game.homeScore!>game.awayScore!)===(chosen==="first")?"win":"loss") as PickResult,gradeUnits:null};
    }
    const contextualPass=resolveCbbContextualOutcomeRelease(snapshot.board.modelRelease)!==null&&row.grade==="No Play";
    const gradeUnits=contextualPass||outcome===null||row.price===null?null:outcome==="push"?0:outcome==="loss"?-1:row.price>0?row.price/100:100/-row.price;
    return {pickResult:outcome,gradeUnits};};
  return {finalScore:{home:game.homeScore,away:game.awayScore},markets:{moneyline:result("moneyline"),total:result("total"),first_inning:result("spread")}};
}

/** One coherent projection and three exact market rows; no read-time re-grade. */
export function adaptCbbProvisionalGame(args:{game:CbbGame;snapshot:CbbProvisionalSnapshot;homeLogo:string|null;awayLogo:string|null;now:string;
  splitEvidence?:SplitEvidence|null;marketQuotes?:CbbQuote[]}):DailyEdgeGameDto{
  const {game,snapshot,now}=args;
  const contextualModel=resolveCbbContextualOutcomeRelease(snapshot.board.modelRelease)!==null;
  // Member-store readers return stored locked DTOs before this adapter. A
  // directly adapted lock must also avoid decoding/reinterpreting its evidence.
  const contextual=!snapshot.lockedAt&&contextualModel?readCbbContextualOutcomeEvidence(snapshot.board as CbbReleasedOutcomeBoard):null;
  if(snapshot.gameId!==game.id||snapshot.startsAt!==game.date||snapshot.board.gameId!==game.id)throw new Error("CBB member identity mismatch");
  const rows=new Map(snapshot.board.rows.map(row=>[row.market,row]));
  if(rows.size!==3||!rows.has("moneyline")||!rows.has("spread")||!rows.has("total"))throw new Error("CBB member three-market board incomplete");
  // Legacy locked payloads retain their original reader semantics. The new
  // reason contract distinguishes path uncertainty from actual opposition.
  const preciseReason=snapshot.board.gradeRelease===CBB_TOTAL_OUTCOME_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_OWNED_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_EXECUTION_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_PRICE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_RESISTANCE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_PREVIOUS_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_LEGACY_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_NATIVE_COUNTERPRESSURE_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_MONEYLINE_VALUE_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_INFORMATIONAL_WATCHLIST_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_CONTINUITY_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_SOURCE_ALIAS_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_RETAIL_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_ALIGNED_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_JOINT_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_EPISODE_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_INTERMEDIATE_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_PRIOR_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_PREVIOUS_MARKET_BEHAVIOR_GRADE_RELEASE;
  const informationalWatchlist=snapshot.board.gradeRelease===CBB_TOTAL_OUTCOME_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONDITIONAL_OUTCOME_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_BOARD_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_OWNED_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_EXECUTION_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_PRICE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_RESISTANCE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_CONFIDENCE_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_PREVIOUS_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_LEGACY_RISK_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_CONTEXTUAL_OUTCOME_LEGACY_GRADE_RELEASE||snapshot.board.gradeRelease===CBB_MARKET_BEHAVIOR_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_NATIVE_COUNTERPRESSURE_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_MONEYLINE_VALUE_GRADE_RELEASE||
    snapshot.board.gradeRelease===CBB_INFORMATIONAL_WATCHLIST_GRADE_RELEASE;
  const ml=marketEdge(game,rows.get("moneyline")!,snapshot.board.score.total,snapshot.board.score.homeWinProbability,preciseReason,informationalWatchlist,!!contextual),
    spread=marketEdge(game,rows.get("spread")!,snapshot.board.score.total,snapshot.board.score.homeWinProbability,preciseReason,informationalWatchlist,!!contextual),
    total=marketEdge(game,rows.get("total")!,snapshot.board.score.total,snapshot.board.score.homeWinProbability,preciseReason,informationalWatchlist,!!contextual);
  if((snapshot.board.gameForecast?.release===CBB_GAME_OUTCOME_RELEASE||snapshot.board.gameForecast?.release===CBB_CONTEXTUAL_OUTCOME_GAME_RELEASE)){
    const outcome=snapshot.board.gameForecast;
    if(!Number.isFinite(outcome.probability)||outcome.probability<0||outcome.probability>1||
      outcome.homeId!==game.home_team.id||outcome.awayId!==game.visitor_team.id||
      outcome.homeWinProbability!==snapshot.board.score.homeWinProbability||
      outcome.selection!==(outcome.homeWinProbability>=.5?"first":"second")||
      Math.abs(outcome.probability-(outcome.selection==="first"?outcome.homeWinProbability:1-outcome.homeWinProbability))>1e-10)
      throw Error("Stored CBB game forecast differs from its score law");
    if(ml.priceAmerican===null){
      ml.modelProb=outcome.probability;
      ml.marketPrediction={status:"available",label:`${outcome.selection==="first"?game.home_team.abbreviation:game.visitor_team.abbreviation} ML`,
        line:null,probability:outcome.probability,source:"model_outcome",sportsbook:null,observedAt:snapshot.capturedAt,
        freshnessCheckedAt:null,reason:null};
    }
    if(total.line===null)total.marketPrediction={status:"available",label:`Projected total ${snapshot.board.score.total.toFixed(1)}`,
      line:null,probability:null,source:"model_outcome",sportsbook:null,observedAt:snapshot.capturedAt,freshnessCheckedAt:null,reason:null};
    if(spread.line===null)spread.marketPrediction={status:"available",label:`${snapshot.board.score.margin>=0?game.home_team.abbreviation:game.visitor_team.abbreviation} by ${Math.abs(snapshot.board.score.margin).toFixed(1)}`,
      line:null,probability:null,source:"model_outcome",sportsbook:null,observedAt:snapshot.capturedAt,freshnessCheckedAt:null,reason:null};
  }
  // Publish the display basis only on new unlocked DTOs. Legacy locked
  // snapshots retain their exact presentation; future locks clone this flag.
  if(snapshot.lockedAt===null)for(const market of [ml,spread,total]){
    market.publishedProbabilityComparisonBasis="stored_no_vig";
  }
  const cutoff=Date.parse(game.date)-60*60_000,locked=snapshot.lockedAt!==null;
  for(const [kind,market] of [["moneyline",ml],["spread",spread],["total",total]] as const){
    const boardRow=rows.get(kind)!;
    if(snapshot.lockedAt===null&&!boardRow.selection&&!market.observedMarketQuote)
      market.observedMarketQuote=cbbObservedMarketQuote(game,kind,args.marketQuotes??[],now);
    if(contextual){
      const stored=contextual.decision.marketDecisions.find(row=>row.market===kind)!;
      const informational=stored.grade==="Watchlist"||stored.grade==="No Play";
      // The output probability is the stored law result, not recommendation
      // confidence in a price. No reference or displayed split can regrade it.
      market.recommendationConfidence=stored.grade==="Held"||informational?null:stored.probability===null?null:stored.probability*100;
      if(informational&&!market.reviewFlags?.includes("informational_non_actionable_price"))market.reviewFlags=[...(market.reviewFlags??[]),"informational_non_actionable_price"];
      const opposition=stored.counterevidence;
      if(opposition&&(opposition.professionalNegativeReference.length||opposition.opposingCompositions.length||opposition.opposingPaths.length))
        market.guidedWatchOut="Some named-book prices, movement or reported betting composition oppose this side.";
    }
    const read=snapshot.board.marketContext.verifiedMarketRead;
    if(read){
      const axis=kind==="total"?read.total:read.margin,sign=boardRow.selection==="first"?1:-1;
      if((axis.status==="applied"||axis.status==="confirming")&&axis.sourceDirection!==null&&
        ["observed_same_book_relative_economics","observed_move_corrects_independent","observed_move_crosses_independent","joint_current_state_confirms_independent","joint_current_state_corrects_independent",
          "observed_move_confirms_independent_without_score_shift"].includes(axis.reason)&&axis.sourceMarket===kind){
        const pressure=(axis.sourceDirection??0)*sign;
        market.writerMovementDirection=pressure>1e-7?"support":pressure< -1e-7?"resistance":"neutral";
        market.readerMovementSource="writer_market_anchor";
        if(snapshot.lockedAt===null)market.reviewFlags=[...(market.reviewFlags??[]),
          `verified_relative_path_response:${market.writerMovementDirection}`,
          `grade_evidence_semantic:${market.marketSignal??"unavailable"}`];
      }
    }
    const quote=args.marketQuotes?.find(item=>item.gameId===game.id&&item.sportsbook===boardRow.targetBook&&item.market===kind&&
      item.providerObservedAt===boardRow.quoteObservedAt);
    if(quote&&boardRow.selection){
      const selected=boardRow.selection==="first"?quote.firstPrice:quote.secondPrice;
      if(selected!==boardRow.price||quote.line!==boardRow.line)throw new Error("CBB two-sided reader quote differs from graded exact pair");
      const opposingFirst=boardRow.selection==="second",opposingLine=kind==="moneyline"?null:
        kind==="spread"?(opposingFirst?quote.line:-quote.line!):quote.line;
      market.opposingOddsTrail={side:kind==="total"?(opposingFirst?"over":"under"):(opposingFirst?"home":"away"),
        label:kind==="total"?(opposingFirst?"Over":"Under"):(opposingFirst?game.home_team.abbreviation:game.visitor_team.abbreviation),
        stops:[{american:opposingFirst?quote.firstPrice:quote.secondPrice,line:opposingLine,observedAt:quote.providerObservedAt,
          sportsbook:quote.sportsbook,source:"current_line",label:"current"}]};
    }
    const sourceRows=(args.splitEvidence?.rows??[]).filter(row=>row.market===kind);
    const preferred=["circa","draftkings","betmgm"].find(book=>sourceRows.filter(row=>row.sourceBook===book).length===2);
    const selected=preferred?sourceRows.filter(row=>row.sourceBook===preferred):[];
    market.sportsbookSplits=selected.length===2?{
      label:preferred==="circa"?"Sharp Book Splits":preferred==="draftkings"?"DraftKings Splits":"BetMGM Splits",
      sourceBook:preferred as "circa"|"draftkings"|"betmgm",sourceObservedAt:selected[0].observedAt,
      rows:selected.map(row=>({side:kind==="total"?(row.selection==="first"?"over":"under"):(row.selection==="first"?"home":"away"),
        label:kind==="total"?(row.selection==="first"?"Over":"Under"):(row.selection==="first"?game.home_team.abbreviation:game.visitor_team.abbreviation),
        moneyPct:row.moneyPct===null?null:row.moneyPct*100,betsPct:row.ticketsPct===null?null:row.ticketsPct*100,observedAt:row.observedAt})),signal:null,lastUpdated:selected[0].observedAt,
    }:null;
    market.sharpBookAvailability={status:selected.length===2?"complete":args.splitEvidence?.feedStatus==="partial"?"provider_limited":"pending",
      message:selected.length===2?"Verified two-sided named-book split data is available.":"Verified two-sided named-book split data is not available for this game and market.",
      lastUpdated:selected[0]?.observedAt??null};
  }
  if(locked)for(const market of [ml,spread,total]){
    market.lockedLineAmerican=market.priceAmerican;
    market.lockedLineAt=snapshot.lockedAt;
    market.oddsTrail=(market.oddsTrail??[]).map(stop=>({...stop,label:"locked" as const,source:"locked_snapshot" as const}));
  }
  const top=[ml,total,spread].find(m=>m.verdict.key==="best_angle")??[ml,total,spread].find(m=>m.verdict.key==="lean")??
    [ml,total,spread].find(m=>m.verdict.key==="watchlist"&&!m.reviewFlags?.includes("informational_non_actionable_price"))??
    [ml,total,spread].find(m=>m.verdict.key==="watchlist");
  const topVerdict=top?.verdict??{key:"no_play" as const,label:"No Play"};
  const sharpRead=snapshot.lockedAt!==null||!top?.marketSignal
    ?{key:"no_data" as const,sentence:SHARP_READ_SENTENCES.no_data}
    :top.marketSignal==="market_confirmed"
      ?{key:"support" as const,sentence:SHARP_READ_SENTENCES.support}
      :top.marketSignal==="market_resistance"
        ?{key:"push_against" as const,sentence:SHARP_READ_SENTENCES.push_against}
        :{key:"light_movement" as const,sentence:SHARP_READ_SENTENCES.light_movement};
  const prediction=(market:MarketEdgeDto)=>({pick:market.pick,confidence:market.confidence,sharpStatus:market.sharpStatus,
    grade:market.grade,signalType:market.signalType,marketSignal:market.marketSignal});
  return {id:`cbb-${game.id}`,sport:"cbb",external_id:game.id,
    awayTeam:game.visitor_team.abbreviation,awayTeamLogo:args.awayLogo,homeTeam:game.home_team.abbreviation,
    ...cbbProviderFixtureIdentity(game),
    homeTeamLogo:args.homeLogo,...cbbFixtureChronology(game.date),lockState:locked?"locked":Date.parse(now)>=cutoff?"locking":"open",
    lockedAt:snapshot.lockedAt,updatedAt:snapshot.capturedAt,generatedAt:snapshot.capturedAt,holdReason:null,
    homeStarter:null,awayStarter:null,predictions:{ml:prediction(ml),total:{...prediction(total),line:total.line},nrfi:prediction(spread)},
    markets:{moneyline:ml,total,first_inning:spread},decisionLine:`${game.visitor_team.abbreviation} ${snapshot.board.score.away.toFixed(1)} · ${game.home_team.abbreviation} ${snapshot.board.score.home.toFixed(1)}; ${topVerdict.label}.`,
    projected:{away:snapshot.board.score.away,home:snapshot.board.score.home},sharpSignals:[],
    status:{lineupConfirmed:null,linesLocked:[ml,total,spread].some(m=>m.priceAmerican!==null),sharpSignalPending:rows.get("moneyline")!.professionalReferences===0,
      marketDataLimited:[ml,total,spread].every(m=>m.priceAmerican===null)},result:cbbOfficialGameResult(game,snapshot),
    breakdown:{verdict:topVerdict,sharpRead,
      modelBreakdown:contextualModel
        ?`Projection: ${snapshot.board.score.away.toFixed(1)}–${snapshot.board.score.home.toFixed(1)}. The model combines independent estimates with named-book prices, movement and reported betting composition; play grades use the exact quoted prices.`
        :snapshot.board.marketContext.verifiedMarketRead
        ?`Projection: ${snapshot.board.score.away.toFixed(1)}–${snapshot.board.score.home.toFixed(1)}. The stored market decision and exact sportsbook prices determine the prediction and play grades.`
        :`Independent projection: ${snapshot.board.score.away.toFixed(1)}–${snapshot.board.score.home.toFixed(1)}. Exact sportsbook prices determine the provisional play grades; professional references are shown only where verified.`}};
}

export function cbbDailyEdgeResponse(date:string,games:DailyEdgeGameDto[],asOf:string):DailyEdgeResponse{
  const end=Date.parse(date)+7*86_400_000;
  if(games.some(g=>g.sport!=="cbb"||!g.gameStartAt||
    Date.parse(computeSlateDate("cbb",g.gameStartAt))<Date.parse(date)||Date.parse(computeSlateDate("cbb",g.gameStartAt))>=end))throw new Error("CBB member seven-day window mismatch");
  return {as_of:asOf,sport:"cbb",date,requested_date:date,fallback_used:false,slateState:games.length?"today_published":"no_data",
    slate_status:games.length?"published":null,last_slate_update_at:games.length?asOf:null,games,
    memberPresentation:buildDailyEdgeMemberPresentation({games})};
}
