import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express } from 'express';
import { createErrorHandler, notFoundHandler } from './http/error-handler.js';
import { createRateLimiter } from './middleware/rate-limit.js';
import { proxyGet } from './services/proxy.js';

export interface GatewayAppDeps {
  searchServiceUrl: string;
  mediaServiceUrl: string;
  frontendDistDir: string;
  upstreamTimeoutMs: number;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  fetchFn?: typeof fetch | undefined;
}

/** Build allowed query string from an incoming request. */
function queryString(query: Record<string, unknown>, allowed: string[]): string {
  const params = new URLSearchParams();
  for (const key of allowed) {
    const value = query[key];
    if (typeof value === 'string' && value.length > 0) params.set(key, value.slice(0, 2048));
  }
  return params.toString();
}

/** Compose the public API gateway app: security headers, rate limit, API proxy and static frontend. */
export function createGatewayApp(deps: GatewayAppDeps): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'",
    );
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'gateway' });
  });

  app.use('/api', createRateLimiter({ windowMs: deps.rateLimitWindowMs, max: deps.rateLimitMax }));

  app.get('/api/search', async (req, res, next) => {
    try {
      const qs = queryString(req.query as Record<string, unknown>, ['q', 'refresh']);
      const upstream = await proxyGet(`${deps.searchServiceUrl}/search?${qs}`, {
        timeoutMs: deps.upstreamTimeoutMs,
        fetchFn: deps.fetchFn,
      });
      const body = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status).type(upstream.headers.get('content-type') ?? 'application/json').send(body);
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/media/image', async (req, res, next) => {
    try {
      const qs = queryString(req.query as Record<string, unknown>, ['url', 'size']);
      const upstream = await proxyGet(`${deps.mediaServiceUrl}/image?${qs}`, {
        timeoutMs: deps.upstreamTimeoutMs,
        fetchFn: deps.fetchFn,
      });
      for (const header of ['content-type', 'cache-control', 'x-media-cache']) {
        const value = upstream.headers.get(header);
        if (value) res.setHeader(header, value);
      }
      const body = Buffer.from(await upstream.arrayBuffer());
      res.status(upstream.status).send(body);
    } catch (error) {
      next(error);
    }
  });

  // Serve the built frontend when it exists (production-style single origin).
  if (existsSync(join(deps.frontendDistDir, 'index.html'))) {
    app.use(express.static(deps.frontendDistDir, { index: false, maxAge: '1h' }));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(join(deps.frontendDistDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(createErrorHandler('gateway'));
  return app;
}
