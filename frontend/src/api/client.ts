import { fetchFlickrFeed, staticImageUrl } from './static-provider';

export interface Photo {
  id: string;
  title: string;
  author: string;
  link: string;
  imageUrl: string;
  publishedAt: string;
  takenAt: string | null;
  tags: string[];
}

export interface SearchResponse {
  query: string;
  count: number;
  cached: boolean;
  fetchedAt: string;
  photos: Photo[];
}

export type MediaSize = 'n' | 'm' | 'z' | 'c' | 'b';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '/api';

/**
 * Static demo mode talks to the Flickr public feed directly from the browser.
 * It is enabled explicitly with VITE_STATIC_DEMO=true, or by a production build
 * deployed under a subpath (for example GitHub Pages) without VITE_API_BASE_URL.
 * Local `npm run build` + `npm start` keeps using the gateway because base is `/`.
 */
export const STATIC_DEMO =
  import.meta.env.VITE_STATIC_DEMO === 'true' ||
  (import.meta.env.PROD && !import.meta.env.VITE_API_BASE_URL && import.meta.env.BASE_URL !== '/');

export function isStaticDemo(): boolean {
  return STATIC_DEMO;
}

/** Build an image URL: direct Flickr URL in static mode, media proxy URL otherwise. */
export function buildMediaUrl(imageUrl: string, size: MediaSize = 'z'): string {
  if (isStaticDemo()) return staticImageUrl(imageUrl, size);
  const params = new URLSearchParams({ url: imageUrl, size });
  return `${API_BASE}/media/image?${params.toString()}`;
}

/** Extract a user-friendly message from an API error response. */
export async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) return body.error.message;
  } catch {
    // Response was not JSON; fall through to a generic message.
  }
  if (response.status === 404) return 'No results were found for this search.';
  if (response.status === 429) return 'Too many searches. Please wait a moment and try again.';
  return 'Something went wrong while searching Flickr. Please try again.';
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Search photos. Uses the API gateway, or the Flickr feed directly in static mode. */
export async function searchPhotos(query: string, options: { signal?: AbortSignal; refresh?: boolean } = {}): Promise<SearchResponse> {
  if (isStaticDemo()) {
    const clean = query.trim();
    if (!clean) throw new ApiError('Invalid search query', 400);
    try {
      return await fetchFlickrFeed(clean, { signal: options.signal });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new ApiError(error instanceof Error ? error.message : 'Cannot reach the Flickr feed.', 0);
    }
  }

  const params = new URLSearchParams({ q: query });
  if (options.refresh) params.set('refresh', '1');

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/search?${params.toString()}`, {
      signal: options.signal ?? null,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the search service. Check your connection and try again.', 0);
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  return (await response.json()) as SearchResponse;
}
