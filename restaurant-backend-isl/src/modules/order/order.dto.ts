import { z } from 'zod';

/**
 * Order DTOs with Zod validation
 */

// Order type enum (matches Prisma schema)
export const orderTypeSchema = z.enum(['DELIVERY', 'TAKEAWAY', 'DINE_IN']);

// Create order (checkout)
export const createOrderSchema = z.object({
  orderType: orderTypeSchema.default('DELIVERY'),
  addressId: z.string().optional(), // Required for delivery
  specialInstructions: z.string().max(500).optional(),
  paymentMethod: z.enum(['CASH', 'CARD', 'UPI', 'WALLET', 'NET_BANKING']).optional(),
  couponCode: z.string().max(20).optional(),
  tableNumber: z.string().max(10).optional(), // For dine-in
});

// Update order status (kitchen/admin)
export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
  ]),
  note: z.string().max(200).optional(),
});

// Cancel order
export const cancelOrderSchema = z.object({
  reason: z.string().min(5).max(200),
});

// List orders query params
export const listOrdersSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(50).default(20),
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'REFUNDED',
  ]).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

// Types
export type CreateOrderDTO = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusDTO = z.infer<typeof updateOrderStatusSchema>;
export type CancelOrderDTO = z.infer<typeof cancelOrderSchema>;
export type ListOrdersDTO = z.infer<typeof listOrdersSchema>;
