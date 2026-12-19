import express, { type Express } from 'express';
import { createErrorHandler, notFoundHandler } from './http/error-handler.js';
import { parseSearchQuery } from './domain/search-query.js';
import type { SearchService } from './services/search-service.js';

export interface SearchAppDeps {
  searchService: Pick<SearchService, 'search'>;
}

/** Compose the Express app for the search service. */
export function createSearchApp({ searchService }: SearchAppDeps): Express {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'search' });
  });

  app.get('/search', async (req, res) => {
    const query = parseSearchQuery(req.query);
    const result = await searchService.search(query.q, { refresh: query.refresh });
    res.json(result);
  });

  app.use(notFoundHandler);
  app.use(createErrorHandler('search-service'));
  return app;
}
