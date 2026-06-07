import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authMiddleware } from './auth';

function createMockRes(): Response {
  const res = {
    locals: { traceId: 'test-trace-id' },
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
  return res;
}

describe('authMiddleware', () => {
  const secret = 'test-jwt-secret';
  let next: NextFunction;

  beforeAll(() => {
    process.env.JWT_SECRET = secret;
  });

  beforeEach(() => {
    next = jest.fn();
  });

  it('rejects requests without authorization header', () => {
    const req = { headers: {} } as Request;
    const res = createMockRes();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({ code: 'UNAUTHORIZED' }),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects requests with invalid Bearer token', () => {
    const req = { headers: { authorization: 'Bearer invalid-token' } } as Request;
    const res = createMockRes();

    authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts valid JWT and attaches user to request', () => {
    const token = jwt.sign({ userId: 'user-1', email: 'test@example.com' }, secret);
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const res = createMockRes();

    authMiddleware(req, res, next);

    expect(req.user).toMatchObject({ userId: 'user-1', email: 'test@example.com' });
    expect(next).toHaveBeenCalled();
  });
});
