import { log } from '../utils/logger.js';

/**
 * Base Service Class
 * Provides common functionality for all services
 */
export abstract class BaseService {
  protected readonly serviceName: string;

  constructor(serviceName: string) {
    this.serviceName = serviceName;
  }

  /**
   * Log info message with service context
   */
  protected logInfo(message: string, data?: object): void {
    log.info(`[${this.serviceName}] ${message}`, data);
  }

  /**
   * Log debug message with service context
   */
  protected logDebug(message: string, data?: object): void {
    log.debug(`[${this.serviceName}] ${message}`, data);
  }

  /**
   * Log warning message with service context
   */
  protected logWarn(message: string, data?: object): void {
    log.warn(`[${this.serviceName}] ${message}`, data);
  }

  /**
   * Log error message with service context
   */
  protected logError(message: string, error?: Error | unknown, data?: object): void {
    log.error(`[${this.serviceName}] ${message}`, error, data);
  }
}
