import { describe, expect, it } from 'vitest';
import { buildFeedUrl, parseFlickrFeed, staticImageUrl, toPhoto } from './static-provider';

describe('staticImageUrl', () => {
  it('replaces the size suffix with the requested size', () => {
    expect(staticImageUrl('https://live.staticflickr.com/1/2_m.jpg', 'z')).toBe('https://live.staticflickr.com/1/2_z.jpg');
    expect(staticImageUrl('https://live.staticflickr.com/1/2_b.jpg', 'b')).toBe('https://live.staticflickr.com/1/2_b.jpg');
  });

  it('leaves URLs without a size suffix unchanged', () => {
    expect(staticImageUrl('https://live.staticflickr.com/1/2.jpg', 'z')).toBe('https://live.staticflickr.com/1/2.jpg');
  });
});

describe('toPhoto', () => {
  it('maps a feed item to a photo with a larger direct URL', () => {
    const photo = toPhoto(
      {
        title: 'Moth',
        link: 'https://www.flickr.com/photos/1/2/',
        author: 'nobody@flickr.com ("Jane Doe")',
        published: '2026-01-01T00:00:00Z',
        date_taken: '2025-12-31T10:00:00Z',
        tags: 'moth nature ',
        media: { m: 'https://live.staticflickr.com/1/2_m.jpg' },
      },
      0,
    );
    expect(photo).toEqual({
      id: 'https://www.flickr.com/photos/1/2/',
      title: 'Moth',
      author: 'Jane Doe',
      link: 'https://www.flickr.com/photos/1/2/',
      imageUrl: 'https://live.staticflickr.com/1/2_b.jpg',
      publishedAt: '2026-01-01T00:00:00Z',
      takenAt: '2025-12-31T10:00:00Z',
      tags: ['moth', 'nature'],
    });
  });

  it('skips items without a media URL', () => {
    expect(toPhoto({ title: 'No media' }, 0)).toBeNull();
  });
});

describe('parseFlickrFeed', () => {
  it('returns a search response with the valid items', () => {
    const result = parseFlickrFeed('nature', {
      items: [
        { title: 'One', media: { m: 'https://live.staticflickr.com/1/a_m.jpg' } },
        { title: 'Broken' },
      ],
    });
    expect(result.query).toBe('nature');
    expect(result.count).toBe(1);
    expect(result.cached).toBe(false);
    expect(result.photos[0]?.title).toBe('One');
    expect(Number.isNaN(Date.parse(result.fetchedAt))).toBe(false);
  });
});

describe('buildFeedUrl', () => {
  it('encodes the query and callback name', () => {
    const url = buildFeedUrl('red fox', 'cb1');
    expect(url).toContain('tags=red+fox');
    expect(url).toContain('jsoncallback=cb1');
    expect(url).toContain('format=json');
  });
});
