import { resolve } from 'node:path';
import { envInt, envStr } from '@flickr/shared';

export interface GatewayConfig {
  port: number;
  searchServiceUrl: string;
  mediaServiceUrl: string;
  frontendDistDir: string;
  upstreamTimeoutMs: number;
  rateLimitWindowMs: number;
  rateLimitMax: number;
  nodeEnv: string;
}

/** Read gateway configuration from environment variables. */
export function loadConfig(): GatewayConfig {
  return {
    port: envInt('GATEWAY_PORT', 4000, { min: 1, max: 65535 }),
    searchServiceUrl: envStr('SEARCH_SERVICE_URL', 'http://127.0.0.1:4001').replace(/\/+$/, ''),
    mediaServiceUrl: envStr('MEDIA_SERVICE_URL', 'http://127.0.0.1:4002').replace(/\/+$/, ''),
    frontendDistDir: resolve(envStr('FRONTEND_DIST_DIR', 'frontend/dist')),
    upstreamTimeoutMs: envInt('UPSTREAM_TIMEOUT_MS', 10_000, { min: 100 }),
    rateLimitWindowMs: envInt('RATE_LIMIT_WINDOW_MS', 60_000, { min: 1_000 }),
    rateLimitMax: envInt('RATE_LIMIT_MAX', 120, { min: 1 }),
    nodeEnv: envStr('NODE_ENV', 'development'),
  };
}
