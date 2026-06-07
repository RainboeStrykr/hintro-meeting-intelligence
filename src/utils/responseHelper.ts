import { Response } from 'express';

export interface SuccessResponse<T> {
  traceId: string;
  success: true;
  data: T;
}

export interface ErrorResponse {
  traceId: string;
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export function sendSuccess<T>(res: Response, traceId: string, data: T, statusCode = 200): void {
  const body: SuccessResponse<T> = { traceId, success: true, data };
  res.status(statusCode).json(body);
}

export function sendError(
  res: Response,
  traceId: string,
  code: string,
  message: string,
  statusCode = 500
): void {
  const body: ErrorResponse = {
    traceId,
    success: false,
    error: { code, message },
  };
  res.status(statusCode).json(body);
}
