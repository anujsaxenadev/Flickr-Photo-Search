import { RefreshIcon } from './Icons';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

/** Accessible error panel with a retry action. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="state-card state-card-error" role="alert">
      <h2>We could not load photos</h2>
      <p>{message}</p>
      <button type="button" className="retry-button" onClick={onRetry}>
        <RefreshIcon className="retry-icon" />
        Try again
      </button>
    </div>
  );
}
