/**
 * Settings for GET /health/ready, the check that reads the database.
 */

/**
 * One answer is reused this long. The route needs no API key, so this is what
 * bounds its cost: at most one database read per window per instance, however
 * often it is called. A cache rather than a rate limit, so a flood from someone
 * else cannot get the monitor refused.
 */
export const READINESS_CACHE_MS = 30_000;

/**
 * How long a read may take before the database counts as unreachable. `fetch`
 * would otherwise wait minutes on a connection that never answers.
 */
export const READINESS_TIMEOUT_MS = 5000;
