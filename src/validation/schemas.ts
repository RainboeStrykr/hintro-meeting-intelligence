import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const transcriptSegmentSchema = z.object({
  timestamp: z.string().min(1, 'Timestamp is required'),
  speaker: z.string().min(1, 'Speaker is required'),
  text: z.string().min(1, 'Text is required'),
});

export const createMeetingSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  participants: z.array(z.string().email('Invalid participant email')).min(1, 'At least one participant required'),
  meetingDate: z.string().datetime({ message: 'Invalid meeting date format (use ISO 8601)' }),
  transcript: z.array(transcriptSegmentSchema).min(1, 'Transcript must have at least one segment'),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const meetingIdParamSchema = z.object({
  id: z.string().uuid('Invalid meeting ID'),
});

export const createActionItemSchema = z.object({
  task: z.string().min(1, 'Task is required'),
  assignee: z.string().email('Invalid assignee email'),
  dueDate: z.string().datetime({ message: 'Invalid due date format (use ISO 8601)' }),
  meetingId: z.string().uuid('Invalid meeting ID'),
});

export const actionItemStatusSchema = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED'], {
  errorMap: () => ({ message: 'Status must be PENDING, IN_PROGRESS, or COMPLETED' }),
});

export const updateActionItemStatusSchema = z.object({
  status: actionItemStatusSchema,
});

export const actionItemIdParamSchema = z.object({
  id: z.string().uuid('Invalid action item ID'),
});

export const actionItemFilterSchema = z.object({
  status: actionItemStatusSchema.optional(),
  assignee: z.string().email('Invalid assignee email').optional(),
  meetingId: z.string().uuid('Invalid meeting ID').optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
