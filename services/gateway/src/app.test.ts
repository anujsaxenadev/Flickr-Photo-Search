import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createGatewayApp } from './app.js';

describe('gateway app', () => {
  let server: Server;
  let baseUrl: string;
  let fetchFn: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    fetchFn = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      if (url.pathname === '/search') {
        return new Response(JSON.stringify({ query: url.searchParams.get('q'), photos: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.pathname === '/image') {
        return new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'content-type': 'image/jpeg', 'x-media-cache': 'MISS' },
        });
      }
      return new Response('not found', { status: 404 });
    });

    const app = createGatewayApp({
      searchServiceUrl: 'http://search.test',
      mediaServiceUrl: 'http://media.test',
      frontendDistDir: '/nonexistent-dist-dir',
      upstreamTimeoutMs: 5000,
      rateLimitWindowMs: 60_000,
      rateLimitMax: 1000,
      fetchFn: fetchFn as unknown as typeof fetch,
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

  it('reports gateway health', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', service: 'gateway' });
  });

  it('forwards search parameters and returns upstream JSON', async () => {
    const response = await fetch(`${baseUrl}/api/search?q=nature&refresh=1&ignored=yes`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ query: 'nature', photos: [] });
    const forwardedUrl = String(fetchFn.mock.calls[0][0]);
    expect(forwardedUrl).toBe('http://search.test/search?q=nature&refresh=1');
  });

  it('proxies images with cache headers', async () => {
    const response = await fetch(`${baseUrl}/api/media/image?url=https%3A%2F%2Flive.staticflickr.com%2F1%2F2_m.jpg&size=z`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(response.headers.get('x-media-cache')).toBe('MISS');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('returns a 502 AppError when an upstream is unreachable', async () => {
    fetchFn.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const response = await fetch(`${baseUrl}/api/search?q=nature`);
    expect(response.status).toBe(502);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('BAD_GATEWAY');
  });

  it('returns 404 for unknown API routes', async () => {
    const response = await fetch(`${baseUrl}/api/unknown`);
    expect(response.status).toBe(404);
  });
});
