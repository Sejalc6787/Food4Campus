import { type Request, type Response, type NextFunction } from 'express';
import { authService } from './auth.service.js';
import { ResponseBuilder } from '../../shared/utils/response.js';

// Extend Request type for user
interface AuthenticatedRequest extends Request {
  user?: { id: string; phone: string; role: string; tenantId: string; restaurantId?: string | null | undefined };
}

/**
 * Auth middleware to protect routes
 */
export const authMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    ResponseBuilder.unauthorized(res, 'No token provided');
    return;
  }
  
  const token = authHeader.substring(7);
  const payload = authService.validateAccessToken(token);
  
  if (!payload) {
    ResponseBuilder.unauthorized(res, 'Invalid or expired token');
    return;
  }
  
  // Attach user to request
  req.user = {
    id: payload.sub,
    phone: payload.phone,
    role: payload.role,
    tenantId: payload.tenantId,
    restaurantId: payload.restaurantId,
  };
  
  next();
};

/**
 * Optional auth middleware - doesn't fail if no token
 */
export const optionalAuthMiddleware = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const payload = authService.validateAccessToken(token);
    
    if (payload) {
      req.user = {
        id: payload.sub,
        phone: payload.phone,
        role: payload.role,
        tenantId: payload.tenantId,
        restaurantId: payload.restaurantId,
      };
    }
  }
  
  next();
};

/**
 * Role-based access control middleware
 */
export const requireRole = (roles: string | string[]) => {
  const roleArray = Array.isArray(roles) ? roles : [roles];
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      ResponseBuilder.unauthorized(res, 'Not authenticated');
      return;
    }
    
    if (!roleArray.includes(req.user.role)) {
      ResponseBuilder.forbidden(res, 'Insufficient permissions');
      return;
    }
    
    next();
  };
};
