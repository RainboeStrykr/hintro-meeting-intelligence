import { Request, Response, NextFunction } from 'express';
import { generateTraceId } from '../utils/traceId';

export function tracingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const traceId = generateTraceId();
  res.locals.traceId = traceId;
  next();
}
