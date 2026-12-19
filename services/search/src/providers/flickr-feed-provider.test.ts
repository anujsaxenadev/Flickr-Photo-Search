import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@flickr/shared';
import { FlickrFeedProvider, mapFeedItem, normalizeImageUrl, parseAuthor } from './flickr-feed-provider.js';

describe('parseAuthor', () => {
  it('extracts the display name from Flickr author strings', () => {
    expect(parseAuthor('nobody@flickr.com ("Jane Doe")')).toBe('Jane Doe');
  });

  it('falls back when the author is missing', () => {
    expect(parseAuthor(undefined)).toBe('Unknown photographer');
  });
});

describe('normalizeImageUrl', () => {
  it('upgrades http URLs to https', () => {
    expect(normalizeImageUrl('http://live.staticflickr.com/1/2_m.jpg')).toBe('https://live.staticflickr.com/1/2_m.jpg');
  });

  it('rejects non-http protocols and invalid URLs', () => {
    expect(normalizeImageUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeImageUrl('not a url')).toBeNull();
  });
});

describe('mapFeedItem', () => {
  it('maps a feed item into a domain photo', () => {
    const photo = mapFeedItem(
      {
        title: 'Sunset &amp; sea',
        link: 'https://www.flickr.com/photos/1/123/',
        media: { m: 'https://live.staticflickr.com/1/123_abc_m.jpg' },
        published: '2026-01-01T00:00:00Z',
        date_taken: '2025-12-31T10:00:00Z',
        author: 'nobody@flickr.com ("Sam")',
        tags: 'sunset sea',
      },
      0,
    );

    expect(photo).toMatchObject({
      id: '123_abc',
      title: 'Sunset & sea',
      author: 'Sam',
      imageUrl: 'https://live.staticflickr.com/1/123_abc_m.jpg',
      tags: ['sunset', 'sea'],
    });
  });

  it('returns null when the image is missing', () => {
    expect(mapFeedItem({ link: 'https://www.flickr.com/photos/1/123/' }, 0)).toBeNull();
  });
});

describe('FlickrFeedProvider', () => {
  const feedUrl = 'https://example.test/feed';

  it('requests the feed with tags and maps items', async () => {
    const fetchFn = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          items: [
            {
              title: 'A',
              link: 'https://www.flickr.com/photos/1/1/',
              media: { m: 'https://live.staticflickr.com/1/1_m.jpg' },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const provider = new FlickrFeedProvider({ feedUrl, timeoutMs: 5000, fetchFn });
    const photos = await provider.search('golden gate');

    expect(photos).toHaveLength(1);
    const requestedUrl = (fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as URL;
    expect(requestedUrl.searchParams.get('tags')).toBe('golden gate');
    expect(requestedUrl.searchParams.get('nojsoncallback')).toBe('1');
  });

  it('throws a 502 AppError on non-OK responses', async () => {
    const fetchFn = vi.fn(async () => new Response('nope', { status: 500 })) as unknown as typeof fetch;
    const provider = new FlickrFeedProvider({ feedUrl, timeoutMs: 5000, fetchFn });

    await expect(provider.search('nature')).rejects.toMatchObject({ statusCode: 502, code: 'BAD_GATEWAY' });
  });

  it('throws a 502 AppError on invalid JSON', async () => {
    const fetchFn = vi.fn(async () => new Response('not json', { status: 200 })) as unknown as typeof fetch;
    const provider = new FlickrFeedProvider({ feedUrl, timeoutMs: 5000, fetchFn });

    await expect(provider.search('nature')).rejects.toBeInstanceOf(AppError);
  });
});
