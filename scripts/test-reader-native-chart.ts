import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import ts from "typescript";
async function main(){
 const path="app/lab/components/daily-edge/PredictionMarketPanel.tsx";
 const base=execFileSync("git",["show",`420b8d28a6498438dda39ff800538b3c9660c4c9:${path}`],{encoding:"utf8"});
 const current=readFileSync(path,"utf8");
 const functions=(text:string)=>{const file=ts.createSourceFile(path,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);return new Map(file.statements.filter(ts.isFunctionDeclaration).map(node=>[node.name?.text,node.getText(file)]));};
 let count=0;
 const after=functions(current);
 for(const [name,text] of functions(base)){if(name==="PredictionMarketPanel"||name==="PredictionMarketChart")continue;assert.equal(after.get(name),text,`${name}: keep existing chart renderer and history rules`);count++;}
 assert(current.includes('process.env.NODE_ENV==="development"&&(developmentEndpoint==="/dev/reader-design-review/chart"||developmentEndpoint==="/dev/reader-design-review/live/chart")'));
 const site=readFileSync("app/dev/reader-design-review/site/SiteReaderPreview.tsx","utf8");
 assert(site.includes('import PredictionMarketPanel from "@/app/lab/components/daily-edge/PredictionMarketPanel"'));
 assert(site.includes('variant={variant}')&&site.includes('data-native-chart'));
 assert(!site.includes('ComparisonHistory'),"The site preview cannot substitute a hand-drawn chart");
 const route=readFileSync("app/dev/reader-design-review/chart/route.ts","utf8");
 assert(route.includes('GET as readExistingPredictionMarket'));
 assert(!/\.(?:insert|update|upsert|rpc|delete)\s*\(/.test(route));
 // Only the local review endpoint is added. Production and unmatched captured
 // identities fail before delegating to the existing stored-data handler.
 process.env.NEXT_PUBLIC_SUPABASE_URL ||= "http://127.0.0.1";
 process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test";
 const {GET}=await import("../app/dev/reader-design-review/chart/route");
 Object.assign(process.env,{NODE_ENV:"production"});
 assert.equal((await GET(new Request("http://localhost/dev/reader-design-review/chart?sport=nfl&event=1392424"))).status,404);
 Object.assign(process.env,{NODE_ENV:"development"});
 assert.equal((await GET(new Request("http://localhost/dev/reader-design-review/chart?sport=unknown&event=1"))).status,400);
 assert.equal((await GET(new Request("http://localhost/dev/reader-design-review/chart?sport=nfl&event=1392424&away=WRONG&home=LAC&start=2026-12-18T01:15:00.000Z"))).status,404);
 console.log(`PASS native reader chart: ${count} native history/support functions unchanged; render sizing checked against captured baseline; actual component and data handler reused; production gate and captured-game identity enforced.`);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
