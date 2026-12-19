import { resolve } from 'node:path';
import { envInt, envList, envStr } from '@flickr/shared';

export interface MediaConfig {
  port: number;
  cacheDir: string;
  cacheTtlMs: number;
  maxBytes: number;
  allowedHosts: string[];
  upstreamTimeoutMs: number;
}

const DEFAULT_HOSTS = [
  'live.staticflickr.com',
  'staticflickr.com',
  'farm1.staticflickr.com',
  'farm2.staticflickr.com',
  'farm3.staticflickr.com',
  'farm4.staticflickr.com',
  'farm5.staticflickr.com',
  'farm6.staticflickr.com',
  'farm7.staticflickr.com',
  'farm8.staticflickr.com',
  'farm9.staticflickr.com',
];

/** Read media-service configuration from environment variables. */
export function loadConfig(): MediaConfig {
  return {
    port: envInt('MEDIA_PORT', 4002, { min: 1, max: 65535 }),
    cacheDir: resolve(envStr('MEDIA_CACHE_DIR', '.cache/media')),
    cacheTtlMs: envInt('MEDIA_CACHE_TTL_MS', 86_400_000, { min: 1_000 }),
    maxBytes: envInt('MEDIA_MAX_BYTES', 10 * 1024 * 1024, { min: 1024 }),
    allowedHosts: envList('MEDIA_ALLOWED_HOSTS', DEFAULT_HOSTS).map((host) => host.toLowerCase()),
    upstreamTimeoutMs: envInt('UPSTREAM_TIMEOUT_MS', 10_000, { min: 100 }),
  };
}
