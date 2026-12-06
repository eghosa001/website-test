# Matchday — football score platform (working title)

Early development preview of the football-first platform described in [the master plan](docs/development-plan.md). No final brand or hosting decision has been made.

## Run locally

Requires Node.js 22.13+ and npm.

~~~sh
npm install
npm run dev
~~~

Open http://localhost:3000. Default mode is **explicitly fictional demo data**, not real fixtures or scores. Team monograms are placeholders, not licensed crests. No paid service or Cloudflare deployment is required.

~~~sh
npm test
npm run typecheck
npm run build
~~~

## Optional provider evaluation

Copy .env.example to .env.local. After confirming football-data.org rights, coverage and plan latency, set FOOTBALL_DATA_ENABLED=true and FOOTBALL_DATA_TOKEN to a server-side credential. The adapter uses the documented v4 matches endpoint and X-Auth-Token header. Never commit the token. Free data may be delayed. Enabling a feed does not certify accuracy or commercial usage rights. Failures return unavailable/stale data, not fake scores.

The website reads a persistent local SQLite snapshot store. Only the separate ingestion command contacts the provider. The database enforces a shared daily quota and minimum interval across processes on the same filesystem. A distributed coordinator and D1 deployment remain production gates. The public date range is bounded to +/-30 days. No production deployment or indexing enabled.

## Included

Responsive original dashboard, date navigation, status filters, competition selection, search, local favourites, theme switch, low-data refresh mode, match overview, provider contracts, explicit source/freshness states and unit tests.

## Next gates

Validate PitchAPI and alternatives in actual live matches; establish licensed coverage, quota and delay measurements; validate D1 migration compatibility, globally coordinated ingestion, event reconciliation and browser tests. Then build match timelines, lineups, standings and notifications. See [implementation status](docs/implementation-status.md).

## Persistent ingestion preview

For authorized local evaluation only, set FOOTBALL_DATA_ENABLED=true in both processes and configure the same FOOTBALL_DB_PATH. Provide FOOTBALL_DATA_TOKEN only to the ingestion process where possible; the web server does not use it.

~~~sh
npm run sync
npm run sync -- 2026-12-06
npm run sync:watch
~~~

The watch command refreshes today's WAT snapshot approximately every 90 seconds; other dates require an explicit operator sync. It is a foreground local process, not a deployed scheduler. Set FOOTBALL_DAILY_BUDGET and FOOTBALL_MIN_INTERVAL_MS to values permitted by your plan; the default budget is 1000 and minimum interval 12 seconds. SQLite protects only processes sharing the same database file. Persistent disk and provider storage rights are required. No new Cloudflare resources have been provisioned. Snapshots older than 180 seconds are visibly stale; future/historical freshness policies will be refined.

## GitHub Pages preview

The static review app reuses the production dashboard and CSS without the database, server routes or provider credentials. It has fictional data and client-side date changes, search, filters, favourites, theme and match selection. The preview uses the /website-test base path. Run npm run build:pages to generate preview/out. The GitHub Pages workflow builds and uploads that directory from main. First-time setup requires Settings > Pages > Source > GitHub Actions if Pages is not enabled. This is a public UI demo, not a live score service.
