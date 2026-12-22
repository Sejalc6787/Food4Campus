import type { Response, NextFunction } from 'express';
import { kitchenService } from './kitchen.service.js';
import { 
  listKitchenOrdersSchema,
  acceptOrderSchema,
  startPreparingSchema,
  markReadySchema,
} from './kitchen.dto.js';
import { UnauthorizedError, BadRequestError } from '../../shared/errors/app-errors.js';
import type { Request as ExpressRequest } from 'express';
import { getTenantIdFromRequest } from '../../config/tenant.resolver.js';
import { prisma } from '../../config/database.js';
import { z } from 'zod';

const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().trim().min(1).max(1000),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100),
  pincode: z.string().trim().max(20),
});

const timeString = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use 24-hour HH:MM format');
const hoursSchema = z.object({
  openingTime: timeString,
  closingTime: timeString,
  isOpen: z.boolean(),
});

export async function getRestaurantLocation(req: KitchenRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user?.restaurantId && !['ADMIN', 'SUPER_ADMIN'].includes(req.user?.role ?? '')) throw new UnauthorizedError('Restaurant access required');
    const id = await resolveRestaurantId(req);
    const restaurant = await prisma.restaurant.findFirst({ where: { id, tenantId: getTenantIdFromRequest(req) }, select: { latitude: true, longitude: true, addressLine1: true, city: true, state: true, pincode: true } });
    if (!restaurant) throw new BadRequestError('Restaurant not found');
    res.json({ success: true, data: { ...restaurant, address: restaurant.addressLine1 } });
  } catch (error) { next(error); }
}

export async function updateRestaurantLocation(req: KitchenRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user?.restaurantId && !['ADMIN', 'SUPER_ADMIN'].includes(req.user?.role ?? '')) throw new UnauthorizedError('Restaurant access required');
    const parsed = locationSchema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Select a valid restaurant address');
    const id = await resolveRestaurantId(req, 'body');
    const { address, ...location } = parsed.data;
    const result = await prisma.restaurant.updateMany({ where: { id, tenantId: getTenantIdFromRequest(req) }, data: { ...location, addressLine1: address } });
    if (!result.count) throw new BadRequestError('Restaurant not found');
    res.json({ success: true, message: 'Restaurant location updated' });
  } catch (error) { next(error); }
}

export async function getRestaurantHours(req: KitchenRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user?.restaurantId && !['ADMIN', 'SUPER_ADMIN'].includes(req.user?.role ?? '')) throw new UnauthorizedError('Restaurant access required');
    const id = await resolveRestaurantId(req);
    const restaurant = await prisma.restaurant.findFirst({ where: { id, tenantId: getTenantIdFromRequest(req) }, select: { openingTime: true, closingTime: true, isOpen: true } });
    if (!restaurant) throw new BadRequestError('Restaurant not found');
    res.json({ success: true, data: restaurant });
  } catch (error) { next(error); }
}

export async function updateRestaurantHours(req: KitchenRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user?.restaurantId && !['ADMIN', 'SUPER_ADMIN'].includes(req.user?.role ?? '')) throw new UnauthorizedError('Restaurant access required');
    const parsed = hoursSchema.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError('Enter valid opening and closing times');
    const id = await resolveRestaurantId(req, 'body');
    const result = await prisma.restaurant.updateMany({ where: { id, tenantId: getTenantIdFromRequest(req) }, data: parsed.data });
    if (!result.count) throw new BadRequestError('Restaurant not found');
    res.json({ success: true, message: 'Restaurant hours updated' });
  } catch (error) { next(error); }
}

/**
 * Kitchen request with authenticated user and restaurant
 */
interface KitchenRequest extends ExpressRequest {
  user?: {
    id: string;
    email: string;
    role: string;
    restaurantId?: string;
  };
}

async function resolveRestaurantId(
  req: KitchenRequest,
  source: 'query' | 'body' = 'query',
): Promise<string> {
  if (req.user?.restaurantId) {
    return req.user.restaurantId;
  }

  const explicitRestaurantId =
    source === 'body'
      ? (req.body?.['restaurantId'] as string | undefined)
      : (req.query['restaurantId'] as string | undefined);

  if (explicitRestaurantId) {
    return explicitRestaurantId;
  }

  if (req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN') {
    const { prisma } = await import('../../config/database.js');
    const tenantId = getTenantIdFromRequest(req);
    const restaurant = await prisma.restaurant.findFirst({
      where: { tenantId },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });

    if (restaurant) {
      return restaurant.id;
    }
  }

  throw new BadRequestError('Restaurant ID is required');
}

