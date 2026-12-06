import type { Match, Status } from "../football-core/model.ts";
const statuses: Record<string,Status> = { SCHEDULED:"scheduled",TIMED:"scheduled",IN_PLAY:"live",LIVE:"live",PAUSED:"half-time",FINISHED:"finished",POSTPONED:"postponed",CANCELLED:"cancelled",SUSPENDED:"suspended",AWARDED:"finished" };
const obj = (v:unknown): Record<string,unknown> => v !== null && typeof v==="object" && !Array.isArray(v) ? v as Record<string,unknown> : {};
const str = (v:unknown): string => typeof v==="string" ? v.trim() : "";
const count = (v:unknown): number|null => typeof v==="number" && Number.isInteger(v) && v>=0 ? v : null;
export function normalizeMatch(raw:unknown): Match|null {
  const m=obj(raw), home=obj(m.homeTeam), away=obj(m.awayTeam), competition=obj(m.competition), area=obj(m.area), score=obj(m.score), full=obj(score.fullTime), regular=obj(score.regularTime);
  const kickoff=str(m.utcDate), h=str(home.shortName)||str(home.name), a=str(away.shortName)||str(away.name), league=str(competition.name);
  if(typeof m.id!=="number" || !Number.isSafeInteger(m.id) || !h || !a || !league || !Number.isFinite(Date.parse(kickoff))) return null;
  const status=statuses[str(m.status)] ?? "unknown", hasScore=!["scheduled","postponed","cancelled","unknown"].includes(status);
  // Use regular time when shootout scoring would otherwise be ambiguous. Never add penalty totals.
  const scores=str(score.duration)==="PENALTY_SHOOTOUT" && count(regular.home)!==null && count(regular.away)!==null ? regular : full;
  return {id:"fd:"+m.id,home:h,away:a,competition:league,country:str(area.name)||"International",kickoff:new Date(kickoff).toISOString(),status,homeScore:hasScore?count(scores.home):null,awayScore:hasScore?count(scores.away):null,minute:status==="live"||status==="half-time"?count(m.minute):null};
}
export function normalizeResponse(raw:unknown): Match[] {
  const root=obj(raw);
  if(!Array.isArray(root.matches)) throw Error("Invalid provider response");
  const matches = root.matches.map(normalizeMatch);
  if(matches.some(m=>m===null)) throw Error("Malformed match record");
  return [...new Map((matches as Match[]).map(m=>[m.id,m])).values()];
}
