import type { MediaSize, Photo, SearchResponse } from './client';

export const FLICKR_FEED_URL = 'https://www.flickr.com/services/feeds/photos_public.gne';
const JSONP_TIMEOUT_MS = 10_000;

export interface FlickrFeedItem {
  title?: string;
  link?: string;
  author?: string;
  published?: string;
  date_taken?: string;
  tags?: string;
  media?: { m?: string };
}

interface FlickrFeed {
  items?: FlickrFeedItem[];
}

/** Return the static-mode image URL for a Flickr static URL and size suffix. */
export function staticImageUrl(imageUrl: string, size: MediaSize = 'z'): string {
  const mapped = imageUrl.replace(/_[a-z]\.jpg$/i, `_${size}.jpg`);
  return mapped === imageUrl ? imageUrl : mapped;
}

/** Keep only the display name from feed authors like `nobody@flickr.com ("Jane Doe")`. */
function cleanAuthor(author: string | undefined): string {
  if (!author) return 'Unknown photographer';
  const match = author.match(/"([^"]+)"/);
  return (match?.[1] ?? author).trim() || 'Unknown photographer';
}

/** Convert one Flickr public feed item to the app Photo model. */
export function toPhoto(item: FlickrFeedItem, index: number): Photo | null {
  const medium = item.media?.m;
  if (!medium) return null;
  const large = medium.replace(/_[a-z]\.jpg$/i, '_b.jpg');
  const link = item.link ?? '';
  return {
    id: link || `${medium}-${index}`,
    title: item.title?.trim() || 'Untitled',
    author: cleanAuthor(item.author),
    link,
    imageUrl: large === medium ? medium : large,
    publishedAt: item.published ?? '',
    takenAt: item.date_taken ?? null,
    tags: (item.tags ?? '').trim().split(/\s+/).filter(Boolean),
  };
}

/** Parse a Flickr public feed payload into the app SearchResponse shape. */
export function parseFlickrFeed(query: string, feed: FlickrFeed): SearchResponse {
  const photos = (feed.items ?? [])
    .map((item, index) => toPhoto(item, index))
    .filter((photo): photo is Photo => photo !== null);
  return {
    query,
    count: photos.length,
    cached: false,
    fetchedAt: new Date().toISOString(),
    photos,
  };
}

/** Build a JSONP URL for the Flickr public feed. */
export function buildFeedUrl(query: string, callbackName: string): string {
  const params = new URLSearchParams({
    format: 'json',
    tags: query,
    jsoncallback: callbackName,
  });
  return `${FLICKR_FEED_URL}?${params.toString()}`;
}

let callbackCounter = 0;

/**
 * Query the Flickr public feed directly with JSONP.
 * JSONP avoids CORS restrictions on a static host such as GitHub Pages.
 */
export function fetchFlickrFeed(query: string, options: { signal?: AbortSignal } = {}): Promise<SearchResponse> {
  return new Promise((resolve, reject) => {
    const callbackName = `__flickrFeedCallback_${Date.now()}_${callbackCounter++}`;
    const script = document.createElement('script');
    const timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error('The Flickr feed took too long to respond. Please try again.'));
    }, JSONP_TIMEOUT_MS);

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      script.remove();
      delete (window as unknown as Record<string, unknown>)[callbackName];
      options.signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new DOMException('The search was aborted.', 'AbortError'));
    };

    if (options.signal?.aborted) {
      reject(new DOMException('The search was aborted.', 'AbortError'));
      return;
    }

    (window as unknown as Record<string, unknown>)[callbackName] = (feed: FlickrFeed) => {
      cleanup();
      resolve(parseFlickrFeed(query, feed));
    };

    script.onerror = () => {
      cleanup();
      reject(new Error('Cannot reach the Flickr feed. Check your connection and try again.'));
    };
    script.async = true;
    script.src = buildFeedUrl(query, callbackName);
    options.signal?.addEventListener('abort', onAbort, { once: true });
    document.head.appendChild(script);
  });
}
