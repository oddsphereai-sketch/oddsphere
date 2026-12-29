import {PRODUCT_RELEASE,type GamePacket,type Quote} from '../../lib/playerPropsAi/evidenceContract';
import {compileMarketReport} from '../../lib/playerPropsAi/marketReport';

/** Synthetic source only; original actor, quote and evidence order is deliberate. */
export function cpuReusePacket():GamePacket {
 const at='2026-12-29T15:00:00Z';
 const players=Array.from({length:6},(_,i)=>({id:`p${i}`,name:`Player ${i}`,team:'BOS',opponent:'NYK',markets:['points','assists'],missing:[],evidence:[
  ...(['points','assists'] as const).map((market,j)=>({id:`prior-${i}-${market}`,kind:'independent_model' as const,source:'synthetic native source',availableAt:at,
   value:{market,line:j?4.5:20.5,independentProjection:j?4.1:21.1,selectedSide:j?'under':'over',independentSelectedSideProbability:.6,independentEventStatus:'stored_native_reference_side'}})),
  {id:`availability-${i}`,kind:'availability' as const,source:'synthetic own report',availableAt:at,value:{status:'Unknown'}},
 ]}));
 const quotes:Quote[]=players.flatMap(player=>player.markets.flatMap((market,j)=>['Book A','Book B'].flatMap((book,b)=>(['over','under'] as const).map((side,s)=>({
  id:`q-${player.id}-${market}-${b}-${s}`,playerId:player.id,market,line:j?4.5:20.5,provider:`provider-${b}`,book,side,american:s?110:-130,
  observedAt:at,receivedAt:at,receivedAtProvenance:'provider_response' as const,opening:false,live:false,
 })))));
 return compileMarketReport({release:PRODUCT_RELEASE,sport:'nba',gameId:'synthetic-cpu',start:'2026-12-30T00:00:00Z',lock:'2026-12-29T23:00:00Z',cutoff:at,stage:'early',sourceLimitations:[],players,quotes,executionQuotes:structuredClone(quotes)});
}
export function cpuReuseCases():Record<string,GamePacket>{
 const base=cpuReusePacket(),empty=structuredClone(base),later=structuredClone(base),conflict=structuredClone(base),reverse=structuredClone(base);
 empty.executionQuotes=[];
 later.cutoff='2026-12-29T15:20:00Z';
 conflict.executionQuotes!.push({...conflict.executionQuotes![0],id:'same-clock-conflict',american:-190});
 reverse.players.reverse();reverse.quotes.reverse();reverse.executionQuotes!.reverse();
 return{base,empty,later,conflict,reverse};
}
