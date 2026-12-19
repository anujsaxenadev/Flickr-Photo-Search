/**
 * Shared domain types, error primitives and small utilities used by all services.
 * Keeping these framework-agnostic avoids coupling between services.
 */

export type MediaSize = 'n' | 'm' | 'z' | 'c' | 'b';

export interface Photo {
  id: string;
  title: string;
  author: string;
  link: string;
  imageUrl: string;
  publishedAt: string;
  takenAt: string | null;
  tags: string[];
}

export interface SearchResponse {
  query: string;
  count: number;
  cached: boolean;
  fetchedAt: string;
  photos: Photo[];
}

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'BAD_GATEWAY'
  | 'PAYLOAD_TOO_LARGE'
  | 'UPSTREAM_TIMEOUT'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

/** Application-level error with an HTTP status, stable code and safe message. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly expose: boolean;

  constructor(statusCode: number, code: ErrorCode, message: string, options: { details?: unknown; expose?: boolean; cause?: unknown } = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = options.details;
    this.expose = options.expose ?? statusCode < 500;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/** Convert any thrown value into an AppError for consistent error responses. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  const message = error instanceof Error ? error.message : 'Unexpected error';
  return new AppError(500, 'INTERNAL_ERROR', message, { cause: error });
}

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

const LEVELS: Record<string, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 99 };

/** Minimal structured JSON logger. */
export function createLogger(scope: string, level = process.env.LOG_LEVEL ?? 'info'): Logger {
  const threshold = LEVELS[level] ?? LEVELS.info;
  const write = (lvl: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => {
    if ((LEVELS[lvl] ?? 20) < threshold) return;
    const line = JSON.stringify({ time: new Date().toISOString(), level: lvl, scope, message, ...meta });
    if (lvl === 'error') console.error(line);
    else if (lvl === 'warn') console.warn(line);
    else console.log(line);
  };
  return {
    info: (m, meta) => write('info', m, meta),
    warn: (m, meta) => write('warn', m, meta),
    error: (m, meta) => write('error', m, meta),
  };
}

/** Parse an integer environment variable with bounds and a default. */
export function envInt(name: string, fallback: number, options: { min?: number; max?: number } = {}): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) return fallback;
  const min = options.min ?? Number.MIN_SAFE_INTEGER;
  const max = options.max ?? Number.MAX_SAFE_INTEGER;
  return Math.min(Math.max(value, min), max);
}

/** Parse a string environment variable with a default. */
export function envStr(name: string, fallback: string): string {
  const raw = process.env[name];
  return raw === undefined || raw.trim() === '' ? fallback : raw.trim();
}

/** Parse a comma-separated environment variable into a trimmed list. */
export function envList(name: string, fallback: string[]): string[] {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

/** Escape HTML special characters before putting upstream text in any HTML context. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
