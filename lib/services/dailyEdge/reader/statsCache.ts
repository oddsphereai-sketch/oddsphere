import { unstable_cache } from "next/cache";
/** Shared Data Cache. Only descriptive source facts, never prediction writers. */
export function readerStatsRead<T>(key:string,ttlMs:number,read:()=>Promise<T>):Promise<T>{
 return unstable_cache(read,["member-reader-stats-v1",key],{revalidate:Math.max(30,Math.ceil(ttlMs/1000))})();
}
