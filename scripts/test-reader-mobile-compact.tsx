import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import Module,{createRequire} from "node:module";
import {dirname,resolve} from "node:path";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ts from "typescript";
const base="02b516f970a1214e496dfef184536046d64084bd";
const extensions=(Module as unknown as {_extensions:Record<string,(m:{exports:unknown})=>void>})._extensions;
extensions[".css"]=m=>{m.exports={__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})}};
function compile<P>(path:string,source:string,expose:string[]=[]):Record<string,React.ComponentType<P>> {
 const virtual=resolve(dirname(path),"__mobile_reader_parity.tsx");
 const js=ts.transpileModule(source+(expose.length?`\nexport {${expose.join(",")}};`:""),{fileName:virtual,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const result={exports:{}};
 new Function("require","module","exports","__filename","__dirname",js)(createRequire(virtual),result,result.exports,virtual,dirname(virtual));
 return result.exports;
}
async function main(){
 const originalFetch=globalThis.fetch;let requests=0;globalThis.fetch=async()=>{requests++;throw Error("Presentation parity must never fetch or write data")};
 try{
  const {MARKETING_DEMO_SPORTS,marketingDemoPreview,marketingDemoSample}=await import("../app/lab/components/daily-edge/reader/marketingDemoData");
  const bodyPath="app/lab/components/daily-edge/reader/ReaderBody.tsx",nativePath="app/dev/experience-preview/ActualDailyEdgePreview.tsx";
  type BodyProps=React.ComponentProps<typeof import("../app/lab/components/daily-edge/reader/ReaderBody").ReaderBody>;
  type StripProps={game:BodyProps["sample"]["game"];sport:BodyProps["sample"]["game"]["sport"];active:"moneyline"|"total"|"first_inning";setActive:()=>void;gradeLabels:boolean;compact?:boolean};
  // Exercise the actual initialization expression, including a saved game-and-market URL.
  const nativeSource=readFileSync(nativePath,"utf8"),ast=ts.createSourceFile(nativePath,nativeSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  let initializer="";
  const visit=(node:ts.Node)=>{if(ts.isVariableDeclaration(node)&&ts.isArrayBindingPattern(node.name)&&node.initializer&&ts.isCallExpression(node.initializer)){const first=node.name.elements[0];if(first&&ts.isBindingElement(first)&&first.name.getText(ast)==="mobileSheetOpen")initializer=node.initializer.arguments[0].getText(ast)}ts.forEachChild(node,visit)};
  visit(ast);assert(initializer,"Test the production phone-sheet initialization");
  const opens=new Function("initialReaderRequested","autoOpenMobile","readerPresentation",`return ${initializer}`);
  for(const requested of [false,true])assert.equal(opens(requested,false,{autoOpenMobile:false}),false,"Tap-only phone readers stay closed even for saved game URLs");
  assert.equal(opens(true,false,undefined),true,"Legacy URL behavior remains available outside the new member presentation");
  assert.equal(opens(false,true,{autoOpenMobile:true}),true,"Explicit demo/review opt-in remains supported");
  const Before=compile<BodyProps>(bodyPath,execFileSync("git",["show",`${base}:${bodyPath}`],{encoding:"utf8"})).ReaderBody;
  const After=compile<BodyProps>(bodyPath,readFileSync(bodyPath,"utf8")).ReaderBody;
  const nativeBefore=compile<StripProps>(nativePath,execFileSync("git",["show",`${base}:${nativePath}`],{encoding:"utf8"}),["MarketStrip"]);
  const nativeAfter=compile<StripProps>(nativePath,readFileSync(nativePath,"utf8"),["MarketStrip"]);
  const OldStrip=nativeBefore.MarketStrip,NewStrip=nativeAfter.MarketStrip;
  let views=0;
  for(const sport of MARKETING_DEMO_SPORTS){
   const preview=marketingDemoPreview(sport),game=preview.snapshot.games[0],frozen=JSON.stringify(game);
   for(const key of ["moneyline","total","first_inning"] as const){
    const sample=marketingDemoSample(game,sport,preview.snapshot.as_of,key),props={sample,sport,marketKey:key,illustrative:true};
    assert.equal(renderToStaticMarkup(<After {...props} variant="desktop"/>),renderToStaticMarkup(<Before {...props} variant="desktop"/>),`${sport}/${key}: exact production desktop HTML`);
    const mobile=renderToStaticMarkup(<After {...props} variant="mobile"/>);
    assert(mobile.includes("mobileReaderBody"));
    assert(mobile.indexOf('aria-label="Reader sections"')<mobile.indexOf('role="tabpanel"'));
    assert(mobile.indexOf('aria-label="Reader sections"')<mobile.indexOf('Evaluated price'),`${sport}/${key}: tabs precede the selected-read summary on phones`);
    const stripProps={game,sport:game.sport,active:key,setActive:()=>{},gradeLabels:true};
    assert.equal(renderToStaticMarkup(<NewStrip {...stripProps}/>),renderToStaticMarkup(<OldStrip {...stripProps}/>),`${sport}/${key}: desktop prediction strip unchanged`);
    const compact=renderToStaticMarkup(<NewStrip {...stripProps} compact/>);
    assert.equal((compact.match(/role="tab"/g)??[]).length,3);
    assert.equal((compact.match(/aria-selected="true"/g)??[]).length,1);
    assert.equal((compact.match(/data-verdict=/g)??[]).length,3,"Compact cards retain every authoritative grade and selected state");
    views++;
   }
   assert.equal(JSON.stringify(game),frozen,"Rendering never rewrites a forecast, grade or stored record");
  }
  assert.equal(requests,0);console.log(`PASS mobile reader: ${views} sport/category views, exact desktop body and prediction-strip parity, mobile navigation order, compact grade/selection retention, immutable fixtures and zero network.`);
 }finally{globalThis.fetch=originalFetch}
}
main().catch(error=>{console.error(error);process.exitCode=1});
