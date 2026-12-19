import type { MediaSize } from '@flickr/shared';

/**
 * Create a Flickr image variant URL by swapping the size suffix
 * (for example `_m.jpg` -> `_z.jpg`). Unknown URL shapes are returned unchanged.
 */
export function withSize(imageUrl: string, size: MediaSize): string {
  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return imageUrl;
  }
  url.pathname = url.pathname.replace(/_[a-z]\.(jpe?g|png|gif)$/i, `_${size}.$1`);
  url.protocol = 'https:';
  return url.toString();
}

/** True when the host is either an allowed host or a subdomain of one. */
export function isHostAllowed(hostname: string, allowedHosts: string[]): boolean {
  const host = hostname.toLowerCase();
  return allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}
