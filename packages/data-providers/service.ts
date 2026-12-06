import type { Feed } from "../football-core/model.ts";
import { validDate } from "../football-core/model.ts";
import { demoFeed } from "./demo.ts";
import { FootballStore, configuredPath } from "../database/store.ts";
const unavailable=(date:string,notice:string):Feed=>({date,source:"football-data.org",state:"unavailable",updatedAt:null,matches:[],notice});
export async function getFeed(date:string):Promise<Feed>{
  if(!validDate(date))throw Error("Invalid date");
  if(process.env.FOOTBALL_DATA_ENABLED!=="true")return demoFeed(date);
  // The public server is read-only: only the separate ingestion process has an upstream credential.
  let store:FootballStore|undefined;
  try{
    store=new FootballStore(configuredPath(),true);
    return store.read(date)??unavailable(date,"No provider snapshot has been collected for this date.");
  }catch{return unavailable(date,"Stored data is not available. The ingestion service may not be initialized.");}
  finally{store?.close();}
}
