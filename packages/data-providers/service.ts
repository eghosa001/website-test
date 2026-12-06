import type { Feed } from "../football-core/model.ts";
import { dateKey, shiftDate, validDate } from "../football-core/model.ts";
import { demoFeed } from "./demo.ts";
import { normalizeResponse } from "./football-data.ts";
const cache = new Map<string,{ feed:Feed; expires:number }>();
const pending = new Map<string,Promise<Feed>>();
let nextAllowed = 0;
let pauseUntil = 0;
const empty=(date:string,notice:string): Feed=>({date,source:"football-data.org",state:"unavailable",updatedAt:null,matches:[],notice});
export async function getFeed(date:string):Promise<Feed>{
  if(!validDate(date)) throw Error("Invalid date");
  if(process.env.FOOTBALL_DATA_ENABLED!=="true") return demoFeed(date);
  const token=process.env.FOOTBALL_DATA_TOKEN;
  if(!token) return empty(date,"Provider enabled but no server credential is configured.");
  const now=Date.now(), old=cache.get(date);
  if(old && old.expires>now) return old.feed;
  const existing=pending.get(date); if(existing) return existing;
  const fallback=(notice:string):Feed=>old?{...old.feed,state:"stale",notice}:empty(date,notice);
  if(now<nextAllowed || now<pauseUntil) return fallback("Provider refresh temporarily limited; retry shortly.");
  // Process-local throttle only. A shared quota coordinator is required before production scale.
  nextAllowed=now+12_000;
  const job=(async()=>{
    try {
      const url=new URL("https://api.football-data.org/v4/matches");
      // Expand to adjacent UTC days, then filter in the chosen timezone.
      url.searchParams.set("dateFrom",shiftDate(date,-1)); url.searchParams.set("dateTo",shiftDate(date,1));
      const response=await fetch(url,{headers:{"X-Auth-Token":token},cache:"no-store",signal:AbortSignal.timeout(8000)});
      if(!response.ok){
        if(response.status===429){const raw=response.headers.get("retry-after");const seconds=raw===null?60:Number(raw);const delay=Number.isFinite(seconds)?seconds*1000:Date.parse(raw!)-Date.now();pauseUntil=Date.now()+Math.max(60_000,Number.isFinite(delay)?delay:60_000);}
        else pauseUntil=Date.now()+30_000;
        return fallback("Provider temporarily unavailable ("+response.status+").");
      }
      const matches=normalizeResponse(await response.json()).filter(m=>dateKey(new Date(m.kickoff))===date);
      const feed:Feed={date,source:"football-data.org",state:"ok",updatedAt:new Date().toISOString(),matches,notice:"Provider data; score freshness and coverage depend on your plan. Match times shown in WAT."};
      cache.set(date,{feed,expires:Date.now()+60_000});
      if(cache.size>32) cache.delete(cache.keys().next().value!);
      return feed;
    }catch{pauseUntil=Date.now()+30_000;return fallback("Provider connection unavailable.");}
    finally{pending.delete(date);}
  })();
  pending.set(date,job);return job;
}
