import app from './app';
import { startReminderJob } from './jobs/reminderJob';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.PORT || '3000', 10);

const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Swagger docs available at http://localhost:${PORT}/api/docs`);
  startReminderJob();
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(
      `Port ${PORT} is already in use. Stop the other process or set PORT to a different value in .env`
    );
    process.exit(1);
  }
  logger.error(err, 'Server failed to start');
  process.exit(1);
});
