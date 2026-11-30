# ExerciseDB API

Production-grade public exercise catalog API for fitness app developers.

The catalog is complete and the API is **live in production** at
`https://api.harshitbishnoi.dev`, with full documentation at
[docs.harshitbishnoi.dev](https://docs.harshitbishnoi.dev). It serves a curated
catalog of **436 exercises** (catalog v18) across all eight movement patterns, each
with human-reviewed relationships (variations, progressions, regressions) that power
a graph-intelligence layer — equipment-aware substitutes, workout coverage analysis,
and progression pathfinding. A typed JavaScript/TypeScript client ships in
[`sdk/`](sdk/), and a developer dashboard for keys and usage lives in
[`dashboard/`](dashboard/).

Version 1 focuses on a public exercise catalog that client apps can sync and cache locally. Private user-created exercises, food data, workout generation, and a full custom admin panel are future expansions.

## Tech Stack

- Node.js
- Express.js
- PostgreSQL via Supabase
- Zod
- Vitest
- Supertest
- OpenAPI
- Vue 3 + Vite (developer dashboard) and VitePress (documentation site)

## Getting Started

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
copy .env.example .env
```

Start the development server:

```bash
npm run dev
```

Health check:

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "exercisedb-api",
    "version": "0.1.0",
    "environment": "development"
  }
}
```

`/health` does not read the database. This does, and answers `503` when it cannot:

```bash
curl http://localhost:3000/health/ready
```

In production an hourly [GitHub Actions monitor](.github/workflows/readiness-monitor.yml)
calls it. See [docs/deployment.md](docs/deployment.md#health-checks-and-monitoring).

Register a developer account and get the first API key:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"dev@example.com\",\"password\":\"change-this-password\",\"name\":\"Example Developer\"}"
```

The plaintext API key is returned once. Store it securely and use it with protected endpoints:

```bash
EXERCISEDB_API_KEY=exdb_your_key_here
```

List exercises:

```bash
curl "http://localhost:3000/exercises?limit=10&category=strength" \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

List exercises updated after a timestamp:

```bash
curl "http://localhost:3000/exercises?updated_since=2026-06-15T10:00:00.000Z&include_deprecated=true" \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Fetch one exercise:

```bash
curl http://localhost:3000/exercises/slug/push-up \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Search exercises by name, alias, or exact tag:

```bash
curl "http://localhost:3000/exercises/search?q=press&limit=10" \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Search exercise names with no API key (this is what powers the live search box on
the landing page):

```bash
curl "http://localhost:3000/public/search?q=split+squat"
```

It returns at most six `{ slug, name, category, difficulty }` rows, never premium or
inactive exercises, with no paging, so it cannot be used to copy the catalog. `q`
must be 2–60 characters. It is rate limited per client (60 a minute, 600 a minute
across everyone) and answers `429 RATE_LIMIT_EXCEEDED` with `Retry-After` beyond
that. Set `TRUST_PROXY_HOPS` when the API sits behind a reverse proxy, or every
visitor shares the proxy's address and one limit.

Fetch multiple exercise records:

```bash
curl "http://localhost:3000/exercises/bulk?ids=exercise-id-1,exercise-id-2" \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Fetch reference metadata:

```bash
curl http://localhost:3000/metadata -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/muscles -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/equipment -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/categories -H "x-api-key: $EXERCISEDB_API_KEY"
```

Walk an exercise's relationship graph — variations, progressions, and regressions:

```bash
curl http://localhost:3000/exercises/{id}/related      -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/exercises/{id}/variations   -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/exercises/{id}/progressions -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/exercises/{id}/regressions  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Graph intelligence — the endpoints a flat catalog can't offer:

```bash
# Equipment-aware substitutes: variations the caller can actually perform
curl "http://localhost:3000/exercises/{id}/substitutes?equipment=dumbbell,bench" \
  -H "x-api-key: $EXERCISEDB_API_KEY"

# Shortest progression path from one exercise up to another (or null)
curl "http://localhost:3000/exercises/{id}/path?to={targetId}" \
  -H "x-api-key: $EXERCISEDB_API_KEY"

# Stateless coverage analysis of a set of exercises (a workout)
curl -X POST http://localhost:3000/analyze/coverage \
  -H "Content-Type: application/json" \
  -H "x-api-key: $EXERCISEDB_API_KEY" \
  -d "{\"exerciseIds\":[\"id-1\",\"id-2\"]}"
```

Fetch sync metadata:

```bash
curl http://localhost:3000/sync/metadata \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Fetch changed exercise records since a local cache timestamp:

```bash
curl "http://localhost:3000/sync/exercises?updated_since=2026-06-15T10:00:00.000Z&limit=100" \
  -H "x-api-key: $EXERCISEDB_API_KEY"
```

Manage developer account keys and usage:

```bash
curl http://localhost:3000/me -H "x-api-key: $EXERCISEDB_API_KEY"
curl http://localhost:3000/me/keys -H "x-api-key: $EXERCISEDB_API_KEY"
curl -X POST http://localhost:3000/me/keys \
  -H "Content-Type: application/json" \
  -H "x-api-key: $EXERCISEDB_API_KEY" \
  -d "{\"label\":\"Mobile app\"}"
curl http://localhost:3000/me/usage -H "x-api-key: $EXERCISEDB_API_KEY"
```

Protected responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.

Catalog and reference `GET` responses carry an `ETag` and `Cache-Control: private, must-revalidate`. Send the `ETag` back as `If-None-Match` on the next request; if the data is unchanged you get `304 Not Modified` with an empty body. The catalog changes rarely, so revalidations are usually a cheap `304`.

## Client Sync Strategy

Mobile and web clients should treat the API as a public catalog source of truth and keep a local cache.

Recommended flow:

1. For a first sync, call `GET /sync/exercises?limit=100` until `pagination.hasMore` is false, following `pagination.nextCursor`. `pagination` is a top-level sibling of `data`, not inside it.
2. Upsert returned `data.exercises` keyed on `id`, applying pages in order. Sync replays change events, so an exercise changed more than once can appear on more than one page of the same sync (at catalog v6, a full sync of 157 exercises returned 175 records); the last copy wins.
3. Apply `data.tombstones`: `changeType: "deleted"` means remove the local record, `"deprecated"` means flag it.
4. After the final page, save `data.latestChangeAt` as your watermark, in the same local transaction as the records.
5. For future syncs, call `GET /sync/exercises?updated_since=<watermark>&limit=100`.

`limit` bounds change events, not exercises, so a full page may return fewer than
`limit` records. Page on `hasMore`, never on `exercises.length`.

Every page of one sync reports the same `latestChangeAt`, captured before the
first page was read, so a record written mid-sync arrives on the next run rather
than being skipped.

Use `include_deprecated=true` only when the client needs deprecated exercise records for migration or cleanup UI. Deprecated records are then returned in `data.exercises` with `status: "deprecated"` and are not tombstoned.

The full walkthrough is in [the sync guide](website/sync-guide.md).

Every sync and detail record is the full exercise: the text fields plus
`primaryMuscles`, `secondaryMuscles`, `stabilizerMuscles`, `equipment` (all of
it is required to perform the exercise), `optionalEquipment` (alternatives and
add-ons it can use), `trackingType` (which inputs a logged set takes), `aliases`,
`variations` / `progressions` / `regressions` as `{ id, slug }`, and `media`.
`progressions` and `regressions` are ordered, first = the suggested next step
(smallest step, same equipment preferred); `variations` are A to Z.
`programming` carries structured defaults next to the original text:
`defaultRepsMin`, `defaultRepsMax`, `perSide`, `defaultDistanceMetersMin`/`Max`
and `defaultDurationSeconds` (on every timed and cardio exercise).
`progressionRule` says how the exercise progresses: `model` (`load_then_reps`,
`double`, `reps`, `duration`, `distance`, `none`), `loadStepKg` / `loadStepLb`,
`durationStepSeconds`, `distanceStepMeters`, `stallSessions`, `resetPercent` and
`note`, every key present and `null` when unused. `jointStress` rates how hard
the exercise loads each joint region (`neck`, `shoulder`, `elbow`, `wrist`,
`spine`, `hip`, `knee`, `ankle`) as `none`, `low`, `moderate` or `high`, and
`gentlerSwaps` gives one or two `{ id, slug }` alternatives for each region
rated `high`. `media` is empty
for every exercise today; its shape (`type`, `url`, `thumbnailUrl`, `angle`,
`caption`, `isPrimary`, `sortOrder`, `width`, `height`, `durationSeconds`) is
fixed, so images and videos can be added later without a schema change. Any
change to a record, including only a muscle, alias or link, produces a change
event and comes back through `updated_since`.

## Shipping A Starting Catalog In A Mobile App

Apps that should work offline from the first launch bundle the catalog instead
of running a first sync. Produce the bundle with:

```bash
npm run export:catalog -- --out exports/exercise-catalog.json
```

It reads Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) and writes one
JSON file:

```json
{
  "catalogVersion": 18,
  "exportedAt": "2026-11-12T12:00:00.000Z",
  "latestChangeAt": "2026-10-17T11:58:02.114Z",
  "muscles": [], "equipment": [], "categories": [], "exerciseFlags": [], "jointRegions": [],
  "enums": {},
  "exercises": []
}
```

- `exercises` holds every **active**, non-premium exercise as a full record;
  drafts, deprecated and premium records are left out.
- Exercises are sorted by slug, reference rows by display order, and keys always
  come in the same order, so two exports of the same data differ only in
  `exportedAt` and diff cleanly.
- Re-exporting unchanged data keeps the previous `exportedAt`, so the file is
  byte-identical. Pass `--exported-at <iso>` to set the timestamp yourself.
- `latestChangeAt` is read before the exercises. Save it as the sync watermark
  when the app loads the bundle; the first `GET /sync/exercises?updated_since=`
  then continues exactly where the export ended.
- The file is validated against `src/validation/catalogExport.js` before it is
  written, and the export fails rather than writing an invalid bundle.
- `exports/` is git-ignored: the bundle contains the private catalog.

To resolve exercise names a client already stores, compare them on
`normalizeExerciseName` (`src/utils/slugs.js`): lowercase, keeping only letters
and digits. Every name and alias is unique across the catalog on that key, which
the fixture validator enforces.

## Billing

Paid tiers are sold through Lemon Squeezy. The catalog and sync endpoints boot
without billing credentials — only `POST /billing/checkout` and the webhook
endpoint require them.

### Configuration

Set these in `.env` (see `.env.example`). Every value comes from your Lemon
Squeezy dashboard; the variant ids are the subscription products that map to
each tier.

```
LEMON_SQUEEZY_API_KEY=
LEMON_SQUEEZY_STORE_ID=
LEMON_SQUEEZY_WEBHOOK_SECRET=
LEMON_SQUEEZY_VARIANT_ID_BASIC=
LEMON_SQUEEZY_VARIANT_ID_PRO=
LEMON_SQUEEZY_VARIANT_ID_ENTERPRISE=
```

### Buying a tier

```bash
curl -X POST http://localhost:3000/billing/checkout \
  -H "x-api-key: $EXERCISEDB_API_KEY" \
  -H "content-type: application/json" \
  -d '{"tier":"pro"}'
```

Responds `201` with a `Location` header and a `checkoutUrl`. The developer's
account id travels to Lemon Squeezy as `checkout_data.custom.user_id` and comes
back on every subscription webhook, which is how a payment is linked to an
account.

### Subscription lifecycle

`active` and `on_trial` grant the tier matching the purchased variant. Every
other status — `cancelled`, `expired`, `paused`, `past_due`, `unpaid` — drops
the account to `free` **immediately**, not at period end.

### Testing webhooks locally

Lemon Squeezy must reach your machine, so expose the local port first:

```bash
npx localtunnel --port 3000
# or: ngrok http 3000
```

In the Lemon Squeezy dashboard, add a webhook pointing at
`https://<your-tunnel>/webhooks/lemon-squeezy`, set the signing secret to match
`LEMON_SQUEEZY_WEBHOOK_SECRET`, and subscribe to the `subscription_*` events.
Put the store in test mode and pay with card `4242 4242 4242 4242`.

To exercise the endpoint without Lemon Squeezy, sign a body yourself:

```bash
BODY='{"meta":{"event_name":"subscription_created","custom_data":{"user_id":"<uuid>"}},"data":{"id":"sub_1","attributes":{"status":"active","variant_id":"<pro variant id>","customer_id":1,"renews_at":null,"ends_at":null}}}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$LEMON_SQUEEZY_WEBHOOK_SECRET" -hex | sed 's/.* //')

curl -X POST http://localhost:3000/webhooks/lemon-squeezy \
  -H "content-type: application/json" \
  -H "x-signature: $SIG" \
  -d "$BODY"
```

The signature is an HMAC-SHA256 hex digest of the exact raw bytes, so the body
must not be reformatted between signing and sending.

Deliveries are deduplicated on `sha256(body)`. Lemon Squeezy sends no event id
and no timestamp header, so a byte-identical redelivery is the only reliable
duplicate signal — and a timestamp-based replay window is not possible.

## Logging

Structured JSON via Pino, pretty-printed in development, silent under
`NODE_ENV=test`. Set `LOG_LEVEL` to one of `fatal`, `error`, `warn`, `info`,
`debug`, `trace`, `silent`.

Every request gets an `X-Request-Id`, echoed in the response header and repeated
as `requestId` in any error body. Send your own to trace a call across services;
it is sanitised before it reaches a log line or a header.

A 5xx response tells the caller nothing (`"An unexpected error occurred"`) by
design. The `requestId` is how you find the log line that has the stack trace:

```bash
grep '"requestId":"485fa7dd-..."' server.log
```

Credentials are redacted by the logger itself — passwords, keys, tokens, and the
`authorization`, `cookie`, `x-api-key`, and `x-signature` headers — so a careless
`logger.info(req.headers)` cannot leak one.

## Deployment

The API, the docs site, and the dashboard deploy separately and share no build.
See [docs/deployment.md](docs/deployment.md) for Railway and Render, the
environment variables, and the post-deploy checklist.

A `Dockerfile` is committed for platforms that prefer it: Node 20, multi-stage,
devDependencies dropped, non-root user, healthcheck on `/health`.

> Start the API with `node server.js`, never `npm start` — npm does not forward
> `SIGTERM`, so graceful shutdown never runs and deploys sever in-flight
> requests.

Architecture and the reasoning behind the design are in
[website/architecture.md](website/architecture.md).

## Resilience

Database calls retry transient failures — connection resets, `5xx`, `429` — with
exponential backoff and jitter, up to three attempts.

Retries are gated on the HTTP method. A `GET` that dies mid-flight is replayed. A
`POST` is not: it may have reached Postgres and committed before the socket
died, and replaying it would insert the row twice. Non-idempotent requests retry
only on `429`, which is refused before any work happens.

On `SIGTERM` the server stops accepting connections, lets in-flight requests
finish, and exits — with a 10-second backstop so a hung request cannot hold a
deploy open forever.

## SDK

[`sdk/`](sdk/) is `@exercisedb/sdk`, a thin typed JavaScript/TypeScript client with
zero runtime dependencies. It wraps the public catalog and graph-intelligence
endpoints, unwraps the `{ success, data }` envelope, and throws a typed
`ExerciseDBError` carrying the RFC 9457 `code` and `requestId`.

```js
import { createClient } from '@exercisedb/sdk';

const client = createClient({ apiKey: process.env.EXERCISEDB_API_KEY });
const { exercises } = await client.exercises.list({ muscle: 'chest' });
const subs = await client.exercises.substitutes(id, { equipment: ['dumbbell'] });
```

The client is plain JavaScript with JSDoc; its shipped `.d.ts` types are generated
from that JSDoc. See [sdk/README.md](sdk/README.md).

## Client Examples

`examples/` holds a complete client in JavaScript, Python, Swift, Dart, and
Kotlin. Each authenticates, handles an RFC 9457 error by its `code`, and runs the
full sync loop. See [examples/README.md](examples/README.md).

`postman/` holds a Postman collection generated from `docs/openapi.yaml`.
Regenerate it after any spec change with `npm run postman:generate`; do not edit
the JSON by hand.

## Developer Dashboard

`dashboard/` is a Vite + Vue app where developers manage their account, API
keys, usage, and plan. See [dashboard/README.md](dashboard/README.md).

It authenticates with a browser session, not an API key. `POST /auth/login` and
`POST /auth/register` set an `httpOnly`, `SameSite=Lax` `exdb_session` cookie;
`POST /auth/logout` revokes it server-side. `/me/*` and `/billing/checkout`
accept either a session or an API key. Sessions consume no daily quota.

An API key could not work here: the plaintext value is returned exactly once, so
the page that lists keys could never hold one, and revoking your last key would
lock you out. For the same reason `POST /auth/login` no longer issues an API key
on every call, as it once did — create keys explicitly with `POST /me/keys`.

Set `DASHBOARD_ORIGINS` to the origins allowed to send that cookie. Only `/auth`,
`/me`, and `/billing` are restricted to them; the public catalog stays open to
every origin.

The dashboard uses hash URLs (`https://app.harshitbishnoi.dev/#/register`), so it
needs no rewrite rule on a static host. Link to the `#/` form, never to a bare
`/register`.

## Scripts

- `npm run dev` - start the API with nodemon
- `npm start` - start the API with Node
- `npm run fixtures:validate` - validate Phase 2 reference and sample exercise fixtures
- `npm run seed:reference` - upsert reference fixtures into Supabase
- `npm run seed:sample` - upsert reference fixtures and sample exercises into Supabase
- `npm run export:catalog` - write the bundled starting catalog for mobile apps (see above)
- `npm run fixtures:format` - normalise the exercise fixture files
- `npm test` - run the test suite
- `npm run lint` - run ESLint
- `npm run format` - format files with Prettier
- `npm run format:check` - check formatting
- `npm run postman:generate` - regenerate the Postman collection from `docs/openapi.yaml`
- `npm run sdk:test`, `sdk:typecheck`, `sdk:build` - test, type-check and build the SDK

## Seed And Import Fixtures

Fixture data lives under `data/`:

- `data/reference/` - muscles, equipment, categories, flags, and joint regions (tracked)
- `data/exercises/*.json` - the curated exercise catalog, one file per movement-pattern
  batch. These files are **git-excluded**: the catalog is private and lives only in
  Supabase. The pipeline is `npm run fixtures:format` → `npm run fixtures:validate`
  → `npm run seed:sample`, with each batch reviewed for relationship correctness
  before seeding.

Hosted Supabase import scripts require these `.env` values:

```bash
SUPABASE_URL=your-project-url
SUPABASE_SERVICE_ROLE_KEY=your-server-side-key
```

Never expose `SUPABASE_SERVICE_ROLE_KEY` in a public client.

## Project Structure

```text
server.js               entry point (graceful shutdown)
src/
  app.js                Express app, middleware order, route mounting
  billing/              Lemon Squeezy provider
  config/               env, Supabase and billing configuration
  constants/            rate limits, sessions, catalog enums, public search caps
  errors/               AppError and RFC 9457 problem details
  import/               fixture loading, import plans, catalog seeder
  logging/              Pino logger and request context
  middleware/           api key + session auth, errors, response cache,
                        request logging, public search limiter
  repositories/         PostgREST queries and row mappers
  routes/               auth, exercises, references, sync, analysis, billing,
                        webhooks, health, publicSearch
  security/             api key, password and session hashing, premium access
  services/             business logic, graph analysis, pathfinding, export
  supabase/             hand-rolled PostgREST client
  utils/                ids and slug normalisation
  validation/           fixture and catalog export validators
data/
  reference/            muscles, equipment, categories, flags, joint regions
  exercises/            the private catalog fixtures (git-excluded)
scripts/                validate, format, seed, export, generate-postman
supabase/migrations/    001-018, raw SQL
tests/                  Vitest suites (42 files, 292 tests)
docs/                   openapi.yaml, conventions, schema, deployment
sdk/                    @exercisedb/sdk
dashboard/              Vue developer dashboard (static site)
website/                VitePress docs site and landing page (static site)
examples/               clients in JS, Python, Swift, Dart and Kotlin
postman/                generated Postman collection
```

## Current Status

**Live in production** and integrated by real clients. The backend (Phases 0–6) is
complete: hosted Supabase schema, validated fixture pipeline, public catalog read
endpoints, incremental sync (metadata, tombstones, cursor pagination), API-key auth
with per-key daily quotas and usage tracking, premium tier gating, and
provider-neutral billing (Lemon Squeezy).

The **catalog holds 436 exercises** (catalog v18) across all eight movement patterns,
each with human-reviewed, fully reciprocal relationships, a progression rule and a
per-joint stress rating. On top of it sits a **V2 graph-intelligence layer** (all
additive, no breaking changes): equipment-aware substitutes, stateless workout
coverage analysis, and progression pathfinding.

Also shipped: a typed JavaScript/TypeScript SDK ([`sdk/`](sdk/)); a VitePress
documentation site and landing page with a live name search backed by the keyless
`GET /public/search`; a Vue developer dashboard ([`dashboard/`](dashboard/)) for
account, keys, usage and plan, signed in by session cookie; conditional-request
(ETag) caching on catalog reads; and a security + load-test pass (no injection/BOLA;
correct concurrency handling under load). 292 tests pass and lint is clean.
