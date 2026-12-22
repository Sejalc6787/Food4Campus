import type { Response, NextFunction } from 'express';
import { userService } from './user.service.js';
import { 
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
} from './user.dto.js';
import { UnauthorizedError, BadRequestError } from '../../shared/errors/app-errors.js';
import type { Request as ExpressRequest } from 'express';

/**
 * User request with authenticated user
 */
interface UserRequest extends ExpressRequest {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

// ─────────────────────────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────────────────────────

/**
 * Get current user profile
 * GET /api/user/profile
 */
export async function getProfile(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const profile = await userService.getProfile(req.user.id);

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update current user profile
 * PATCH /api/user/profile
 */
export async function updateProfile(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const bodyResult = updateProfileSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid profile data');
    }

    const profile = await userService.updateProfile(req.user.id, bodyResult.data);

    res.json({
      success: true,
      message: 'Profile updated',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get user statistics
 * GET /api/user/stats
 */
export async function getUserStats(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const stats = await userService.getUserStats(req.user.id);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ADDRESSES
// ─────────────────────────────────────────────────────────────

/**
 * List user addresses
 * GET /api/user/addresses
 */
export async function listAddresses(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const addresses = await userService.listAddresses(req.user.id);

    res.json({
      success: true,
      data: addresses,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get address by ID
 * GET /api/user/addresses/:id
 */
export async function getAddress(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const addressId = req.params['id'] as string;
    const address = await userService.getAddress(addressId, req.user.id);

    res.json({
      success: true,
      data: address,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create new address
 * POST /api/user/addresses
 */
export async function createAddress(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const bodyResult = createAddressSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid address data');
    }

    const address = await userService.createAddress(req.user.id, bodyResult.data);

    res.status(201).json({
      success: true,
      message: 'Address created',
      data: address,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update address
 * PATCH /api/user/addresses/:id
 */
export async function updateAddress(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const addressId = req.params['id'] as string;
    const bodyResult = updateAddressSchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new BadRequestError('Invalid address data');
    }

    const address = await userService.updateAddress(addressId, req.user.id, bodyResult.data);

    res.json({
      success: true,
      message: 'Address updated',
      data: address,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete address
 * DELETE /api/user/addresses/:id
 */
export async function deleteAddress(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const addressId = req.params['id'] as string;
    await userService.deleteAddress(addressId, req.user.id);

    res.json({
      success: true,
      message: 'Address deleted',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Set address as default
 * POST /api/user/addresses/:id/default
 */
export async function setDefaultAddress(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const addressId = req.params['id'] as string;
    const address = await userService.setDefaultAddress(addressId, req.user.id);

    res.json({
      success: true,
      message: 'Default address set',
      data: address,
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// FAVORITES
// ─────────────────────────────────────────────────────────────

/**
 * List favorite restaurants
 * GET /api/user/favorites/restaurants
 */
export async function listFavoriteRestaurants(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const favorites = await userService.listFavoriteRestaurants(req.user.id);

    res.json({
      success: true,
      data: favorites,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add restaurant to favorites
 * POST /api/user/favorites/restaurants/:restaurantId
 */
export async function addFavoriteRestaurant(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = req.params['restaurantId'] as string;
    await userService.addFavoriteRestaurant(req.user.id, restaurantId);

    res.status(201).json({
      success: true,
      message: 'Restaurant added to favorites',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Remove restaurant from favorites
 * DELETE /api/user/favorites/restaurants/:restaurantId
 */
export async function removeFavoriteRestaurant(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const restaurantId = req.params['restaurantId'] as string;
    await userService.removeFavoriteRestaurant(req.user.id, restaurantId);

    res.json({
      success: true,
      message: 'Restaurant removed from favorites',
    });
  } catch (error) {
    next(error);
  }
}

// ─────────────────────────────────────────────────────────────
// ORDER HISTORY
// ─────────────────────────────────────────────────────────────

/**
 * Get recent orders
 * GET /api/user/orders/recent
 */
export async function getRecentOrders(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const limit = parseInt(req.query['limit'] as string) || 5;
    const orders = await userService.getRecentOrders(req.user.id, Math.min(limit, 20));

    res.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
}
