import type { FormEvent } from 'react';
import { SearchIcon } from './Icons';

export const SUGGESTED_TAGS = ['nature', 'architecture', 'travel', 'animals', 'city', 'food'];

interface SearchFormProps {
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
}

/** Accessible search form with a labelled input and loading state. */
export function SearchForm({ value, loading, onChange, onSubmit }: SearchFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    if (!query) return;
    onSubmit(query);
  };

  return (
    <div className="search-area">
      <form className="search-form" role="search" onSubmit={handleSubmit}>
        <label htmlFor="search-input" className="sr-only">
          Search Flickr photos
        </label>
        <SearchIcon className="search-icon" />
        <input
          id="search-input"
          type="search"
          name="q"
          placeholder="Search photos, places, or tags…"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button type="submit" className="search-button" disabled={loading || value.trim().length === 0}>
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" />
              Searching…
            </>
          ) : (
            'Search'
          )}
        </button>
      </form>

      <div className="suggestions" aria-label="Suggested searches">
        <span className="suggestions-label">Try</span>
        {SUGGESTED_TAGS.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`chip${value.trim().toLowerCase() === tag ? ' chip-active' : ''}`}
            onClick={() => onSubmit(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
}
