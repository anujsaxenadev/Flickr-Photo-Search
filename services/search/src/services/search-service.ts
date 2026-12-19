import type { SearchResponse } from '@flickr/shared';
import type { CachedPhotos, PhotoCache } from '../cache/photo-cache.js';
import type { PhotoProvider } from '../providers/photo-provider.js';

export interface SearchServiceDeps {
  provider: PhotoProvider;
  cache: PhotoCache;
  now?: () => Date;
}

/** Coordinates caching and photo retrieval. Depends only on abstractions. */
export class SearchService {
  private readonly provider: PhotoProvider;
  private readonly cache: PhotoCache;
  private readonly now: () => Date;

  constructor(deps: SearchServiceDeps) {
    this.provider = deps.provider;
    this.cache = deps.cache;
    this.now = deps.now ?? (() => new Date());
  }

  async search(query: string, options: { refresh?: boolean } = {}): Promise<SearchResponse> {
    const cacheKey = query.trim().toLowerCase();

    if (!options.refresh) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return this.toResponse(query, cached, true);
      }
    }

    const photos = await this.provider.search(query);
    const entry: CachedPhotos = { photos, fetchedAt: this.now().toISOString() };
    this.cache.set(cacheKey, entry);
    return this.toResponse(query, entry, false);
  }

  private toResponse(query: string, entry: CachedPhotos, cached: boolean): SearchResponse {
    return {
      query,
      count: entry.photos.length,
      cached,
      fetchedAt: entry.fetchedAt,
      photos: entry.photos,
    };
  }
}
