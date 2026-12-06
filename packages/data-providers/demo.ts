import type { Feed, Match } from "../football-core/model.ts";
import { dateKey } from "../football-core/model.ts";
const fixtures = [
 ["England","Premier League","Arsenal","Chelsea","16:30", "live",2,1,67],
 ["England","Premier League","Liverpool","Newcastle United","14:00","finished",3,1,null],
 ["England","Premier League","Manchester City","Tottenham","19:00","scheduled",null,null,null],
 ["Spain","La Liga","Barcelona","Sevilla","17:30","half-time",1,0,45],
 ["Spain","La Liga","Real Madrid","Real Sociedad","20:00","scheduled",null,null,null],
 ["Italy","Serie A","Inter Milan","Napoli","18:45","scheduled",null,null,null],
 ["Germany","Bundesliga","Bayern Munich","Borussia Dortmund","15:30","finished",2,2,null],
 ["Nigeria","NPFL","Enyimba","Rivers United","15:00","live",0,0,32],
 ["Nigeria","NPFL","Kano Pillars","Remo Stars","16:00","scheduled",null,null,null],
 ["France","Ligue 1","Paris Saint-Germain","Lyon","20:45","scheduled",null,null,null],
] as const;
export function demoFeed(date: string, now = new Date()): Feed {
  const today = dateKey(now);
  const matches: Match[] = fixtures.map(([country,competition,home,away,time,status,hs,as,minute],i)=>({
    id:"demo:"+date+":"+i,country,competition,home,away,kickoff:new Date(date+"T"+time+":00+01:00").toISOString(),
    status:date > today ? "scheduled" : date < today ? "finished" : status,
    homeScore:date > today || (date === today && status==="scheduled") ? null : hs,
    awayScore:date > today || (date === today && status==="scheduled") ? null : as,
    minute:date===today?minute:null
  }));
  return {date,source:"demo",state:"ok",updatedAt:null,matches,notice:"DEMO — fictional fixtures, scores and timings for interface testing. Not real football results."};
}
