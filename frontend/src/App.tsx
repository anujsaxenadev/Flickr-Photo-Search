import { useCallback, useEffect, useMemo, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { ErrorState } from './components/ErrorState';
import { ApertureIcon, RefreshIcon } from './components/Icons';
import { Lightbox } from './components/Lightbox';
import { PhotoGrid } from './components/PhotoGrid';
import { SearchForm } from './components/SearchForm';
import { SkeletonGrid } from './components/SkeletonGrid';
import { usePhotoSearch } from './hooks/usePhotoSearch';

const DEFAULT_QUERY = 'nature';
const BASE_PATH = import.meta.env.BASE_URL;

function getInitialQuery(): string {
  const fromUrl = new URLSearchParams(window.location.search).get('q')?.trim();
  return fromUrl && fromUrl.length <= 100 ? fromUrl : DEFAULT_QUERY;
}

/** Root component: owns query state, photo search and the photo viewer. */
export default function App() {
  const initialQuery = useMemo(getInitialQuery, []);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { status, result, error, activeQuery, search, retry } = usePhotoSearch(initialQuery);

  const runSearch = useCallback(
    (query: string, options: { refresh?: boolean } = {}) => {
      const clean = query.trim().slice(0, 100);
      if (!clean) return;
      setInputValue(clean);
      setSelectedIndex(null);
      window.history.replaceState(null, '', `${BASE_PATH}?q=${encodeURIComponent(clean)}`);
      search(clean, options);
    },
    [search],
  );

  useEffect(() => {
    search(initialQuery);
  }, [initialQuery, search]);

  const photos = result?.photos ?? [];

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href={BASE_PATH} aria-label="Flickr Photo Search home">
          <span className="brand-mark">
            <ApertureIcon className="brand-icon" />
          </span>
          <span className="brand-name">Flickr Photo Search</span>
        </a>
        <a className="header-link" href="https://www.flickr.com/services/feeds/docs/photos_public/" target="_blank" rel="noopener noreferrer">
          Public Flickr feed
        </a>
      </header>

      <main className="main">
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow">Powered by the public Flickr feed</p>
          <h1 id="hero-title">
            Find your next <span className="gradient-text">favorite photo</span>
          </h1>
          <p className="hero-subtitle">
            Search millions of public photos by tag. Browse a clean gallery and open any shot for the full view.
          </p>
          <SearchForm value={inputValue} loading={status === 'loading'} onChange={setInputValue} onSubmit={runSearch} />
        </section>

        <section className="results" aria-live="polite" aria-busy={status === 'loading'}>
          {status === 'loading' && <SkeletonGrid />}

          {status === 'error' && error && <ErrorState message={error} onRetry={retry} />}

          {status === 'success' && result && (
            <>
              <div className="results-header">
                <p className="results-summary">
                  {result.count > 0 ? (
                    <>
                      Showing <strong>{result.count}</strong> {result.count === 1 ? 'photo' : 'photos'} for{' '}
                      <strong>“{result.query}”</strong>
                    </>
                  ) : (
                    <>No results for “{result.query}”</>
                  )}
                </p>
                <button type="button" className="refresh-button" onClick={retry}>
                  <RefreshIcon className="refresh-icon" />
                  Refresh
                </button>
              </div>

              {photos.length > 0 ? (
                <PhotoGrid photos={photos} onOpen={setSelectedIndex} />
              ) : (
                <EmptyState query={result.query} onSuggestion={(tag) => runSearch(tag)} />
              )}
            </>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <p>
          Photos are provided by the Flickr community through the{' '}
          <a href="https://www.flickr.com/services/feeds/docs/photos_public/" target="_blank" rel="noopener noreferrer">
            Flickr public feed
          </a>
          . Each photo links back to its owner on Flickr.
        </p>
      </footer>

      {selectedIndex !== null && photos.length > 0 && (
        <Lightbox photos={photos} index={selectedIndex} onClose={() => setSelectedIndex(null)} onNavigate={setSelectedIndex} />
      )}

      <p className="sr-only" role="status">
        {status === 'loading' ? `Searching photos for ${activeQuery}` : ''}
      </p>
    </div>
  );
}
