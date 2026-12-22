import { type Request, type Response } from 'express';
import { ResponseBuilder } from '../utils/response.js';
import { log } from '../utils/logger.js';

/**
 * Base Controller Class
 * Provides common response methods for all controllers
 */
export abstract class BaseController {
  protected readonly controllerName: string;

  constructor(controllerName: string) {
    this.controllerName = controllerName;
  }

  /**
   * Send success response
   */
  protected success<T>(res: Response, data: T, message?: string): Response {
    return ResponseBuilder.success(res, data, message);
  }

  /**
   * Send created response
   */
  protected created<T>(res: Response, data: T, message?: string): Response {
    return ResponseBuilder.created(res, data, message);
  }

  /**
   * Send paginated response
   */
  protected paginated<T>(
    res: Response,
    data: T[],
    pagination: { page: number; limit: number; total: number },
    message?: string
  ): Response {
    return ResponseBuilder.paginated(res, data, pagination, message);
  }

  /**
   * Send no content response
   */
  protected noContent(res: Response): Response {
    return ResponseBuilder.noContent(res);
  }

  /**
   * Send bad request response
   */
  protected badRequest(res: Response, message?: string): Response {
    return ResponseBuilder.badRequest(res, message);
  }

  /**
   * Send unauthorized response
   */
  protected unauthorized(res: Response, message?: string): Response {
    return ResponseBuilder.unauthorized(res, message);
  }

  /**
   * Send forbidden response
   */
  protected forbidden(res: Response, message?: string): Response {
    return ResponseBuilder.forbidden(res, message);
  }

  /**
   * Send not found response
   */
  protected notFound(res: Response, message?: string): Response {
    return ResponseBuilder.notFound(res, message);
  }

  /**
   * Send validation error response
   */
  protected validationError(res: Response, errors: Record<string, string[]>): Response {
    return ResponseBuilder.validationError(res, errors);
  }

  /**
   * Log controller action
   */
  protected logAction(req: Request, action: string, data?: object): void {
    log.info(`[${this.controllerName}] ${action}`, {
      requestId: req.requestId,
      userId: (req as unknown as { user?: { id: string } }).user?.id,
      ...data,
    });
  }
}
