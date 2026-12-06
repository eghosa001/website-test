# Milestone 1 — foundation preview

- Added Next.js TypeScript application, original responsive CSS and football-core types.
- Added deterministic, clearly labeled fictional fixtures and a separate optional football-data.org evaluation adapter.
- Added date validation, score/status normalization, deduplication, local caching/coalescing, bounded date range and basic process-local throttle.
- Added dashboard filters, competition selector, search, favourites, match details, theme and low-data controls.
- Added unit tests and CI configuration. Passing results must be verified after execution; no production quality score is claimed.

## Deliberate limitations

Working title Matchday; no licensed logos or final brand. No real provider credentials, licensed live data verification, database, globally shared quota coordinator, advanced statistics, deployment, PWA or production readiness yet. The optional football-data.org adapter is an evaluation alternative, not a selection of the final provider. PitchAPI still needs independent testing. CSS is implemented directly for this first slice; the proposed Tailwind/shadcn stack remains a later decision. Dependencies are declared but lockfile generation is pending actual installation. The initial Node runtime is independent of the existing Cloudflare account, and no new Cloudflare resources are created.
