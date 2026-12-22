import { type Request, type Response, type NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError, ValidationError as AppValidationError } from '../errors/app-errors.js';
import { ResponseBuilder } from '../utils/response.js';
import { log } from '../utils/logger.js';

/**
 * Global Error Handler Middleware
 * Handles all errors and sends appropriate responses
 */
export const globalErrorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  // Log error
  const requestId = req.requestId || 'unknown';
  
  if (err instanceof AppError && err.isOperational) {
    // Operational errors - expected errors
    log.warn('Operational error', {
      requestId,
      error: err.message,
      code: err.code,
      statusCode: err.statusCode,
      path: req.path,
    });
  } else {
    // Programming or unknown errors
    log.error('Unexpected error', err, {
      requestId,
      path: req.path,
      method: req.method,
    });
  }

  // Handle specific error types
  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    err.errors.forEach((e) => {
      const path = e.path.join('.');
      if (!errors[path]) {
        errors[path] = [];
      }
      errors[path].push(e.message);
    });
    return ResponseBuilder.validationError(res, errors);
  }

  if (err instanceof AppValidationError) {
    return ResponseBuilder.validationError(res, err.errors);
  }

  if (err instanceof AppError) {
    if ('errors' in err && err.errors) {
      return ResponseBuilder.error(res, err.message, err.statusCode, err.errors as Record<string, string[]>);
    }
    return ResponseBuilder.error(res, err.message, err.statusCode);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return ResponseBuilder.unauthorized(res, 'Invalid token');
  }
  if (err.name === 'TokenExpiredError') {
    return ResponseBuilder.unauthorized(res, 'Token expired');
  }

  // Mongoose errors
  if (err.name === 'CastError') {
    return ResponseBuilder.badRequest(res, 'Invalid ID format');
  }
  if (err.name === 'MongoServerError' && (err as unknown as { code: number }).code === 11000) {
    return ResponseBuilder.conflict(res, 'Duplicate entry');
  }

  // Default to 500
  const message = process.env['NODE_ENV'] === 'production' 
    ? 'Internal server error' 
    : err.message;
    
  return ResponseBuilder.serverError(res, message);
};

/**
 * Async handler wrapper
 * Catches async errors and passes to error handler
 */
export const asyncHandler = <T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Not found handler
 */
export const notFoundHandler = (req: Request, res: Response) => {
  return ResponseBuilder.notFound(res, `Route ${req.method} ${req.path} not found`);
};
