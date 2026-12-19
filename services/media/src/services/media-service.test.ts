import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@flickr/shared';
import { MediaService } from './media-service.js';
import type { MediaStore, StoredImage } from './media-store.js';

function memoryStore(): MediaStore & { entries: Map<string, StoredImage> } {
  const entries = new Map<string, StoredImage>();
  return {
    entries,
    get: async (key) => entries.get(key) ?? null,
    set: async (key, image) => void entries.set(key, image),
  };
}

function imageResponse(bytes = [1, 2, 3]) {
  return new Response(new Uint8Array(bytes), { status: 200, headers: { 'content-type': 'image/jpeg' } });
}

const baseOptions = {
  allowedHosts: ['live.staticflickr.com'],
  maxBytes: 1024,
  timeoutMs: 5000,
};

describe('MediaService', () => {
  it('fetches, caches and serves an image', async () => {
    const fetchFn = vi.fn(async () => imageResponse()) as unknown as typeof fetch;
    const store = memoryStore();
    const service = new MediaService({ ...baseOptions, store, fetchFn });

    const first = await service.getImage('https://live.staticflickr.com/1/2_abc_m.jpg', 'z');
    expect(first.cacheHit).toBe(false);
    expect(first.contentType).toBe('image/jpeg');
    expect(first.data).toEqual(Buffer.from([1, 2, 3]));

    const second = await service.getImage('https://live.staticflickr.com/1/2_abc_m.jpg', 'z');
    expect(second.cacheHit).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('rejects hosts outside the allowlist', async () => {
    const service = new MediaService({ ...baseOptions, store: memoryStore() });
    await expect(service.getImage('https://evil.example/2_m.jpg', 'z')).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
    });
  });

  it('maps upstream 404 to a 404 AppError', async () => {
    const fetchFn = vi.fn(async () => new Response('missing', { status: 404 })) as unknown as typeof fetch;
    const service = new MediaService({ ...baseOptions, store: memoryStore(), fetchFn });
    await expect(service.getImage('https://live.staticflickr.com/1/2_abc_m.jpg', 'z')).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOT_FOUND',
    });
  });

  it('rejects non-image responses', async () => {
    const fetchFn = vi.fn(async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })) as unknown as typeof fetch;
    const service = new MediaService({ ...baseOptions, store: memoryStore(), fetchFn });
    await expect(service.getImage('https://live.staticflickr.com/1/2_abc_m.jpg', 'z')).rejects.toBeInstanceOf(AppError);
  });

  it('rejects images that exceed the size limit', async () => {
    const fetchFn = vi.fn(async () => imageResponse(new Array(2048).fill(1))) as unknown as typeof fetch;
    const service = new MediaService({ ...baseOptions, store: memoryStore(), fetchFn });
    await expect(service.getImage('https://live.staticflickr.com/1/2_abc_m.jpg', 'z')).rejects.toMatchObject({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
    });
  });
});
