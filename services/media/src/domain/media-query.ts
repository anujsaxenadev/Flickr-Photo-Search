import { z } from 'zod';
import { AppError, type MediaSize } from '@flickr/shared';

export const MEDIA_SIZES = ['n', 'm', 'z', 'c', 'b'] as const satisfies readonly MediaSize[];

export const mediaQuerySchema = z.object({
  url: z.string().trim().url('Image URL must be valid').max(2048, 'Image URL is too long'),
  size: z.enum(MEDIA_SIZES).optional().default('z'),
});

export interface MediaQuery {
  url: string;
  size: MediaSize;
}

/** Validate raw query params for the media endpoint and throw a 400 AppError on failure. */
export function parseMediaQuery(raw: unknown): MediaQuery {
  const result = mediaQuerySchema.safeParse(raw);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid media request', {
      details: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }
  const { url, size } = result.data;
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Only http and https image URLs are allowed');
  }
  return { url: parsed.toString(), size };
}
