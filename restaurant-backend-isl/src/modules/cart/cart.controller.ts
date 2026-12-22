import type { Request, Response, NextFunction } from 'express';
import { cartService } from './cart.service.js';
import {
  addToCartSchema,
  updateCartItemSchema,
} from './cart.dto.js';
import { UnauthorizedError } from '../../shared/errors/app-errors.js';

// Extend Request type for user
interface AuthRequest extends Request {
  user?: { id: string; phone: string; role: string; tenantId: string };
}

/**
 * Get current user's cart
 * GET /api/cart
 */
export async function getCart(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const cart = await cartService.getCart(req.user.id);

    res.json({
      success: true,
      data: cart,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Add item to cart
 * POST /api/cart/items
 */
export async function addToCart(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const data = addToCartSchema.parse(req.body);
    const cart = await cartService.addItem(req.user.id, data);

    res.status(201).json({
      success: true,
      message: 'Item added to cart',
      data: cart,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update cart item (quantity, instructions)
 * PATCH /api/cart/items/:itemId
 */
export async function updateCartItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const itemId = req.params['itemId'] as string;
    const data = updateCartItemSchema.parse(req.body);
    const cart = await cartService.updateItem(req.user.id, itemId, data);

    res.json({
      success: true,
      message: data.quantity === 0 ? 'Item removed from cart' : 'Cart updated',
      data: cart,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Remove item from cart
 * DELETE /api/cart/items/:itemId
 */
export async function removeCartItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const itemId = req.params['itemId'] as string;
    const cart = await cartService.removeItem(req.user.id, itemId);

    res.json({
      success: true,
      message: 'Item removed from cart',
      data: cart,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Clear entire cart
 * DELETE /api/cart
 */
export async function clearCart(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    await cartService.clearCart(req.user.id);

    res.json({
      success: true,
      message: 'Cart cleared',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Validate cart before checkout
 * GET /api/cart/validate
 */
export async function validateCart(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const validation = await cartService.validateCart(req.user.id);

    res.json({
      success: true,
      data: validation,
    });
  } catch (error) {
    next(error);
  }
}
