import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { TranscriptSegment } from '../types';

export async function createMeeting(
  userId: string,
  data: {
    title: string;
    participants: string[];
    meetingDate: string;
    transcript: TranscriptSegment[];
  }
) {
  return prisma.meeting.create({
    data: {
      userId,
      title: data.title,
      participants: data.participants,
      meetingDate: new Date(data.meetingDate),
      transcript: data.transcript as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function listMeetings(userId: string, page: number, limit: number) {
  const skip = (page - 1) * limit;

  const [meetings, total] = await Promise.all([
    prisma.meeting.findMany({
      where: { userId },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        participants: true,
        meetingDate: true,
        createdAt: true,
      },
    }),
    prisma.meeting.count({ where: { userId } }),
  ]);

  return {
    meetings,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getMeeting(meetingId: string, userId: string) {
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId },
    include: {
      analyses: { orderBy: { createdAt: 'desc' }, take: 1 },
      actionItems: true,
    },
  });

  if (!meeting) {
    throw new AppError('NOT_FOUND', 'Meeting not found', 404);
  }

  return meeting;
}
