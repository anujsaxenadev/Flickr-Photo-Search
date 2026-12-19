import { SUGGESTED_TAGS } from './SearchForm';
import { CameraIcon } from './Icons';

interface EmptyStateProps {
  query: string;
  onSuggestion: (tag: string) => void;
}

/** Shown when a search returns no photos. */
export function EmptyState({ query, onSuggestion }: EmptyStateProps) {
  return (
    <div className="state-card">
      <CameraIcon className="state-icon" />
      <h2>No photos found for “{query}”</h2>
      <p>Try a broader word, check the spelling, or pick one of these popular tags.</p>
      <div className="suggestions suggestions-centered">
        {SUGGESTED_TAGS.map((tag) => (
          <button key={tag} type="button" className="chip" onClick={() => onSuggestion(tag)}>
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
}
