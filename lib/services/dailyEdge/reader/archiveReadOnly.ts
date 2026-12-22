import {AsyncLocalStorage} from "node:async_hooks";
const scope=new AsyncLocalStorage<boolean>();
let installed=false;
/** Older native archives may only read stored database rows, never a paid feed or writer. */
export async function withDatabaseArchiveReads<T>(read:()=>Promise<T>):Promise<T>{
 const origin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
 if(!installed){
  const original=globalThis.fetch;
  globalThis.fetch=(input,init)=>{
   if(scope.getStore()){
    const request=input instanceof Request?input:null,url=new URL(request?.url??String(input));
    const method=(init?.method??request?.method??"GET").toUpperCase();
    if(url.origin!==origin||!["GET","HEAD"].includes(method))throw Error("Archive review permits database SELECT requests only");
   }
   return original(input,init);
  };installed=true;
 }
 return scope.run(true,read);
}
