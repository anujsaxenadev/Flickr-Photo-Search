import { LRUCache } from 'lru-cache';
import type { Photo } from '@flickr/shared';

export interface CachedPhotos {
  photos: Photo[];
  fetchedAt: string;
}

/** Cache contract used by the search service (allows swapping the storage in tests). */
export interface PhotoCache {
  get(key: string): CachedPhotos | undefined;
  set(key: string, value: CachedPhotos): void;
}

/** In-memory LRU cache with TTL for upstream feed responses. */
export class LruPhotoCache implements PhotoCache {
  private readonly cache: LRUCache<string, CachedPhotos>;

  constructor(options: { ttlMs: number; maxEntries: number }) {
    this.cache = new LRUCache<string, CachedPhotos>({
      max: options.maxEntries,
      ttl: options.ttlMs,
      ttlAutopurge: true,
    });
  }

  get(key: string): CachedPhotos | undefined {
    return this.cache.get(key);
  }

  set(key: string, value: CachedPhotos): void {
    this.cache.set(key, value);
  }
}