/**
 * Get live kitchen orders
 * GET /api/kitchen/orders
 */
export async function getKitchenOrders(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'query');

    const queryResult = listKitchenOrdersSchema.safeParse(req.query);
    if (!queryResult.success) {
      throw new BadRequestError('Invalid query parameters');
    }

    const orders = await kitchenService.getKitchenOrders(restaurantId, queryResult.data);

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get order counts by status
 * GET /api/kitchen/counts
 */
export async function getOrderCounts(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'query');

    const counts = await kitchenService.getOrderCounts(restaurantId);

    res.json({
      success: true,
      data: counts,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get today's statistics
 * GET /api/kitchen/stats/today
 */
export async function getTodayStats(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'query');

    const stats = await kitchenService.getTodayStats(restaurantId);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Accept an incoming order
 * POST /api/kitchen/orders/:id/accept
 */
export async function acceptOrder(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    const bodyResult = acceptOrderSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid request body');
    }

    // Default to 20 minutes if not provided
    const acceptData = {
      prepTimeMinutes: bodyResult.data.prepTimeMinutes ?? 20,
    };

    const order = await kitchenService.acceptOrder(orderId, restaurantId, req.user.id, acceptData);

    res.json({
      success: true,
      message: 'Order accepted',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Start preparing an order
 * POST /api/kitchen/orders/:id/prepare
 */
export async function startPreparing(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    const bodyResult = startPreparingSchema.safeParse(req.body);

    const order = await kitchenService.startPreparing(
      orderId, 
      restaurantId, 
      req.user.id,
      bodyResult.success ? bodyResult.data : undefined
    );

    res.json({
      success: true,
      message: 'Preparation started',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark order as ready
 * POST /api/kitchen/orders/:id/ready
 */
export async function markReady(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    const bodyResult = markReadySchema.safeParse(req.body);

    const order = await kitchenService.markReady(
      orderId,
      restaurantId,
      req.user.id,
      bodyResult.success ? bodyResult.data : undefined
    );

    res.json({
      success: true,
      message: 'Order marked as ready',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark order as out for delivery
 * POST /api/kitchen/orders/:id/dispatch
 */
export async function markOutForDelivery(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    
    // Optional delivery partner info
    const deliveryPartnerInfo = req.body['deliveryPartner'] 
      ? { name: req.body['deliveryPartner'].name, phone: req.body['deliveryPartner'].phone }
      : undefined;

    const order = await kitchenService.markOutForDelivery(
      orderId,
      restaurantId,
      req.user.id,
      deliveryPartnerInfo
    );

    res.json({
      success: true,
      message: 'Order dispatched',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Mark order as delivered
 * POST /api/kitchen/orders/:id/delivered
 */
export async function markDelivered(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;

    const order = await kitchenService.markDelivered(orderId, restaurantId, req.user.id);

    res.json({
      success: true,
      message: 'Order marked as delivered',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Cancel/reject order
 * POST /api/kitchen/orders/:id/cancel
 */
export async function cancelOrder(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    const reason = req.body['reason'] as string;

    if (!reason || reason.length < 5) {
      throw new BadRequestError('Cancellation reason is required (min 5 characters)');
    }

    const order = await kitchenService.cancelOrder(orderId, restaurantId, req.user.id, reason);

    res.json({
      success: true,
      message: 'Order cancelled',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update prep time
 * PATCH /api/kitchen/orders/:id/prep-time
 */
export async function updatePrepTime(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'body');

    const orderId = req.params['id'] as string;
    const prepTimeMinutes = req.body['prepTimeMinutes'] as number;
    const reason = typeof req.body['reason'] === 'string' ? req.body['reason'].trim() : undefined;

    if (!prepTimeMinutes || prepTimeMinutes < 5 || prepTimeMinutes > 120) {
      throw new BadRequestError('Prep time must be between 5 and 120 minutes');
    }

    if (reason && reason.length > 160) {
      throw new BadRequestError('Prep time reason must be 160 characters or less');
    }

    const order = await kitchenService.updatePrepTime(orderId, restaurantId, prepTimeMinutes, reason);

    res.json({
      success: true,
      message: 'Prep time updated',
      data: order,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get kitchen order details
 * GET /api/kitchen/orders/:id
 */
export async function getKitchenOrderDetail(req: KitchenRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = await resolveRestaurantId(req, 'query');
    const orderId = req.params['id'] as string;
    const order = await kitchenService.getKitchenOrderDetail(orderId, restaurantId);

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
}
