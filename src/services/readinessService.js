import {
  READINESS_CACHE_MS,
  READINESS_TIMEOUT_MS
} from '../constants/readiness.js';
import { logger } from '../logging/logger.js';

/**
 * Answers whether the database can be read right now, reusing the last answer
 * (good or bad) for `cacheMs` and sharing one read between concurrent callers.
 */
export function createReadinessService({
  referenceRepository,
  cacheMs = READINESS_CACHE_MS,
  timeoutMs = READINESS_TIMEOUT_MS,
  now = Date.now
}) {
  let lastAnswer;
  let pendingRead;

  // The cause is logged here because callers only learn "unavailable".
  async function readDatabase() {
    try {
      await withTimeout(referenceRepository.ping(), timeoutMs);
      return true;
    } catch (error) {
      logger.error({ err: error }, 'database readiness check failed');
      return false;
    }
  }

  async function refresh() {
    const isReachable = await readDatabase();

    lastAnswer = { isReachable, expiresAt: now() + cacheMs };
    pendingRead = undefined;

    return isReachable;
  }

  return {
    async isDatabaseReachable() {
      if (lastAnswer && now() < lastAnswer.expiresAt) {
        return lastAnswer.isReachable;
      }

      pendingRead ??= refresh();

      return pendingRead;
    }
  };
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new Error(`No database reply within ${timeoutMs} ms`)),
      timeoutMs
    );
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
