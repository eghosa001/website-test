# Matchday — football score platform (working title)

Early development preview of the football-first platform described in [the master plan](docs/development-plan.md). No final brand or hosting decision has been made.

## Run locally

Requires Node.js 22.12+ and npm.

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

The preview uses a bounded process-local cache, request coalescing, throttle and cooldown. These do not guarantee account-wide quotas across instances; the shared ingestion coordinator and persistent store are mandatory before production. The public date range is bounded to +/-30 days. No production deployment or indexing enabled.

## Included

Responsive original dashboard, date navigation, status filters, competition selection, search, local favourites, theme switch, low-data refresh mode, match overview, provider contracts, explicit source/freshness states and unit tests.

## Next gates

Validate PitchAPI and alternatives in actual live matches; establish licensed coverage, quota and delay measurements; add D1 schema and migrations, globally coordinated ingestion, event reconciliation and browser tests. Then build match timelines, lineups, standings and notifications. See [implementation status](docs/implementation-status.md).
