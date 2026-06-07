import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/responseHelper';
import { logWithContext } from '../utils/logger';

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const traceId = (res.locals.traceId as string) || 'unknown';

  logWithContext('error', err.message, {
    traceId,
    method: req.method,
    path: req.path,
    statusCode: err instanceof AppError ? err.statusCode : 500,
    errorDetails: err.stack,
  });

  if (err instanceof AppError) {
    sendError(res, traceId, err.code, err.message, err.statusCode);
    return;
  }

  sendError(res, traceId, 'INTERNAL_ERROR', 'An unexpected error occurred', 500);
}
