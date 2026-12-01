import fs from "node:fs";import {gunzipSync}from "node:zlib";import {createHash}from "node:crypto";
import {fitSourceRelativeMargin}from "../../../lib/research/nba/nbaSourceRelativeMargin";
const[input,output]=process.argv.slice(2);if(!input||!output||fs.existsSync(output))throw Error("usage INPUT NEW_FROZEN_HEAD");
const bytes=fs.readFileSync(input),source=JSON.parse(gunzipSync(bytes).toString());
const frozen={frozenAt:new Date().toISOString(),head:fitSourceRelativeMargin(source.rows,createHash("sha256").update(bytes).digest("hex")),
 candidateEvaluationRead:false,productionWrites:0,providerRequests:0};
fs.writeFileSync(output,JSON.stringify(frozen,null,2),{flag:"wx",mode:0o600});console.log(JSON.stringify(frozen));
