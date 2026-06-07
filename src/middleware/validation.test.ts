import { formatZodError } from './validation';
import { z } from 'zod';

describe('formatZodError', () => {
  it('formats single field errors', () => {
    const schema = z.object({ email: z.string().email() });
    const result = schema.safeParse({ email: 'bad' });
    if (!result.success) {
      const message = formatZodError(result.error);
      expect(message).toContain('email');
    }
  });

  it('formats multiple field errors separated by semicolons', () => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
    });
    const result = schema.safeParse({ email: 'bad', password: 'x' });
    if (!result.success) {
      const message = formatZodError(result.error);
      expect(message).toContain(';');
    }
  });
});
