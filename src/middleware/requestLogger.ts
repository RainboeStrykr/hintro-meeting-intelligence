import { Request, Response, NextFunction } from 'express';
import { logWithContext } from '../utils/logger';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const traceId = res.locals.traceId as string;
  const start = Date.now();

  res.on('finish', () => {
    logWithContext('info', 'Request completed', {
      traceId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
    });
  });

  next();
}
