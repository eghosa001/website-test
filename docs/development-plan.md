# Football Live Score Website — Development Master Plan

**Repository:** eghosa001/website-test  
**Plan date:** December 6, 2026  
**Status:** Proposed architecture; implementation and provider validation pending.

## 1. Product vision

Build an original, football-first live-score platform inspired by the useful features of Sofascore, FotMob, Flashscore and OneFootball, without copying their branding, proprietary designs or unauthorized data. Start with low-cost infrastructure, expand only after measuring usage, and develop independently testable modules. The platform should support live scores and match clocks, fixtures and historical results, goals/assists/cards/substitutions/VAR, standings, lineups and formations, player profiles and statistics, head-to-head records, live commentary where licensed and available, expected goals (xG), shot maps and advanced statistics, favourite teams and competitions, notifications, original football news and previews, light/dark modes, and an installable PWA. Football comes first; other sports are a later expansion.

## 2. Design and user experience

Study Sofascore's detailed match centre, FotMob's clean presentation, Flashscore's fast competition navigation and OneFootball's news and personalization. Create a distinctive brand and accessible design system with original typography, icons, navigation, spacing, responsive cards and light/dark themes.

Desktop: top navigation (matches, news, competitions, search, user settings); three-column layout with pinned/favourite competitions and countries on the left, date navigation and grouped match list in the centre, and a selected-match summary on the right. Filters: All, Live, Finished, Upcoming. A match row displays clubs, licensed crests where available, score or kickoff time, live minute/status and favourites control. Mobile: single-column feed, collapsible competition groups, bottom navigation, dedicated match centre, tap-friendly controls, compact date picker and low-data mode. Preserve scroll position and avoid layout shifts during live updates. Use skeletons only while loading, explicit empty/error states, and accessible live announcements without overwhelming screen readers.

Illustrative desktop wireframe (not actual scores):

~~~text
+---------------------------------------------------------------------+
| BRAND     Matches   News   Competitions          Search     Account |
+----------------+---------------------------+------------------------+
| Competitions   | <  Today  >               | Match centre           |
| Favourites     | All | Live | FT | Next    | Home 2 : 1 Away        |
| Premier League | PREMIER LEAGUE            | 67' LIVE               |
| Champions Lg   | Home Team           2     | Timeline               |
| La Liga        | Away Team           1     | Possession 62% / 38%   |
| NPFL / AFCON   | Other leagues and games   | Shots, xG, lineups     |
+----------------+---------------------------+------------------------+
~~~

Prioritize speed, low mobile data consumption and reliable operation on weak connections, including Nigerian and other African markets.

## 3. Football data: provider selection and legal review

The most important dependency is accurate, affordable, consistently updated, commercially usable data. Candidate pricing and allowances below reflect the planning discussion dated December 6, 2026; they are provisional, not validated contracts or guarantees. Recheck official pricing, limits, uptime, coverage, attribution, storage and redistribution rights before selecting or paying for any provider.

