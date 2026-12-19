import type { ErrorRequestHandler, RequestHandler } from 'express';
import { toAppError } from '@flickr/shared';

/** Central error handler that returns a stable JSON error shape. */
export function createErrorHandler(scope: string): ErrorRequestHandler {
  return (error, _req, res, _next) => {
    const appError = toAppError(error);
    if (appError.statusCode >= 500) {
      console.error(JSON.stringify({ scope, level: 'error', message: appError.message, stack: appError.stack }));
    }
    res.status(appError.statusCode).json({
      error: {
        code: appError.code,
        message: appError.expose ? appError.message : 'Internal server error',
        ...(appError.expose && appError.details !== undefined ? { details: appError.details } : {}),
      },
    });
  };
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
};
