import type { Photo } from '@flickr/shared';

/** Abstraction over a photo source so the search service does not depend on Flickr details. */
export interface PhotoProvider {
  search(query: string, signal?: AbortSignal): Promise<Photo[]>;
}
