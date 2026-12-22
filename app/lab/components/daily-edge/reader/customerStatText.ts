/** Presentation only. Provider receipts and source identifiers stay in the stored data. */
export function customerStatText(text:string) {
 return text
  .replace(/\b(?:BALL\s*DON[’']?T\s*LIE|BALLDONTLIE|SportsData(?:IO|verse)|MoneyPuck|Playbook(?:\s+API)?|SharpAPI|ESPN|API[- ]Football|The Odds API|Owls(?:\s+Insight)?)\b\s*(?:[·:|]\s*)?/gi,"")
  .replace(/\s{2,}/g," ").replace(/^[\s·:|]+|[\s·:|]+$/g,"").trim();
}
