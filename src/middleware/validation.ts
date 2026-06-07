import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { sendError } from '../utils/responseHelper';

type RequestTarget = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, target: RequestTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const traceId = res.locals.traceId as string;
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const message = formatZodError(result.error);
      sendError(res, traceId, 'VALIDATION_ERROR', message, 400);
      return;
    }

    req[target] = result.data;
    next();
  };
}

export function formatZodError(error: ZodError): string {
  return error.errors
    .map((e) => {
      const path = e.path.join('.');
      return path ? `${path}: ${e.message}` : e.message;
    })
    .join('; ');
}
