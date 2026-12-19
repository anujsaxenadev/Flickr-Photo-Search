import express, { type Express } from 'express';
import { parseMediaQuery } from './domain/media-query.js';
import { createErrorHandler, notFoundHandler } from './http/error-handler.js';
import type { MediaService } from './services/media-service.js';

export interface MediaAppDeps {
  mediaService: Pick<MediaService, 'getImage'>;
}

/** Compose the Express app for the media service. */
export function createMediaApp({ mediaService }: MediaAppDeps): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'media' });
  });

  app.get('/image', async (req, res) => {
    const { url, size } = parseMediaQuery(req.query);
    const image = await mediaService.getImage(url, size);
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Content-Length', String(image.data.byteLength));
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.setHeader('X-Media-Cache', image.cacheHit ? 'HIT' : 'MISS');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(image.data);
  });

  app.use(notFoundHandler);
  app.use(createErrorHandler('media-service'));
  return app;
}
