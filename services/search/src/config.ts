import { envInt, envStr } from '@flickr/shared';

export interface SearchConfig {
  port: number;
  flickrFeedUrl: string;
  cacheTtlMs: number;
  cacheMaxEntries: number;
  upstreamTimeoutMs: number;
  nodeEnv: string;
}

/** Read search-service configuration from environment variables. */
export function loadConfig(): SearchConfig {
  return {
    port: envInt('SEARCH_PORT', 4001, { min: 1, max: 65535 }),
    flickrFeedUrl: envStr('FLICKR_FEED_URL', 'https://www.flickr.com/services/feeds/photos_public.gne'),
    cacheTtlMs: envInt('SEARCH_CACHE_TTL_MS', 300_000, { min: 1_000 }),
    cacheMaxEntries: envInt('SEARCH_CACHE_MAX_ENTRIES', 200, { min: 1 }),
    upstreamTimeoutMs: envInt('UPSTREAM_TIMEOUT_MS', 10_000, { min: 100 }),
    nodeEnv: envStr('NODE_ENV', 'development'),
  };
}
