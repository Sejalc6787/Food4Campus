import { type Response } from 'express';

/**
 * Standard API Response Interface
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T | undefined;
  errors?: Record<string, string[]> | undefined;
  meta?: {
    page?: number | undefined;
    limit?: number | undefined;
    total?: number | undefined;
    totalPages?: number | undefined;
    [key: string]: unknown;
  } | undefined;
  timestamp: string;
  requestId?: string | undefined;
}

/**
 * Pagination params
 */
export interface PaginationParams {
  page: number;
  limit: number;
  total: number;
}

/**
 * Response Builder Class
 * Unified API response format
 */
export class ResponseBuilder {
  /**
   * Send success response
   */
  static success<T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode = 200,
    meta?: ApiResponse['meta']
  ): Response {
    const response: ApiResponse<T> = {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
      requestId: res.locals['requestId'] as string | undefined,
    };
    if (meta) {
      response.meta = meta;
    }
    return res.status(statusCode).json(response);
  }

  /**
   * Send success response with pagination
   */
  static paginated<T>(
    res: Response,
    data: T[],
    pagination: PaginationParams,
    message = 'Success'
  ): Response {
    const totalPages = Math.ceil(pagination.total / pagination.limit);
    
    return this.success(res, data, message, 200, {
      page: pagination.page,
      limit: pagination.limit,
      total: pagination.total,
      totalPages,
    });
  }

  /**
   * Send created response (201)
   */
  static created<T>(res: Response, data: T, message = 'Created successfully'): Response {
    return this.success(res, data, message, 201);
  }

  /**
   * Send no content response (204)
   */
  static noContent(res: Response): Response {
    return res.status(204).send();
  }

  /**
   * Send error response
   */
  static error(
    res: Response,
    message: string,
    statusCode = 500,
    errors?: Record<string, string[]>
  ): Response {
    const response: ApiResponse = {
      success: false,
      message,
      timestamp: new Date().toISOString(),
      requestId: res.locals['requestId'] as string | undefined,
    };
    if (errors) {
      response.errors = errors;
    }
    return res.status(statusCode).json(response);
  }

  /**
   * Send bad request response (400)
   */
  static badRequest(res: Response, message = 'Bad request', errors?: Record<string, string[]>): Response {
    return this.error(res, message, 400, errors);
  }

  /**
   * Send unauthorized response (401)
   */
  static unauthorized(res: Response, message = 'Unauthorized'): Response {
    return this.error(res, message, 401);
  }

  /**
   * Send forbidden response (403)
   */
  static forbidden(res: Response, message = 'Forbidden'): Response {
    return this.error(res, message, 403);
  }

  /**
   * Send not found response (404)
   */
  static notFound(res: Response, message = 'Resource not found'): Response {
    return this.error(res, message, 404);
  }

  /**
   * Send validation error response (422)
   */
  static validationError(res: Response, errors: Record<string, string[]>): Response {
    return this.error(res, 'Validation failed', 422, errors);
  }

  /**
   * Send conflict response (409)
   */
  static conflict(res: Response, message = 'Conflict'): Response {
    return this.error(res, message, 409);
  }

  /**
   * Send rate limit response (429)
   */
  static tooManyRequests(res: Response, message = 'Too many requests'): Response {
    return this.error(res, message, 429);
  }

  /**
   * Send server error response (500)
   */
  static serverError(res: Response, message = 'Internal server error'): Response {
    return this.error(res, message, 500);
  }
}

export default ResponseBuilder;
