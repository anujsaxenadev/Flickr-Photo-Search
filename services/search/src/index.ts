import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createLogger } from '@flickr/shared';
import { createSearchApp } from './app.js';
import { LruPhotoCache } from './cache/photo-cache.js';
import { loadConfig } from './config.js';
import { FlickrFeedProvider } from './providers/flickr-feed-provider.js';
import { SearchService } from './services/search-service.js';

// Load root .env when present (Node >= 20.12 built-in loader, no extra dependency).
const envPath = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const config = loadConfig();
const logger = createLogger('search-service');

const provider = new FlickrFeedProvider({
  feedUrl: config.flickrFeedUrl,
  timeoutMs: config.upstreamTimeoutMs,
});
const cache = new LruPhotoCache({ ttlMs: config.cacheTtlMs, maxEntries: config.cacheMaxEntries });
const searchService = new SearchService({ provider, cache });
const app = createSearchApp({ searchService });

const server = app.listen(config.port, '127.0.0.1', () => {
  logger.info('Search service listening', { port: config.port });
});

function shutdown(signal: string) {
  logger.info('Shutting down search service', { signal });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
