import { useEffect, useRef, useState } from 'react';
import { buildMediaUrl, type Photo } from '../api/client';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ExternalLinkIcon } from './Icons';

interface LightboxProps {
  photos: Photo[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/** Accessible modal viewer with keyboard navigation (Escape, arrow keys). */
export function Lightbox({ photos, index, onClose, onNavigate }: LightboxProps) {
  const photo = photos[index];
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);

  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;
  const goPrev = () => hasPrev && onNavigate(index - 1);
  const goNext = () => hasNext && onNavigate(index + 1);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, [index]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft') onNavigate(Math.max(index - 1, 0));
      else if (event.key === 'ArrowRight') onNavigate(Math.min(index + 1, photos.length - 1));
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [index, photos.length, onClose, onNavigate]);

  useEffect(() => {
    setFailed(false);
  }, [photo?.id]);

  if (!photo) return null;

  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${photo.title}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button ref={closeButtonRef} type="button" className="lightbox-button lightbox-close" onClick={onClose} aria-label="Close photo viewer">
        <CloseIcon className="lightbox-icon" />
      </button>

      <button
        type="button"
        className="lightbox-button lightbox-prev"
        onClick={goPrev}
        disabled={!hasPrev}
        aria-label="Previous photo"
      >
        <ChevronLeftIcon className="lightbox-icon" />
      </button>

      <figure className="lightbox-content">
        {failed ? (
          <div className="lightbox-fallback">Image unavailable</div>
        ) : (
          <img
            key={photo.id}
            src={buildMediaUrl(photo.imageUrl, 'b')}
            alt={photo.title}
            onError={() => setFailed(true)}
          />
        )}
        <figcaption className="lightbox-caption">
          <div className="lightbox-meta">
            <span className="lightbox-title">{photo.title}</span>
            <span className="lightbox-author">by {photo.author}</span>
          </div>
          <a className="lightbox-link" href={photo.link} target="_blank" rel="noopener noreferrer">
            View on Flickr
            <ExternalLinkIcon className="inline-icon" />
          </a>
        </figcaption>
      </figure>

      <button
        type="button"
        className="lightbox-button lightbox-next"
        onClick={goNext}
        disabled={!hasNext}
        aria-label="Next photo"
      >
        <ChevronRightIcon className="lightbox-icon" />
      </button>
    </div>
  );
}
