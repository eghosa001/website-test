import { getFeed } from "../../../packages/data-providers/service";
import { dateKey, validDate, shiftDate } from "../../../packages/football-core/model";
export const runtime="nodejs";
export async function GET(request: Request) {
  const today=dateKey(new Date());
  const date=new URL(request.url).searchParams.get("date")??today;
  if(!validDate(date)||date<shiftDate(today,-30)||date>shiftDate(today,30)) return Response.json({error:"Date must be within 30 days of today."},{status:400});
  const feed=await getFeed(date);
  return Response.json(feed,{status:feed.state==="unavailable"?503:200,headers:{"Cache-Control":feed.state==="ok"&&feed.source!=="demo"?"public, max-age=15, s-maxage=30, stale-while-revalidate=30":"no-store"}});
}
