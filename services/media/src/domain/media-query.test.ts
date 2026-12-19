import { describe, expect, it } from 'vitest';
import { AppError } from '@flickr/shared';
import { parseMediaQuery } from './media-query.js';

describe('parseMediaQuery', () => {
  it('defaults to size z', () => {
    expect(parseMediaQuery({ url: 'https://live.staticflickr.com/1/2_m.jpg' })).toEqual({
      url: 'https://live.staticflickr.com/1/2_m.jpg',
      size: 'z',
    });
  });

  it('accepts valid sizes', () => {
    expect(parseMediaQuery({ url: 'https://live.staticflickr.com/1/2_m.jpg', size: 'b' }).size).toBe('b');
  });

  it('rejects invalid URLs, sizes and protocols', () => {
    expect(() => parseMediaQuery({ url: 'not-a-url' })).toThrowError(AppError);
    expect(() => parseMediaQuery({ url: 'https://live.staticflickr.com/1/2_m.jpg', size: 'q' })).toThrowError(AppError);
    expect(() => parseMediaQuery({ url: 'javascript:alert(1)' })).toThrowError(AppError);
  });
});
