import { AppError, type Photo } from '@flickr/shared';
import type { PhotoProvider } from './photo-provider.js';

interface FlickrFeedItem {
  title?: string;
  link?: string;
  media?: { m?: string };
  date_taken?: string;
  published?: string;
  author?: string;
  tags?: string;
}

interface FlickrFeedResponse {
  items?: FlickrFeedItem[];
}

export interface FlickrFeedProviderOptions {
  feedUrl: string;
  timeoutMs: number;
  fetchFn?: typeof fetch;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** Decode the small set of HTML entities that Flickr puts in feed titles and author names. */
function decodeEntities(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

/** Extract a readable author name from `nobody@flickr.com ("Display Name")`. */
export function parseAuthor(raw: string | undefined): string {
  if (!raw) return 'Unknown photographer';
  const quoted = raw.match(/"([^"]+)"/);
  const name = quoted ? quoted[1] : raw.replace(/^nobody@flickr\.com\s*/i, '');
  const clean = decodeEntities(name).trim();
  return clean || 'Unknown photographer';
}

/** Upgrade any Flickr image URL to HTTPS and strip tracking parts. */
export function normalizeImageUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    url.protocol = 'https:';
    return url.toString();
  } catch {
    return null;
  }
}

/** Map a raw feed item to a clean domain Photo. Returns null when required fields are missing. */
export function mapFeedItem(item: FlickrFeedItem, index: number): Photo | null {
  const imageUrl = normalizeImageUrl(item.media?.m);
  const link = normalizeImageUrl(item.link);
  if (!imageUrl || !link) return null;

  const filePart = imageUrl.split('/').pop() ?? '';
  const id = filePart.replace(/_m\.(jpg|jpeg|png|gif)$/i, '') || `photo-${index}`;

  return {
    id,
    title: decodeEntities(item.title?.trim() || 'Untitled'),
    author: parseAuthor(item.author),
    link,
    imageUrl,
    publishedAt: item.published ?? new Date(0).toISOString(),
    takenAt: item.date_taken ?? null,
    tags: (item.tags ?? '').split(/\s+/).filter(Boolean).slice(0, 12),
  };
}

/** Photo provider backed by the public Flickr feed (JSON, no API key required). */
export class FlickrFeedProvider implements PhotoProvider {
  private readonly feedUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(options: FlickrFeedProviderOptions) {
    this.feedUrl = options.feedUrl;
    this.timeoutMs = options.timeoutMs;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async search(query: string, signal?: AbortSignal): Promise<Photo[]> {
    const url = new URL(this.feedUrl);
    url.searchParams.set('tags', query);
    url.searchParams.set('format', 'json');
    url.searchParams.set('nojsoncallback', '1');

    const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
    const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

    let response: Response;
    try {
      response = await this.fetchFn(url, {
        signal: combinedSignal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'FlickrPhotoSearch/2.0 (+https://github.com/anujsaxenadev/Flickr-Photo-Search)',
        },
      });
    } catch (error) {
      if (timeoutSignal.aborted) {
        throw new AppError(504, 'UPSTREAM_TIMEOUT', 'Flickr did not respond in time', { cause: error });
      }
      throw new AppError(502, 'BAD_GATEWAY', 'Could not reach Flickr', { cause: error });
    }

    if (!response.ok) {
      throw new AppError(502, 'BAD_GATEWAY', `Flickr responded with status ${response.status}`);
    }

    let payload: FlickrFeedResponse;
    try {
      payload = (await response.json()) as FlickrFeedResponse;
    } catch (error) {
      throw new AppError(502, 'BAD_GATEWAY', 'Flickr returned an invalid response', { cause: error });
    }

    if (!Array.isArray(payload.items)) {
      throw new AppError(502, 'BAD_GATEWAY', 'Flickr response is missing items');
    }

    return payload.items
      .map((item, index) => mapFeedItem(item, index))
      .filter((photo): photo is Photo => photo !== null);
  }
}
