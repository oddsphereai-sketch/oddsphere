import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import ts from "typescript";
const before=execFileSync("git",["show","3862309f85c5574bd955d7b59c39a40292dd5302:app/page.tsx"],{encoding:"utf8"});
const route=readFileSync("app/page.tsx","utf8"),content=readFileSync("app/components/HomePageContent.tsx","utf8");
const functions=(source:string)=>new Map(ts.createSourceFile("page.tsx",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).statements.filter(ts.isFunctionDeclaration).map(n=>[n.name?.text,n.getText()]));
const current=functions(content),old=functions(before);let unchanged=0;
for(const [name,body]of old){if(name==="DailyEdgePreview"||name==="HomePageContent")continue;assert.equal(name==="HomePage"?functions(route).get(name):current.get(name),body,`${name}: public page helper remains exact`);unchanged++;}
assert.equal(route.slice(route.indexOf("export const revalidate"),route.indexOf("export default")),before.slice(before.indexOf("export const revalidate"),before.indexOf("type FaqItem")),"Public metadata and cache policy remain exact");
assert(!route.includes("export async function HomePageContent"),"Next route files cannot export arbitrary components");
assert(content.includes('process.env.NODE_ENV === "development" ? developmentPreview : undefined'));
assert(readFileSync("app/dev/reader-design-review/home/page.tsx","utf8").includes('process.env.NODE_ENV!=="development")notFound()'));
console.log(`PASS homepage extraction: ${unchanged} helpers, public metadata, cache policy and default composition preserved; reviewed demo injection is development-only.`);
