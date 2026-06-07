import cron from 'node-cron';
import { processOverdueReminders } from '../services/reminderService';
import { generateTraceId } from '../utils/traceId';
import { logWithContext } from '../utils/logger';

export function startReminderJob(): void {
  const schedule = process.env.CRON_SCHEDULE || '0 * * * *';

  if (!cron.validate(schedule)) {
    logWithContext('error', `Invalid CRON_SCHEDULE: ${schedule}`, {});
    return;
  }

  cron.schedule(schedule, async () => {
    const traceId = generateTraceId();
    logWithContext('info', 'Starting reminder cron job', { traceId });

    try {
      await processOverdueReminders(traceId);
    } catch (err) {
      logWithContext('error', 'Reminder cron job failed', {
        traceId,
        errorDetails: err,
      });
    }
  });

  logWithContext('info', `Reminder job scheduled: ${schedule}`, {});
}
