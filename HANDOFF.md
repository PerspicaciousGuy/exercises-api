## Project Overview

ExerciseDB API is a production-grade public exercise catalog API for fitness app developers. Version 1 focuses on public catalog data that client apps can sync and cache locally.

## Current State

Phase 0 is complete. Migrations `001`–`019` are in `supabase/migrations/` and the hosted Supabase project (`https://yfdxihexqcsccoxhgxgm.supabase.co`) is at catalog **v21**. The catalog holds **648 exercises, all active, across all 8 movement patterns** (verified against hosted Supabase on 2026-12-26: push 158, pull 143, squat 111, hinge 97, core 69, gait 39, rotation 23, carry 8; the fixtures are git-excluded, so re-count from the database, not a clone), with the relationship graph fully reciprocal. Every record carries `trackingType`, `optionalEquipment`, `progressionRule`, `jointStress` and `gentlerSwaps`. Phase 3 public catalog read endpoints, Phase 4 sync, and Phase 5 authentication, API keys, tier limits (free 1,000, basic 10,000, pro 100,000, enterprise 1,000,000 requests a day), usage tracking, rate limit headers and premium gating are implemented.

The website, docs and dashboard were redesigned as "search on paper" (shared tokens in `website/.vitepress/theme/design-system.css`). The landing page has a live name search backed by the keyless, capped `GET /public/search` (`src/routes/publicSearch.js`, limiter in `src/middleware/publicSearchLimiter.js`; **`TRUST_PROXY_HOPS=1` must be set on Render** or every visitor shares one per-client limit). The dashboard uses hash URLs (`/#/register`) so it needs no static-host rewrite, keeps its last keys and usage data when switching tabs, and both sites share a `favicon.svg`.

**V2 (graph intelligence) is complete** — three additive read/compute endpoints over the curated graph, none breaking v1: `GET /exercises/{id}/substitutes` (equipment-aware variation filtering), `POST /analyze/coverage` (stateless muscle/pattern coverage of a set), and `GET /exercises/{id}/path?to={id}` (shortest progression chain, BFS). A progression-density curation batch (catalogVersion 6) lifted exercises reachable in a ladder from 71 → 94 to make pathfinding honest, and folded in an equipment-data fix (a generic `machine` slug replacing 11 mistagged `leg-press-machine` records). A whole-API non-UUID-id 500 was fixed at the repository boundary. Deferred to a possible V2.2 (no action pending): computed substitute fallback for exercises with no curated variations; prescriptive coverage recommendations.

Error responses now follow RFC 9457 (`application/problem+json`) across every error path. Success responses keep the existing `{ success, data }` envelope. Deliberate deviations from `agents-guidelines/` are recorded in `docs/conventions.md`, which is no longer loaded via `CLAUDE.md` (it has been empty since commit `aaca3f5`).

Phase 6 provider-neutral billing is implemented with Lemon Squeezy as the first provider: checkout creation, signature-verified webhook ingestion, idempotent delivery handling, tier upgrades on subscription activation, and immediate downgrade to `free` on cancellation, expiry, pause, or payment failure.

Lint is clean. `vitest run` has 304 tests in 43 files and all pass (the catalog tests need the untracked `data/exercises/`, so 12 fail in a fresh clone or worktree). `npm run format:check` fails on pre-existing unformatted `agents-guidelines/**` files — see Known Issues.

Migration `012_add_billing_fields.sql` has been applied to hosted Supabase and verified: six billing columns on `api_users`, both new enums, and `billing_webhook_events` with RLS enabled and a service-role policy. The security advisor reports no new findings.

## Last Action

**Catalog v21: 116 new exercises (532 to 648), gaps found against public Hugging Face datasets** (`sirnino/bodybuilding-exercises`, a copy of free-exercise-db; `Martjn/calisthenics_exercises`; `RafaelJaime/calisthenics_exercises`; used only as checklists of names, every record is our own text). Skipped for licence reasons: RepDB, `natzx94/exercise-api`, `DORTROX`. Five new fixture files: `barbell-olympic-v21.json` (22), `dumbbell-kettlebell-cable-machine-v21.json` (26), `calisthenics-v21.json` (29), `plyometrics-strongman-v21.json` (18), `foam-roll-stretch-v21.json` (21). **New reference data:** equipment `axle-bar`, `gymnastic-rings`, `climbing-rope`, `tire`, `yoke`, `atlas-stone`, `log-bar`, `sandbag`, `keg`, `sledgehammer` (42 to 52); no new muscle. On existing records five aliases were added and links appended (variations +76, progressions +19, regressions +5), so no existing first link moved. The owner was sent `exports/catalog-v21-review.md` and told it to seed all 116; `seed:reference` and `seed:sample` ran (648 exercises, 922 aliases, 2765 muscle links, 733 equipment links, exit 0) and the catalog was exported to `exports/exercise-catalog.json` (`exportedAt` 2026-12-26T05:08:23.612Z; v20 kept as `exercise-catalog-v20.json`). Checked against v20: same 532 ids, names and tracking types, no alias or variation lost, no progression or regression order moved. The v20 fixtures are backed up in `exports/fixtures-backup-v20/`. The v20 and v21 sync notes were pushed to the app's `dev` branch (`37af485`). The app chat was away, so on 2026-12-28 the owner asked this chat to bundle v21 in the app: the export and the new slug mappings (iOS and Android) are on the app's `dev` at `5710388`. 85 Android model tests passed locally; **iOS is not built or tested** because GitHub Actions on the app repo refused to start (payment or spending limit).

Earlier:

**Catalog v20: 37 new exercises (495 to 532), the rest of the reference gaps worth having.** Three new fixture files: `suspension-v20.json` (12), `dumbbell-kettlebell-band-v20.json` (18), `athletic-core-misc-v20.json` (7). No new slug. On existing records only links were appended (variations +36, progressions +6); three empty lists gained a first progression (Single-Leg Hop, Snap-Down, Suspension Push-up). Left out on purpose: grip-width variants, brand names, assessment tests, cardio intervals and one-word equipment duplicates. The owner was sent `exports/catalog-v20-review.md` and told it to seed; `seed:sample` ran (532 exercises, 777 aliases, 2241 muscle links, 601 equipment links, exit 0) and the catalog was exported to `exports/exercise-catalog.json` (`exportedAt` 2026-12-25T12:16:18.934Z; v19 kept as `exercise-catalog-v19.json`). Checked against v19: same 495 ids, names and tracking types, no alias or variation lost, no progression or regression order moved. The v19 fixtures are backed up in `exports/fixtures-backup-v19/`. The Contract section "Catalog v20" and a log line are written in the app repo's sync file. The app logged on 2026-12-23 that it now shows a picture when `media` has one; it made no request, and the catalog stays media-free.

Earlier:

**Catalog v19: 59 new exercises (436 to 495), filling the gaps found against a public reference dataset** (MoveKit's CC BY 4.0 exercise list, used only as a checklist; every record is our own text). Four new fixture files in `data/exercises/`: `neck-tibialis-forearm-v19.json` (7), `legs-glutes-v19.json` (18), `upper-core-v19.json` (16), `athletic-cardio-mobility-v19.json` (18). **New reference data:** muscles `neck` and `tibialis` (21 to 23), equipment `foam-roller`, `wrist-roller`, `arc-trainer`, `versaclimber` (38 to 42), in `data/reference/`. On existing records only links were appended (variations +41, progressions +7, regressions +5; Step-Up gained a first progression, Single-Leg Step-Down), so no existing first link moved. Left out on purpose: Push-Up Plus (already an alias of Scapular Push-up), the suspension trainer set, interval and warm-up variants of cardio, assessment tests, and MET values (curation rules keep energy data out). The owner was sent `exports/catalog-v19-review.md` and told it to seed; `seed:reference` and `seed:sample` then ran (495 exercises, 726 aliases, 2083 muscle links, 559 equipment links, exit 0) and the catalog was exported `exports/exercise-catalog.json` (`exportedAt` 2026-12-21T04:51:43.101Z; v18 kept as `exercise-catalog-v18.json`). Checked against v18: same 436 ids, names, tracking types, no alias lost, no progression or regression order moved. The v18 fixtures are backed up in `exports/fixtures-backup-v18/`. The Contract section "Catalog v19" and a log line were pushed to the app's `dev` branch as `9e7fac6`; the app must map the six new slugs before bundling.

Earlier:

**Database readiness check and monitor (live 2026-11-30, pushed as `2c2eaa6`).**
`GET /health/ready` reads one `categories` row (answer cached 30 s, 5 s timeout)
and returns a `503` `DATABASE_UNAVAILABLE` problem when it cannot. `/health` is
unchanged and stays Render's health check.
`.github/workflows/readiness-monitor.yml` calls the production route hourly with
no secrets. It should lower the risk of an inactivity pause but cannot guarantee
it; limits are in `docs/deployment.md`, "Health checks and monitoring". After the
deploy the live route answered `200` and a manual monitor run passed. The failing
cases were verified only locally, against a fake database.

Also fixed: a non-JSON Supabase error body (an HTML page, say) was read twice, which
lost the HTTP status, so a GET refused with it was retried as a network failure and a
`429` on a write was not retried. `readErrorPayload` now reads the text once.

Earlier:

**Catalog v18: 27 new exercises (409 to 436).** Nine Olympic lifts
(`data/exercises/olympic-lifts.json`) and 18 gym staples, cardio and warm-up drills
(`staple-additions-v18.json`), plus 15 aliases on 14 existing records and reciprocal
links. No new muscle or equipment slug, no rename, no existing first link moved. Four
lists that were empty gained a first link: Dip (harder: Weighted Dip), Push Jerk
(harder: Split Jerk), Clean and Press (harder: Clean and Jerk), Hang Clean (easier:
Clean Pull). Box Jump to Depth Jump was left unlinked on purpose (advanced, high on
knee and ankle). The owner reviewed `exports/catalog-v18-review.md`, then v18 was
seeded and exported (`exports/exercise-catalog.json`, `exportedAt`
2026-11-30T06:03:49.695Z; v17 kept as `exercise-catalog-v17.json`). Checked against
the v17 export: same 409 ids, names and tracking types, no alias lost. The v17
fixtures are backed up in `exports/fixtures-backup-v17/`.

The hosted Supabase project was found **paused** (`INACTIVE`) before seeding, with
`GET /public/search` returning 500 while `/health` still answered ok. It was restored
the same day.

Earlier:

**Catalog v17: progression and regression order (app request 7).** The Frevo coach
suggests the first link as the next step, but links were sorted A-Z, so adding
links in v12-v15 changed some first links (Pull-up started with Clapping Pull-up).
Migration `019_relation_sort_order.sql` (applied to hosted Supabase) adds a nullable
`sort_order` to the three link tables. The seeder writes the fixture array order for
progressions and regressions (`catalogImportPlans.js`), and the mapper, the sync/detail
embeds and `GET /exercises/{id}/progressions|regressions` return it, curated first then
slug (`exerciseMappers.js`, `exerciseQueries.js`); variations stay A-Z. The order of the
39 multi-link records was set by the "smallest step, same equipment" default with seven
documented exceptions, 13 first links changed, posted in `docs/EXERCISES-API-SYNC.md`
(sync repo `28097cb`) before seeding. v16 was seeded and exported with only link order
changed; the app then asked for Plank to start with Hollow Hold, which is a new link, so
v17 added it (Plank progression, reciprocal Hollow Hold regression). v17 is the file to
bundle (`exports/exercise-catalog.json`, `exportedAt` 2026-11-15T13:41:18.889Z; v15 and v16
are kept beside it). 292 tests pass. The app bundled v17; the code and docs were
pushed as `536c9c8`.

Earlier:

Brought the stale docs up to date after the redesign and the public search work.
`README.md`: 409 exercises at catalog v15 (was 224), the `/public/search` section,
`TRUST_PROXY_HOPS`, dashboard hash URLs, a project structure that matches `src/`, the
full scripts list and a rewritten Current Status. `docs/conventions.md`: the
per-IP window exception for `/public/search`. `website/getting-started.md` and
`website/overview.md`: the keyless endpoint and the paid tier limits.
`dashboard/README.md`: hash URLs, the view cache and the page list. Postman
regenerated (32 requests, five public endpoints). Local-only `docs/catalog-plan.md`
current state and progress table updated. Verified: 288 tests pass.

Not done: set `TRUST_PROXY_HOPS=1` on Render; real prices replace the `[PRICE]`
placeholders on the landing page and dashboard; the Catalog v15 handoff to the app
chat in `docs/EXERCISES-API-SYNC.md`.

Earlier (repo audit):

Removed dead code found in a repo audit: `authService.canAccessPremium` (the routes use
`security/premiumAccess.js`), `getRequestContext`, `sessionService.revokeAllSessions`
with `sessionRepository.revokeSessionsForUser` and its lazy proxy, the unused
`found` flag in the pathfinding result, the unused flag/joint-region id maps in
`seedReferenceData`, the unused `SESSION_TTL_DAYS` export, and from `dashboard/`
`session.setUser`, `toggleTheme`, the `inbox` icon, and CSS classes nothing used. Refreshed
`docs/database-schema.md` (migrations `012`–`016`, 23 tables), the repo URLs in `website/`
(`exercisedb-api` → `exercises-api`), and the counts above. Not done: dropping
`api_users.stripe_customer_id`, the unused full-text index from migration `008`, and
untracking `IMPLEMENTATION_PLAN.md` / deleting `dashboard/dist/index.html`.

Earlier:

Updated the **stale docs** — the root `README.md` (the GitHub landing page) and
`website/overview.md` predated V2, the SDK, the completed catalog, and ETag caching.

**`README.md`:**
- Intro now states the catalog is complete (157 exercises, all 8 patterns), the API
  is **live in production** (`https://api.harshitbishnoi.dev`, docs at
  docs.harshitbishnoi.dev), and there's a graph layer + SDK.
- Added **graph-intelligence endpoint examples** (`/related`, `/variations`,
  `/progressions`, `/regressions`, `/substitutes`, `/path`, `/analyze/coverage`) —
  the endpoint list previously stopped at bulk/sync.
- Added the **ETag / `If-None-Match` / `304`** caching note by the rate-limit
  headers.
- Added an **SDK section** (`@exercisedb/sdk`, pointing at `sdk/`).
- Fixed the seed section: it claimed "12 sample exercises" and implied
  `data/exercises/sample-exercises.json` is tracked — corrected to describe the
  **git-excluded** private catalog (one file per pattern batch) and the
  format→validate→seed pipeline.
- Rewrote **Current Status** from the old "Phase 0–5" list to reflect: backend
  complete (Phases 0–6), catalog complete, V2 graph layer, SDK, docs site, ETag
  caching, and the security + load-test pass.

**`website/overview.md`:** the relationships section now links out to the three V2
guides + the graph concept page; the reference-data section now mentions the ETag
caching mechanism.

**Verified:** `npm run build` (in `website/`) passes clean — dead-link checking
confirms the new overview cross-links resolve. Swept all tracked docs: no stale
catalog counts remain; `examples/README.md` was already accurate (all 5 languages
incl. Kotlin). Did not touch the private catalog data, the SDK/guide pages (already
current), or governance docs (`AGENTS.md`/`CLAUDE.md`/`conventions.md`).

Before that: added **conditional-request (ETag) caching to catalog and reference
reads** — the
highest-leverage code-side latency win, following a security/perf review + live load
test (see below).

**`src/middleware/responseCache.js`:** wraps `res.json` on GET responses to set a
strong `ETag` (SHA-256 of the exact serialized body) + `Cache-Control: private,
must-revalidate`, and returns `304 Not Modified` (empty body) when the request's
`If-None-Match` matches. Body-hash ETag = automatic invalidation (any data change
changes the hash). Only 200 GETs are tagged; errors/writes pass through.

**Owner decisions:** `private, must-revalidate` (not public — every read is
API-key-gated, so no shared-CDN caching) + scope = catalog + reference reads (not
sync, which has its own cursor/watermark model). Express's built-in weak ETag was
disabled (`app.set('etag', false)`) so the two don't fight.

**Wiring:** `responseCache()` is mounted in `src/app.js` after the sync router and
before the references/exercises/analysis routers. `/analyze/coverage` (POST) is
skipped by the GET-only guard; `/exercises/{id}/path` (GET) is cached.

**Verified live end to end** (app booted against the real DB): `/exercises`,
`/muscles`, `/exercises/slug/...` each return `200` + strong ETag + the cache-control
header on first hit, then `304` with **0 body bytes** on revalidation with
`If-None-Match`. **212 tests pass** (was 205; +7 cache tests), lint clean. Spec
parses; Postman regenerated (31 requests).

**Files created:** `src/middleware/responseCache.js`, `tests/responseCache.test.js`.
**Modified:** `src/app.js` (disable default etag + mount middleware),
`docs/openapi.yaml` (caching note in `info.description`),
`docs/conventions.md` ("Conditional-request caching" adopted subsection),
`postman/…`, `HANDOFF.md`.

### Security + performance review (preceded this)

Reviewed the live API's real code (no branch diff — all on `main`). **Well-secured:**
no PostgREST injection (`buildTableUrl` uses `URLSearchParams`, which encodes every
filter value), no BOLA (account ops scope on `id` AND `user_id=eq.${authUserId}`,
userId always from `apiConsumer`, never body/params), scrypt+timingSafeEqual
passwords, SHA-256-hashed keys, no login user-enumeration, safe CORS (credentialed
paths get an origin allowlist, public catalog `*` without credentials). **One real
finding, low severity:** the daily-quota counter is read-then-increment-then-upsert
(not atomic), so concurrent requests on one key can slightly exceed quota (TOCTOU).
Fix = a Postgres atomic increment; deferred (soft limit, not a security boundary).

**Live load test** (276 requests, controlled concurrency, throwaway key registered
against prod): **zero errors / zero 5xx even at 25 concurrent** — concurrency
handling is correct and throughput scales (2.8 → 9.7 req/s). But **p50 latency ~2.4s**
— that's the deployment, not the code (cold starts on a scale-to-zero host + a
cross-region Supabase round-trip on every request). The code paths are clean (search
parallelizes via `Promise.all`, no N+1). This ETag work attacks the p50 from the code
side; the rest is operational (warm instance, co-locate API+DB region).

