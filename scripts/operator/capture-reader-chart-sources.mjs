/** Read-only local chart capture. No provider, writer, RPC or model calls. */
import {createClient} from '@supabase/supabase-js';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const output='ops-local/learning-lab/reader-design-review-20261220';
const readOnlyFetch=(input,init)=>{
  const method=(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase();
  if(!['GET','HEAD'].includes(method))throw new Error(`Chart review rejects ${method}`);
  return fetch(input,init);
};
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{global:{fetch:readOnlyFetch},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
await mkdir(output,{recursive:true});
const sports=process.argv.slice(2).length?process.argv.slice(2):['nfl','cfb','nba','cbb','nhl','soccer','ucl'];
for(const sport of sports){
  if(!['nfl','cfb','nba','cbb','nhl','soccer','ucl'].includes(sport))throw new Error('Unsupported review sport');
  const {data,error}=await db.from('lab_response_snapshots').select('snapshot_key,generated_at,payload').like('snapshot_key',`daily-edge::prediction-market%::${sport}::%`).order('generated_at',{ascending:false}).limit(16);
  if(error)throw new Error(error.message);
  const capture={sport,retrievedAt:new Date().toISOString(),rows:data,payloadSha256:createHash('sha256').update(JSON.stringify(data)).digest('hex')};
  await writeFile(`${output}/site-${sport}-chart-sources.json`,JSON.stringify(capture));
  console.log(JSON.stringify({sport,sources:data.map(row=>({key:row.snapshot_key,generatedAt:row.generated_at}))}));
}
