import { describe, expect, it } from 'vitest';
import { buildMediaUrl, readErrorMessage } from './client';

describe('buildMediaUrl', () => {
  it('encodes the source URL and size', () => {
    const result = buildMediaUrl('https://live.staticflickr.com/1/2_m.jpg', 'b');
    expect(result).toBe('/api/media/image?url=https%3A%2F%2Flive.staticflickr.com%2F1%2F2_m.jpg&size=b');
  });
});

describe('readErrorMessage', () => {
  it('uses the message from a JSON error body', async () => {
    const response = new Response(JSON.stringify({ error: { message: 'Invalid search query' } }), { status: 400 });
    expect(await readErrorMessage(response)).toBe('Invalid search query');
  });

  it('falls back to a generic message for non-JSON responses', async () => {
    const response = new Response('oops', { status: 500 });
    expect(await readErrorMessage(response)).toMatch(/Something went wrong/);
  });
});
