import { ActionItemStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';

export async function createActionItem(
  userId: string,
  data: {
    task: string;
    assignee: string;
    dueDate: string;
    meetingId: string;
  }
) {
  const meeting = await prisma.meeting.findFirst({
    where: { id: data.meetingId, userId },
  });

  if (!meeting) {
    throw new AppError('NOT_FOUND', 'Meeting not found', 404);
  }

  return prisma.actionItem.create({
    data: {
      meetingId: data.meetingId,
      task: data.task,
      assignee: data.assignee,
      dueDate: new Date(data.dueDate),
    },
  });
}

export async function updateActionItemStatus(
  actionItemId: string,
  userId: string,
  status: ActionItemStatus
) {
  const item = await prisma.actionItem.findFirst({
    where: { id: actionItemId, meeting: { userId } },
  });

  if (!item) {
    throw new AppError('NOT_FOUND', 'Action item not found', 404);
  }

  return prisma.actionItem.update({
    where: { id: actionItemId },
    data: { status },
  });
}

export async function listActionItems(
  userId: string,
  filters: {
    status?: ActionItemStatus;
    assignee?: string;
    meetingId?: string;
    page: number;
    limit: number;
  }
) {
  const where = {
    meeting: { userId },
    ...(filters.status && { status: filters.status }),
    ...(filters.assignee && { assignee: filters.assignee }),
    ...(filters.meetingId && { meetingId: filters.meetingId }),
  };

  const skip = (filters.page - 1) * filters.limit;

  const [items, total] = await Promise.all([
    prisma.actionItem.findMany({
      where,
      skip,
      take: filters.limit,
      orderBy: { dueDate: 'asc' },
      include: { meeting: { select: { id: true, title: true } } },
    }),
    prisma.actionItem.count({ where }),
  ]);

  return {
    actionItems: items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export function isOverdue(dueDate: Date, status: ActionItemStatus, now: Date = new Date()): boolean {
  return status !== ActionItemStatus.COMPLETED && dueDate < now;
}

export async function getOverdueActionItems(userId?: string) {
  const now = new Date();

  const items = await prisma.actionItem.findMany({
    where: {
      status: { not: ActionItemStatus.COMPLETED },
      dueDate: { lt: now },
      ...(userId && { meeting: { userId } }),
    },
    include: { meeting: { select: { id: true, title: true } } },
    orderBy: { dueDate: 'asc' },
  });

  return items;
}
