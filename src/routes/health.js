import { Router } from 'express';

import { env } from '../config/env.js';
import { READINESS_CACHE_MS } from '../constants/readiness.js';
import { AppError } from '../errors/AppError.js';

const MS_PER_SECOND = 1000;

/**
 * GET /health is liveness: it touches no external service and is what Render and
 * Docker restart on, so a database outage cannot cause a restart loop.
 *
 * GET /health/ready is readiness: it reads the database, for monitoring. Do not
 * point a platform health check at it.
 */
export function createHealthRouter({ readinessService }) {
  const router = Router();

  router.get('/health', (_request, response) => {
    response.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: env.serviceName,
        version: env.apiVersion,
        environment: env.nodeEnv
      }
    });
  });

  router.get('/health/ready', async (_request, response, next) => {
    try {
      // A stored answer would report a database that may since have changed.
      response.set('Cache-Control', 'no-store');

      if (!(await readinessService.isDatabaseReachable())) {
        throw new AppError({
          statusCode: 503,
          code: 'DATABASE_UNAVAILABLE',
          message: 'The database cannot be reached',
          retryAfterSeconds: READINESS_CACHE_MS / MS_PER_SECOND
        });
      }

      response.status(200).json({
        success: true,
        data: { status: 'ready', database: 'reachable' }
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
