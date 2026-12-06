import { dateKey } from "../packages/football-core/model";
import { getFeed } from "../packages/data-providers/service";
import Dashboard from "./dashboard";
export const dynamic="force-dynamic";
export default async function Page(){const today=dateKey(new Date());const feed=await getFeed(today);return <Dashboard initial={feed} today={today}/>;}
