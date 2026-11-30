import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/app.js';
import { createReadinessService } from '../src/services/readinessService.js';

function createTestApp({ ping, ...serviceOptions }) {
  const referenceRepository = { ping: vi.fn(ping) };
  const readinessService = createReadinessService({
    referenceRepository,
    ...serviceOptions
  });
  // No API-key bypass: a monitor holds no key, so the real key middleware has
  // to be in place for these requests to prove anything.
  const app = createApp({ referenceRepository, readinessService });

  return { app, referenceRepository };
}

async function databaseAnswers() {}

async function databaseFails() {
  throw new Error(
    'Supabase REST request failed with status 540: project paused'
  );
}

describe('GET /health/ready', () => {
  it('answers 200 without an API key when the database can be read', async () => {
    const { app, referenceRepository } = createTestApp({
      ping: databaseAnswers
    });

    const response = await request(app).get('/health/ready').expect(200);

    expect(response.body).toEqual({
      success: true,
      data: { status: 'ready', database: 'reachable' }
    });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(referenceRepository.ping).toHaveBeenCalledTimes(1);
  });

  it('answers a 503 problem without leaking the database error', async () => {
    const { app } = createTestApp({ ping: databaseFails });

    const response = await request(app).get('/health/ready').expect(503);

    expect(response.headers['content-type']).toContain(
      'application/problem+json'
    );
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['retry-after']).toBe('30');
    expect(response.body).toMatchObject({
      status: 503,
      code: 'DATABASE_UNAVAILABLE',
      title: 'Database Unavailable',
      instance: '/health/ready'
    });
    expect(JSON.stringify(response.body)).not.toContain('Supabase');
  });

  it('answers 503 when the database does not reply in time', async () => {
    const { app } = createTestApp({
      ping: () => new Promise(() => {}),
      timeoutMs: 20
    });

    const response = await request(app).get('/health/ready').expect(503);

    expect(response.body.code).toBe('DATABASE_UNAVAILABLE');
  });

  it('answers 503 when the database is not configured', async () => {
    const { app } = createTestApp({
      ping: () => {
        throw new Error('SUPABASE_URL is required');
      }
    });

    await request(app).get('/health/ready').expect(503);
  });

  it('leaves liveness healthy while the database is down', async () => {
    const { app, referenceRepository } = createTestApp({ ping: databaseFails });

    await request(app).get('/health').expect(200);

    expect(referenceRepository.ping).not.toHaveBeenCalled();
  });
});

describe('createReadinessService', () => {
  it('reuses one answer until the cache window ends', async () => {
    let clock = 0;
    const referenceRepository = { ping: vi.fn(databaseAnswers) };
    const service = createReadinessService({
      referenceRepository,
      cacheMs: 1000,
      now: () => clock
    });

    await service.isDatabaseReachable();
    clock = 999;
    await service.isDatabaseReachable();

    expect(referenceRepository.ping).toHaveBeenCalledTimes(1);

    clock = 1000;
    await service.isDatabaseReachable();

    expect(referenceRepository.ping).toHaveBeenCalledTimes(2);
  });

  it('caches a failure too, then notices the database coming back', async () => {
    let clock = 0;
    const referenceRepository = {
      ping: vi
        .fn(databaseAnswers)
        .mockRejectedValueOnce(new Error('connection refused'))
    };
    const service = createReadinessService({
      referenceRepository,
      cacheMs: 1000,
      now: () => clock
    });

    expect(await service.isDatabaseReachable()).toBe(false);
    expect(await service.isDatabaseReachable()).toBe(false);
    expect(referenceRepository.ping).toHaveBeenCalledTimes(1);

    clock = 1000;

    expect(await service.isDatabaseReachable()).toBe(true);
  });

  it('shares one database read between concurrent callers', async () => {
    let answer;
    const referenceRepository = {
      ping: vi.fn(
        () =>
          new Promise((resolve) => {
            answer = resolve;
          })
      )
    };
    const service = createReadinessService({ referenceRepository });

    const callers = Promise.all([
      service.isDatabaseReachable(),
      service.isDatabaseReachable(),
      service.isDatabaseReachable()
    ]);
    await vi.waitFor(() => expect(answer).toBeTypeOf('function'));
    answer();

    expect(await callers).toEqual([true, true, true]);
    expect(referenceRepository.ping).toHaveBeenCalledTimes(1);
  });
});
