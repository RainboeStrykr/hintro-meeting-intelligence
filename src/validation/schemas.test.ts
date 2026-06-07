import {
  registerSchema,
  loginSchema,
  createMeetingSchema,
  createActionItemSchema,
  updateActionItemStatusSchema,
  actionItemFilterSchema,
} from './schemas';

describe('Zod validation schemas', () => {
  describe('registerSchema', () => {
    it('accepts valid registration data', () => {
      const result = registerSchema.safeParse({
        email: 'user@example.com',
        password: 'securepass',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid email', () => {
      const result = registerSchema.safeParse({
        email: 'not-an-email',
        password: 'securepass',
      });
      expect(result.success).toBe(false);
    });

    it('rejects short password', () => {
      const result = registerSchema.safeParse({
        email: 'user@example.com',
        password: 'short',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('rejects missing password', () => {
      const result = loginSchema.safeParse({ email: 'user@example.com' });
      expect(result.success).toBe(false);
    });
  });

  describe('createMeetingSchema', () => {
    const validMeeting = {
      title: 'Sprint Planning',
      participants: ['alice@example.com', 'bob@example.com'],
      meetingDate: '2025-06-01T10:00:00Z',
      transcript: [
        { timestamp: '00:00:00', speaker: 'Alice', text: 'Hello everyone' },
      ],
    };

    it('accepts valid meeting data', () => {
      expect(createMeetingSchema.safeParse(validMeeting).success).toBe(true);
    });

    it('rejects invalid participant email', () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        participants: ['not-email'],
      });
      expect(result.success).toBe(false);
    });

    it('rejects empty transcript', () => {
      const result = createMeetingSchema.safeParse({
        ...validMeeting,
        transcript: [],
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createActionItemSchema', () => {
    it('accepts valid action item', () => {
      const result = createActionItemSchema.safeParse({
        task: 'Complete report',
        assignee: 'alice@example.com',
        dueDate: '2025-06-15T17:00:00Z',
        meetingId: '550e8400-e29b-41d4-a716-446655440000',
      });
      expect(result.success).toBe(true);
    });

    it('rejects invalid status in update schema', () => {
      const result = updateActionItemStatusSchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });
  });

  describe('actionItemFilterSchema', () => {
    it('applies defaults for page and limit', () => {
      const result = actionItemFilterSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
      }
    });
  });
});