Before that: wrote a **Kotlin & Android quickstart** docs page
(`website/guides/kotlin-android.md`) — prompted by the owner's first real
integration being a Kotlin app. Zero to first-request using **Retrofit + OkHttp +
kotlinx.serialization + coroutines** (the dominant Android stack; owner's choice
over Ktor/plain-JVM), then the `{success,data}` envelope modelling, an auth
interceptor, RFC 9457 error handling, and a V2 substitutes call.

**Deliberately Android-idiomatic, not a duplicate of the existing example.** There
was already a complete, tested plain-JVM Kotlin client at
`examples/kotlin/ExerciseDb.kt` (`java.net.http`, full sync loop) — but that's
JVM/API-34+ and not how Android apps are written. This new page covers the Android
path and **links to** the existing example for the full sync loop rather than
rewriting it. `ExerciseDb.kt` and `examples.md` were left untouched.

**Includes an honest security caveat** (up top + a closing section): an API key
baked into a distributed APK is extractable, so the direct-from-app setup is for
prototypes/internal builds, and production should proxy through the developer's own
backend. Flagged rather than glossed.

**Modified:** `website/.vitepress/config.js` (added "Kotlin & Android" to the Guides
sidebar), `HANDOFF.md`.

**Verified:** `npm run build` (in `website/`) passes clean — dead-link checking
confirms every cross-link resolves, including the in-page `#production-key-handling`
and `/getting-started#errors` anchors; the page renders with the Retrofit code and
anchor present. Did not touch the API, the reference, or the existing examples.

Before that: wrote the **V2 teaching-layer docs** — the narrative/guide pages the
VitePress site was missing for everything V2 added. The auto-generated Scalar API reference
(`<ApiReference />` over `openapi.yaml`) was **kept as-is** (owner's choice: it
never drifts and has a try-it console); the gap was teaching, not reference. The
Stripe/Twilio split — hand-written guides + generated reference.

**5 new pages** (matching the existing second-person, why-and-failure-modes voice):
- `website/concepts/relationship-graph.md` — the graph model: variations (peers)
  vs progressions/regressions (directed ladder), why edges are curated + reciprocal,
  why empty is honest. The conceptual foundation the guides build on.
- `website/guides/finding-substitutes.md` — `/substitutes?equipment=`; the AND-not-OR
  filter gotcha.
- `website/guides/building-a-progression.md` — `/path` + `/progressions`; the three
  honest `null` cases.
- `website/guides/analyzing-coverage.md` — `/analyze/coverage`; reading the report,
  unknown-ids handling.
- `website/guides/using-the-sdk.md` — the `@exercisedb/sdk` client (the SDK had zero
  docs before this).

**Every code example is SDK-first with a raw-HTTP (`curl`) equivalent** in a VitePress
`::: code-group`, and every response JSON was captured from the **live deployed
endpoints** (real slugs/ids/shapes), so samples are copy-paste-correct, not
approximated — the same anti-drift discipline `examples.md` uses.

**Modified:** `website/.vitepress/config.js` — added a "Core Concepts" sidebar group,
folded the 4 guides into "Guides", added a "Guides" nav entry. Reference tab
untouched.

**Verified:** `npm run build` (in `website/`) succeeds — VitePress fails the build on
any dead internal link, and it passed clean, so every `/concepts/...` and
`/guides/...` cross-link resolves and all 5 pages render (confirmed the `code-group`
SDK/curl tabs rendered in the built HTML). Did **not** touch the Scalar reference,
`openapi.yaml`, or the existing narrative pages (getting-started/overview/sync-guide/
examples/architecture) — only cross-linked to them.

Context: the API is **already deployed and working in production** (owner confirmed a
real Kotlin app pulls exercises through it successfully) — so the earlier
deploy-checklist framing is moot; the remaining checklist items (Lemon Squeezy key
rotation, etc.) are the owner's to confirm on the host. A Kotlin/Android SDK is a
plausible future DX step given that first integration was Kotlin, not JS.

Before that: built the **`@exercisedb/sdk` — a typed JavaScript client** for the API,
in `sdk/`. A DX/adoption feature (developers hand-writing fetch calls was the named
growth constraint), scoped to the public catalog + V2 graph read surface. It does
**not** touch the running API server — a self-contained package that can't
destabilise production.

**Approach (decided with the owner):** plain ESM `.js` + JSDoc, **not** TypeScript
source. `tsc` is used only to emit the shipped `.d.ts` from the JSDoc
(`allowJs`/`emitDeclarationOnly`) and to type-check it in CI (`checkJs`). The
`.d.ts` are committed so consumers get types with zero build. Recorded in
`docs/conventions.md` ("The SDK ships TypeScript types without TypeScript source")
and the `typescript-rules.md` row updated — the server stays plain JS; only the SDK
touches TS tooling, and only for types.

**Surface:** `createClient({ apiKey, baseUrl?, fetch? })` →
- `exercises.*` — list, listAll (async-iterator paging), search, get, getBySlug,
  bulk, related, variations, progressions, regressions, substitutes, path
- `analyze.coverage`
- `reference.*` — metadata, muscles, equipment, categories, exerciseFlags,
  jointRegions

Ergonomics: the `{ success, data }` envelope is unwrapped (methods return `data`);
non-2xx throws `ExerciseDBError` carrying the RFC 9457 `code` + `requestId`; zero
runtime deps (native `fetch`, injectable). **Deliberately excluded:**
auth/keys/billing/usage/sync (dashboard flows, not app-code calls).

**Verified:** SDK `typecheck` clean (checkJs + strict caught 6 real type issues
during dev, all fixed), SDK tests 9/9 pass (mocked fetch: auth header, envelope
unwrap, RFC 9457 error mapping, snake_case query mapping, listAll paging, POST
coverage). A throwaway `.ts` consumer file confirmed a TS consumer resolves the full
typed surface (e.g. `movementPattern` as the exact union, `path` as
`Summary[] | null`, `ExerciseDBError.requestId`) — types verified end to end, not
just emitted. Root suite still green (**205 tests** — root Vitest also runs the 9
SDK tests; 196 API + 9 SDK), root lint clean.

**Files created (all under `sdk/`):** `package.json`, `tsconfig.json`,
`index.js`, `src/client.js`, `src/errors.js`, `src/types.js`,
`scripts/clean-types.js` (pre-emit cleanup so `tsc` can rewrite in place),
`test/client.test.js`, `README.md`, plus committed generated `index.d.ts` +
`src/*.d.ts`. **Modified:** root `package.json` (`sdk:test`/`sdk:typecheck`/
`sdk:build` passthrough scripts), `.prettierignore` (`sdk/node_modules/`,
`sdk/**/*.d.ts`), `docs/conventions.md`, `HANDOFF.md`.

**Not done (out of scope, flagged):** the SDK is built and tested but **not
published to npm** — that needs registry credentials and is a separate release
step. Pre-existing `format:check` failures (dashboard, docs, earlier V2 files,
agents-guidelines) are unrelated to the SDK and untouched — see Known Issues.

Before that: built **V2.1 — progression pathfinding** (additive under v1). The progression-density
batch made this honest; the endpoint is now live.

**`GET /exercises/:id/path?to={targetId}`** — the shortest ordered progression chain
from `:id` up to the target, walking the directed progression graph (easier →
harder). Returns exercise summaries, start first, target last. Directed: if the
target is not reachable by progressing (it is easier, or on a different sub-ladder),
`data` is `null` — both exercises exist, there is just no path. `404` if either id is
unknown/malformed (reuses the UUID guard); `400` if `to` is missing.

**Algorithm:** BFS over an in-memory adjacency map. The graph is tiny (69 edges), so
all edges load once per request (`selectAllProgressionEdges`) rather than a recursive
SQL CTE. BFS gives the shortest chain and is cycle-safe via the visited set (verified
the live graph has no 2-cycles, but the guard is unconditional).

**Verified live end to end:**
- `chest-press-machine → barbell-bench-press` returns the real 3-node chain
  `chest-press-machine | dumbbell-bench-press | barbell-bench-press`
- `box-squat → pistol-squat` = `null` (honestly: box-squat's ladder is the barbell
  squat line box→bodyweight→goblet→front→back→overhead; pistol is on the separate
  split-squat line — genuinely unconnected, not a data gap)
- reverse direction (`barbell-bench-press → chest-press-machine`) = `null` (directed)
- same-node = single-element path; missing `?to=` = 400; malformed id = 404

**Files created:** `src/services/pathfindingService.js` (BFS core),
`tests/pathfindingService.test.js` (5 tests: shortest path, same-node, no-path,
cycle-safety, 404). **Modified:** `src/repositories/exerciseQueries.js`
(`selectAllProgressionEdges`; exported `selectExerciseSummaryRowsByIds`),
`src/repositories/exerciseRepository.js` (`getProgressionEdges`,
`getExerciseSummariesByIds` + lazy wrapper), `src/routes/exercises.js` (`/path` route
+ `parseTargetId`, wired `pathfindingService`), `docs/openapi.yaml` (`/path` path +
`PathResponse` schema), `postman/exercisedb-api.postman_collection.json` (31
requests), `HANDOFF.md`.

**Verified:** **196 tests pass** (was 188; +8), lint clean, spec parses (30 paths).

Before that: fixed the **non-UUID id 500 across the whole API** (the bug logged in
Known Issues after the V2 smoke test). `GET /exercises/{id}` and its `/related`, `/variations`,
`/progressions`, `/regressions`, `/substitutes` siblings returned `500` when `{id}`
was not a valid UUID, because the raw id hit a PostgREST filter on a `uuid` column.

**Root-cause fix, one layer:** added `src/utils/ids.js` (`isUuid`) and guarded
`getExerciseById` (malformed id → `null` → the service's existing `requireExercise`
404s it) and `getExercisesByIds` (filters malformed ids out of the `in.(...)`
query). Because every exercise-id service path funnels through `getExerciseById` /
`ensureExerciseExists` first, this one guard covers all the `:id` routes.
`analysisService` was refactored to import the shared `isUuid` (dropping its inline
regex from the V2 fix). No route-layer changes — the fix is uniform at the boundary.

**Verified live end to end:** `GET /exercises/not-a-uuid` and every `:id` sibling now
return **404** (was 500); a well-formed-but-absent UUID also 404s correctly. **188
tests pass** (was 186; +2 repository guard tests), lint clean. Two pre-existing repo
tests used fake non-uuid ids (`exercise-1`) and were updated to real UUIDs — entailed
by the guard, since those ids would now be filtered.

Files: `src/utils/ids.js` (new), `src/repositories/exerciseRepository.js` (guard +
import), `src/services/analysisService.js` (use shared `isUuid`),
`tests/exerciseRepository.test.js` (2 new tests + uuid fixtures), `HANDOFF.md`. No
packages.

Before that: (a) a **progression-density curation batch** that unlocks pathfinding,
folding in an equipment-data fix; then (b) a **live HTTP smoke test** of the V2
endpoints, which caught and fixed a real bug.

### (a) Progression-density batch + equipment fix (`catalogVersion: 6`)

**Seeded, verified live.** Progression edges **50 → 69** (+19), regression edges
50 → 69 (mirrored). Exercises reachable in a progression ladder **71 → 94** (+32%) —
this is what makes pathfinding (V2.1) honest. A real new 3-node ladder was confirmed
live: `chest-press-machine → dumbbell-bench-press → barbell-bench-press`.

**19 progression edges added**, each connecting an isolated machine/band/entry
variant as the lower rung of an *existing* ladder (owner approved the full list):
chest/incline/smith/band press entries → their bench chains; machine/smith/band row
→ row chain; machine/smith/dumbbell/leg-press/hack squat → back-squat; good-morning/
smith-RDL → RDL; seated→lying leg curl; bike/elliptical/rower → assault-bike/ski-erg.
**Deliberately NOT added:** ~180 "shares-a-muscle + harder" candidates the difficulty
query surfaced (e.g. barbell-curl→chin-up, cable-fly→dip, isolation→compound). Those
violate §5 (a progression must be the *same movement* one real step harder), and
adding them would make pathfinding return nonsense.

**Equipment-data fix folded in** (owner chose to fix in this batch): 11 exercises
were mistagged `leg-press-machine` (chest-press-machine, machine-row, machine-
shoulder-press, pec-deck, leg-extension, seated/lying-leg-curl, seated-calf-raise,
hip-abduction/adduction-machine, incline-chest-press-machine). Added a generic
`machine` equipment record (`data/reference/equipment.json`, 30→31 equipment) and
repointed all 11. The 4 genuine leg-press movements (belt-squat, hack-squat,
leg-press, calf-press-leg-press) kept `leg-press-machine`. This also makes the new
`/substitutes` endpoint's equipment filtering accurate.

38 fixture records touched across 10 files, all bumped to `catalogVersion: 6`.
Gates: format (10 files) → validate (157 records, 31 equipment) → reciprocity zero
errors. Live verify: 69/69 edges, 11 tagged `machine`, 4 tagged `leg-press-machine`,
exact match to fixtures.

