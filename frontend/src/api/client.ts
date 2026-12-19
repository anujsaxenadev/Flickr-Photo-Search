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

/** Build a same-origin URL for the media caching layer. */
export function buildMediaUrl(imageUrl: string, size: MediaSize = 'z'): string {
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

/** Search photos through the API gateway. Supports cancellation. */
export async function searchPhotos(query: string, options: { signal?: AbortSignal; refresh?: boolean } = {}): Promise<SearchResponse> {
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
