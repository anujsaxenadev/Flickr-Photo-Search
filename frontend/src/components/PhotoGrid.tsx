import type { Photo } from '../api/client';
import { PhotoCard } from './PhotoCard';

interface PhotoGridProps {
  photos: Photo[];
  onOpen: (index: number) => void;
}

/** Responsive masonry-style grid of photos. */
export function PhotoGrid({ photos, onOpen }: PhotoGridProps) {
  return (
    <ul className="photo-grid" aria-label="Photo results">
      {photos.map((photo, index) => (
        <li key={`${photo.id}-${index}`} className="photo-grid-item">
          <PhotoCard photo={photo} index={index} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
