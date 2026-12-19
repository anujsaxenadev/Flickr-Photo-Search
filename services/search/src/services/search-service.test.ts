import { describe, expect, it, vi } from 'vitest';
import type { Photo } from '@flickr/shared';
import type { PhotoCache } from '../cache/photo-cache.js';
import type { PhotoProvider } from '../providers/photo-provider.js';
import { SearchService } from './search-service.js';

const photo: Photo = {
  id: '1',
  title: 'Test',
  author: 'Tester',
  link: 'https://www.flickr.com/photos/1/1/',
  imageUrl: 'https://live.staticflickr.com/1/1_m.jpg',
  publishedAt: '2026-01-01T00:00:00Z',
  takenAt: null,
  tags: [],
};

function createCache(): PhotoCache {
  const store = new Map<string, { photos: Photo[]; fetchedAt: string }>();
  return {
    get: (key) => store.get(key),
    set: (key, value) => void store.set(key, value),
  };
}

describe('SearchService', () => {
  it('fetches from the provider and caches the result', async () => {
    const provider: PhotoProvider = { search: vi.fn(async () => [photo]) };
    const service = new SearchService({
      provider,
      cache: createCache(),
      now: () => new Date('2026-01-02T00:00:00Z'),
    });

    const first = await service.search('Nature');
    expect(first).toMatchObject({ query: 'Nature', count: 1, cached: false, fetchedAt: '2026-01-02T00:00:00.000Z' });

    const second = await service.search('nature');
    expect(second.cached).toBe(true);
    expect(provider.search).toHaveBeenCalledTimes(1);
  });

  it('bypasses the cache when refresh is true', async () => {
    const provider: PhotoProvider = { search: vi.fn(async () => [photo]) };
    const service = new SearchService({ provider, cache: createCache() });

    await service.search('nature');
    const refreshed = await service.search('nature', { refresh: true });

    expect(refreshed.cached).toBe(false);
    expect(provider.search).toHaveBeenCalledTimes(2);
  });

  it('propagates provider errors', async () => {
    const provider: PhotoProvider = { search: vi.fn(async () => Promise.reject(new Error('boom'))) };
    const service = new SearchService({ provider, cache: createCache() });

    await expect(service.search('nature')).rejects.toThrow('boom');
  });
});
