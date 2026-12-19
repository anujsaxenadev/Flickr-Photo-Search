import { z } from 'zod';
import { AppError } from '@flickr/shared';

/** Allowed query characters: letters, numbers, spaces and common tag punctuation. */
const QUERY_PATTERN = /^[\p{L}\p{N}\s,'&._-]+$/u;

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, 'Search query is required')
    .max(100, 'Search query is too long')
    .refine((value) => QUERY_PATTERN.test(value), 'Search query contains unsupported characters')
    .transform((value) => value.replace(/\s+/g, ' ')),
  refresh: z
    .union([z.literal('1'), z.literal('true'), z.literal('0'), z.literal('false')])
    .optional()
    .transform((value) => value === '1' || value === 'true'),
});

export interface SearchQuery {
  q: string;
  refresh: boolean;
}

/** Validate raw query params and convert failures into a 400 AppError. */
export function parseSearchQuery(raw: unknown): SearchQuery {
  const result = searchQuerySchema.safeParse(raw);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid search query', {
      details: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }
  return result.data;
}
