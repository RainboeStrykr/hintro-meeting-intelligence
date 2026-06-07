import pino from 'pino';

const isDev = process.env.NODE_ENV !== 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  ...(isDev && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true },
    },
  }),
});

export interface LogContext {
  traceId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  errorDetails?: unknown;
}

export function logWithContext(
  level: 'info' | 'warn' | 'error' | 'debug',
  message: string,
  context: LogContext = {}
): void {
  logger[level]({ ...context, timestamp: new Date().toISOString() }, message);
}
