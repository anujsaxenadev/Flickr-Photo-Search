import { describe, expect, it } from 'vitest';
import { AppError } from '@flickr/shared';
import { parseSearchQuery } from './search-query.js';

describe('parseSearchQuery', () => {
  it('trims and collapses whitespace', () => {
    expect(parseSearchQuery({ q: '  golden   gate  ' })).toEqual({ q: 'golden gate', refresh: false });
  });

  it('parses refresh flags', () => {
    expect(parseSearchQuery({ q: 'nature', refresh: '1' }).refresh).toBe(true);
    expect(parseSearchQuery({ q: 'nature', refresh: 'true' }).refresh).toBe(true);
    expect(parseSearchQuery({ q: 'nature', refresh: '0' }).refresh).toBe(false);
  });

  it('rejects empty queries', () => {
    expect(() => parseSearchQuery({ q: '   ' })).toThrowError(AppError);
  });

  it('rejects queries with unsupported characters', () => {
    expect(() => parseSearchQuery({ q: '<script>alert(1)</script>' })).toThrowError(AppError);
  });

  it('rejects queries over 100 characters', () => {
    expect(() => parseSearchQuery({ q: 'a'.repeat(101) })).toThrowError(AppError);
  });
});
