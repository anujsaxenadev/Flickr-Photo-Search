import { useState } from 'react';
import { buildMediaUrl, type Photo } from '../api/client';
import { CameraIcon } from './Icons';

interface PhotoCardProps {
  photo: Photo;
  index: number;
  onOpen: (index: number) => void;
}

/** Single photo tile. Uses the media caching layer and gracefully handles image errors. */
export function PhotoCard({ photo, index, onOpen }: PhotoCardProps) {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      className="photo-card"
      onClick={() => onOpen(index)}
      aria-label={`Open photo: ${photo.title} by ${photo.author}`}
    >
      {failed ? (
        <span className="photo-fallback">
          <CameraIcon className="photo-fallback-icon" />
          <span>Image unavailable</span>
        </span>
      ) : (
        <img
          src={buildMediaUrl(photo.imageUrl, 'z')}
          alt={photo.title}
          loading={index < 6 ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
      <span className="photo-overlay">
        <span className="photo-title">{photo.title}</span>
        <span className="photo-author">{photo.author}</span>
      </span>
    </button>
  );
}
