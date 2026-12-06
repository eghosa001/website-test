import type { Feed } from "../football-core/model.ts";
import { dateKey,shiftDate,validDate } from "../football-core/model.ts";
import { normalizeResponse } from "./football-data.ts";
import type { FootballStore } from "../database/store.ts";
export type SyncResult={outcome:"success"|"failed"|"limited";detail:string};
export function retryDelay(raw:string|null,now:number):number{
  if(!raw)return 60_000;
  const numeric=Number(raw);
  const delay=Number.isFinite(numeric)?numeric*1000:Date.parse(raw)-now;
  return Math.max(60_000,Number.isFinite(delay)?delay:60_000);
}
export async function syncDate(store:FootballStore,date:string,options:{token:string;budget:number;interval:number;fetcher?:typeof fetch;clock?:()=>number}):Promise<SyncResult>{
  if(!validDate(date)||!options.token)throw Error("Valid date and credential required");
  const clock=options.clock??Date.now, started=clock();
  const finish=(outcome:SyncResult["outcome"],detail:string):SyncResult=>{store.record(date,started,clock(),outcome,detail);return {outcome,detail};};
  if(!store.reserve(started,options.budget,options.interval))return finish("limited","Local quota or cooldown active.");
  try{
    const url=new URL("https://api.football-data.org/v4/matches");
    url.searchParams.set("dateFrom",shiftDate(date,-1));url.searchParams.set("dateTo",shiftDate(date,1));
    const res=await (options.fetcher??fetch)(url,{headers:{"X-Auth-Token":options.token},cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(!res.ok){
      store.pause(clock()+(res.status===429?retryDelay(res.headers.get("retry-after"),clock()):30_000));
      return finish("failed","Provider HTTP "+res.status);
    }
    const matches=normalizeResponse(await res.json()).filter(m=>dateKey(new Date(m.kickoff))===date);
    const feed:Feed={date,source:"football-data.org",state:"ok",updatedAt:new Date(started).toISOString(),matches,notice:"Provider snapshot; coverage and live latency depend on the provider plan."};
    // Use request start as revision time so a slower older request cannot overwrite a newer snapshot.
    store.write(feed,started);
    return finish("success","Stored "+matches.length+" matches.");
  }catch{
    store.pause(clock()+30_000);
    return finish("failed","Provider connection or response validation failed.");
  }
}
