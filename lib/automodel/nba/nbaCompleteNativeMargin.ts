import{createNbaNativeMarginEnsembleLaw,type NbaNativeMarginReceipt}from"./nbaNativeMarginEnsemble";
import{createNbaNativeLocationLaw,type NbaNativeLocationReceipt}from"./nbaNativeMarginLocation";
export type NbaCompleteNativeMarginReceipt=NbaNativeMarginReceipt|NbaNativeLocationReceipt;
/** Literal old receipts keep their original evaluator. The new family alone
 * uses independent-location learning; no legacy payload is migrated. */
export function createNbaCompleteNativeMarginLaw(receipt:NbaCompleteNativeMarginReceipt){
 return receipt.schema==="nba-native-margin-location-r2"?createNbaNativeLocationLaw(receipt):createNbaNativeMarginEnsembleLaw(receipt);
}
