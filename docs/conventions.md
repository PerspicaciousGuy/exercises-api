# Project Conventions

Deliberate deviations from `agents-guidelines/`, and the reasoning behind each.

`agents-guidelines/` is a portable, source-backed rules library shared across
projects. It is not edited to accommodate any single project. Where this project
knowingly departs from it, the departure is recorded here instead.

`AGENTS.md` and `agents-guidelines/` are git-excluded (see `.gitignore`) and are not part of this repository; the references to them below point at your local copies.

---

## Rule files that do not apply

| File                            | Why                                                                                                                                                        |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `languages/typescript-rules.md` | The server is plain JavaScript (ESM) — no TS source, no logic build. The `sdk/` package uses `tsc` for **types-only** emit (see "The SDK ships TypeScript types without TypeScript source" below); it is not a TypeScript codebase. |
| `database/prisma-rules.md`      | There is no ORM. Data access goes through `src/supabase/restClient.js`, a hand-rolled PostgREST client, with raw SQL migrations in `supabase/migrations/`. |

`agents-guidelines/README.md` maps every Express stack to TypeScript. There is no
plain-JavaScript row. That is a gap in the map, not a defect in this codebase.

---

## Accepted deviations

### Rate limiting is per-API-key and daily, not per-IP and windowed

`backend/express-rules.md` mandates `express-rate-limit` with a 100-request /
15-minute per-IP window.

This project instead enforces tier-based daily quotas keyed on the API key, in
`src/middleware/apiKeyAuth.js` and `src/services/authService.js`, backed by the
`api_usage_daily` and `api_usage_log` tables.

**Why:** the guideline's per-IP window is designed for anonymous public
endpoints. This is a metered developer API where every caller is identified by
an API key and quotas are a billing concept, not an abuse-prevention concept. A
per-IP window would be both wrong (one company behind one NAT shares a quota)
and redundant.

`express-rate-limit` may still be added later as a secondary, coarse-grained
defence in front of the unauthenticated `/auth/*` endpoints. That would
complement the per-key quotas rather than replace them.

**One exception: `GET /public/search`.** It is the only catalog route with no API
key (it feeds the landing page's live search), so it has no key to meter. It gets
a small in-memory fixed-window limiter instead
(`src/middleware/publicSearchLimiter.js`): 60 requests a minute per client and
600 a minute across all clients, answering `429 RATE_LIMIT_EXCEEDED` with
`Retry-After`. The route is also capped to six name-only rows and never pages, so
it cannot be used to copy the catalog. The per-client figure only means something
when `TRUST_PROXY_HOPS` matches the proxies in front of the app (`1` on Render);
at `0` every visitor shares the proxy's address. The state is per process, which
is accepted: this is an abuse brake, not a billing quota.

### Success responses use a `{ success, data }` envelope

`backend/api/rest-api-rules.md` says not to wrap single resources in a generic
envelope.

Every endpoint built in Phases 3 through 5 returns
`{ success: true, data: ..., pagination? }`. This is a **locked-in public API
contract**. Changing it would be a breaking change requiring a major version
bump, per that same rules file's versioning section.

**Why keep it:** the change would touch every route and every route test, the
envelope is a defensible and widely used style, and the benefit is cosmetic.

**Note the asymmetry:** error responses were _not_ grandfathered. They follow
RFC 9457 — see below. The two were decided separately because errors cost one
file to change and success responses cost the whole surface.

### The SDK ships TypeScript types without TypeScript source

The server codebase is plain JavaScript with no build step, by design. The
`sdk/` package (`@exercisedb/sdk`, a thin typed client) is the one place that
touches TypeScript tooling — but it is **not** written in TypeScript. The source
is plain ESM `.js` with JSDoc typedefs; `tsc` is used only to _emit_ the shipped
`.d.ts` files from that JSDoc (`allowJs` + `emitDeclarationOnly`) and to
type-check the JSDoc in CI (`checkJs`, via `npm run sdk:typecheck`).

**Why this and not TS source:** the SDK's consumers are overwhelmingly TS/JS
fitness-app developers, so shipping accurate types _is_ the product — but the
types are a published artifact, not a reason to adopt a second source language
or a logic build for a ~250-line client. JSDoc keeps the SDK the same language
as the rest of the repo; generating the `.d.ts` from it (rather than
hand-writing) means the types cannot silently drift from the implementation. The
generated `.d.ts` are committed so consumers get types with zero build, and are
in `.prettierignore` because they are emitted, not authored.

**Why not TS at all:** hand-writing the `.d.ts` was the alternative; it was
rejected because manual sync between `.js` and `.d.ts` is exactly the drift the
generate-from-JSDoc approach removes for free.

---

## Adopted from the guidelines

### Error responses follow RFC 9457 (`application/problem+json`)

All error paths emit RFC 9457 Problem Details, built in
`src/errors/problemDetails.js`.

The `code` field is retained as an RFC 9457 extension member, satisfying
`backend/api/api-general-rules.md`'s requirement for a machine-readable error
code alongside the standard `type` / `title` / `status` / `detail` members.

**Why this and not the envelope:** adopted while the API had zero consumers,
which was the only moment it was free. After a single developer integrates, the
same change costs a `/v2`.

### `parentMuscleId` was dropped from the muscle contract

The `Muscle` response schema once documented `parentMuscleId`, backed by a real
`muscles.parent_muscle_id` column, FK, and index (migrations `003`/`010`). But the
importer always wrote `null`, no fixture ever set a parent, and Phase 0.1 of the
catalog deliberately **flattened** the muscle set — the would-be parents (`back`,
`shoulders`) were deleted, not kept. Grouping is already served by the flat
`muscleGroup` and `region` fields. So the contract advertised a muscle tree that
was always null.

It is now removed from `openapi.yaml`, `referenceRepository`'s read/mapper, and the
fixture validator's `parentMuscleSlug`. The DB column is **kept** (unused,
nullable) — dropping it is destructive and buys nothing, and re-introducing a
hierarchy later would only need the importer wired back up.

