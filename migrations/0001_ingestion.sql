-- SQLite-compatible schema. Local Node runtime first; D1 binding and distributed coordination are not implemented.
CREATE TABLE IF NOT EXISTS feed_snapshots (
  source TEXT NOT NULL,
  feed_date TEXT NOT NULL,
  fetched_at INTEGER NOT NULL CHECK(fetched_at >= 0),
  notice TEXT NOT NULL,
  PRIMARY KEY (source, feed_date)
);
CREATE TABLE IF NOT EXISTS matches (
  source TEXT NOT NULL,
  match_id TEXT NOT NULL,
  feed_date TEXT NOT NULL,
  competition TEXT NOT NULL,
  country TEXT NOT NULL,
  home TEXT NOT NULL,
  away TEXT NOT NULL,
  kickoff TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('scheduled','live','half-time','finished','postponed','cancelled','suspended','unknown')),
  home_score INTEGER CHECK(home_score >= 0),
  away_score INTEGER CHECK(away_score >= 0),
  minute INTEGER CHECK(minute >= 0),
  PRIMARY KEY(source, match_id),
  FOREIGN KEY(source,feed_date) REFERENCES feed_snapshots(source,feed_date) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS matches_by_date ON matches(source, feed_date, kickoff);
CREATE TABLE IF NOT EXISTS quota_state (
  source TEXT PRIMARY KEY,
  utc_day TEXT NOT NULL,
  used INTEGER NOT NULL CHECK(used >= 0),
  next_allowed INTEGER NOT NULL,
  paused_until INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  feed_date TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('success','failed','limited')),
  detail TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sync_runs_recent ON sync_runs(finished_at);
