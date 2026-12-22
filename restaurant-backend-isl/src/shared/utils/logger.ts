import pino from 'pino';

const isProduction = process.env['NODE_ENV'] === 'production';
const logLevel = process.env['LOG_LEVEL'] || (isProduction ? 'info' : 'debug');

/**
 * Pino Logger Configuration
 * Structured logging with request IDs and context
 */
export const logger = isProduction
  ? pino({
      level: logLevel,
      formatters: {
        level: (label) => ({ level: label }),
        bindings: () => ({}),
      },
      base: {
        env: process.env['NODE_ENV'],
        service: 'restaulab-api',
      },
    })
  : pino({
      level: logLevel,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      },
      formatters: {
        level: (label) => ({ level: label }),
        bindings: () => ({}),
      },
      base: {
        env: process.env['NODE_ENV'],
        service: 'restaulab-api',
      },
    });

/**
 * Create a child logger with request context
 */
export const createRequestLogger = (requestId: string, tenantId?: string) => {
  return logger.child({
    requestId,
    tenantId,
  });
};

/**
 * Log levels convenience methods
 */
export const log = {
  trace: (msg: string, data?: object) => logger.trace(data, msg),
  debug: (msg: string, data?: object) => logger.debug(data, msg),
  info: (msg: string, data?: object) => logger.info(data, msg),
  warn: (msg: string, data?: object) => logger.warn(data, msg),
  error: (msg: string, error?: Error | unknown, data?: object) => {
    if (error instanceof Error) {
      logger.error({ ...data, err: error }, msg);
    } else {
      logger.error({ ...data, error }, msg);
    }
  },
  fatal: (msg: string, error?: Error | unknown, data?: object) => {
    if (error instanceof Error) {
      logger.fatal({ ...data, err: error }, msg);
    } else {
      logger.fatal({ ...data, error }, msg);
    }
  },
};

export default logger;