### (b) Live smoke test — caught and fixed a coverage bug

Booted the app with the route-test auth-bypass against the **real** repository (live
DB), exercising the full HTTP + PostgREST path without a production key. Both V2
endpoints verified end to end:
- `/substitutes` filtering proven: `barbell-bench-press` all-variations = 5;
  filtered `[barbell,bench]` = {close-grip, incline-barbell}; filtered `[dumbbell]`
  = none (dumbbell-bench-press also needs a bench — every-equipment-must-be-present
  logic confirmed).
- `/analyze/coverage` returns correct primary/secondary muscle counts and push/pull
  balance.

**Bug found and fixed:** a non-UUID exercise id (`"ghost-id"`) made PostgREST reject
the whole `in.(...)` query, 500-ing `/analyze/coverage` — the endpoint's own contract
promised such ids land in `unknownExerciseIds`. Root cause: `getExercisesByIds` sends
raw ids into a UUID-column filter. Fixed at the analysis boundary: `analyzeCoverage`
now filters ids to UUID shape, queries only the valid ones, and folds malformed ones
into `unknownExerciseIds`. Added a unit test pinning it. Re-ran the smoke test: the
500 is gone, `unknownExerciseIds: ["ghost-id"]` at status 200. **186 tests pass**
(was 185; +1), lint clean.

**Files modified:** `src/services/analysisService.js` (UUID guard),
`tests/analysisService.test.js` + `tests/graphIntelligenceRoutes.test.js` (UUID
fixtures + new malformed-id test), the private `data/exercises/*.json` (19 edges +
11 repoints, git-excluded), `data/reference/equipment.json` (machine record),
`HANDOFF.md`. No new packages.

Before that: built **V2.0 — graph-intelligence endpoints** (additive under v1, no
breaking changes). Two new read/compute endpoints over the existing curated graph; no new
catalog data, no migrations, no user-data storage.

**1. `GET /exercises/:id/substitutes?equipment=slug1,slug2`** — the exercise's
variations, optionally narrowed to those the caller can perform with the equipment
they list. A variation is kept only if *all* its equipment is available;
equipment-free variations (bodyweight) are always kept. Omit `equipment` → all
variations. Honors premium filtering. Lives in the exercises router, ordered before
`/exercises/:id`.

**2. `POST /analyze/coverage`** body `{ exerciseIds: [...] }` (1–50) — stateless
coverage analysis of a set: primary/secondary muscle counts (sorted), movement-
pattern balance (pushCount = push+squat, pullCount = pull+hinge), distinct primary
muscle-group count, and the ids that did not resolve. Descriptive only — no stored
workout, no recommendations (owner chose "simple, factual"). New `routes/analysis.js`
+ `services/analysisService.js`, mounted after the exercises router.

**Data feasibility was probed live first:** substitutes and coverage are 100% backed
(157/157 exercises have equipment, 0 missing a primary muscle). Progression
*pathfinding* was deliberately NOT built — only 50 progression edges exist and 86/157
exercises are isolated nodes, so "path from A to B" would return "no path" more than
half the time. It is deferred behind a progression-density curation batch, and is the
honest V2.1.

**Files created:** `src/routes/analysis.js`, `src/services/analysisService.js`,
`tests/analysisService.test.js` (4 tests), `tests/graphIntelligenceRoutes.test.js`
(5 tests). **Modified:** `src/repositories/exerciseQueries.js` (two new queries:
`selectMuscleSlugsByExerciseIds`, `selectEquipmentSlugsByExerciseIds`, both using a
PostgREST embed `muscles(slug)` / `equipment(slug)`),
`src/repositories/exerciseRepository.js` (expose both + lazy wrapper),
`src/services/exerciseService.js` (`getSubstitutes`), `src/routes/exercises.js`
(`/substitutes` route + `parseEquipmentList`), `src/app.js` (mount analysis router),
`docs/openapi.yaml` (both paths, `Analysis` tag, `CoverageRequest`/`Coverage`/
`CoverageResponse`/`MuscleCoverageCount`/`CoverageBalance` schemas),
`postman/exercisedb-api.postman_collection.json` (regenerated, 30 requests).

**Verified:** all **185 tests pass** (was 176; +9 new), lint clean. The two new
PostgREST embeds were verified against the **live DB** with a throwaway repository
probe (not just mocked): `barbell-bench-press` resolved primary `chest`, secondary
`front-delts`/`triceps`, equipment `barbell`/`bench` — matching a raw-SQL join.
Probe deleted. OpenAPI parses (29 paths); Postman regenerated.

Before that: production-readiness pass — verified the deployment checklist against the
actual repo and closed the one in-repo drift.

- **Postman collection was stale** — regenerated (`npm run postman:generate`), now 28
  requests. It had drifted from `openapi.yaml` (the `parentMuscleId` removal and the
  Phase 6 billing endpoints were never regenerated into it). This is the one tracked
  file the pass actually changed besides the formatter work.
- **Production `servers:` entry already present** in `openapi.yaml`
  (`https://api.harshitbishnoi.dev`) — that checklist item was already done, contrary
  to what the note implied.
- **Security advisor (live):** one `WARN` — `citext` extension in the `public`
  schema. **Left alone deliberately:** moving a live extension is a migration that can
  break the `citext`-typed email columns; it is a warning, not an error, and buys
  nothing at this stage. Logged under Known Issues.

**The remaining checklist items are all operational, not in-repo** — they need the
deployed URL, the Lemon Squeezy dashboard, a Linux host, or Docker, none available
here. They cannot be done from this environment:
1. Rotate the Lemon Squeezy API key (account-level, was pasted in a transcript) —
   **real security action, do before public launch.**
2. Register the Lemon Squeezy webhook against the prod URL + confirm one real
   delivery (until it exists, checkout completes but tier never changes).
3. Verify `SIGTERM` reaches Node on the Linux host (handler proven; signal *delivery*
   only ever tested in-process on Windows, which has no POSIX signals).
4. Build the Docker image once (written, never built — Docker absent here).

Before that: pinned the fixture formatter to the compact house style. Added
`scripts/format-fixtures.js` (`npm run fixtures:format`): expands objects, keeps
scalar arrays inline on one line — the style Prettier cannot express. Scripted
link-edits default to fully-expanded `JSON.stringify` output, which had been silently
reformatting touched fixtures; this normalizes them back. Ran it once, reformatting
all 14 fixture files; verified idempotent (2nd run = "already compact"), data intact
(157 records still validate — pure reformat, no seed needed). `data/exercises/` and
`data/reference/` were added to `.prettierignore` so `npm run format` never fights
the custom style.

**Batch workflow is now:** `fixtures:format` → `fixtures:validate` → `seed:sample`.
Run the formatter after any scripted link-edit, before validating.

Files: `scripts/format-fixtures.js` (new), `package.json` (script added),
`.prettierignore` (two dirs added), all 14 `data/**/*.json` (reformatted, data
unchanged — the fixtures are git-excluded so this is disk-only).

Before that: drafted, seeded, and verified the **third Phase 3 batch — cardio / conditioning**
(`catalogVersion: 5`). This is the last *bounded* Phase 3 theme; the remaining "long
tail" is open-ended by design (see below).

**Seeded: 149 → 157 exercises; 25 → 30 equipment.** 157 exercises, 104 aliases, 658
muscle links, 185 equipment links, 157 change events. Verified live: version split
**78 v1 / 52 v2 / 8 v3 / 11 v4 / 8 v5** (this batch at v5); total relationship links
1087 → 1163 (+76); DB total-link count (1163) **matches the fixture-declared total
(1163) exactly** — zero stale, zero missing; `fixtures:validate` passes on 157;
by-hand reciprocity check zero errors across all 157.

**Reference-data change:** 6 equipment added (`data/reference/equipment.json`):
assault-bike, elliptical, stair-climber, ski-erg (all `cardio_machine`,
displayOrder 260-290), battle-ropes (`implement`, 300). Equipment is upserted before
exercises in the same seed run, so no separate migration was needed. Owner chose the
widest scope ("machines + conditioning, add equipment").

**`data/exercises/cardio-conditioning.json`, 8 records** (all `catalogVersion: 5`):
- cardio machines (5): rowing-erg, ski-erg, elliptical-trainer, stair-climber,
  assault-bike — all `movementPattern: gait` (owner chose to reuse `gait`,
  consistent with the already-live treadmill-run / stationary-bike-ride, rather than
  add a `cardio` enum value)
- conditioning (3): battle-ropes (`pull`, arm-driven), burpee + box-jump (both
  `squat`, category `plyometrics`)

**§2 granularity applied.** Deliberately NOT created: spin-bike (= stationary-bike-
ride), elliptical arms-vs-legs split (same machine), high-knees / butt-kicks (cues,
not records), rope-slam vs rope-wave (parameter change on battle-ropes).

**Reciprocal links:** the cardio machines form a variation cluster anchored on
rowing-erg; the two existing cardio records (`treadmill-run`, `stationary-bike-ride`)
were repointed to list the new machines back (additive — reconciliation removed
nothing). burpee ↔ box-jump mutual.

**Two muscle-slug fixes during drafting:** initial draft used `pectorals` and
`erector-spinae`; the real slugs are `chest` and `lower-back` (verified against the
live `muscles` table). Corrected before validation.

**Phase 3 remaining is the open-ended "long tail"** — by the plan's own words it has
"no defined end", approached one reviewed batch at a time. There is no bounded list
left to seed; the three concrete themes (machine variants, smith/landmine/band,
cardio/conditioning) are all done. Further growth is new batches on request.

Before that: drafted, reviewed, seeded, and verified the **second Phase 3 batch — smith /
landmine / band variants** (`catalogVersion: 4`). Owner approved the diff and had
it seeded.

**Seeded: 138 → 149 exercises.** 149 exercises, 90 aliases, 610 muscle links, 177
equipment links, 149 change events. Verified live: version split **78 v1 / 52 v2 /
8 v3 / 11 v4** (this batch correctly at v4); total relationship links 984 → 1087
(+103, from 11 new records + their reciprocal partners); DB total-link count (1087)
**matches the fixture-declared total (1087) exactly** — zero stale, zero missing;
`fixtures:validate` passes on 149; reciprocity checker zero errors.

**`data/exercises/smith-landmine-band.json`, 11 records** (all `catalogVersion: 4`):
- smith (5): smith-machine-row, smith-machine-overhead-press,
  smith-machine-romanian-deadlift, smith-machine-calf-raise, smith-machine-split-squat
- landmine (2): landmine-squat, landmine-romanian-deadlift
- band (3): band-chest-press, band-row, banded-squat
- suspension (1): suspension-push-up

**§2 granularity applied hard.** Only 11 records; deliberately NOT created:
`landmine-row` (already `t-bar-row` — a t-bar *is* a landmine row), smith-shrug /
smith-lunge / band-good-morning (cues on free-weight parents, no emphasis shift),
suspension squat/lunge (regression cues, not distinct movements), suspension arm
work (ambiguous long-tail).

20 reciprocal variation links were added to existing records, each attaching to its
natural cluster (e.g. smith-machine-row ↔ {barbell-row, machine-row};
landmine-squat ↔ {goblet-squat}; band-chest-press ↔ {push-up, dumbbell-bench-press};
suspension-push-up ↔ {push-up}). Additive to existing records, so reconciliation
removed nothing pre-existing.

**Note:** the reciprocal-link edits reformatted the touched fixture files from
compact to expanded JSON (one array element per line). Zero functional impact — the
seeder parses content, not formatting, and these files are git-excluded
(Supabase-only, per owner). Flagged for the option to pin the formatter on future
batches.

These exercise data files (`data/exercises/*.json`) are **private and git-excluded**
— they go only to Supabase via the seed, never committed. `.gitignore` covers
`exercises/`; `sample-exercises.json` and `squat.json` were `git rm --cached`
(untracked going forward, kept on disk).

Before that: drafted, reviewed, seeded, and verified the **first Phase 3 batch — machine
variants** (`catalogVersion: 3`). Owner approved the diff and had it seeded.

**Seeded: 130 → 138 exercises.** 138 exercises, 86 aliases, 560 muscle links, 164
equipment links, 138 change events. Verified live: **78 v1 / 52 v2 / 8 v3** (the
machine batch correctly versioned); total relationship links 234 → 260 (+26, from
8 new records + their reciprocal partners), DB count matches fixture count exactly;
reciprocity zero errors across all 138; the v3 subgraph spot-verified — every
cross-link into existing records is present and mirrored.

**`data/exercises/machine-variants.json`, 8 records:** chest-press-machine,
incline-chest-press-machine, machine-shoulder-press, pec-deck, cable-chest-fly,
machine-row, belt-squat, assisted-dip-machine.

**§2 granularity applied hard** — this is the phase where the catalog fragments if
it isn't. Only 8 records because the catalog already had 29 machine/cable records;
deliberately NOT created: pendulum-squat (≈ hack-squat), machine-preacher-curl /
machine-lateral-raise (equipment detail on existing isolation), seated-row-machine
(= machine-row), feet-up/converging press variants (cues, not records). The one
genuinely new movement family is the **chest fly** (`pec-deck` + `cable-chest-fly`)
— every prior chest move was a press.

11 reciprocal links were added to existing Phase 1/2 records (bench, incline bench,
shoulder press, overhead press, the 3 rows, the 3 machine squats, dip). These were
additive (the records gained a variation), so reconciliation removed nothing.

