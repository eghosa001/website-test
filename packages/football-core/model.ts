export type Status = "scheduled" | "live" | "half-time" | "finished" | "postponed" | "cancelled" | "suspended" | "unknown";
export type Match = { id: string; competition: string; country: string; home: string; away: string; kickoff: string; status: Status; homeScore: number | null; awayScore: number | null; minute: number | null };
export type Feed = { date: string; source: "demo" | "football-data.org"; state: "ok" | "stale" | "unavailable"; updatedAt: string | null; matches: Match[]; notice: string };
export const dateKey = (date: Date, zone = "Africa/Lagos") => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === value;
}
export function shiftDate(value: string, offset: number): string {
  if (!validDate(value) || !Number.isInteger(offset)) throw Error("Invalid date");
  const d = new Date(value + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0,10);
}
export function filterMatches(matches: Match[], filter: string, query: string, favourites: string[]): Match[] {
  const q = query.trim().toLowerCase();
  return matches.filter(m => (filter === "all" || (filter === "live" && ["live","half-time"].includes(m.status)) || filter === m.status || (filter === "favourites" && favourites.includes(m.id))) && (!q || [m.home,m.away,m.competition,m.country].some(s=>s.toLowerCase().includes(q))));
}
export function groupMatches(matches: Match[]): [string, Match[]][] {
  const groups = new Map<string, Match[]>();
  for (const m of matches) { const key = m.country + " · " + m.competition; const group = groups.get(key) ?? []; group.push(m); groups.set(key,group); }
  return [...groups];
}
export function displayScore(value: number | null): string { return value === null ? "–" : String(value); }
