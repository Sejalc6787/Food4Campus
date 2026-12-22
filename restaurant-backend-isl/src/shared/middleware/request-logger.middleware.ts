import { type Request, type Response, type NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { createRequestLogger, log } from '../utils/logger.js';

/**
 * Middleware to attach request ID to every request
 * Enables request tracing across logs
 */
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const requestId = (req.headers['x-request-id'] as string) || uuidv4();
  
  // Attach to request and response
  req.requestId = requestId;
  res.locals['requestId'] = requestId;
  res.setHeader('x-request-id', requestId);
  
  // Create request-scoped logger
  const tenantId = req.headers['x-tenant-id'] as string;
  req.log = createRequestLogger(requestId, tenantId);
  
  next();
};

/**
 * Request/Response logging middleware
 * Logs all incoming requests and outgoing responses
 */
export const requestLoggingMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // Log incoming request
  log.info('Incoming request', {
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    tenantId: req.headers['x-tenant-id'],
    contentLength: req.headers['content-length'],
  });
  
  // Capture original end method
  const originalEnd = res.end;
  
  // Override end to log response
  res.end = function(chunk?: unknown, encoding?: BufferEncoding | (() => void), cb?: () => void): Response {
    const duration = Date.now() - startTime;
    
    log.info('Outgoing response', {
      requestId: req.requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      contentLength: res.getHeader('content-length'),
    });
    
    // Call original end
    return originalEnd.call(this, chunk, encoding as BufferEncoding, cb);
  };
  
  next();
};

/**
 * Log request body (for debugging, use with caution in production)
 */
export const logRequestBody = (req: Request, _res: Response, next: NextFunction) => {
  if (req.body && Object.keys(req.body).length > 0) {
    // Mask sensitive fields
    const sanitizedBody = { ...req.body };
    const sensitiveFields = ['password', 'token', 'secret', 'otp', 'pin'];
    
    for (const field of sensitiveFields) {
      if (sanitizedBody[field]) {
        sanitizedBody[field] = '***';
      }
    }
    
    log.debug('Request body', {
      requestId: req.requestId,
      body: sanitizedBody,
    });
  }
  
  next();
};

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      requestId: string;
      log: ReturnType<typeof createRequestLogger>;
    }
  }
}