Before that: settled `parentMuscleSlug` / `parentMuscleId` — **dropped from the contract**
(owner's decision after reviewing the options). The field was always `null`: the
importer hardcoded it, no fixture set a parent, and Phase 0.1 deliberately
flattened the muscle set (deleted the `back`/`shoulders` parents), with
`muscleGroup`/`region` already providing grouping. So the API documented a muscle
tree that was permanently null.

Removed from four places: `docs/openapi.yaml` (the `Muscle` schema field),
`src/repositories/referenceRepository.js` (the SELECT columns and the mapper),
`src/import/catalogImportPlans.js` (`mapMuscleRow`'s `parent_muscle_id: null`), and
`src/validation/catalogFixtures.js` (`parentMuscleSlug`). The **DB column is kept**
(nullable, unused) — no migration; dropping it is destructive and buys nothing, and
wiring a hierarchy back later would only need the importer re-connected. Two tests
that asserted the old shape were updated (entailed by the contract change, not
optional). Postman regenerated. **176 tests pass, fixtures validate on 130, no
re-seed needed** — this is a read-path + contract change, not a data change.
Recorded in `docs/conventions.md` as a zero-consumers breaking change, alongside
the RFC 9457 and muscle-slug precedents. This was a code change, so it did not go
through the catalog curation gate.

Before that: drafted, reviewed, seeded, and verified **all four remaining Phase 2 groups in one
pass** (shoulders, legs, core, back). Owner approved the one-pass review and had
them seeded live in a single run. **This completes Phase 2.**

**Seeded: 92 → 130 exercises.** 130 exercises, 76 aliases, 534 muscle links, 156
equipment links, 130 change events. Verified live: **78 records at
catalogVersion 1, 52 at version 2** (all Phase 2 correctly versioned); core
pattern now 12; total relationship links 182 → 234 (+52), DB count matches fixture
count exactly; reciprocity zero errors across all 130. The two repointed Phase 1
records landed correctly — `plank` gained `side-plank` (var) + `ab-wheel-rollout`
(prog) with its previously-empty relationships now populated; `back-extension`
kept `cable-pull-through` and gained `superman` (var + regr).

**38 new records across four files, all `catalogVersion: 2`:**
- `data/exercises/shoulders.json` (10): dumbbell/cable lateral raise, dumbbell/
  plate front raise, reverse dumbbell/cable fly, reverse pec deck, dumbbell/barbell
  shrug, upright-row
- `data/exercises/legs.json` (12): leg-extension, lying/seated leg curl, standing/
  seated calf raise, calf-press-leg-press, hip adduction/abduction machine,
  cable-hip-abduction, nordic-hamstring-curl, glute-kickback, sissy-squat
- `data/exercises/core.json` (11): dead-bug, hollow-hold, ab-wheel-rollout,
  hanging/lying leg raise, crunch, cable-crunch, side-plank, bicycle-crunch,
  mountain-climber, v-up
- `data/exercises/back-isolation.json` (5): straight-arm-pulldown, dumbbell-pullover,
  seated-cable-shrug, superman, band-pull-apart

Total catalog now **130 records** (78 v1 + 52 v2). Pattern counts: pull 30, push
31, squat 21, hinge 20, core 12, gait 6, carry 5, rotation 5.

**Cross-links into Phase 1 (3 records repointed):** `plank` gained a `side-plank`
variation and an `ab-wheel-rollout` progression (it was relationship-less before);
`back-extension` (hinge) gained a `superman` variation + regression. These are the
only pre-existing records touched — the rest of the 38 relate within their own
groups.

**Judgment calls made during drafting** (worth a look at review):
- Isolation `movementPattern` is by dominant joint action: curls/raises that flex
  or abduct are `push` or `pull` by direction (lateral raise = `push`,
  reverse-fly/shrug/pulldown = `pull`); leg-extension/adduction/abduction are
  `squat`, leg-curls/kickback/nordic/superman are `hinge`. No enum for "raise" or
  "isolation-of-pattern", so the dominant pattern is picked.
- Two `plank` cross-links were deliberately **dropped** rather than mirrored:
  `mountain-climber → plank` and `crunch → hanging-leg-raise` were not clean
  progressions; those records were left with honest simpler relationships instead.
- `mountain-climber` is `category: cardio` + `skillType: endurance` (it is a
  conditioning move that lives under `core`); `ab-wheel-rollout`/`mountain-climber`
  are `mechanics: compound`, the rest of core is `isolation`.

Gates run: `fixtures:validate` passes on 130; reciprocity checker reports **zero
errors** across the whole catalog (15 gaps found and resolved during drafting).
Once approved, seed all four files in one `npm run seed:sample` (background) and
verify with the exact-match graph diff.

Before that: drafted, seeded, and verified the **first Phase 2 batch — arms**
(`catalogVersion: 2`). Owner approved the diff; seeded to hosted Supabase.

**Seeded: 78 → 92 exercises.** 92 exercises, 60 aliases, 429 muscle links, 117
equipment links, 92 change events. Verified live: **14 records at catalogVersion 2,
78 still at version 1** (the version bump is correctly scoped to the new batch);
total relationship links 154 → 182 (+28), DB count matches fixture count exactly;
the arms subgraph is fully reciprocal (curl clusters mutual, triceps clusters
mutual, `bench-dip ↔ diamond-push-up` progression correct). No pre-existing record
was disturbed.

**`data/exercises/arms.json`, 14 records, all `catalogVersion: 2`:**
- biceps (7): dumbbell-curl, barbell-curl, ez-bar-curl, cable-curl, hammer-curl,
  preacher-curl, incline-dumbbell-curl
- triceps (7): triceps-pushdown, skull-crusher, dumbbell-overhead-extension,
  cable-overhead-extension, triceps-kickback, bench-dip, diamond-push-up

There is **no pre-approved Phase 2 exercise list** (`exercise-list.md` covered
Phase 1 only). Per the "go straight to batches" decision, chains were designed so
every relationship target is inside this batch — **zero dangling references to
un-drafted Phase 2 records**. Isolation work relates mostly as variations
(equipment swaps), not long ladders, which is honest for arms.

Classification calls worth reviewing:
- **Curls are `movementPattern: pull`, extensions are `push`** — elbow flexion is
  a pull, extension is a push; consistent with `forceType`. Defensible but a
  judgment call.
- **`bench-dip`/`diamond-push-up` are `mechanics: compound`** (they move the whole
  body and involve chest + delts), while every isolation curl/extension is
  `isolation`. The one progression pair is `bench-dip → diamond-push-up`.
- **`hammer-curl` primaries `biceps+forearms`** (neutral grip loads the
  brachialis/forearms), the one biceps record that is not biceps-only.

Gates run: `fixtures:validate` passes on 92 exercises; reciprocity checker reports
**zero errors**. Not seeded, not committed. Once approved, seed via
`npm run seed:sample` (background) and verify — this batch adds no links to the 78
existing records, so reconciliation touches nothing pre-existing.

Before that: finished, seeded, and verified the **Phase 0.2 audit of the original 12 records** —
a content/prose rewrite to bring them up to the house style the 66 Phase 1 records
set. Owner approved; seeded to hosted Supabase (78 exercises, unchanged count).
Verified live: updated descriptions present, `barbell-deadlift`'s contraindication
is now the mechanical version (no "acute back pain"), and the 7 previously-empty
contraindication fields now carry mechanical entries. `catalogVersion` was NOT
bumped (a prose fix is not a sync-worthy catalog change).

Scope was deliberately narrow: only the four **content** fields
(`description`, `instructions`, `tips`, `contraindications`) were changed. A diff
against `HEAD` confirmed **every classification enum, muscle, equipment, and
relationship field is byte-identical** — those were already audited/fixed across
the Phase 1 batches and were not touched. `fixtures:validate` passes on 78.

What changed and why:
- **Terse instructions expanded** to full unambiguous sentences (§4: clear
  without a picture). "Hinge down and grip the bar." → a flat-back, grip-outside-
  knees, brace-then-drive sequence.
- **Tips that restated steps rewritten** into real failure-mode cues (§7): e.g.
  cable-row's "Avoid shrugging into the neck" kept, "Keep the chest tall" replaced
  with the lean-back fault.
- **Contraindications added to 7 records that had none** (bodyweight-squat,
  barbell-back-squat, dumbbell-shoulder-press, walking-lunge, plank,
  romanian-deadlift, cable-row) — mechanical, never clinical, per §4. Empty was an
  omission next to every comparable new record, not a decision.
- **`barbell-deadlift`'s borderline-clinical contraindication reworded**: "Avoid
  max loading with acute back pain" (edges toward naming a condition) → flat-back
  bracing language (§4: describe the sensation, not the diagnosis). This was the
  one genuine §7 violation in the twelve.
- **Descriptions enriched** from bare one-liners to say what the movement is and
  where it sits (e.g. "the primary posterior-chain strength lift").

Classification was audited and left **unchanged** — force/mechanics/plane/position/
skill were all defensible, including `plank` as `skillType: strength` (isometric
trunk strength). No wrong filterable value existed, which is the high-severity
category §4 cares about; this was purely a prose fix.

Once approved, seed via `npm run seed:sample` (background — exceeds 120s). No graph
change results, so verification is just: 78 records unchanged in count, and the
updated instructions/descriptions present on the live records.

Before that: drafted, seeded, and verified the **final Phase 1 batch — carry + rotation + gait**
— on hosted Supabase, end to end (owner said "go ahead"). **This completes Phase 1.**

**Seeded: 64 → 78 exercises.** 78 exercises, 51 aliases, 402 muscle links, 100
equipment links, 78 change events. Final pattern breakdown, exactly matching
`docs/exercise-list.md`: squat 16, hinge 15, push 17, pull 13, carry 5, rotation
5, gait 6, core 1.

**`data/exercises/carry-rotation-gait.json`, 14 new records:**
- carry (5): farmers-walk, suitcase-carry, front-rack-carry, overhead-carry,
  trap-bar-carry
- rotation (5): pallof-press, russian-twist, cable-woodchop, landmine-rotation,
  medicine-ball-rotational-throw
- gait (4): jump-rope, sled-push, sled-drag, stationary-bike-ride

**One existing record repointed:** `treadmill-run` gained its `stationary-bike-ride`
variation (it previously had no relationships — nothing to reconcile away).
`walking-lunge` and `forward-lunge` were **deliberately left untouched**: the one
cross-pattern chain (`forward-lunge` squat → `walking-lunge` gait, mirrored) was
already correct and live, and the verification confirmed it survived the seed
intact.

Chains:
- carry: `farmers-walk → front-rack-carry → overhead-carry`;
  `farmers-walk ↔ suitcase-carry ↔ trap-bar-carry`
- rotation: `pallof-press → landmine-rotation`;
  `russian-twist → cable-woodchop → medicine-ball-rotational-throw`;
  `cable-woodchop ↔ landmine-rotation`
- gait: `sled-push ↔ sled-drag`; `treadmill-run ↔ stationary-bike-ride`;
  `jump-rope` standalone (honest empty per §5.6)

**Verified:** `fixtures:validate` passed on 78 exercises; reciprocity checker
reported **zero errors**; the live graph is an **exact match** to the fixtures —
154 links, zero stale, zero missing. The `forward-lunge ↔ walking-lunge`
cross-pattern link survived reconciliation. Live DB snapshotted before/after; count
64 → 78, user data untouched. Seed ran in the background (per-record reconciliation
cost).

Before that: drafted, seeded, and verified the Phase 1 **pull** batch on hosted Supabase, end
to end in one pass (owner said "go ahead for the pull phase").

**Seeded: 53 → 64 exercises.** 64 exercises, 41 aliases, 327 muscle links, 85
equipment links, 64 change events. 13 pull-pattern exercises live.

**`data/exercises/pull.json`, 11 new records:** lat-pulldown, assisted-pull-up,
chin-up, weighted-pull-up, suspension-row, inverted-row, barbell-row, dumbbell-row,
t-bar-row, chest-supported-row, face-pull. From the pre-approved
`docs/exercise-list.md` pull section (13 listed, 2 already exist). `chin-up` ⚠
included under the same §2 grip amendment as `sumo-deadlift`/`close-grip-bench-press`
(supinated grip shifts primaries to `lats+biceps`). `face-pull` **was included**
rather than deferred to Phase 2 — it has no relationships (rear-delt accessory,
honest empty per §5.6); if the owner would rather it wait, it is a single clean
removal.

**Two existing pull records repointed** in `sample-exercises.json`; reconciliation
deleted the 4 stale links. This fixed a real classification error: `pull-up` and
`cable-row` were cross-linked as variation+progression, conflating a **vertical
pull** with a **horizontal row**. Now:
- `pull-up`: regresses to `chin-up`, progresses to `weighted-pull-up`, variation ↔
  `lat-pulldown` (vertical chain).
- `cable-row`: variations ↔ the four other rows (barbell/dumbbell/t-bar/chest-
  supported), no progression to pull-up (it is a horizontal-row peer).

Chains:
- vertical: `lat-pulldown → assisted-pull-up → chin-up → pull-up → weighted-pull-up`
- horizontal: `suspension-row → inverted-row → barbell-row`
- row variations (5-way, fully mutual): `barbell-row ↔ dumbbell-row ↔ cable-row ↔
  t-bar-row ↔ chest-supported-row`

**Verified:** `fixtures:validate` passed on 64 exercises; reciprocity checker
reported **zero errors**; the live graph is an **exact match** to the fixtures —
132 links, zero stale, zero missing. Live DB snapshotted before/after; count 53 →
64, user data untouched. Seed ran in the background (exceeds the 120s foreground
window — same per-record reconciliation cost noted below).

Before that: drafted, seeded, and verified the Phase 1 **push** batch on hosted Supabase, end
to end in one pass (owner said "finish the whole push batch").

**Seeded: 39 → 53 exercises.** `npm run seed:sample` reported 53 exercises, 32
aliases, 267 muscle links, 69 equipment links, 53 change events. 17 push-pattern
exercises live; `plank` remains correctly `core` with no relationships. (The seed
now exceeds the 120s foreground window because reconciliation makes many per-record
PostgREST round-trips across 53 records × 7 link tables — it ran in the background
and exited 0. Not an error, just slow; a future optimisation could batch the
reconciliation deletes.)

**`data/exercises/push.json`, 14 new records:** knee-push-up, incline-push-up,
decline-push-up, dumbbell-bench-press, incline-barbell-bench-press,
incline-dumbbell-bench-press, smith-machine-bench-press, close-grip-bench-press,
dip, pike-push-up, handstand-push-up, landmine-press, barbell-overhead-press,
push-press. Drawn from the pre-approved `docs/exercise-list.md` push section (18
listed, 4 already exist). `close-grip-bench-press` included under the same §2
grip/stance amendment as `sumo-deadlift` — the narrow grip shifts primaries to
`triceps+chest`.

**Three existing push-family records repointed** in `sample-exercises.json` to
close the chains reciprocally; reconciliation deleted the 5 stale links captured
in the pre-seed snapshot:
- `push-up`: was var+prog ↔ `barbell-bench-press`; now regresses to
  `incline-push-up`, progresses to `decline-push-up` + `dumbbell-bench-press`
  (barbell bench is now two steps away via the dumbbell bench).
- `barbell-bench-press`: now regresses to `dumbbell-bench-press`, variations
  `dumbbell`/`smith`/`incline-barbell`/`close-grip` bench.
- `dumbbell-shoulder-press`: was an **unmirrored** regression to `push-up` (the
  push-family debt logged since Phase 0); now regresses to `landmine-press`,
  progresses to `barbell-overhead-press`. **This fixes that debt** — the whole
  53-record catalog is now fully reciprocal for the first time (the by-hand
  reciprocity checker reports zero errors, where it previously always reported
  that one).

Chains:
- horizontal: `knee-push-up → incline-push-up → push-up → decline-push-up → dip`;
  `push-up → dumbbell-bench-press → barbell-bench-press`
- vertical: `pike-push-up → handstand-push-up`;
  `landmine-press → dumbbell-shoulder-press → barbell-overhead-press → push-press`
- bench variations: `barbell-bench-press ↔ {dumbbell, smith, incline-barbell,
  close-grip}`; `incline-barbell ↔ incline-dumbbell`

**Verified:** `fixtures:validate` passed on 53 exercises; reciprocity checker
reported **zero errors** (first fully-clean run); the live relationship graph is an
**exact match** to the fixtures — 100 links, zero stale, zero missing. Live DB
snapshotted before and after; exercise count 39 → 53, user data untouched.

Before that: seeded the Phase 1 **hinge** batch to hosted Supabase and verified it. The owner
approved the diff at the review gate; this session ran the pipeline and confirmed
the result.

**Seeded: 26 → 39 exercises.** `npm run seed:sample` reported 39 exercises, 23
aliases, 206 muscle links, 47 equipment links, 39 change events. 15 hinge-pattern
exercises live (13 new + the 2 repointed originals).

**Relationship graph verified exact against fixtures:** 73 links in the DB, 73 in
the fixtures, **zero stale, zero missing**. Reconciliation again did its job — the
4 stale `barbell-deadlift ↔ romanian-deadlift` cross-links captured in the
pre-seed snapshot were deleted and replaced by the deadlift/RDL ladder links. The
one pre-existing asymmetry (`dumbbell-shoulder-press → push-up`) is untouched
push-family debt, out of scope. Live DB snapshotted before and after; exercise
count went 26 → 39, user data untouched.

The batch drafted and approved this session:

**`data/exercises/hinge.json`, 13 new records:** glute-bridge, hip-thrust,
barbell-hip-thrust, cable-pull-through, kettlebell-swing, good-morning,
dumbbell-romanian-deadlift, single-leg-romanian-deadlift, trap-bar-deadlift,
rack-pull, deficit-deadlift, back-extension, sumo-deadlift. Drawn directly from
the pre-approved `docs/exercise-list.md` hinge section (15 listed, 2 already
exist). `sumo-deadlift` is included because the §2 amendment (grip/stance earns a
record when it moves emphasis) is already in `curation-rules.md` — sumo shifts the
primary muscles to `glutes+quadriceps+adductors`, so it clears the test.

**Two existing records repointed in `sample-exercises.json`** to close the deadlift
and RDL ladders reciprocally — the same reconciliation case as the squat batch:
- `barbell-deadlift`: was variation+regression ↔ `romanian-deadlift`; now regresses
  to `trap-bar-deadlift`, progresses to `deficit-deadlift`, variations
  `sumo-deadlift`/`trap-bar-deadlift`. The stale RDL cross-links will be deleted by
  reconciliation on seed.
- `romanian-deadlift`: was variation+progression ↔ `barbell-deadlift`; now regresses
  to `dumbbell-romanian-deadlift`, progresses to `single-leg-romanian-deadlift`,
  variation ↔ `good-morning`.

Chains (all difficulties ascend, all links reciprocal):
- bridge: `glute-bridge → hip-thrust → barbell-hip-thrust`
- hinge: `cable-pull-through → kettlebell-swing`; `back-extension ↔ cable-pull-through`
- deadlift: `rack-pull → trap-bar-deadlift → barbell-deadlift → deficit-deadlift`;
  `barbell-deadlift ↔ sumo-deadlift ↔ trap-bar-deadlift`
- rdl: `dumbbell-romanian-deadlift → romanian-deadlift → single-leg-romanian-deadlift`;
  `romanian-deadlift ↔ good-morning`

Gates run before seeding: `fixtures:validate` passed on 39 exercises; the by-hand
reciprocity checker reported **zero new errors** (only the pre-existing
`dumbbell-shoulder-press → push-up` push-family asymmetry, out of hinge scope).

Before that: seeded the squat pilot batch to hosted Supabase and verified it. The owner had
already signed off on the chains at the review gate; this session applied the
migration that was blocking the seed and ran the pipeline end to end.

**Migration `014_add_core_movement_pattern.sql` applied to hosted Supabase.** The
earlier seed had failed on the `plank` record because `movement_pattern` is a real
Postgres enum, not a plain-text column — my earlier "no migration needed" claim
was wrong and was retracted. `alter type public.movement_pattern add value if not
exists 'core'` was applied through the Supabase MCP as a standalone statement
(Postgres forbids adding and using an enum value in one transaction). The enum now
carries `core` as its 8th value; verified against `pg_enum`. Migration has no
`down` — Postgres cannot remove an enum value.

**Squat batch seeded: 12 → 26 exercises.** `npm run seed:sample` (which globs all
`data/exercises/*.json`) imported the 12 existing records plus the 14 new squat
records, reporting 26 exercises, 17 aliases, 138 muscle links, 31 equipment links,
26 change events. `plank` is now correctly `core`. 16 squat-pattern exercises live.

**Relationship graph verified exact against the fixtures.** Pulled all 51
variation/progression/regression rows from the live DB and diffed them against the
51 the fixtures declare: **exact match, zero stale, zero missing.** Critically,
reconciliation did what the additive-only pipeline could not: the pre-existing
`bodyweight-squat ↔ barbell-back-squat` cross-links captured in the pre-seed
snapshot were **removed**, replaced by the curated squat-ladder neighbours
(`bodyweight-squat` now progresses to `goblet-squat`, regresses to `box-squat`;
`barbell-back-squat` progresses to `overhead-squat`, regresses to
`barbell-front-squat`). No superset, no debris.

Pre-flight before touching the live DB: all 176 tests pass, `fixtures:validate`
passes on 26 exercises, and a dangling-reference check confirmed every
relationship target resolves to a batch or existing record (a missing target
would throw `Missing exercise lookup` — the seeder resolves relationship slugs
with `requiredLookup`). The live DB was snapshotted before and after; user
accounts, keys, and sessions were untouched.

**Not done: the live HTTP `/exercises/{slug}/related` smoke test.** The data the
endpoint serves was verified at the database layer (exact-match diff above), but
the endpoint itself was not hit against a running server — that needs the `.env`
credentials and a running process, and the DB-layer verification already proves
the served graph is correct. Left as an optional confirmation.

Before that: built the reconciliation plumbing Phase 1 was blocked on, then
drafted the squat pilot batch.

**Curation-rules `§2` amended.** The granularity table forbade grip and stance
changes a record while already granting angle changes one "if it moves the
emphasis" — an internal inconsistency. The emphasis test now covers grip, stance,
and angle uniformly, which legitimises `sumo-deadlift`, `close-grip-bench-press`,
and `chin-up` without opening the door to "back squat, wider stance".

**`movementPattern` gained `core`.** `plank` was classified `push`, which is
false — a plank pushes nothing. Added to the fixture validator
(`src/validation/catalogFixtures.js`) and `docs/openapi.yaml`, and reclassified
`plank`. **Correction to an earlier claim:** `movement_pattern` *is* a real
Postgres enum, not a plain-text column. This was discovered when the seed failed;
migration `014` (see the current Last Action) adds `core` to the enum type. Done
now because the enum is public and the API has zero consumers; deferring it costs
a `/v2` later.

**`SupabaseRestClient.delete()`** — the method the seeder never had. It requires a
filter and throws rather than issue an unfiltered (table-wide) delete. `DELETE`
was added to `RETRY_SAFE_METHODS`: unlike POST, a delete-by-filter is idempotent,
so replaying it after a mid-flight network error reaches the same end state. Three
new tests pin the request shape, the empty-filter guard, and the retry.

**Seeder reconciliation** (`catalogSeeder.js`). After the existing upserts, a new
pass deletes any join-table link a seeded exercise no longer has — the fix for
the additive-only gap logged in Phase 0. Ordering is **upsert-first, then
delete** (a deliberate choice): a mid-run failure can only leave an extra stale
link, a superset a reader tolerates, never a missing one. PostgREST has no
cross-request transaction, so this ordering is the integrity guarantee. Scoped to
the seven id-keyed link tables (muscles ×3, equipment, variations, progressions,
regressions); `exercise_aliases` is excluded because its key is free text that
cannot go in a `not.in.()` filter safely, and a stale alias is low-harm. Three
tests cover the stale-link delete, the empty-table delete, and the ordering.

**Phase 0.4 — fixture split.** `loadCatalogFixtures` now globs
`data/exercises/*.json` (sorted, concatenated) instead of reading one hardcoded
`sample-exercises.json`. This is what lets each movement pattern live in its own
reviewable file.

**Squat pilot (`data/exercises/squat.json`, 14 new records).** The Phase 1 squat
batch: box, goblet, dumbbell, front, overhead, smith-machine, hack, leg-press,
split-squat, Bulgarian split-squat, reverse/forward lunge, step-up, pistol. The
two pre-existing squats (`bodyweight-squat`, `barbell-back-squat`) were corrected
**in place** in `sample-exercises.json` to fit the curated chains — which is
exactly the reconciliation case above: their stale `bodyweight-squat ↔
barbell-back-squat` cross-links are removed, and the seeder will now delete them
rather than leave debris. A reciprocity checker (run by hand, not a committed
test) confirmed every variation/progression/regression link is mirrored across
both files, and closed one bad pre-existing link: `walking-lunge` claimed
`bodyweight-squat` as a variation and regression, which is wrong across movement
patterns; it now regresses to `forward-lunge` (the one intended squat→gait
chain), and `forward-lunge` progresses to it.

One pre-existing asymmetry was found and **deliberately left**:
`dumbbell-shoulder-press` lists `push-up` as a regression that push-up does not
mirror. It is in the push family, not squat scope, and is Phase 0.2 audit debt —
logged below, not touched.

Before that, started catalog population. Wrote the standard
(`docs/curation-rules.md`) and the plan (`docs/catalog-plan.md`), then executed
Phase 0.1.

**Reference data: 11 → 21 muscles, 10 → 25 equipment.** `back` and `shoulders`
were **deleted**, not kept. Both were too coarse to carry information — a barbell
row and a lat pulldown both resolved to `back`, which is the exact defect
`curation-rules.md` §4 warns about. Replaced with `lats`, `traps`, `rhomboids`,
`rear-delts`, `front-delts`, `side-delts`, `serratus`, plus `forearms`,
`obliques`, `adductors`, `abductors`, `hip-flexors`. Deleting published slugs is a
breaking change and was free only because the API has zero consumers — the same
reasoning `conventions.md` records for adopting RFC 9457 when it did. Equipment
grew because our granularity rule makes equipment changes new exercises, so that
file effectively sets catalog size.

**The catalog was truncated and reseeded**, because reading the code turned up a
gap: `catalogSeeder.js` has **zero deletes** and `restClient.js` has no `delete`
method. The pipeline is additive-only — it can say "this exists" but not "this
changed". Repointing `pull-up` from `back` to `lats` would have **added** the
`lats` link without removing the `back` one, leaving the exercise reporting both:
silently wrong data from a green build. Truncating was viable only because the
catalog was 12 test fixtures with 3 users, all ours. Verified before doing it that
no foreign key outside the catalog references it; user accounts, keys, and
sessions were untouched (3/6/5 before and after).

Seeded and verified against the database: 21 muscles, 25 equipment, 12 exercises,
zero rows for `back`/`shoulders`, and `pull-up` carrying `lats` alone. Muscle
links went 51 → 63 — the split producing more precise data, not just more rows.

Two gaps found and **logged rather than fixed**, both recorded in
`docs/catalog-plan.md`:

- **Seeder reconciliation is required before Phase 1 seeding.** A curated catalog
  is one that gets corrected; every correction re-seeded through an additive-only
  pipeline leaves debris. The truncate escape hatch closes once the catalog is
  real.
- ~~**`parentMuscleSlug` is silently discarded.**~~ Resolved: `parentMuscleId`
  dropped from the contract (openapi + repository + importer + validator + postman).
  The DB column is kept but unused. See Last Action and `docs/conventions.md`.

Before that, redesigned the developer dashboard's UI. This was a presentation-only change: no
API logic, routing, or session-store code was touched, and nothing outside
`dashboard/` changed. The visual language was rebuilt to feel like an app rather
than a form, while every design value still resolves to an existing `--ex-*`
token from the shared `website/.vitepress/theme/design-system.css`, so the
dashboard and docs site remain one product.

What changed:

- **`dashboard/src/styles/theme.js`** gained a persisted manual light/dark
  toggle. Dark mode already existed but only followed the OS; it now honours a
  `localStorage` preference (`exdb-theme`) and falls back to `system`, staying in
  sync with the OS while the choice is `system`. Exposes a reactive `theme`
  object and `toggleTheme()`. `main.js` calls the renamed `initTheme()`.
- **`dashboard/src/styles/app.css`** was rewritten from a flat stylesheet into
  the app's component layer: a two-tone sticky sidebar with icon links and an
  account footer, elevated cards with header rows, a metric/stat treatment, a
  colour-shifting usage meter, refined hover-state tables, segmented plan cards,
  badges with status dots, empty/loading states with a spinner, and polished
  auth screens. Every value is a token; no raw colours, sizes, or durations.
- **`dashboard/src/components/AppIcon.vue`** (new) is an inline-SVG icon set
  (Lucide paths, redrawn as static data) so the dashboard ships no icon
  dependency and every glyph inherits `currentColor`.
- All five views and `App.vue` were rebuilt on the new layer. Overview shows
  account metrics and a plan grid with the current tier visually distinct; Keys
  and Register gained a one-click copy button on the key reveal; Usage gained the
  meter that turns amber at 75% and red at 90%; auth screens gained a brand mark
  and footer.
- Every static inline `style=""` was removed — they violated the project's own
  no-hardcoded-values rule — and replaced with token-backed utility classes. The
  only remaining `:style` is the usage meter's data-driven width, which is
  legitimately dynamic.

Verified: `npm run build` succeeds (34 modules, no errors) and `npm run dev`
starts clean and serves HTTP 200. Visual rendering in both themes is left for the
owner to confirm in-browser, since a JS-rendered SPA cannot be screenshotted from
this environment.

Flagged, not acted on: `app.css` is now ~680 lines, over the 500-line hard limit
in `AGENTS.md`. It is one cohesive responsibility — the app's presentation layer,
mirroring the single-file pattern of `design-system.css` — so it was not split;
splitting it into per-component stylesheets would fragment a sheet read as a unit
for no real separation of concern. Awaiting a decision on whether to split.

Before that, switched the RFC 9457 error `type` base URI from
`https://exercisedb-api.dev/errors` — a domain nobody owns — to `https://docs.harshitbishnoi.dev/errors`. Twelve references across seven files: the constant in `src/constants/service.js`, seven exact-match test assertions, and four documented examples.

This was free now and permanently expensive later. `type` is part of the error contract, so changing it after a single developer integrates would require a `/v2`, exactly the reasoning that governed adopting RFC 9457 in the first place. The URIs now point at a site that exists, so a page per error code can be published there later; RFC 9457 does not require them to resolve, but nothing stops them.

Verified against a running server rather than the constant: `GET /exercises` with no key returns `type: https://docs.harshitbishnoi.dev/errors/api-key-required` with a `requestId`. `SERVICE_NAME` remains `exercisedb-api` — it is a service name, not a domain, and appears in the `service` log field and the health payload.

Two documented error examples were stale in a second way: both predated `requestId` and no longer matched what the API returns. Both now include it, and the line in `getting-started.md` claiming the `type` URI "does not resolve to a page" was removed, since it now points at one. The Postman collection was regenerated because the spec changed.

Before that, wired the real domain, `harshitbishnoi.dev`, through every place that hardcoded `localhost`. **No source file under `src/` changed** — the domain layout was chosen to make that true.

Target layout: `api.harshitbishnoi.dev` (Render Web Service), `app.harshitbishnoi.dev` (dashboard), `docs.harshitbishnoi.dev` (docs). All three share one registrable domain, which is what lets the `SameSite=Lax` session cookie flow between the dashboard and the API. `.dev` is on the HSTS preload list, so browsers refuse plain HTTP on it and the `Secure` cookie flag always has a channel.

`docs/openapi.yaml` gained a production `servers` entry, listed first so Scalar's "Test Request" console defaults to it. `docs/deployment.md` was rewritten Render-first with the real hostnames. `.env.example` documents the production `DASHBOARD_ORIGINS`. The Postman collection's `baseUrl` default moved to production in `scripts/generate-postman.js` and the collection was regenerated. The curl examples in `getting-started.md` and `sync-guide.md`, and the default `BASE_URL` in all five example clients, now point at production; the `EXERCISEDB_BASE_URL` override still wins, verified by running the JavaScript client against a local server.

A blanket find-and-replace clobbered the one sentence that legitimately mentions localhost — "Running locally? Swap it for `http://localhost:3000`" became a tautology. Caught and fixed; that line is now the only `localhost` reference left in the public docs, deliberately.

Two housekeeping fixes fell out. `examples/python/__pycache__/` had been created by `py_compile` during verification and was untracked but uncommitted-and-unignored; it is deleted and `__pycache__/` plus `*.pyc` are now in `.gitignore`. And `dashboard/` had **no `.gitignore` at all**, so `node_modules/` and `dist/` were headed for the repository; it now has one mirroring `website/`'s.

170 tests pass, lint clean, spec valid, docs build.

Before that, finished the writable parts of Phase 7: the deployment guide, the architecture notes, and the container artifacts. The remaining plan item — actually deploying and pointing a domain at it — is blocked on the owner, not on code.

**`docs/deployment.md`.** Covers the three separately-deployed components, the environment matrix, migrations having no `down`, Railway and Render specifics, and a post-deploy checklist (production `servers` entry in the spec, Lemon Squeezy webhook registration, API key rotation, one real `SIGTERM` check on the host).

Its most valuable section is a trap I found by reading the cookie code against the likely hosting layout. The session cookie is `SameSite=Lax`, and a browser sends a `Lax` cookie cross-origin **only when both sites share a registrable domain**. `api.exercisedb.dev` + `dashboard.exercisedb.dev` works. `something.up.railway.app` + `something.vercel.app` does not: `POST /auth/login` returns `200` and sets a cookie, the next `GET /me` returns `401`, CORS is configured correctly, and nothing in the logs explains it. The fix is to buy one domain and use subdomains; the alternative, `SameSite=None; Secure`, permits genuinely cross-site sends and therefore requires the CSRF protection this API does not have. **Buy the domain before deploying.**

The guide also records that `GET /health` is a **liveness** check by design — it touches no external service, so a Supabase outage cannot trigger a restart loop — and that there is consequently **no readiness endpoint**. Nothing verifies database connectivity before a container receives traffic.

**`Dockerfile` and `.dockerignore`,** following `agents-guidelines/core/deployment-rules.md`: multi-stage, `npm ci --omit=dev`, non-root `node` user, `NODE_ENV`/`PORT` baked in while every secret is injected at runtime, and a `HEALTHCHECK` against `/health`. `CMD` is `node server.js` rather than `npm start`, because npm does not forward `SIGTERM` and the graceful shutdown handler would never run — the same reason the guide and README say not to use `npm start`. **Docker is not installed in this environment, so the image has never been built.** Treat it as unverified.

**`website/architecture.md`** explains why V1 is a read-only public catalog and what that constraint buys (cacheability, local replicas, one-way sync); why private custom exercises are postponed rather than forgotten (per-row ownership would force row-level authorisation, per-user sync, and would destroy the "same request, same answer" property); the layering and its dependency-injection seams; the three sync decisions and the silent failure each one prevents; why API keys and sessions are separate credentials; and a closing list of what is deliberately absent — no ORM, no per-IP limiting, no readiness probe, no job queue, no circuit breaker.

Every claim in both documents was checked against source rather than memory: `secure: nodeEnv === PRODUCTION` in `security/sessions.js`, `SESSION_COOKIE_SAME_SITE = 'lax'`, `SHUTDOWN_TIMEOUT_MS = 10_000` against the platforms' ~30s `SIGKILL` window, `pino-pretty` requested only under `NODE_ENV=development` so `--omit=dev` is safe, and zero external calls in `routes/health.js`.

Before that, made the API survive the two failures it was known to handle badly: transient database errors, and being killed mid-deploy.

**Retries in `SupabaseRestClient.request`.** Exponential backoff with full jitter, three attempts, injectable `sleep` and `maxAttempts` for tests. `buildRequestError` now returns an `Error` carrying `status` rather than a string, which is what lets the loop distinguish a retryable `503` from a permanent `400`.

The load-bearing decision is that **retryability is gated on the HTTP method, not only on the failure**. A network error on a `GET` is safe to replay. A network error on a `POST` is not: the request may have reached Postgres and committed before the socket died, so replaying it could insert the row twice. Non-idempotent methods therefore retry on `429` alone, which PostgREST refuses before doing any work. Tests pin both directions — `never replays an insert after a network error` and `retries an insert on a 429`.

The retry log records the table but redacts the query string. PostgREST puts filters there, so a URL can carry `email=eq.alice@example.com` or `token_hash=eq.…`. Verified by driving a retry against a filtered `api_users` query and grepping the output: no email, no token hash, no service-role key.

**Graceful shutdown in `server.js`.** `SIGTERM` and `SIGINT` close the listener, let in-flight requests drain, and exit 0, with a 10-second `unref`'d backstop before a forced exit — below the ~30 seconds Railway and Render allow before `SIGKILL`.

Verified with a throwaway probe rather than by reading the code: a 1500 ms request was opened, `SIGTERM` raised 300 ms later, and the log shows the correct order — `shutdown signal received`, then `new request refused after SIGTERM`, then `IN-FLIGHT REQUEST COMPLETED (1560ms) {"finished":true}`, then `graceful shutdown complete`, exit 0. The first version of that probe was wrong: it registered `/slow` after `createApp()`, so the global API-key middleware returned `401` instantly and nothing was ever in flight. Note also that Windows has no real POSIX signals, so `kill -TERM` from bash does not reach Node — the probe raised the signal in-process. **This means SIGTERM delivery itself is unverified on a Linux host**; only the handler is.

170 tests pass (was 160). `docs/conventions.md` no longer lists graceful shutdown as deferred.

Before that, added structured logging with Pino and request correlation IDs — the two items `docs/conventions.md` had recorded as deferred. Both are now in the "Adopted from the guidelines" section instead.

**Dependencies added, the first change to the API's tree in the project's life:** `pino` (production) and `pino-pretty` (development only, because pretty-printing must never run in production). Required by `agents-guidelines/backend/node-rules.md` §10, which names Pino specifically.

`src/logging/logger.js` emits JSON everywhere, pretty-prints under `NODE_ENV=development`, and goes `silent` under `NODE_ENV=test` — a suite that prints a hundred JSON lines hides its own failures. Level comes from a new `LOG_LEVEL` env var, validated against the Pino levels by Zod, so a typo fails at boot rather than silently disabling logging.

Secrets are redacted at the logger, not at each call site, because a call site can be forgotten: `password`, `apiKey`, `key`, `token`, `tokenHash`, their nested forms, and the `authorization`, `cookie`, `x-api-key`, and `x-signature` headers. Verified by logging a payload stuffed with all of them and grepping the output — nothing leaked, while benign fields survived.

`src/middleware/requestLogger.js` runs first in the stack, ahead of `helmet` and the webhook raw-body parser, so anything that throws still has a request context. It mints a UUID or reuses an inbound `X-Request-Id`, echoes it, and stores it in an `AsyncLocalStorage` that `logger`'s `mixin` reads — so every line inside a request carries `requestId` without a single caller passing it. `buildProblemDetails` reads the same store, putting `requestId` into every error body.

An inbound `X-Request-Id` is sanitised to `[\w.-]` and capped at 128 characters before it reaches a header or a log line: it is attacker-controlled and could otherwise inject CRLF to forge log entries. The test for that could not be driven through supertest — Node's HTTP client refuses to _send_ a CRLF header — so `resolveRequestId` is exported and tested directly, with a comment saying why.

**This closes the diagnostic gap that cost real time twice.** A 5xx still returns a generic `detail` so internals never leak; the `requestId` is the compensating affordance. Verified end to end in production mode against an unreachable database: the response carried `requestId: 485fa7dd-…` and `X-Request-Id`, and exactly two log lines carried that id, one with the full stack showing `fetch failed` inside `SupabaseRestClient.request` via `authRepository.findApiKeyByHash`. That is precisely the transient failure previously diagnosed by hand.

**A real availability bug fell out of it.** `apiKeyAuth.js` fired `void authService.logUsage(...)` on `response.finish`. A rejection there — exactly what today's flaky Supabase produces — became an unhandled rejection _after_ the response was sent, and Node's default is to crash the process. Usage accounting failing must not take down the API. It now catches and logs; quota enforcement is unaffected because that already happened in `authenticateApiKey`. The regression test was checked against the old code first: it fails there and passes with the fix, so it tests the bug rather than agreeing with the implementation.

`server.js` logs `server started` structurally and now logs `fatal` on `uncaughtException` and `unhandledRejection` before exiting; previously either died with a bare stack and no record.

160 tests pass (was 145). Eight existing exact-match assertions on error bodies needed the new `requestId` member — entailed by the change, not optional. `docs/openapi.yaml` documents `requestId` on `ProblemDetail` and `X-Request-Id` in the intro.

Before that, wrote the five client examples and the Postman collection, closing the last two code items in Phase 7.

**Examples (`examples/`).** One client per language — JavaScript, Python, Swift, Dart, Kotlin — each doing the same three things: authenticate, handle an RFC 9457 error by its stable `code`, run the full sync loop. Each uses its language's standard library where possible (`urllib` in Python, `dart:io` in Dart, `java.net.http` in Kotlin), so a reader can follow them without installing anything first.

Every one encodes the three traps the sync guide documents: page on `hasMore` and never on `exercises.length`, because `limit` bounds change events rather than exercises; commit `latestChangeAt` and the records in a single transaction; branch on `changeType` rather than treating a tombstone's presence as a delete.

Three of the five were actually executed against a running API with a real key, not merely written: the JavaScript, Python, and Dart clients each listed exercises and completed a sync (`node --check`, `python -m py_compile`, and `dart analyze` all clean beforehand). The error path was exercised too — an invalid key produced `401 API_KEY_INVALID`, caught as a typed error in both JS and Python. **Swift and Kotlin were not compiled: no `swiftc` or `kotlinc` exists in this environment.** They were written against the verified spec and reviewed, but they are unexecuted and should be treated as such.

Python's example prints a plain hyphen rather than an em dash, because Windows consoles default to a codepage that cannot encode it and `print` raises. This was caught by running it, not by reading it.

`website/examples.md` renders all five with VitePress `<<<` snippet imports pointing at the real files in `examples/`, so the page cannot drift from the code. Verified by grepping the built HTML: `RATE_LIMIT_EXCEEDED` appears five times, once per language.

**Postman (`postman/`).** 28 requests across 7 tag-grouped folders, generated from `docs/openapi.yaml` rather than hand-written, so the spec stays the single source of truth. The converter emits an `{{apiKey}}` auth reference but never declares the variable, so it would not appear in Postman's variable editor; `scripts/generate-postman.js` declares it after conversion. `npm run postman:generate` regenerates and re-patches — a naive npm script would have silently dropped the variable every time, which is exactly what the README tells people to run.

That script also had to avoid `execFileSync`: Node 20+ refuses to spawn `npx.cmd` without a shell (`EINVAL`), and passing an argument array through a shell triggers a deprecation warning about unescaped concatenation. It uses a fixed `execSync` command string built only from module constants.

Before that, built the developer dashboard and the browser-session auth it required, then closed the sync tombstone wart.

**Sessions (migration 013, applied and verified on hosted Supabase).** The dashboard could not be built on the existing auth: `/me/*` sat behind `apiKeyMiddleware`, so listing your API keys required already holding one — and the plaintext key is shown exactly once. That chicken-and-egg is why `login()` minted a fresh key on every call, the "key sprawl" issue logged for months. `POST /auth/login` and `/auth/register` now set an `httpOnly`, `SameSite=Lax`, `Path=/` `exdb_session` cookie holding a 256-bit random token; `api_sessions` stores only its SHA-256 hash with an expiry and a `revoked_at`. `POST /auth/logout` revokes server-side. `login()` no longer issues an API key — a breaking change to `/auth/login`, safe only because the API has no consumers, the same reasoning that justified RFC 9457. No dependency was added: Express sets cookies natively and `readCookie` parses the one header we need.

`createSessionOrApiKeyMiddleware` guards `/me/*` and `/billing/checkout`, accepting a session or a key. The session path deliberately never reaches `apiKeyMiddleware`, which is what charges daily quota — reading your own usage page must not cost you requests. `/billing/checkout` was remounted ahead of the global API-key middleware so the dashboard can buy a plan with a cookie.

CORS was split rather than loosened. `cors()` was open to every origin, which is right for a key-in-header public API and unsafe the moment cookies exist: `Access-Control-Allow-Origin: *` is invalid with credentials, and reflecting an arbitrary origin would let any site drive a signed-in dashboard. A delegate now returns `origin: '*'` for the catalog and an explicit `DASHBOARD_ORIGINS` allowlist plus `credentials: true` for `/auth`, `/me`, `/billing`.

Verified against the running API and the live database, not only the suite: register set the cookie and returned the one-time key; `GET /me` and `/me/keys` succeeded with a cookie and **no** API key; login returned no `apiKey`; a forged token got `401 SESSION_INVALID` as `problem+json`; no credential got `401 AUTHENTICATION_REQUIRED`; a token captured before logout was dead afterwards, proving revocation is server-side; the API-key path still charged quota (`X-RateLimit-Remaining: 999`) while `api_usage_daily` stayed empty for session traffic; an evil origin received no `Access-Control-Allow-Origin` on `/me` while the catalog still returned `*`. In `api_sessions` only 64-char hashes were stored, never the token. The unique constraint and the `expires_at > created_at` check both rejected bad rows. Test accounts were deleted afterwards and the cascade removed their sessions.

**Dashboard (`dashboard/`).** Vite + Vue 3 + vue-router, its own `package.json`; the API's dependency tree is unchanged. Views: overview with plan changes, API keys with one-time reveal and revoke, usage, login, register. `src/api/client.js` sends `credentials: 'include'` and turns RFC 9457 bodies into a typed `ApiError` whose `code` is the stable member. Because the cookie is `httpOnly`, "am I signed in?" is answered by calling `/me` and treating 401 as no.

The design system is imported from `website/.vitepress/theme/design-system.css`, never copied, so there remains one source of design values; `vite.config.js` sets `server.fs.allow` so the dev server may read across the package boundary, and both `npm run dev` and `npm run build` were confirmed to resolve it. Its dark tokens hang off a `.dark` class that only VitePress toggles, so the dashboard would have rendered light for every dark-mode reader; `src/styles/theme.js` binds that class to `prefers-color-scheme`.

**Sync tombstones.** With `include_deprecated=true` a deprecated exercise was returned in `data.exercises` _and_ listed in `data.tombstones`, so a client applying tombstones as deletes destroyed the record it had just asked to keep. Tombstones now carry only `deleted` when deprecated records are included; deprecation is read from the record's own `status`, which was always in the payload. `docs/openapi.yaml` had asserted the opposite ("it will not appear in `exercises`") and is corrected.

145 tests pass (was 123), `eslint` clean, `npm run format:check` now warns only on `.mcp.json` and `.claude/settings.local.json`, Redocly validates the spec with seven warnings — the six known plus `/auth/logout` having no 4xx, which is intentional. Both sites build.

Before that, made `GET /sync/exercises` self-sufficient by adding `data.latestChangeAt`, so clients no longer need a `/sync/metadata` call to obtain a sync watermark. Additive; no existing field changed.

The naive version — recomputing the timestamp on every page — is a trap. A change written mid-sync at an already-passed offset would not be delivered, yet committing the last page's timestamp would advance past it, losing that record permanently. So the watermark is read **once, before the first page's events** (`syncService.js`, `syncExercises`), and carried inside the opaque cursor as `{ offset, watermark }`. Every page of one sync therefore returns an identical `latestChangeAt` and whichever value the client commits is safe. Cursors were already documented as opaque, so this costs no contract. Cursors issued before this change carry no `watermark` key; `decodeCursor` distinguishes absent (re-read it) from explicit `null` (catalog had no change events) via `Object.hasOwn`, so old cursors stay valid.

`syncRepository.getLatestChangeAt()` is a new single-row query on `exercise_change_events`; it runs only on a sync's first page. `getSyncMetadata` is untouched and still returns `latestChangeAt` for cheap "has anything changed" polling.

Also corrected the `Tombstone` schema description in `docs/openapi.yaml`, which claimed a tombstoned record "will not appear in `exercises`". That is false when `include_deprecated=true`, where a deprecated record is returned in both arrays.

Verified: 120 tests pass (up from 116), `eslint` clean, Redocly reports the spec valid with the same six known warnings, the docs site builds, and a decoded live cursor reads `{"offset":1,"watermark":"2026-07-02T09:14:00.000Z"}` — confirming the watermark is genuinely embedded rather than the unit test agreeing with itself. Not yet exercised against hosted Supabase.

Before that, wrote `website/sync-guide.md`, the Phase 7 sync integration guide, and added a "Guides" sidebar section for it. `getting-started.md`'s closing "a sync integration guide is coming" now links to it.

The guide was written against `syncService.js`, `syncRepository.js`, and `routes/sync.js` rather than from the endpoint names, which surfaced three behaviours a plausible-sounding guide would have got wrong:

Pagination bounds **change events**, not exercises. Events are deduplicated by exercise id and deleted rows are filtered out, so a full page of 100 events routinely returns fewer than 100 exercises. A client looping on `exercises.length === limit` terminates early and silently loses records. `hasMore` (equivalently, a non-null `nextCursor`) is the only correct signal, and the guide says so in a `danger` block.

With `include_deprecated=true`, a deprecated exercise is returned in **both** `exercises` and `tombstones` — the tombstone filter at `syncService.js:45` matches `deprecated` regardless of the flag, while `selectExerciseIdsForFetch` also fetches the record. Applying tombstones as unconditional deletes therefore deletes the row the caller just asked to keep. The guide branches on `changeType`: `deleted` removes, `deprecated` flags.

There is no watermark derivable from a sync response. Only tombstones carry `changedAt`; created/updated exercises do not. The correct pattern is to read `latestChangeAt` from `/sync/metadata` **before** paging and commit it only after the last page succeeds, since `updated_since` filters `changed_at > value` (strictly greater, so re-sending the committed timestamp never redelivers). The guide also requires records and watermark to commit in one local transaction, because a watermark that commits without its records loses those exercises until they next happen to change.

Verified by building: `npm run build` passes and `.vitepress/dist/sync-guide.html` is emitted. VitePress fails builds on dead links, so the cross-link from getting-started resolves.

Before that, added `website/overview.md` and pointed the sidebar and nav at it. The sidebar's "Overview" entry previously linked to `/`, which is the marketing home with the hero layout, so clicking a docs link dumped the reader on the landing page. The home page is still reachable from the site title.

The overview explains the concepts the endpoint list assumes: that the catalog is public and read-only, that summaries and details are different shapes and why, that slugs and ids both resolve a record, how variations/progressions/regressions relate, that reference data is fetched once and cached, why clients should sync rather than poll, that tombstones are the only signal a record disappeared, that premium exercises are filtered from lists rather than erroring, and that errors are RFC 9457 with a stable `code`.

Before that, rewrote `docs/openapi.yaml` from a skeleton into a complete contract. It had 24 endpoints and 51 response entries, of which **zero** carried a response body — which is why the rendered reference looked empty. Scalar renders what the spec contains.

It now has 26 paths, 27 operations, 121 responses, and not one lacks a content block. Every success response is a composed schema: a shared `SuccessEnvelope` combined via `allOf` with a typed `data` member, so the `{ success, data }` wrapper is declared once rather than repeated 27 times. Fifty schemas are defined and all fifty are referenced; all 207 `$ref`s resolve.

`ProblemDetail` was previously defined and never used. It is now reachable from eight shared `components/responses` entries — `BadRequest`, `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `TooManyRequests`, `BadGateway`, `InternalServerError` — which every operation references. `TooManyRequests` documents the `Retry-After` header.

`/billing/checkout` and `/webhooks/lemon-squeezy` were undocumented despite shipping in Phase 6, and are now covered, including the `X-Signature` header and the `Location` header on checkout.

Every field name and type was read out of the source rather than invented: `exerciseMappers.js` for the exercise shapes, `referenceRepository.js` for the reference models, `syncService.js` for tombstones and cursor pagination, `authService.js` for account and key serialisation, and migrations `002` and `004` for the enum values and column types. This surfaced a bug in the previously written getting-started guide, which showed a `pagination.total` field that does not exist — list pagination returns only `limit` and `offset`.

Validated with Redocly's linter, run through `npx` without adding a dependency: zero errors. It caught a defect my own parse check missed — `example: id,slug,name` inside a YAML flow mapping parses as `example: id` plus two stray keys. Valid YAML, wrong semantics. Six warnings remain and are all understood: the only server is localhost; `/health` legitimately has no 4xx; and four "ambiguous path" warnings for `/exercises/slug/{slug}` against `/exercises/{id}/…`, which Express resolves by declaration order since the slug route is registered first and ids are UUIDs.

Before that, scaffolded the Phase 7 documentation site in `website/`, a VitePress project with its own `package.json`. Its three dependencies (`vitepress`, `vue`, `@scalar/api-reference`, all pinned exactly) are devDependencies of the site alone; the API's tree is unchanged and still carries five production dependencies.

The design system in `website/.vitepress/theme/design-system.css` is the single source of truth for every design value. Primitives are never referenced by components; components use semantic tokens, which the `.dark` scope re-points. A fourth section bridges those tokens onto VitePress's `--vp-*` variables, the only place a `--vp-` name may appear. Contrast was measured, not assumed: a script resolved every `var()` chain in both scopes and computed WCAG ratios, which caught four failures — `teal-500` at 3.17:1 was assigned as the light-mode hover colour, dark `text-subtle` sat at 4.11:1, and the status greens, ambers, reds, and blues failed in one theme or the other. Interaction states now darken on light surfaces and lighten on dark ones, `--ex-gray-450` exists solely so dark subtle text clears the bar, and each status hue carries two steps. All 22 pairs pass 4.5:1 in both themes.

Scalar is mounted through `defineClientComponent` because it reads `window` at import time and cannot be server-rendered. It reads `/openapi.yaml`, which `scripts/sync-spec.js` copies from `docs/openapi.yaml` at build time and `.gitignore` keeps out of source control — there is exactly one spec.

Verified by building and serving the site, not by trusting the build's exit code. All four routes return 200, the served spec is the real one, our `--vp-*` overrides land after the default theme's so they win the cascade, 28 of the 29 mapped variables are actually consumed by the theme (`--vp-shadow-2` is a real VitePress variable its default theme happens not to use), and the 2.6 MB Scalar bundle is code-split into its own chunk that the home page never loads.

Before that, three tasks: the two preparatory ones agreed before billing, then Phase 6 itself.

Task 1 created `docs/conventions.md`, recording which guideline files do not apply to this stack (TypeScript, Prisma), which deviations are deliberate and why (per-API-key daily quotas instead of `express-rate-limit`; the `{ success, data }` success envelope), what was adopted (RFC 9457 errors), and what is deferred (Pino, request IDs, `X-RateLimit-Reset` format, per-endpoint error docs). `CLAUDE.md` now loads it alongside `AGENTS.md`. `AGENTS.md` and `agents-guidelines/` were left untouched — the latter is a portable, source-backed library and is not the place for one project's local decisions.

Task 2 replaced the `{ success: false, error: {...} }` error body with RFC 9457 Problem Details. `src/errors/problemDetails.js` builds and sends the body, deriving `type` and `title` from the existing error `code`, which is retained as an RFC 9457 extension member so clients keep a machine-readable identifier. Server errors (5xx) have their `detail` replaced with a generic message so internals never leak. `errorHandler` and `notFound` both route through it. The missing `Retry-After` header is now set on `429` responses, sourced from a new optional `retryAfterSeconds` field on `AppError`, populated by the rate-limit throw in `authService`. `docs/openapi.yaml` gained a `ProblemDetail` component schema. Eight error-shape assertions across three test files were updated to the new contract.

Task 3 built Phase 6 billing. Migration `012` adds `billing_provider`, `billing_customer_id`, `billing_subscription_id`, `subscription_status`, `subscription_renews_at`, and `subscription_ends_at` to `api_users`, plus a `billing_webhook_events` table with a unique `(provider, event_key)` constraint. `src/billing/lemonSqueezyProvider.js` verifies `X-Signature` as an HMAC-SHA256 hex digest of the raw body using `timingSafeEqual`, parses webhook payloads through a Zod schema because third-party data is untrusted, and creates JSON:API checkouts with a 10-second `AbortController` timeout. `billingService` depends only on the provider interface, never on Lemon Squeezy directly. `src/routes/webhooks.js` is mounted in `app.js` ahead of both `express.json()` and `apiKeyMiddleware`, so the raw body survives for HMAC verification and the provider is not asked for an API key. `restClient.upsert` gained an `ignoreDuplicates` option, which makes webhook deduplication race-safe without a read-then-write.

All three tasks were verified against real HTTP, not only the test suite. For billing specifically: a genuinely HMAC-signed purchase upgraded the account to `pro`, a byte-identical redelivery was deduplicated without a second tier change, a forged signature returned a `problem+json` 401, and a cancellation dropped the account to `free`.

Migration `012` was then applied to hosted Supabase through the Supabase MCP server, and `billingRepository` was exercised against the live database rather than a stub. This confirmed the one assumption that unit tests could not reach: PostgREST's `Prefer: resolution=ignore-duplicates` returns an empty array on conflict, which is what makes `recordWebhookEvent` return `null` for a duplicate delivery. Without that behaviour the idempotency guard would silently fail open. The verification row was deleted afterwards; `billing_webhook_events` is empty.

## In Progress

Nothing mid-flight. **Phase 3 has begun** — its first batch (machine variants, 8
records) is seeded and verified. **138 exercises live** (78 v1 + 52 v2 + 8 v3), 260
relationship links, exact-match to fixtures, fully reciprocal.

Phase 3 runs **one themed batch at a time** (owner's decision) to keep §2
granularity judgment sharp — this phase has no defined end and fragmentation is the
main risk. Remaining Phase 3 themes, each its own batch:
- **Smith / landmine / band variants** — Smith RDL/lunge/shrug, landmine squat/RDL/
  row, band press/pull/squat, suspension work. More records are cues not records
  here — apply §2 hard.
- **Conditioning & cardio modalities** — rowing machine, elliptical, stair climber,
  air bike, ski erg, battle ropes, burpees, box jumps. Mostly standalone.
- **The long tail**, indefinitely.

NOTE on versioning: each Phase 3 batch bumps `catalogVersion` (machine = 3, **next
batch = 4**, etc.) so `sync` reports each batch distinctly. Confirm the intended
number before seeding each one.

Uncommitted: the `machine-variants.json` batch plus the 11 reciprocal-link edits to
existing files (sample-exercises/push/pull/squat) and HANDOFF/catalog-plan. Prior
work (Phase 1, Phase 2, parentMuscleId removal) was committed by the owner.

Resolved earlier this session: `parentMuscleId` dropped from the contract.

Phase 2 decisions locked with the owner this session:
- **Approach:** go straight to batches (no separate pre-approved list); review the
  JSON diff per batch. Design each batch so its relationship targets are
  self-contained to avoid dangling references.
- **First group: arms.** Remaining Phase 2 groups: shoulders, legs, core, back.
- **`parentMuscleSlug`: left for now** — flat 21-muscle list, `mapMuscleRow` keeps
  `parent_muscle_id: null`. Not wired, not dropped from the contract. Revisit as
  its own task later.
- All Phase 2 records carry **`catalogVersion: 2`** so `sync` reports them.

Uncommitted since the owner's last commit: the push, pull, and
carry-rotation-gait batches (`push.json`, `pull.json`,
`carry-rotation-gait.json`, plus the in-place corrections in
`sample-exercises.json`) and HANDOFF. Squat and hinge work plus migration 014 were
committed by the owner earlier.

Uncommitted: migration `014` is applied to the live DB but the working tree still
holds unstaged changes across many files (the reconciliation work, the squat
fixture, migration 014, the `core` enum additions to the validator/openapi, and
docs). None of it is committed yet — commit when the owner asks.

## Pending

Documentation content, one task per guide: reference `ProblemDetail` from every 4xx/5xx response in `docs/openapi.yaml`; request/response examples in the spec; sync integration guide; example code for JavaScript, Python, Swift, Dart, and Kotlin; Postman collection; deployment guide; architecture notes. Then deploy the site — the root directory for the build is `website/`, the build command `npm run build`, and the output `website/.vitepress/dist`.

Create a Lemon Squeezy store, three subscription variants (basic, pro, enterprise), and a webhook subscribed to the `subscription_*` events, then populate the six `LEMON_SQUEEZY_*` values in `.env`. Rotate the API key that was pasted into a chat transcript before any production deployment.

Phase 7 developer experience docs.

## Known Issues

- **Seeder reconciliation does not cover reference-table deletions.** Dropping a
  muscle/equipment slug from the fixtures still does not remove its row — only
  exercise *link* rows are reconciled. Deleting a referenced reference row would
  hit an `on delete restrict` FK, and dropping a published slug is a
  breaking-change event that per `api-data-layer-rules.md` warrants explicit
  confirmation each time. `back`/`shoulders` were already removed by the earlier
  truncate. Left out deliberately; build it as its own task if a future phase
  needs to retire a reference slug.
- **`exercise_aliases` is still additive-only.** Reconciliation skips it (free-text
  key, unsafe in a `not.in.()` filter). A removed alias lingers in the DB. Low
  harm; reconcile it separately if it ever matters (e.g. delete-by-synthetic-id
  after a read).
- ~~**Squat pilot awaits review before seeding.**~~ Resolved: reviewed, seeded,
  and verified against the live DB (26 exercises, 51 relationship links matching
  fixtures exactly). Migration `014` (the `core` enum value) was applied to close
  the enum blocker.
- **Pre-existing relationship asymmetry left in place:** `dumbbell-shoulder-press`
  regresses to `push-up`, which push-up does not mirror — and push-up→shoulder-press
  is not a real progression pair anyway. Push-family Phase 0.2 audit debt, out of
  squat scope. Fix when the push batch is drafted.
- The reciprocity check that validated the squat batch is a one-off node script,
  not a committed test. `fixtures:validate` enforces non-dangling references but
  **not** reciprocity (by design — §5.2 makes it a review responsibility).
  Consider promoting the check into `fixtures:validate` or a test if review
  fatigue becomes a risk across many batches.
- `docs/openapi.yaml` is 1,529 lines, past the 500-line hard limit. Deliberately not split; the reasoning is recorded in `docs/conventions.md`.
- The spec's only `servers` entry is `http://localhost:3000`. Scalar's "Test Request" console therefore targets localhost. Add the production URL when the API is deployed.
- Redocly warns that `/exercises/slug/{slug}` is ambiguous against `/exercises/{id}/related`, `/variations`, `/progressions`, and `/regressions`. Benign in practice — Express matches by declaration order and the slug route is registered first — but a genuinely OpenAPI-ambiguous surface. Renaming to `/exercises/by-slug/{slug}` would remove it at the cost of a breaking change.
- `website/.vitepress/theme/design-system.css` is 308 lines, past the 300-line soft limit. Not split: a token file is a single responsibility, and separating primitives from semantic tokens would make every color change touch two files. Revisit only if it grows substantially.
- `website/`'s own `npm audit` reports 3 vulnerabilities (2 moderate, 1 high) in the VitePress toolchain. `npm audit --omit=dev` reports **zero**: all three are devDependencies of a static site generator, they never reach a runtime, and they are isolated from the API's dependency tree. Not fixed, because forcing upgrades on a working toolchain trades a theoretical risk for a real one.
- The Scalar API reference bundle is 2.6 MB. It is code-split and loads only on `/api-reference`; the home page pulls 4 KB. Acceptable, but if first-paint on that page matters later, Scalar's standalone build or a lighter renderer are the alternatives.
- The docs site was confirmed in a browser: Scalar renders the reference and the teal accent from the design system is applied, so the `--vp-*` bridge works in real DOM.
- `include_deprecated=true` returns a deprecated exercise in both `data.exercises` and `data.tombstones`. This is now documented in the sync guide, but it is arguably a design wart: a caller who asked for deprecated records still has to filter them out of the tombstone array. Consider whether tombstones should exclude `deprecated` when `include_deprecated=true`. That would be a breaking change to a success-response shape.
- `GET /sync/exercises` was not exercised against hosted Supabase after `getLatestChangeAt` was added. The query mirrors the existing one in `getSyncMetadata`, which is proven, but a live smoke test would confirm it.
- Three tests were added and three modified in the same task that changed the response shape (`tests/syncService.test.js`, `tests/syncRoutes.test.js`, `tests/syncRepository.test.js`). `AGENTS.md` treats test authoring as a separate task; the two exact-match `toEqual` assertions could not survive an added field, so the modification was entailed rather than optional. Flagged.
- Deep links into the Scalar reference (`/api-reference#…`) are avoided because Scalar's anchor scheme is not verified. Do not add them without checking in a browser.
- `agents-guidelines/` was added to `.prettierignore`, which fixes the long-standing `npm run format:check` failure. This was flagged as a related issue two tasks ago and never explicitly approved. Trivially revertible.
- `npm run format:check` still warns on `.mcp.json` and `.claude/settings.local.json`. Both are editor/harness files, not project source.
- `api_users.stripe_customer_id` (migration 007) is now dead. It predates the provider-neutral decision and is superseded by `billing_customer_id`. Dropping a column is destructive and was not done. Decide whether to drop it in a later migration.
- No migration in this project has a corresponding `down`. `agents-guidelines/backend/api/api-data-layer-rules.md` requires every `up` to be reversible. Migration `012` follows the existing convention rather than introducing a one-off. Worth fixing project-wide as its own task.
- Lemon Squeezy sends no event id and no timestamp header, so the timestamp-based replay window required by `agents-guidelines/backend/api/webhook-rules.md` is not implementable. Idempotency on `sha256(raw body)` is the substitute. A genuinely distinct event with a byte-identical body would be treated as a duplicate; in practice `updated_at` differs.
- Webhooks are processed synchronously rather than acknowledged first and processed in a background job, as `webhook-rules.md` recommends. Processing is one database update, and there is no job queue in this project. Revisit if processing grows.
- There is no reconciliation job polling Lemon Squeezy to repair state after a lost webhook, which `webhook-rules.md` requires. Flagged, not built.
- `src/repositories/billingRepository.js` has no unit test. The provider, service, and routes are covered.
- `npm run format:check` fails on `agents-guidelines/**` and `agents-guidelines/README.md`. These files were committed unformatted and are not listed in `.prettierignore`. Pre-existing; reformatting 36 files was outside the scope of this task. Fix by adding `agents-guidelines/` to `.prettierignore` or running Prettier across them once.
- Unmatched routes return `401 API_KEY_REQUIRED` rather than `404 NOT_FOUND`, because `apiKeyMiddleware` is mounted globally in `src/app.js` ahead of `notFound`. This is defensible — it avoids leaking route existence to unauthenticated callers — but it means `notFound` only executes for authenticated requests. Undocumented behaviour; decide whether to keep it deliberately.
- `src/errors/problemDetails.js` has no dedicated unit test. Its behaviour is covered indirectly by the updated route tests. Writing tests is a separate explicit task per `AGENTS.md`.
- One test was added rather than only modified: `tests/apiKeyMiddleware.test.js` gained a `Retry-After` assertion for the header introduced in the same task. Flagged because `AGENTS.md` treats test authoring as a separate task.
- `X-RateLimit-Reset` is emitted as an ISO 8601 string where `rest-api-rules.md` specifies a Unix timestamp. Changing it breaks a success-response header contract. Recorded in `docs/conventions.md` as deferred.
- No request correlation ID is emitted in error responses or logs, which `api-general-rules.md` requires. Deferred with the Pino logging task.
- `src/services/authService.js` is now 294 lines, past the 300-line soft limit warning threshold once more code is added. Do not add billing logic to it.
- `examples/swift/ExerciseDB.swift` and `examples/kotlin/ExerciseDb.kt` have never been compiled or run — no Swift or Kotlin toolchain exists in this environment. The other three were executed against the live API. Compile both before publishing them as reference clients.
- The Postman collection is generated output committed to the repository. It goes stale the moment `docs/openapi.yaml` changes without a regeneration. There is no CI check that they agree.
- `examples/` is linted by neither `eslint` (it is not excluded, so `examples/javascript/exercisedb.js` _is_ linted — but the `.py`, `.swift`, `.dart`, `.kt` files are not checked by anything) nor covered by tests.
- The `Dockerfile` has never been built: Docker is not installed in this environment. Build it once before relying on it. The `wget`-based `HEALTHCHECK` assumes busybox, which `node:20-alpine` provides.
- The readiness monitor does not guarantee against a Supabase inactivity pause, cannot restore a paused project, and GitHub disables it after 60 days without repository activity.
- The Postman collection has not been regenerated for `GET /health/ready`.
- The session cookie's `SameSite=Lax` makes the dashboard and API domains a deployment-time constraint, not a runtime setting. They must share a registrable domain. Recorded prominently in `docs/deployment.md`.
- Retries are bounded at three attempts with no circuit breaker. If Supabase is down rather than flaky, every request pays three attempts plus backoff before failing, which under load turns a database outage into thread exhaustion. A circuit breaker is the next step if this ever matters.
- `insert` still fails outright on a network error, by design — it cannot be replayed safely. `api_usage_log` writes are the common case and are already swallowed, but a failed `register` returns `500` and the user must retry by hand. Making inserts idempotent would need a client-supplied idempotency key.
- Graceful shutdown's `SIGTERM` handler is verified only in-process: Windows has no POSIX signals, so the probe used `process.emit('SIGTERM')`. Actual signal delivery is unverified and should be checked once on the deployed Linux host.
- `SupabaseRestClient` now imports `logger`, so the transport layer depends on Pino. This is deliberate — it is infrastructure, not domain — but services and repositories still log nothing and should stay that way.
- `pino-pretty` is a devDependency, and `logger.js` only requests it when `NODE_ENV=development`. A production install (`npm ci --omit=dev`) that is then run with `NODE_ENV=development` will crash on the missing transport. Correct behaviour, surprising failure mode.
- `server.js` exits on `uncaughtException` and `unhandledRejection` without draining in-flight requests. `node-rules.md` wants a SIGTERM handler that closes the server gracefully. Recorded in `docs/conventions.md` as belonging with the deployment task.
- `logger` is imported only by `server.js` and the three middleware that log (`requestLogger`, `errorHandler`, `apiKeyAuth`). `problemDetails.js` deliberately imports `requestContext` instead, which pulls in nothing but `node:async_hooks` — so reading a request id costs no dependency on Pino or on `env`. Keep it that way: services and repositories currently log nothing, and pushing `logger` into them would couple the domain layer to a transport.
- `src/repositories/sessionRepository.js` has no unit test. The service, middleware, cookie parsing, and routes are covered, and the table's constraints were verified against the live database.
- Expired sessions are never deleted from `api_sessions`. `authenticateSession` rejects them, so this is a housekeeping matter, not a security one. A periodic `delete from api_sessions where expires_at < now()` belongs in a cron task.
- Sessions are not revoked on password change, and there is no "sign out everywhere" control, so a stolen session survives a password reset. `revokeAllSessions` / `revokeSessionsForUser` were removed as uncalled code; re-add them when this is built.
- `dashboard/` adds four devDependencies (`vite`, `vue`, `vue-router`, `@vitejs/plugin-vue`) in its own `package.json`. `npm audit` there reports 2 vulnerabilities (1 moderate, 1 high) in the Vite toolchain; as with `website/`, these are build-time only and never reach a runtime.
- `dashboard/` is excluded from the root `eslint` config, matching `website/`. Its Vue SFCs and browser globals are not parseable by the API's flat config, and adding `eslint-plugin-vue` would pull a linter toolchain into the API package. Prettier does format it.
- The dashboard has no test suite. The auth flows it depends on are covered server-side.
- `login` no longer mints an API key per login; the key-sprawl issue is resolved. Accounts created before this change may hold many `Login`-labelled keys, which are still live. There is no bulk-revoke path.
- `npm install` reported 5 audit findings: 3 moderate, 1 high, and 1 critical. Dependency upgrades or `npm audit fix --force` were not run because that can introduce breaking changes and is outside the current phase.
- Git required `safe.directory` configuration because the repository was initialized under the sandbox user and pushed under the Windows user.
- Supabase security advisor still warns that the `citext` extension is installed in `public`. Moving it should be handled as a separate migration decision because `api_users.email` currently uses `citext`.
- Supabase performance advisor reports unused indexes because there is not enough real query traffic yet; do not remove them until production-like usage exists.
- Hosted Phase 5 smoke verification created disposable developer account `phase5-smoke-1781534150806@example.com`; there is no admin cleanup endpoint yet. Email verification, which would have prevented this, was considered and then dropped when the project pivoted back to billing.

## Files Status

- Created: `.env.example`, `.gitignore`, `.prettierignore`, `.prettierrc`, `README.md`, `HANDOFF.md`, `data/reference/muscles.json`, `data/reference/equipment.json`, `data/reference/categories.json`, `data/reference/exercise-flags.json`, `data/reference/joint-regions.json`, `data/exercises/sample-exercises.json`, `docs/openapi.yaml`, `docs/database-schema.md`, `docs/conventions.md`, `eslint.config.js`, `package.json`, `package-lock.json`, `scripts/validate-fixtures.js`, `scripts/seed-reference-data.js`, `scripts/import-sample-exercises.js`, `server.js`, `supabase/migrations/001_enable_extensions.sql`, `supabase/migrations/002_create_enums.sql`, `supabase/migrations/003_create_reference_tables.sql`, `supabase/migrations/004_create_exercises.sql`, `supabase/migrations/005_create_exercise_relations.sql`, `supabase/migrations/006_create_media_and_sync.sql`, `supabase/migrations/007_create_api_users_keys_usage.sql`, `supabase/migrations/008_create_indexes_and_triggers.sql`, `supabase/migrations/009_create_rls_and_grants.sql`, `supabase/migrations/010_harden_functions_and_indexes.sql`, `supabase/migrations/011_revoke_public_helper_execution.sql`, `supabase/migrations/012_add_billing_fields.sql`, `src/app.js`, `src/billing/lemonSqueezyProvider.js`, `src/config/billingEnv.js`, `src/config/env.js`, `src/config/supabaseEnv.js`, `src/constants/billing.js`, `src/constants/rateLimits.js`, `src/constants/service.js`, `src/errors/AppError.js`, `src/errors/problemDetails.js`, `src/import/catalogFixtureFiles.js`, `src/import/catalogImportPlans.js`, `src/import/catalogSeeder.js`, `src/middleware/apiKeyAuth.js`, `src/middleware/errorHandler.js`, `src/middleware/notFound.js`, `src/repositories/authRepository.js`, `src/repositories/billingRepository.js`, `src/repositories/exerciseMappers.js`, `src/repositories/exerciseQueries.js`, `src/repositories/exerciseRepository.js`, `src/repositories/referenceRepository.js`, `src/repositories/syncRepository.js`, `src/routes/auth.js`, `src/routes/billing.js`, `src/routes/exercises.js`, `src/routes/health.js`, `src/routes/references.js`, `src/routes/sync.js`, `src/routes/webhooks.js`, `src/security/apiKeys.js`, `src/security/passwords.js`, `src/services/authService.js`, `src/services/billingService.js`, `src/services/exerciseService.js`, `src/services/referenceService.js`, `src/services/syncService.js`, `src/supabase/restClient.js`, `src/utils/slugs.js`, `src/validation/catalogFixtures.js`, `tests/apiKeyMiddleware.test.js`, `tests/authRepository.test.js`, `tests/authRoutes.test.js`, `tests/authSecurity.test.js`, `tests/authService.test.js`, `tests/billingService.test.js`, `tests/lemonSqueezyProvider.test.js`, `tests/webhookRoutes.test.js`, `tests/catalogFixtures.test.js`, `tests/catalogSeeder.test.js`, `tests/env.test.js`, `tests/exerciseRepository.test.js`, `tests/exerciseService.test.js`, `tests/exercisesRoutes.test.js`, `tests/health.test.js`, `tests/importPlans.test.js`, `tests/migrations.test.js`, `tests/referenceRepository.test.js`, `tests/referenceRoutes.test.js`, `tests/slugs.test.js`, `tests/supabaseEnv.test.js`, `tests/supabaseRestClient.test.js`, `tests/syncRepository.test.js`, `tests/syncRoutes.test.js`, `tests/syncService.test.js`
- Modified: `CLAUDE.md` once loaded `docs/conventions.md` alongside `AGENTS.md` (it is empty now); `src/app.js` mounts the webhook router ahead of `express.json()` and `apiKeyMiddleware`, and wires the billing service; `src/supabase/restClient.js` adds an `ignoreDuplicates` upsert option for race-safe webhook idempotency; `.env.example` documents the six `LEMON_SQUEEZY_*` values; `README.md` adds a Billing section covering configuration, checkout, subscription lifecycle, and local webhook testing; `IMPLEMENTATION_PLAN.md` marks Phase 6 complete and records the Lemon Squeezy decision; `tests/migrations.test.js` expects migration `012`; `src/constants/service.js` adds `ERROR_TYPE_BASE_URL`; `src/errors/AppError.js` accepts an optional `retryAfterSeconds`; `src/middleware/errorHandler.js` and `src/middleware/notFound.js` emit RFC 9457 problem+json and set `Retry-After`; `src/services/authService.js` attaches `retryAfterSeconds` to the 429 throw; `docs/openapi.yaml` documents the `ProblemDetail` schema; `tests/apiKeyMiddleware.test.js`, `tests/exercisesRoutes.test.js`, and `tests/syncRoutes.test.js` assert the new error contract; `README.md` documents registration, API-key usage, protected endpoint examples, rate limit headers, and Phase 5 status; `IMPLEMENTATION_PLAN.md` marks Phase 5 complete and renames Phase 6 to provider-neutral billing; `PLAN.md` was updated locally but is git-ignored by project policy; `src/app.js` wires auth, API-key middleware, and protected routers; `src/repositories/exerciseQueries.js` supports Phase 4 list sync filters; `src/repositories/referenceRepository.js` exposes shared catalog enum metadata; `src/routes/exercises.js` validates sync list filters and gates premium rows; `src/supabase/restClient.js` adds PATCH support
- Currently Being Edited: none
- Planned to Edit: new `website/` pages for language examples, deployment, architecture notes, and an error-code index; a Postman collection
- Added this session: `supabase/migrations/013_create_api_sessions.sql`, `src/constants/sessions.js`, `src/security/sessions.js`, `src/repositories/sessionRepository.js`, `src/services/sessionService.js`, `src/middleware/sessionAuth.js`, `tests/sessionService.test.js`, `tests/sessionAuth.test.js`, `website/sync-guide.md`, and the whole `dashboard/` project
- Untouched: `AGENTS.md`, `agents-guidelines/**`, `.env`, the API's `package.json` dependency tree
