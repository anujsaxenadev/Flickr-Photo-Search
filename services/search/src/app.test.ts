import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { createSearchApp } from './app.js';

describe('search app', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createSearchApp({
      searchService: {
        search: async (query) => ({
          query,
          count: 0,
          cached: false,
          fetchedAt: '2026-01-01T00:00:00.000Z',
          photos: [],
        }),
      },
    });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('reports health', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', service: 'search' });
  });

  it('returns search results', async () => {
    const response = await fetch(`${baseUrl}/search?q=nature`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ query: 'nature', photos: [] });
  });

  it('returns 400 for invalid queries', async () => {
    const response = await fetch(`${baseUrl}/search?q=`);
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for unknown routes', async () => {
    const response = await fetch(`${baseUrl}/missing`);
    expect(response.status).toBe(404);
  });
});
