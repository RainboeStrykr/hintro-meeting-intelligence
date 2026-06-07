import { Response } from 'express';
import { sendSuccess, sendError } from './responseHelper';

function createMockRes(): Response {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
}

describe('responseHelper', () => {
  const traceId = 'abc-123-trace';

  describe('sendSuccess', () => {
    it('returns unified success format with traceId and data', () => {
      const res = createMockRes();
      const data = { id: '1', name: 'Test' };

      sendSuccess(res, traceId, data);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        traceId,
        success: true,
        data,
      });
    });

    it('supports custom status codes', () => {
      const res = createMockRes();
      sendSuccess(res, traceId, { created: true }, 201);

      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe('sendError', () => {
    it('returns unified error format with traceId and error details', () => {
      const res = createMockRes();

      sendError(res, traceId, 'NOT_FOUND', 'Resource not found', 404);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        traceId,
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    });

    it('defaults to 500 status code', () => {
      const res = createMockRes();
      sendError(res, traceId, 'INTERNAL_ERROR', 'Something went wrong');

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
