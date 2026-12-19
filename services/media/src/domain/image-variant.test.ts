import { describe, expect, it } from 'vitest';
import { isHostAllowed, withSize } from './image-variant.js';

describe('withSize', () => {
  it('replaces the Flickr size suffix', () => {
    expect(withSize('https://live.staticflickr.com/1/2_abc_m.jpg', 'z')).toBe('https://live.staticflickr.com/1/2_abc_z.jpg');
    expect(withSize('https://live.staticflickr.com/1/2_abc_m.jpg', 'b')).toBe('https://live.staticflickr.com/1/2_abc_b.jpg');
  });

  it('leaves URLs without a size suffix unchanged', () => {
    expect(withSize('https://live.staticflickr.com/1/2.jpg', 'z')).toBe('https://live.staticflickr.com/1/2.jpg');
  });

  it('upgrades http to https', () => {
    expect(withSize('http://live.staticflickr.com/1/2_abc_m.jpg', 'z')).toBe('https://live.staticflickr.com/1/2_abc_z.jpg');
  });
});

describe('isHostAllowed', () => {
  const hosts = ['live.staticflickr.com', 'staticflickr.com'];

  it('accepts allowed hosts and subdomains', () => {
    expect(isHostAllowed('live.staticflickr.com', hosts)).toBe(true);
    expect(isHostAllowed('farm9.staticflickr.com', hosts)).toBe(true);
  });

  it('rejects other hosts and lookalikes', () => {
    expect(isHostAllowed('evil.com', hosts)).toBe(false);
    expect(isHostAllowed('notstaticflickr.com', hosts)).toBe(false);
    expect(isHostAllowed('staticflickr.com.evil.com', hosts)).toBe(false);
  });
});
