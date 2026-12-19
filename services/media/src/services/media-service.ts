import { AppError, type MediaSize } from '@flickr/shared';
import { isHostAllowed, withSize } from '../domain/image-variant.js';
import { DiskMediaStore, type MediaStore } from './media-store.js';

export interface MediaServiceDeps {
  store: MediaStore;
  allowedHosts: string[];
  maxBytes: number;
  timeoutMs: number;
  fetchFn?: typeof fetch;
}

export interface MediaResult {
  data: Buffer;
  contentType: string;
  cacheHit: boolean;
}

/** Fetches, validates and caches images from allowlisted Flickr hosts. */
export class MediaService {
  private readonly store: MediaStore;
  private readonly allowedHosts: string[];
  private readonly maxBytes: number;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(deps: MediaServiceDeps) {
    this.store = deps.store;
    this.allowedHosts = deps.allowedHosts.map((h) => h.toLowerCase());
    this.maxBytes = deps.maxBytes;
    this.timeoutMs = deps.timeoutMs;
    this.fetchFn = deps.fetchFn ?? fetch;
  }

  async getImage(rawUrl: string, size: MediaSize): Promise<MediaResult> {
    const sourceUrl = new URL(rawUrl);
    if (sourceUrl.protocol !== 'https:' && sourceUrl.protocol !== 'http:') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Only http and https image URLs are allowed');
    }
    if (!isHostAllowed(sourceUrl.hostname, this.allowedHosts)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Image host is not allowed');
    }

    const variantUrl = withSize(sourceUrl.toString(), size);
    const key = DiskMediaStore.keyFor(variantUrl);

    const cached = await this.store.get(key);
    if (cached) {
      return { ...cached, cacheHit: true };
    }

    const timeoutSignal = AbortSignal.timeout(this.timeoutMs);
    let response: Response;
    try {
      response = await this.fetchFn(variantUrl, {
        signal: timeoutSignal,
        headers: { Accept: 'image/*', 'User-Agent': 'FlickrPhotoSearch/2.0' },
      });
    } catch (error) {
      if (timeoutSignal.aborted) {
        throw new AppError(504, 'UPSTREAM_TIMEOUT', 'Image source did not respond in time', { cause: error });
      }
      throw new AppError(502, 'BAD_GATEWAY', 'Could not fetch image', { cause: error });
    }

    if (!response.ok) {
      throw new AppError(response.status === 404 ? 404 : 502, response.status === 404 ? 'NOT_FOUND' : 'BAD_GATEWAY', `Image source responded with status ${response.status}`);
    }

    const contentType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!contentType.startsWith('image/')) {
      throw new AppError(502, 'BAD_GATEWAY', 'Upstream response is not an image');
    }

    const declaredLength = Number(response.headers.get('content-length') ?? '0');
    if (declaredLength > this.maxBytes) {
      throw new AppError(413, 'PAYLOAD_TOO_LARGE', 'Image exceeds the maximum allowed size');
    }

    const data = Buffer.from(await response.arrayBuffer());
    if (data.byteLength > this.maxBytes) {
      throw new AppError(413, 'PAYLOAD_TOO_LARGE', 'Image exceeds the maximum allowed size');
    }

    const image = { data, contentType };
    await this.store.set(key, image).catch(() => undefined);
    return { ...image, cacheHit: false };
  }
}
