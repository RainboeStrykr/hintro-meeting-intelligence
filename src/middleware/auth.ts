import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';
import { sendError } from '../utils/responseHelper';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const traceId = res.locals.traceId as string;
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendError(res, traceId, 'UNAUTHORIZED', 'Missing or invalid authorization header', 401);
    return;
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    sendError(res, traceId, 'INTERNAL_ERROR', 'JWT secret not configured', 500);
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    sendError(res, traceId, 'UNAUTHORIZED', 'Invalid or expired token', 401);
  }
}
