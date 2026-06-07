import { ActionItemStatus } from '@prisma/client';
import { isOverdue } from './actionItemService';

describe('isOverdue', () => {
  const now = new Date('2025-06-15T12:00:00Z');

  it('returns true for past due date with PENDING status', () => {
    const dueDate = new Date('2025-06-10T12:00:00Z');
    expect(isOverdue(dueDate, ActionItemStatus.PENDING, now)).toBe(true);
  });

  it('returns true for past due date with IN_PROGRESS status', () => {
    const dueDate = new Date('2025-06-01T12:00:00Z');
    expect(isOverdue(dueDate, ActionItemStatus.IN_PROGRESS, now)).toBe(true);
  });

  it('returns false for COMPLETED items even if past due', () => {
    const dueDate = new Date('2025-06-01T12:00:00Z');
    expect(isOverdue(dueDate, ActionItemStatus.COMPLETED, now)).toBe(false);
  });

  it('returns false for future due dates', () => {
    const dueDate = new Date('2025-06-20T12:00:00Z');
    expect(isOverdue(dueDate, ActionItemStatus.PENDING, now)).toBe(false);
  });

  it('returns false when due date equals now', () => {
    expect(isOverdue(now, ActionItemStatus.PENDING, now)).toBe(false);
  });
});
