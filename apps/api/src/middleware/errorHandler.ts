import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../types';

// Custom error handler
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  console.error('[Error]', err);

  // Handle known API errors
  if (isApiError(err)) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
    });
  }

  // Handle validation errors
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON',
      code: 'INVALID_JSON',
    });
  }

  // Handle Zod validation errors
  if (err && typeof err === 'object' && 'issues' in err) {
    return res.status(422).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: (err as any).issues,
    });
  }

  // Default error
  return res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  });
}

function isApiError(err: unknown): err is ApiError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    'message' in err &&
    'code' in err &&
    typeof (err as any).status === 'number' &&
    typeof (err as any).message === 'string' &&
    typeof (err as any).code === 'string'
  );
}

// Wrapper to handle async errors in routes
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
