import dotenv from 'dotenv';
import { processOverdueReminders } from '../services/reminderService';
import { generateTraceId } from '../utils/traceId';
import { logger } from '../utils/logger';

dotenv.config();

async function main() {
  const traceId = generateTraceId();
  logger.info('Manually triggering reminder job...');

  const result = await processOverdueReminders(traceId);
  logger.info(result, 'Reminder job finished');

  process.exit(0);
}

main().catch((err) => {
  logger.error(err, 'Reminder job failed');
  process.exit(1);
});
