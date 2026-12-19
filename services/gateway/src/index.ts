import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createLogger } from '@flickr/shared';
import { createGatewayApp } from './app.js';
import { loadConfig } from './config.js';

const envPath = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envPath)) process.loadEnvFile(envPath);

const config = loadConfig();
const logger = createLogger('gateway');

const app = createGatewayApp({
  searchServiceUrl: config.searchServiceUrl,
  mediaServiceUrl: config.mediaServiceUrl,
  frontendDistDir: config.frontendDistDir,
  upstreamTimeoutMs: config.upstreamTimeoutMs,
  rateLimitWindowMs: config.rateLimitWindowMs,
  rateLimitMax: config.rateLimitMax,
});

const server = app.listen(config.port, '127.0.0.1', () => {
  logger.info('API gateway listening', {
    port: config.port,
    searchServiceUrl: config.searchServiceUrl,
    mediaServiceUrl: config.mediaServiceUrl,
  });
});

function shutdown(signal: string) {
  logger.info('Shutting down gateway', { signal });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