**Why this and not keeping it:** removing a documented response field is a breaking
change, free only while the API has zero consumers — the same window that governed
adopting RFC 9457 and deleting the coarse muscle slugs. Keeping a field that always
returns `null` is the dishonest option §4-style honesty rejects.

### Structured logging with Pino

`backend/node-rules.md` mandates Pino. `src/logging/logger.js` configures it:
JSON everywhere, `pino-pretty` in development only, `silent` under
`NODE_ENV=test`, level from `LOG_LEVEL`.

Credentials are redacted at the logger rather than at each call site, because a
call site can be forgotten: `password`, `apiKey`, `key`, `token`, `tokenHash`,
their nested forms, and the `authorization`, `cookie`, `x-api-key`, and
`x-signature` headers.

### Request correlation IDs

`backend/api/api-general-rules.md` requires a request ID in every error response
and every log line, generated at the boundary when the client sends none.

`requestLogger` mints a UUID or sanitises an inbound `X-Request-Id`, echoes it,
and stores it in an `AsyncLocalStorage`. `logger`'s `mixin` reads that store, so
every line inside a request carries `requestId` without any caller passing it,
and `buildProblemDetails` adds the same value to every error body.

This is what makes a 5xx diagnosable. Its `detail` is deliberately generic so
internals never leak; the `requestId` is the compensating affordance, saying
nothing to an attacker while pointing an operator at the one log line with the
stack trace.

### Retries are gated on the HTTP method, not only on the failure

`SupabaseRestClient.request` retries transient failures with exponential backoff
and full jitter, up to three attempts.

What is retryable depends on the method. A network error on a `GET` is safe to
replay. A network error on a `POST` is **not**: the request may have reached
Postgres and committed before the socket died, so replaying it could insert the
row twice. Non-idempotent methods therefore retry on `429` alone, which PostgREST
refuses before doing any work.

The retry log records the table but redacts the query string, because PostgREST
puts filters there and a filter can carry an email address or a session token
hash.

### Graceful shutdown

`server.js` handles `SIGTERM` and `SIGINT` by closing the listener — refusing new
connections while in-flight requests finish — with a 10-second backstop before a
forced exit. The backstop is `unref`'d so it never keeps the process alive on its
own, and it sits below the ~30 seconds Railway and Render allow between `SIGTERM`
and `SIGKILL`.

### Conditional-request caching on catalog reads

`backend/api/api-caching-rules.md` requires `Cache-Control` on every endpoint and
`ETag` on infrequently-changing resources. `src/middleware/responseCache.js` adds
both to catalog and reference `GET` responses: a strong `ETag` (SHA-256 of the
exact serialized body) plus `Cache-Control: private, must-revalidate`, and a
`304 Not Modified` when the client's `If-None-Match` matches.

**`private`, not `public`:** every read is behind an API key, and the rule is not
to cache authenticated responses on shared caches. `must-revalidate` with no
`max-age` means the client always revalidates — but the ETag makes that a cheap
`304` on the rarely-changing catalog, which is the win. The ETag being a body hash
means invalidation is automatic: any data change changes the hash, no version
tracking needed.

Express's built-in weak ETag is disabled (`app.set('etag', false)`) so it does not
fight the strong, envelope-aware one. Sync endpoints are excluded — they have their
own cursor/watermark freshness model, and two caching mechanisms on one endpoint
would only confuse consumers.

---

## Deferred, not rejected

These guideline requirements are unmet. They are additive, break no contract,
and belong in their own task.

- **`console.*` in `scripts/`.** `backend/node-rules.md` forbids `console.log` in
  production code. The files under `scripts/` are one-shot CLI tools whose
  console output _is_ their interface; routing it through Pino would turn
  human-readable progress into JSON. `src/` and `server.js` contain none.
- **`X-RateLimit-Reset` format.** Emitted as an ISO 8601 string;
  `rest-api-rules.md` specifies a Unix timestamp. Changing it is a breaking
  change to a success-response header.
- **`docs/openapi.yaml` exceeds the 500-line hard limit** (1,529 lines). It is
  not split. An OpenAPI document is one artifact that tooling loads as a unit;
  splitting it means external `$ref`s plus a bundling step before Scalar can
  read it, trading a line count for real build complexity. Response bodies are
  defined once as composed schemas in `components` and referenced by path, so
  the file is repetitive by structure rather than by duplication.
