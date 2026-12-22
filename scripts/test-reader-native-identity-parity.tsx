import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import Module,{createRequire} from "node:module";
import {dirname,resolve} from "node:path";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";
import type {DailyEdgeGameDto} from "../app/lab/lib/labTypes";
import type {Sport} from "../lib/types/domain/Sport";

const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
const path="app/dev/experience-preview/ActualDailyEdgePreview.tsx";
const base="3862309f85c5574bd955d7b59c39a40292dd5302";
const names=["ReaderHeader","CompactMatchupIdentity","MobileReaderMatchup"] as const;
type IdentityProps={game:DailyEdgeGameDto;sport:Sport;brandedTeams?:boolean};
type Exports={ReaderHeader:React.ComponentType<IdentityProps&{market:DailyEdgeGameDto["markets"]["moneyline"];index:number;total:number}>;CompactMatchupIdentity:React.ComponentType<IdentityProps>;MobileReaderMatchup:React.ComponentType<IdentityProps>};
/** Compile both real revisions in memory; never replace a shared checkout file. */
function components(source:string,revision:string):Exports {
 const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const exported=new Set(ast.statements.filter(ts.isFunctionDeclaration).filter(n=>n.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)).map(n=>n.name?.text));
 const expose=names.filter(name=>!exported.has(name));
 const virtualPath=resolve(dirname(path),`__reader_parity_${revision}.tsx`);
 const js=ts.transpileModule(source+`\nexport {${expose.join(",")}};`,{fileName:virtualPath,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const result={exports:{}};
 new Function("require","module","exports","__filename","__dirname",js)(createRequire(virtualPath),result,result.exports,virtualPath,dirname(virtualPath));
 return result.exports as Exports;
}
const originalFetch=globalThis.fetch;let requests=0;
globalThis.fetch=async()=>{requests++;throw Error("Network forbidden in native identity parity test")};
try {
 const prior=components(execFileSync("git",["show",`${base}:${path}`],{encoding:"utf8"}),"base");
 const current=components(readFileSync(path,"utf8"),"current");
 const cases=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/card-baseline-before-simplify.json","utf8")) as Array<{sport:Sport;game:DailyEdgeGameDto}>;
 const cfb=JSON.parse(readFileSync("ops-local/learning-lab/reader-design-review-20261220/cfb-stored.json","utf8"));
 cases.push({sport:"cfb",game:(cfb.payload.fixture?.snapshot??cfb.payload).games[0]});
 const frozen=JSON.stringify(cases);
 for(const {sport,game} of cases){
  const props={game,sport,market:game.markets.moneyline,index:0,total:1};
  for(const name of names){
   const Before=prior[name],After=current[name];
   const expected=renderToStaticMarkup(<Before {...props}/>);
   assert.equal(renderToStaticMarkup(<After {...props}/>),expected,`${sport}/${name}: default HTML matches the exact production base`);
   assert.equal(renderToStaticMarkup(<After {...props} brandedTeams={false}/>),expected,`${sport}/${name}: explicit opt-out matches the production base`);
  }
  const NewHeader=current.ReaderHeader,NewMobile=current.MobileReaderMatchup;
  for(const html of [renderToStaticMarkup(<NewHeader {...props} brandedTeams/>),renderToStaticMarkup(<NewMobile {...props} brandedTeams/>)])assert.equal((html.match(/<img /g)??[]).length,2,`${sport}: approved header identity includes both logos`);
 }
 assert.equal(JSON.stringify(cases),frozen,"Identity rendering cannot rewrite original stored fields");
 assert.equal(requests,0);
 console.log(`PASS native identity parity: ${cases.length*names.length} exact production-base header/identity comparisons, explicit opt-outs, both new reader logos and immutable DTOs; zero network requests.`);
} finally {globalThis.fetch=originalFetch}
