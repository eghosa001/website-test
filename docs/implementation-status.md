# Milestone 1 — foundation preview

- Added Next.js TypeScript application, original responsive CSS and football-core types.
- Added deterministic, clearly labeled fictional fixtures and a separate optional football-data.org evaluation adapter.
- Added date validation, score/status normalization, deduplication, local caching/coalescing, bounded date range and basic process-local throttle.
- Added dashboard filters, competition selector, search, favourites, match details, theme and low-data controls.
- Added unit tests and CI configuration. Passing results must be verified after execution; no production quality score is claimed.

## Deliberate limitations

Working title Matchday; no licensed logos or final brand. No real provider credentials, licensed live data verification, database, globally shared quota coordinator, advanced statistics, deployment, PWA or production readiness yet. The optional football-data.org adapter is an evaluation alternative, not a selection of the final provider. PitchAPI still needs independent testing. CSS is implemented directly for this first slice; the proposed Tailwind/shadcn stack remains a later decision. Dependencies are declared but lockfile generation is pending actual installation. The initial Node runtime is independent of the existing Cloudflare account, and no new Cloudflare resources are created.

## Milestone 2 — persistent ingestion preview

- Milestone 1 CI (dependency installation, tests, type checking and production build) passed and PR #1 merged at 3515366.
- Added local SQLite migration, persistent date snapshots and normalized match rows, ingestion audit records and retention cleanup.
- Web reads are disconnected from upstream requests. Operator-controlled sync and watch commands enforce a shared local database quota, UTC daily reset, minimum interval and cooldown.
- Added tests for quota coordination, successful snapshots, stale data, malformed responses and provider rate limits.

Milestone 2 code is pending its own CI verification. The SQLite implementation is an intermediate local development choice, not D1 or a distributed deployment. No provider token, real match validation, production scheduler or live-site claim. Dates other than today require explicit ingestion. Provider IDs still require stable internal mapping before cross-provider support. Match events, standings and browser verification remain pending.
