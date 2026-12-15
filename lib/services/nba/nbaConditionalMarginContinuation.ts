/** Preserve the original winner and Total contracts across a new execution
 * fixed point. Pure comparison only; never a second writer or reader model. */
type Contracts={intelligence:{ml:unknown;total:unknown}};
const canonical=(v:unknown):unknown=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,canonical(x)])):v;
export function nbaConditionalMarginRetainsOtherContracts(parent:Contracts,proposed:Contracts){
 return JSON.stringify(canonical(parent.intelligence.ml))===JSON.stringify(canonical(proposed.intelligence.ml))&&
  JSON.stringify(canonical(parent.intelligence.total))===JSON.stringify(canonical(proposed.intelligence.total));
}
/** The new complete winner+Margin law may improve either market. Total retains
 * its exact existing source, contract, probability, price and grade. */
export function nbaNativeMarginRetainsTotalContract(parent:Contracts,proposed:Contracts){
 return JSON.stringify(canonical(parent.intelligence.total))===JSON.stringify(canonical(proposed.intelligence.total));
}
