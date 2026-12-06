import { FootballStore,configuredPath } from "../packages/database/store.ts";
import { syncDate } from "../packages/data-providers/ingestion.ts";
import { dateKey,shiftDate,validDate } from "../packages/football-core/model.ts";
const args=process.argv.slice(2);
const watch=args.includes("--watch"), requested=args.find(a=>!a.startsWith("--"));
if(args.some(a=>a.startsWith("--")&&a!=="--watch")||args.filter(a=>!a.startsWith("--")).length>1||requested&&(!validDate(requested)||watch))throw Error("Use npm run sync -- [YYYY-MM-DD] or npm run sync:watch");
if(process.env.FOOTBALL_DATA_ENABLED!=="true"||!process.env.FOOTBALL_DATA_TOKEN)throw Error("Provider is disabled or no ingestion credential configured.");
const budget=Number(process.env.FOOTBALL_DAILY_BUDGET??1000),interval=Number(process.env.FOOTBALL_MIN_INTERVAL_MS??12000);
if(!Number.isSafeInteger(budget)||budget<1||!Number.isSafeInteger(interval)||interval<12000)throw Error("Invalid budget or interval (minimum interval 12000ms).");
const store=new FootballStore(configuredPath());
let stopped=false;const stop=()=>{stopped=true;};process.on("SIGINT",stop);process.on("SIGTERM",stop);
const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
try{
  do{
    const today=dateKey(new Date());
    const date=requested??today;
    if(date<shiftDate(today,-30)||date>shiftDate(today,30))throw Error("Date outside supported range.");
    const result=await syncDate(store,date,{token:process.env.FOOTBALL_DATA_TOKEN,budget,interval});
    console.log(new Date().toISOString(),date,result.outcome,result.detail);
    if(!watch&&result.outcome!=="success")process.exitCode=1;
    store.prune(shiftDate(today,-31),Date.now()-7*86400000);
    // Only today's data is watched. Historical/upcoming dates are ingested on demand by operators.
    if(watch&&!stopped)await sleep(90_000);
  }while(watch&&!stopped);
}finally{store.close();}