| Provider | Reported free allowance | Reported paid starting price | Intended use |
|---|---:|---:|---|
| [PitchAPI](https://pitchapi.dev/) | 15,000 requests/day | €4.99/month | First candidate for live and advanced data |
| [API-Football](https://www.api-football.com/) | 100 requests/day | $16/month | Broad coverage and alternative adapter |
| [Football-Data.org](https://www.football-data.org/) | 10 requests/minute | €12/month | Basic scores and fixtures |
| [Sportmonks](https://www.sportmonks.com/football-api/) | Limited free coverage | €29/month | Advanced data candidate |
| [OpenFootball](https://github.com/openfootball) | Public datasets | Free | Historical fixtures/results; not a live feed |

PitchAPI's advertised free plan in the original discussion: 15,000 requests/day, 77 competitions, 44 endpoints; live scores, events, player statistics, xG, shot coordinates, momentum, heatmaps, lineups and head-to-head. Its live snapshot endpoint was reported to have a 60-request/minute limit; streaming was reported as paid. These claims must be checked against current documentation and real responses. Commercial and redistribution claims do not automatically establish upstream rights; verify both the provider's authority and rights for each data type, logos, player photos and competition branding.

**Provider acceptance gate:** test during actual live matches and a busy weekend. Record score and event agreement against independent authorized references, provider lag, event corrections, incomplete fields, supported competitions (especially NPFL/CAF), timezones, pagination, errors, rate-limit headers, costs and support. Confirm permitted cache duration, archival storage, display and commercial redistribution in writing or applicable terms. Record all findings in a provider evaluation report. Do not launch with unverified rights or fabricated data. No reliance on unofficial Sofascore endpoints or prohibited scraping.

## 4. Proposed technical architecture

| Layer | Proposed technology |
|---|---|
| Frontend | Next.js and TypeScript |
| Styling and components | Tailwind CSS, shadcn/ui |
| Hosting | Cloudflare Workers (verify Next.js deployment compatibility) |
| Database | Cloudflare D1 |
| Cache | Cloudflare CDN and suitable live cache |
| Live synchronization | Durable Objects and/or scheduled Workers |
| Real-time delivery | WebSockets or SSE; adaptive polling fallback |
| Client state | TanStack Query |
| Charts | Recharts |
| Football pitch | Custom accessible SVG |
| Authentication | Auth.js or Supabase Auth, evaluate before choosing |
| Notifications | Web Push |
| Analytics | GA4 and PostHog |
| Monitoring | Sentry and operational metrics |
| Testing | Vitest and Playwright |
| CI/CD | GitHub Actions |

~~~mermaid
flowchart TD
    A[Licensed football providers] --> B[Central ingestion engine]
    B --> C[Normalize, validate, deduplicate and enforce quotas]
    C --> D[(D1 permanent records)]
    C --> E[Live cache]
    D --> F[Public website API]
    E --> F
    E --> G[Real-time broadcast]
    F --> H[Desktop, mobile and PWA]
    G --> H
~~~

Never expose provider credentials or call paid external data endpoints directly from visitors' browsers. Fetch once, validate, cache and distribute to all visitors. Keep provider adapters interchangeable, use internal stable identifiers, and store provider IDs in mappings. Distinguish source update time, ingest time and delivery time. Persist only permitted data. Prefer change-based writes and broadcasts. Check Cloudflare plan and account quotas, particularly shared use with other projects; verify compatibility and resource limits before deployment. No assumption of unlimited free scale.

## 5. Live updates and rate-limit management

A per-visitor polling model with 10,000 users refreshing every 15 seconds generates 40,000 upstream calls/minute for one match. A shared ingestion process polling the same match every 15 seconds generates four calls/minute (99.99% fewer upstream requests). This does not eliminate website delivery traffic, which must be separately budgeted.

For per-match endpoints, approximate daily live requests = average concurrent live matches × active hours × 3,600 / interval in seconds. Example: 10 matches × 6 hours × 3,600 / 30 seconds = 7,200 requests/day and 20 requests/minute, before ancillary requests. Bulk endpoints change this calculation and should be preferred when available. Measure actual usage, including retries and detail requests.

| Data type | Proposed refresh target |
|---|---|
| Priority live scores/events | 10–30 seconds |
| Detailed live statistics | 30–60 seconds |
| Lower-priority live matches | 60–120 seconds |
| Starting lineups | Every 5 minutes near kickoff |
| Upcoming fixtures | Every 1–6 hours |
| Standings | After relevant match results |
| Team profiles | Daily or weekly |
| Historical results | After final verification |

These are targets, subject to feed latency, permissions and infrastructure capabilities. Scheduled tasks alone may not support sub-minute frequency; validate the implementation using suitable runtime scheduling, alarms or an authorized streaming feed.

Quota manager requirements:
- Track daily and per-minute usage across all endpoints and workers, respecting provider reset timezone and rate-limit headers.
- Centralize scheduling, enforce concurrency limits, coalesce duplicate requests, and prefer bulk endpoints.
- Prioritize live score/event endpoints over optional detail and background jobs.
- At 80% of daily allowance, reduce nonessential requests; at 95%, reserve remaining quota for essential live updates. Never exceed hard limits.
- Honor Retry-After, use bounded exponential backoff with jitter, circuit breakers, timeout limits and capped retries.
- Suspend or reduce polling when no matches are live; use fixtures to schedule work.
- Avoid repeated writes for unchanged snapshots; reconcile event corrections, goal cancellations and final results.
- Fail over only to a validated, mapped and licensed source; never merge inconsistent matches blindly.
- Serve last verified data with visible freshness/stale indicators during failures; never invent scores or present stale data as current.
- Test recovery, duplicates, out-of-order events, clock drift and conflicting results.

## 6. Development sectors

Each sector has independent deliverables, test fixtures and acceptance checks. Data, UI, infrastructure and database work may proceed concurrently once contracts are defined.

| Sector | Work | Deliverable / acceptance |
|---|---|---|
| 01 Project foundation | Initialize monorepo, TypeScript, migrations, environments, CI/CD, secrets and preview deployments | Working preview with passing lint, build and tests |
| 02 Data provider engine | Adapters, validation, normalization, quotas, source health, coverage and freshness | Genuine licensed data flows into database; provider gate passes |
| 03 Design system | Original brand, navigation, scorecards, themes, responsive components | Consistent accessible components on mobile and desktop |
| 04 Live score dashboard | Daily matches, date navigation, live filters, league grouping, automatic updates | Functional homepage with real scores and correct status |
| 05 Match centre | Match clock, goals, cards, substitutions, VAR, score, venue and timeline | Stable match pages that reconcile corrections |
| 06 Lineups and formations | Interactive pitch, starting XI, substitutes, injuries when available | Accurate lineup visualization and missing-data states |
| 07 Advanced statistics | Possession, shots, xG, passing, momentum, heatmaps, player performance | Verified match analysis with source/availability indicators |
| 08 Competition centre | Standings, fixtures, top scorers, form and knockout brackets | Correct competition pages and tie-break rules |
| 09 Club/player profiles | Squads, results, upcoming matches, career and season stats | Searchable profiles and stable URLs |
| 10 Search/personalization | Global search, favourites, pinned leagues, personal feed | Fast search; favourites persist |
| 11 Notifications/PWA | Kickoff, goal and full-time alerts, installability and offline shell | Opt-in, deduplicated notifications and mobile installation |
| 12 Editorial/SEO | Original previews, guides, useful indexed pages, internal links | Quality-gated server-rendered pages and valid sitemaps |
| 13 Administration/monitoring | Provider health, quota dashboard, jobs, corrections and audit logs | Operator dashboard, alerts and recovery runbook |
| 14 QA and launch | Accuracy, accessibility, load, security and real devices | Release only when mandatory gates pass |

## 7. Football visualizations

- **Lineups:** accessible SVG pitch showing positions, shirt numbers, formation and substitutions; click or tap players for match stats. Handle incomplete or late lineups explicitly.
- **Shot maps:** use licensed coordinates and xG if available; distinguish team, shot outcome and probability with color plus non-color indicators. Do not approximate unavailable coordinates.
- **Attacking momentum:** time series from licensed feed or documented calculation from verified event data. Clearly explain methodology and show unavailable data honestly.
- **Match statistics:** compare possession, shots, shots on target, expected goals, corners, big chances, fouls and passing, with numerical labels and proportional bars.
- **Player ratings:** optional future original, transparent position-specific model based on available data. Validate weights, compare performance across positions, disclose limitations and never copy Sofascore's proprietary ratings algorithm.

All visual examples in the original chat were mock data; production charts must be based on verified data or documented calculations.

## 8. Competition coverage priorities

| Region | Target competitions |
|---|---|
| England | Premier League, Championship, FA Cup, EFL Cup |
| Spain | La Liga, Copa del Rey |
| Germany | Bundesliga, DFB-Pokal |
| Italy | Serie A, Coppa Italia |
| France | Ligue 1 |
| Europe | Champions League, Europa League, Conference League |
| Africa | AFCON, CAF Champions League, CAF Confederation Cup |
| Nigeria | NPFL, national team matches |
| International | FIFA World Cup, qualifiers, international friendlies |
| Other | Saudi Pro League, MLS, Portuguese league |

Coverage depends on provider validation and rights. Prioritize top international competitions first and build Nigerian/African coverage as a differentiator only where reliable data exists. Clearly show coverage gaps.

## 9. Database design

| Table | Purpose |
|---|---|
| countries | Countries and regions |
| competitions | Leagues and tournaments |
| seasons | Competition seasons |
| teams | Clubs and national teams |
| players | Player profiles |
| coaches | Manager profiles |
| venues | Stadium information |
| matches | Fixtures, results, timestamps, status and scores |
| match_events | Goals, cards, substitutions, corrections |
| match_statistics | Team statistics |
| lineups | Starting XI and substitutes |
| player_match_stats | Individual performance |
| shots | Coordinates and xG |
| standings | Tables |
| player_transfers | Transfer history |
| provider_mappings | Source IDs mapped to internal IDs |
| user_favourites | User club/competition preferences |
| notification_subscriptions | Opt-in push subscriptions |
| sync_jobs | Job state, errors and attempts |
| api_usage | Request counts and quotas |

Use stable internal IDs, unique provider mapping keys, indexes for date/status/competition and team queries, foreign keys, idempotent upserts, schema migrations and controlled data retention. Store kickoff timestamps in UTC, display localized times (Africa/Lagos where selected), and handle postponed/cancelled/abandoned matches, extra time, penalties, aggregate scores and VAR reversals. Separate scores by regulation/extra time/penalty shootout. Store null for unavailable statistics rather than zero. Add source provenance, revision/update timestamps and an event identity strategy. Test migrations and restore procedures.

## 10. Open-source resources

| Repository | Candidate use |
|---|---|
| [openfootball/football.json](https://github.com/openfootball/football.json) | Historical fixtures/results |
| [openfootball/world](https://github.com/openfootball/world) | International datasets |
| [hudl/open-data](https://github.com/hudl/open-data) | Historical event data for research |
| [Zaker237/scoreboardsweb](https://github.com/Zaker237/scoreboardsweb) | Dashboard reference |
| [profilsoftware/open-matchroom](https://github.com/profilsoftware/open-matchroom) | Match centre/admin reference |
| [navj62/sportz](https://github.com/navj62/sportz) | Real-time broadcasting reference |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | UI components |

These are candidates from the original plan, not approved dependencies. Verify availability, activity, licenses, attribution, redistribution permissions, dependencies and security before use. OpenFootball is useful for historical datasets but not a guaranteed real-time feed. Maintain a third-party notices file and do not blindly clone competing products.

## 11. GitHub repository structure

~~~text
website-test/
├── apps/
│   ├── web/
│   └── ingestion-worker/
├── packages/
│   ├── football-core/
│   ├── data-providers/
│   │   ├── pitchapi/
│   │   ├── api-football/
│   │   └── openfootball/
│   ├── database/
│   ├── ui/
│   ├── analytics/
│   └── notifications/
├── migrations/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── provider-contracts/
│   ├── end-to-end/
│   └── load/
├── scripts/
├── docs/
│   ├── architecture.md
│   ├── development-plan.md
│   ├── data-licensing.md
│   └── quality-standards.md
└── .github/
    └── workflows/
~~~

Public repository: keep provider API keys, database credentials and deployment tokens in encrypted GitHub secrets or hosting environment variables. Add .gitignore and .env.example with placeholders, secret scanning and least-privilege CI credentials. Separate dev/staging/production environments, use reviewable branches/PRs, automated checks, reversible migrations and rollback procedures. Never commit private customer data or licensed raw feed dumps unless permitted.

## 12. SEO and editorial

Permanent, canonical URLs:
- /football
- /football/live
- /football/today
- /football/competitions/premier-league
- /football/teams/arsenal
- /football/players/bukayo-saka
- /football/matches/arsenal-chelsea-12345

Use stable IDs with readable slugs, redirects on slug changes, server-rendered essential content, unique useful titles/descriptions, canonical URLs, internal links, relevant accurate structured data, segmented XML sitemaps, Google Search Console, IndexNow and analytics. Keep low-information and duplicate/filter pages out of index; avoid mass creation of empty match/player pages and automated thin articles. Editorial summaries must be original and grounded in verified football events, not hallucinated or copied. Validate indexing and performance independently from the number of pages created.

## 13. Hosting and estimated costs

| Service | Development | Early production |
|---|---|---|
| GitHub | Free | Free |
| Cloudflare hosting | Free within limits | Free or paid |
| Cloudflare database | Free within limits | Free or usage-based |
| PitchAPI | Free candidate | €0–€4.99/month (reported) |
| API-Football alternative | Free testing | $16/month (reported) |
| Analytics | Free tier | Free or usage-based |
| Error monitoring | Free tier | Free or usage-based |
| Domain | Optional initially | Annual registration |

Original planning estimates: $0/month prototype within free allowances; $5–25/month early production, excluding domain, taxes and unexpected overages. These are not commitments. Cloudflare Workers free allowance was reported as 100,000 requests/day, D1 as 5 million rows read and 100,000 rows written/day. Verify current [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) including CPU, storage, Durable Objects, cache behavior and account-wide limits. Website and real-time connection traffic count separately from upstream API requests. Free capacity is not unlimited; benchmark and calculate total consumption before public launch. Check existing shared-account use; avoid disruption to other websites. No additional Oracle VM needed for the proposed initial architecture, subject to validation.

## 14. Monetization

Start with retention, reliability and audience growth. Later evaluate display ads (avoid layout shifts and intrusive placement), premium ad-free browsing and advanced statistics, relevant sponsorships, embeddable score widgets, merchandise affiliate partnerships and premium analytics. Confirm licensing explicitly permits any paid redistribution/widgets before offering them. Add consent/privacy controls where required.

## 15. Quality standards and release gates

| Category | Target |
|---|---|
| Visual quality | 90+/100 using documented design rubric |
| User experience | 90+/100 using documented usability rubric |
| Mobile usability | 90+/100 using real-device tests |
| Data integrity | 99.9% agreement in sampled verified score checks |
| Live delivery | Within 30 seconds of provider availability for priority matches |
| Accessibility | WCAG 2.2 AA target |
| Lighthouse performance | 95+ representative pages |
| Lighthouse SEO | 95+ representative pages |
| LCP | Under 2.5s at p75 |
| INP | Under 200ms at p75 |
| CLS | Under 0.1 |
| Security | No unresolved critical/high-risk findings |
| Availability | 99.9% production target |
| API quota | No uncontrolled exhaustion |

Targets are not achieved results. Define sample sizes, measurement periods and repeatable tests before scoring. Record source latency separately from platform delivery latency. Test peak football weekends, simultaneous goals, postponements, VAR reversals, extra time, penalty shootouts, provider outages, stale data, missing details, poor networks, high concurrent traffic, mobile Safari/Chrome, keyboard and screen readers. Test user authentication, authorization, XSS, injection, public API abuse, notification permission and opt-out, duplicate events, backup/restore and deployment rollback. Monitor real-user web vitals, errors, freshness, upstream lag, cache hit ratios, database reads/writes, queue depth and quota headroom.

## 16. Milestones

| Milestone | Deliverable | Dependencies |
|---|---|---|
| M1 | Verified football data provider | Actual match and licensing tests |
| M2 | Premium responsive UI | Design system |
| M3 | Working live scores and fixtures | M1 + M2 |
| M4 | Complete match centre | M3 |
| M5 | Competition, club and player pages | Database expansion |
| M6 | Advanced match analysis | Verified detailed data |
| M7 | Notifications and personalization | Stable live engine |
| M8 | SEO, administration and monitoring | Functional platform |
| M9 | Full production QA | Critical modules |
| M10 | Public launch | All mandatory gates passed |

Keep work in small independently testable pull requests with documented acceptance criteria, screenshots where relevant, automated test results and honest progress evidence. No arbitrary quality scores or launch claims without verification.

## 17. Competitive differentiation

Exceptional speed on poor connections; strong Nigerian and African football coverage where licensed/reliable; low-data browsing mode; clean distraction-free live scores; intelligent match summaries based strictly on verified events; fast customizable goal notifications. Expand beyond football only after the core product is stable and there is demonstrated demand.

## 18. First development milestone

- [ ] Initialize the production-oriented repository architecture and preview deployment.
- [ ] Test PitchAPI and alternative providers against real matches; verify coverage, freshness, licensing and costs.
- [ ] Define the normalized football schema and central quota management contracts.
- [ ] Build the premium responsive homepage using explicitly labeled test fixtures.
- [ ] Connect verified genuine football scores and confirm automatic updates, corrections and failure handling.

Recommended starting stack: Next.js + Cloudflare + D1 + replaceable provider adapters, targeting zero monthly development costs within actual quotas. The data provider remains the most important unresolved dependency. No purchase, deployment, implementation, provider approval or quality certification is implied by this plan. Brand, final host, authentication provider and final data contract remain decisions to validate.
