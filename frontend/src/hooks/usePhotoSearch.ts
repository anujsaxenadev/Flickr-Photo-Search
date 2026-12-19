import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPhotos, type SearchResponse } from '../api/client';

export type SearchStatus = 'idle' | 'loading' | 'success' | 'error';

export interface PhotoSearchState {
  status: SearchStatus;
  result: SearchResponse | null;
  error: string | null;
  activeQuery: string;
  search: (query: string, options?: { refresh?: boolean }) => void;
  retry: () => void;
}

/** Manage search requests, cancellation of stale requests and loading/error state. */
export function usePhotoSearch(initialQuery: string): PhotoSearchState {
  const [status, setStatus] = useState<SearchStatus>('idle');
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const controllerRef = useRef<AbortController | null>(null);

  const search = useCallback((query: string, options: { refresh?: boolean } = {}) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setActiveQuery(query);
    setStatus('loading');
    setError(null);

    searchPhotos(query, { signal: controller.signal, refresh: options.refresh })
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult(data);
        setStatus('success');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  const retry = useCallback(() => {
    search(activeQuery, { refresh: true });
  }, [activeQuery, search]);

  return { status, result, error, activeQuery, search, retry };
}
