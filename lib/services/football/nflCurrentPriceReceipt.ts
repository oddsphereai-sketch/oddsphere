import type {NflPreviewBookOdds} from './balldontlieNflPreviewSlate';

export const NFL_CURRENT_PRICE_RECEIPT_RELEASE='nfl_current_price_receipt_2026_12_17_r1_confirmed_current_response' as const;

/** Current-price confirmation is distinct from the vendor's last price change.
 * Only native current BDL requests carry both clocks. Retention/ingestion of an
 * older named-book observation cannot renew it. Never rewrite movement time. */
export function nflCurrentPriceQualificationAt(book:NflPreviewBookOdds,market:'moneyline'|'spread'|'total'):number {
 const source=Date.parse(book.marketObservedAt?.[market]??book.observedAt);
 if(book.provider!==undefined&&book.provider!=='balldontlie')return source;
 if(book.requestedAt===undefined&&book.availableAt===undefined)return source;
 const requested=Date.parse(book.requestedAt??''),received=Date.parse(book.availableAt??'');
 if(!Number.isFinite(source)||!Number.isFinite(requested)||!Number.isFinite(received)||requested>received||source>received)return NaN;
 // The caller separately proves receipt availability and the unchanged 120m
 // qualification window. Request start is the conservative currentness clock.
 return requested;
}

export function nflCurrentPriceReceiptAvailable(book:NflPreviewBookOdds,evaluatedAt:number):boolean {
 if(book.provider!==undefined&&book.provider!=='balldontlie')return true;
 if(book.requestedAt===undefined&&book.availableAt===undefined)return true;
 const at=Date.parse(book.availableAt??'');return Number.isFinite(at)&&at<=evaluatedAt;
}
