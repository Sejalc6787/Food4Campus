import { z } from 'zod';

/**
 * Cart DTOs with Zod validation
 */

// Add item to cart
export const addToCartSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
  customizations: z.array(z.object({
    customizationId: z.string().min(1),
    optionIds: z.array(z.string().min(1)),
  })).optional(),
  specialInstructions: z.string().max(200).optional(),
});

// Update cart item
export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0).max(20), // 0 = remove
  specialInstructions: z.string().max(200).optional(),
});

// Apply coupon
export const applyCouponSchema = z.object({
  couponCode: z.string().min(1).max(20),
});

// Types
export type AddToCartDTO = z.infer<typeof addToCartSchema>;
export type UpdateCartItemDTO = z.infer<typeof updateCartItemSchema>;
export type ApplyCouponDTO = z.infer<typeof applyCouponSchema>;
