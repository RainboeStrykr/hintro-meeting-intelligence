import { prisma } from '../utils/prisma';
import { getOverdueActionItems } from './actionItemService';
import { sendReminderEmail } from './emailService';
import { logWithContext } from '../utils/logger';

const REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export async function processOverdueReminders(traceId?: string): Promise<{
  processed: number;
  sent: number;
  skipped: number;
  errors: number;
}> {
  const overdueItems = await getOverdueActionItems();
  const cutoff = new Date(Date.now() - REMINDER_COOLDOWN_MS);

  let sent = 0;
  let skipped = 0;
  let errors = 0;

  for (const item of overdueItems) {
    const recentReminder = await prisma.reminder.findFirst({
      where: {
        actionItemId: item.id,
        sentAt: { gte: cutoff },
      },
    });

    if (recentReminder) {
      skipped++;
      continue;
    }

    const emailPayload = {
      to: item.assignee,
      task: item.task,
      assignee: item.assignee,
      dueDate: item.dueDate.toISOString(),
    };

    try {
      const emailResult = await sendReminderEmail(emailPayload, traceId);

      await prisma.reminder.create({
        data: {
          actionItemId: item.id,
          channel: 'email',
          payload: {
            ...emailPayload,
            emailId: emailResult.id,
          },
        },
      });

      sent++;
    } catch (err) {
      errors++;
      logWithContext('error', `Failed to send reminder for action item ${item.id}`, {
        traceId,
        errorDetails: err,
      });
    }
  }

  logWithContext('info', 'Reminder job completed', {
    traceId,
    errorDetails: { processed: overdueItems.length, sent, skipped, errors },
  });

  return { processed: overdueItems.length, sent, skipped, errors };
}
