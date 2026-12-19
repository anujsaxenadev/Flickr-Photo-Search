import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createLogger } from '@flickr/shared';
import { createMediaApp } from './app.js';
import { loadConfig } from './config.js';
import { MediaService } from './services/media-service.js';
import { DiskMediaStore } from './services/media-store.js';

const envPath = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const config = loadConfig();
const logger = createLogger('media-service');

const store = new DiskMediaStore({ dir: config.cacheDir, ttlMs: config.cacheTtlMs });
const mediaService = new MediaService({
  store,
  allowedHosts: config.allowedHosts,
  maxBytes: config.maxBytes,
  timeoutMs: config.upstreamTimeoutMs,
});
const app = createMediaApp({ mediaService });

const server = app.listen(config.port, '127.0.0.1', () => {
  logger.info('Media service listening', { port: config.port, cacheDir: config.cacheDir });
});

function shutdown(signal: string) {
  logger.info('Shutting down media service', { signal });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
