import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Feed, Match } from "../football-core/model.ts";
import { validDate } from "../football-core/model.ts";
const SOURCE="football-data.org";
const SCHEMA=readFileSync(resolve(process.cwd(),"migrations/0001_ingestion.sql"),"utf8");
export function configuredPath(){return resolve(process.env.FOOTBALL_DB_PATH||"./data/football.sqlite");}
export class FootballStore {
  private db: DatabaseSync;
  constructor(path:string, readOnly=false){
    if(path!==":memory:"&&!readOnly)mkdirSync(dirname(path),{recursive:true});
    this.db=new DatabaseSync(path,{readOnly});
    this.db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;");
    if(!readOnly){this.db.exec("PRAGMA journal_mode=WAL;");this.db.exec(SCHEMA);}
  }
  close(){this.db.close();}
  private transaction<T>(fn:()=>T):T{
    this.db.exec("BEGIN IMMEDIATE");
    try{const value=fn();this.db.exec("COMMIT");return value;}
    catch(e){this.db.exec("ROLLBACK");throw e;}
  }
  reserve(now:number,budget:number,interval:number):boolean{
    if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(budget)||budget<1||!Number.isSafeInteger(interval)||interval<1000)throw Error("Invalid quota configuration");
    const day=new Date(now).toISOString().slice(0,10);
    return this.transaction(()=>{
      const r=this.db.prepare("SELECT * FROM quota_state WHERE source=?").get(SOURCE) as {utc_day:string;used:number;next_allowed:number;paused_until:number}|undefined;
      const used=r?.utc_day===day?r.used:0;
      if(used>=budget||now<(r?.next_allowed??0)||now<(r?.paused_until??0))return false;
      this.db.prepare("INSERT INTO quota_state(source,utc_day,used,next_allowed,paused_until) VALUES(?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET utc_day=excluded.utc_day,used=excluded.used,next_allowed=excluded.next_allowed").run(SOURCE,day,used+1,now+interval,r?.paused_until??0);
      return true;
    });
  }
  pause(until:number){this.db.prepare("UPDATE quota_state SET paused_until=max(paused_until,?) WHERE source=?").run(until,SOURCE);}
  write(feed:Feed,now:number){
    if(feed.source!==SOURCE||feed.state!=="ok"||!validDate(feed.date)||!Number.isSafeInteger(now))throw Error("Only valid provider snapshots may be stored");
    this.transaction(()=>{
      const old=this.db.prepare("SELECT fetched_at FROM feed_snapshots WHERE source=? AND feed_date=?").get(SOURCE,feed.date) as {fetched_at:number}|undefined;
      if(old&&old.fetched_at>now)return;
      this.db.prepare("INSERT INTO feed_snapshots VALUES(?,?,?,?) ON CONFLICT(source,feed_date) DO UPDATE SET fetched_at=excluded.fetched_at,notice=excluded.notice").run(SOURCE,feed.date,now,feed.notice);
      // Upsert changes and remove matches no longer present in this complete date snapshot.
      const put=this.db.prepare("INSERT INTO matches VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source,match_id) DO UPDATE SET feed_date=excluded.feed_date,competition=excluded.competition,country=excluded.country,home=excluded.home,away=excluded.away,kickoff=excluded.kickoff,status=excluded.status,home_score=excluded.home_score,away_score=excluded.away_score,minute=excluded.minute");
      const ids=new Set(feed.matches.map(m=>m.id));
      const current=this.db.prepare("SELECT match_id FROM matches WHERE source=? AND feed_date=?").all(SOURCE,feed.date) as {match_id:string}[];
      const remove=this.db.prepare("DELETE FROM matches WHERE source=? AND match_id=? AND feed_date=?");
      for(const r of current)if(!ids.has(r.match_id))remove.run(SOURCE,r.match_id,feed.date);
      for(const m of feed.matches)put.run(SOURCE,m.id,feed.date,m.competition,m.country,m.home,m.away,m.kickoff,m.status,m.homeScore,m.awayScore,m.minute);
    });
  }
  read(date:string,now=Date.now(),ttl=180_000):Feed|null{
    if(!validDate(date))throw Error("Invalid date");
    // Read metadata and rows in one consistent snapshot.
    this.db.exec("BEGIN");
    try{
      const snapshot=this.db.prepare("SELECT fetched_at,notice FROM feed_snapshots WHERE source=? AND feed_date=?").get(SOURCE,date) as {fetched_at:number;notice:string}|undefined;
      if(!snapshot){this.db.exec("COMMIT");return null;}
      const rows=this.db.prepare("SELECT match_id AS id,competition,country,home,away,kickoff,status,home_score AS homeScore,away_score AS awayScore,minute FROM matches WHERE source=? AND feed_date=? ORDER BY kickoff,match_id").all(SOURCE,date) as unknown as Match[];
      this.db.exec("COMMIT");
      const stale=now-snapshot.fetched_at>ttl;
      return {date,source:SOURCE,state:stale?"stale":"ok",updatedAt:new Date(snapshot.fetched_at).toISOString(),matches:rows,notice:stale?"Last stored provider snapshot; refresh overdue.":snapshot.notice};
    }catch(e){this.db.exec("ROLLBACK");throw e;}
  }
  record(date:string,started:number,finished:number,outcome:"success"|"failed"|"limited",detail:string){
    this.db.prepare("INSERT INTO sync_runs(source,feed_date,started_at,finished_at,outcome,detail) VALUES(?,?,?,?,?,?)").run(SOURCE,date,started,finished,outcome,detail.slice(0,240));
  }
  prune(beforeDate:string,beforeTime:number){
    this.transaction(()=>{
      this.db.prepare("DELETE FROM feed_snapshots WHERE source=? AND feed_date<?").run(SOURCE,beforeDate);
      this.db.prepare("DELETE FROM sync_runs WHERE finished_at<?").run(beforeTime);
    });
  }
}
