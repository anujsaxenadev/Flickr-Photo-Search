import type { RequestHandler } from 'express';
import { AppError } from '@flickr/shared';

interface Bucket {
  count: number;
  resetAt: number;
}

/** Small fixed-window in-memory rate limiter keyed by client IP. */
export function createRateLimiter(options: { windowMs: number; max: number }): RequestHandler {
  const buckets = new Map<string, Bucket>();

  return (req, res, next) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      if (buckets.size > 10_000) {
        for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      }
      next();
      return;
    }

    bucket.count += 1;
    if (bucket.count > options.max) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests. Please try again soon.'));
      return;
    }
    res.setHeader('X-RateLimit-Remaining', String(Math.max(options.max - bucket.count, 0)));
    next();
  };
}
