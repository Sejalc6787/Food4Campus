import { z } from 'zod';

export const cartItemSchema = z.object({
  id: z.string(),
  menuItemId: z.string(),
  quantity: z.number().int().positive(),
  addons: z.array(z.any()).optional(),
  specialInstructions: z.string().optional().nullable(),
});

export const calculateCheckoutSchema = z.object({
  items: z.array(cartItemSchema).min(1),
  addressId: z.string().optional(),
  couponCode: z.string().optional(),
  isGoldMember: z.boolean().optional().default(false),
  goldDiscountPercent: z.number().min(0).max(100).optional().default(10),
  goldMaxDiscount: z.number().min(0).optional().default(75),
  goldFreeDelivery: z.boolean().optional().default(true),
});

export const checkoutOrderSchema = z.object({
  restaurantId: z.string(),
  items: z.array(cartItemSchema).min(1),
  addressId: z.string().optional(),
  paymentMethod: z.string(),
  couponCode: z.string().optional(),
  specialInstructions: z.string().optional(),
  isGoldMember: z.boolean().optional().default(false),
  goldDiscountPercent: z.number().min(0).max(100).optional().default(10),
  goldMaxDiscount: z.number().min(0).optional().default(75),
  goldFreeDelivery: z.boolean().optional().default(true),
});

export type CartItemDTO = z.infer<typeof cartItemSchema>;
export type CalculateCheckoutDTO = z.infer<typeof calculateCheckoutSchema>;
export type CheckoutOrderDTO = z.infer<typeof checkoutOrderSchema>;
